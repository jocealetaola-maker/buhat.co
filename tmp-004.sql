-- buhat CRM stage 3: sequences + workflows. Safe to run more than once.

-- ---------- sequences ----------
create table if not exists public.crm_sequences (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  object text not null default 'lead' check (object in ('lead','applicant','contact')),
  from_email text,
  settings jsonb not null default '{"stop_on_reply":true,"stop_stage_ids":[],"weekdays_only":true,"start_hour":9,"end_hour":17,"timezone":"Europe/London","use_recipient_tz":true}'::jsonb,
  active boolean not null default true,
  created_by uuid references public.crm_members(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.crm_sequence_steps (
  id uuid primary key default gen_random_uuid(),
  sequence_id uuid not null references public.crm_sequences(id) on delete cascade,
  position int not null default 0,
  kind text not null default 'email' check (kind in ('email','task','linkedin')),
  delay_days numeric not null default 0,
  subject text, body text,
  same_thread boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists crm_sequence_steps_seq on public.crm_sequence_steps (sequence_id, position);
create table if not exists public.crm_enrollments (
  id uuid primary key default gen_random_uuid(),
  sequence_id uuid not null references public.crm_sequences(id) on delete cascade,
  entity_type text not null check (entity_type in ('lead','applicant','contact')),
  entity_id uuid not null,
  email text,
  status text not null default 'active' check (status in ('active','paused','finished','stopped')),
  step_index int not null default 0,
  next_at timestamptz not null default now(),
  stop_reason text,
  thread_email_id uuid,
  thread_subject text,
  last_error text,
  enrolled_by uuid references public.crm_members(id) on delete set null,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create unique index if not exists crm_enrollments_one_active on public.crm_enrollments (sequence_id, entity_type, entity_id) where status in ('active','paused');
create index if not exists crm_enrollments_due on public.crm_enrollments (status, next_at);
create index if not exists crm_enrollments_entity on public.crm_enrollments (entity_type, entity_id);

-- ---------- workflows ----------
create table if not exists public.crm_workflows (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  object text not null default 'lead' check (object in ('lead','applicant','contact','company','placement','job')),
  trigger jsonb not null default '{"type":"created"}'::jsonb,
  conditions jsonb not null default '[]'::jsonb,
  actions jsonb not null default '[]'::jsonb,
  re_enroll boolean not null default false,
  active boolean not null default false,
  created_by uuid references public.crm_members(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.crm_workflow_runs (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references public.crm_workflows(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  status text not null default 'running' check (status in ('running','done','failed','stopped')),
  step int not null default 0,
  next_at timestamptz not null default now(),
  log jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists crm_workflow_runs_due on public.crm_workflow_runs (status, next_at);
create index if not exists crm_workflow_runs_wf on public.crm_workflow_runs (workflow_id, entity_id);

-- Things that happened, for workflows to react to. Written by triggers, read by the zoho-mail function.
create table if not exists public.crm_events (
  id bigserial primary key,
  entity_type text not null,
  entity_id uuid not null,
  kind text not null,          -- created | updated | stage | form | email_in | email_out | task_done | timesheet_approved | invoice_overdue | manual
  data jsonb not null default '{}'::jsonb,
  dedupe text unique,
  processed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists crm_events_todo on public.crm_events (processed, id);

-- RLS: members read; members write sequences/enrollments; admins write workflows
do $$ declare t text; begin
  foreach t in array array['crm_sequences','crm_sequence_steps','crm_enrollments','crm_workflows','crm_workflow_runs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists crm_read on public.%I', t);
    execute format('create policy crm_read on public.%I for select to authenticated using (public.crm_is_member())', t);
    execute format('drop policy if exists crm_write on public.%I', t);
    if t in ('crm_workflows') then
      execute format('create policy crm_write on public.%I for all to authenticated using (public.crm_is_admin()) with check (public.crm_is_admin())', t);
    else
      execute format('create policy crm_write on public.%I for all to authenticated using (public.crm_is_member()) with check (public.crm_is_member())', t);
    end if;
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
alter table public.crm_events enable row level security;
revoke all on public.crm_events from anon, authenticated;
drop trigger if exists crm_touch on public.crm_sequences;
create trigger crm_touch before update on public.crm_sequences for each row execute function public.crm_touch();
drop trigger if exists crm_touch on public.crm_workflows;
create trigger crm_touch before update on public.crm_workflows for each row execute function public.crm_touch();

-- ---------- event triggers ----------
create or replace function public.crm_event_record() returns trigger
language plpgsql security definer set search_path = public as $$
declare et text; changed text[];
begin
  et := case tg_table_name when 'crm_companies' then 'company' else rtrim(replace(tg_table_name, 'crm_', ''), 's') end;
  if tg_op = 'INSERT' then
    insert into crm_events (entity_type, entity_id, kind) values (et, new.id, 'created');
  else
    select array_agg(k) into changed from (
      select key k from jsonb_each(to_jsonb(new)) n
      where key not in ('updated_at','position','props','stage_changed_at') and n.value is distinct from (to_jsonb(old) -> key)
      union all
      select 'props.' || key from jsonb_each(coalesce(new.props, '{}')) n where n.value is distinct from (coalesce(old.props, '{}') -> key)
      union all
      select 'props.' || key from jsonb_each(coalesce(old.props, '{}')) o where not coalesce(new.props, '{}') ? key
    ) s;
    if changed is null then return new; end if;
    insert into crm_events (entity_type, entity_id, kind, data) values (et, new.id, 'updated', jsonb_build_object('changed', changed));
    if 'stage_id' = any (changed) then
      insert into crm_events (entity_type, entity_id, kind, data)
      values (et, new.id, 'stage', jsonb_build_object('from', to_jsonb(old) ->> 'stage_id', 'to', to_jsonb(new) ->> 'stage_id'));
    end if;
  end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['crm_leads','crm_applicants','crm_contacts','crm_companies','crm_placements','crm_jobs'] loop
    execute format('drop trigger if exists crm_events on public.%I', t);
    execute format('create trigger crm_events after insert or update on public.%I for each row execute function public.crm_event_record()', t);
  end loop;
end $$;

create or replace function public.crm_event_other() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if tg_table_name = 'crm_activities' then
    if new.type = 'form' then
      insert into crm_events (entity_type, entity_id, kind, data) values (new.entity_type, new.entity_id, 'form', jsonb_build_object('form', new.meta ->> 'form'));
    end if;
  elsif tg_table_name = 'crm_tasks' then
    if new.done and not coalesce(old.done, false) and new.entity_id is not null then
      insert into crm_events (entity_type, entity_id, kind, data) values (new.entity_type, new.entity_id, 'task_done', jsonb_build_object('title', new.title));
    end if;
  elsif tg_table_name = 'crm_timesheets' then
    if new.status = 'approved' and old.status is distinct from 'approved' then
      insert into crm_events (entity_type, entity_id, kind, data) values ('placement', new.placement_id, 'timesheet_approved', jsonb_build_object('week_start', new.week_start));
    end if;
  elsif tg_table_name = 'crm_emails' then
    if tg_op = 'INSERT' then
      for r in
        select 'contact' et, c.id from crm_contacts c where lower(c.email) = any (new.parties)
        union all select 'applicant', a.id from crm_applicants a where lower(a.email) = any (new.parties)
        union all select 'lead', l.id from crm_leads l join crm_contacts c on c.id = l.contact_id where lower(c.email) = any (new.parties)
      loop
        insert into crm_events (entity_type, entity_id, kind, data)
        values (r.et, r.id, case when new.folder = 'inbox' then 'email_in' else 'email_out' end, jsonb_build_object('subject', new.subject, 'email_id', new.id));
      end loop;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists crm_events on public.crm_activities;
create trigger crm_events after insert on public.crm_activities for each row execute function public.crm_event_other();
drop trigger if exists crm_events on public.crm_tasks;
create trigger crm_events after update on public.crm_tasks for each row execute function public.crm_event_other();
drop trigger if exists crm_events on public.crm_timesheets;
create trigger crm_events after update on public.crm_timesheets for each row execute function public.crm_event_other();
drop trigger if exists crm_events on public.crm_emails;
create trigger crm_events after insert on public.crm_emails for each row execute function public.crm_event_other();

-- Overdue client invoices -> one event per invoice (called by the function on each tick)
create or replace function public.crm_flag_overdue() returns int
language sql security definer set search_path = public as $$
  with ins as (
    insert into crm_events (entity_type, entity_id, kind, data, dedupe)
    select 'company', i.company_id, 'invoice_overdue', jsonb_build_object('invoice', i.number, 'invoice_id', i.id, 'total', i.total, 'currency', i.currency), 'overdue:' || i.id
    from crm_invoices i where i.kind = 'client' and i.status = 'sent' and i.company_id is not null and i.due_date < current_date
    on conflict (dedupe) do nothing returning 1)
  select count(*)::int from ins;
$$;
revoke all on function public.crm_flag_overdue() from public, anon, authenticated;

-- Manual trigger from a record ("Run workflow")
create or replace function public.crm_run_workflow(p_workflow uuid, p_entity_type text, p_entity uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.crm_is_member() then raise exception 'No CRM access'; end if;
  insert into crm_events (entity_type, entity_id, kind, data) values (p_entity_type, p_entity, 'manual', jsonb_build_object('workflow_id', p_workflow));
end $$;
revoke all on function public.crm_run_workflow(uuid, text, uuid) from public, anon;
grant execute on function public.crm_run_workflow(uuid, text, uuid) to authenticated;

-- Allow task type 'linkedin' in activities? (kept as tasks). Allow 'sequence' activity type.
alter table public.crm_activities drop constraint if exists crm_activities_type_check;
alter table public.crm_activities add constraint crm_activities_type_check check (type in ('note','email','call','meeting','stage','form','task','system','sequence','workflow'));

-- Cron: one tick every 5 minutes does mail sync, sequences and workflows
do $$ begin
  perform cron.unschedule('crm-mail-sync') where exists (select 1 from cron.job where jobname = 'crm-mail-sync');
  perform cron.unschedule('crm-tick') where exists (select 1 from cron.job where jobname = 'crm-tick');
  perform cron.schedule('crm-tick', '*/5 * * * *', $job$
    select net.http_post(
      url := 'https://vnztvasfojliizflrnix.supabase.co/functions/v1/zoho-mail',
      body := '{"action":"tick"}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', c.cron_key),
      timeout_milliseconds := 120000)
    from public.crm_mail_conn c where c.id = 1;
  $job$);
  perform cron.unschedule('crm-events-purge') where exists (select 1 from cron.job where jobname = 'crm-events-purge');
  perform cron.schedule('crm-events-purge', '17 3 * * *', $job$ delete from public.crm_events where processed and created_at < now() - interval '14 days'; $job$);
end $$;

select 'Automation installed' as result;
