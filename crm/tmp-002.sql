
alter table public.crm_applicants add column if not exists headline text;
alter table public.crm_applicants add column if not exists summary text;
alter table public.crm_applicants add column if not exists video_url text;
alter table public.crm_applicants add column if not exists payout jsonb not null default '{}'::jsonb;
alter table public.crm_contacts  add column if not exists portal_access boolean not null default false;
alter table public.crm_companies add column if not exists currency text not null default 'USD';
alter table public.crm_companies add column if not exists billing_email text;
alter table public.crm_placements add column if not exists shared_with_client boolean not null default false;
alter table public.crm_placements add column if not exists client_status text;
alter table public.crm_placements add column if not exists client_feedback text;
alter table public.crm_placements add column if not exists client_rate numeric;
alter table public.crm_placements add column if not exists talent_rate numeric;
alter table public.crm_placements add column if not exists talent_currency text not null default 'USD';
alter table public.crm_jobs drop constraint if exists crm_jobs_status_check;
alter table public.crm_jobs add constraint crm_jobs_status_check check (status in ('requested','open','on_hold','filled','closed'));
create table if not exists public.crm_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.crm_settings (id, data) values (1, jsonb_build_object(
  'business_name', 'buhat', 'email', 'hello@buhat.co', 'address', '', 'tax_id', '',
  'terms_days', 7, 'auto_approve_days', 2, 'billing_cycle_days', 14, 'invoice_prefix', 'BUH',
  'wise', jsonb_build_object('USD', '', 'GBP', '', 'AUD', '', 'CAD', '', 'EUR', '')))
on conflict (id) do nothing;
create table if not exists public.crm_documents (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.crm_applicants(id) on delete cascade,
  kind text not null default 'other',
  name text not null,
  path text not null,
  status text not null default 'submitted' check (status in ('submitted','approved','rejected')),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists crm_documents_app on public.crm_documents (applicant_id);
create table if not exists public.crm_invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  kind text not null check (kind in ('client','talent')),
  company_id uuid references public.crm_companies(id) on delete set null,
  applicant_id uuid references public.crm_applicants(id) on delete set null,
  currency text not null default 'USD',
  issue_date date not null default current_date,
  due_date date,
  status text not null default 'sent' check (status in ('draft','sent','paid','void')),
  total numeric not null default 0,
  notes text,
  source_invoice_id uuid references public.crm_invoices(id) on delete set null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.crm_invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.crm_invoices(id) on delete cascade,
  placement_id uuid references public.crm_placements(id) on delete set null,
  timesheet_id uuid,
  description text not null,
  hours numeric, rate numeric,
  amount numeric not null default 0,
  position int not null default 0
);
create index if not exists crm_invoice_lines_inv on public.crm_invoice_lines (invoice_id);
create table if not exists public.crm_timesheets (
  id uuid primary key default gen_random_uuid(),
  placement_id uuid not null references public.crm_placements(id) on delete cascade,
  week_start date not null,
  status text not null default 'draft' check (status in ('draft','submitted','approved','queried')),
  submitted_at timestamptz, approved_at timestamptz, approved_by text,
  client_note text,
  client_invoice_id uuid references public.crm_invoices(id) on delete set null,
  talent_invoice_id uuid references public.crm_invoices(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (placement_id, week_start)
);
create table if not exists public.crm_time_entries (
  id uuid primary key default gen_random_uuid(),
  timesheet_id uuid not null references public.crm_timesheets(id) on delete cascade,
  work_date date not null,
  minutes int not null check (minutes > 0 and minutes <= 1440),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists crm_time_entries_ts on public.crm_time_entries (timesheet_id);
create sequence if not exists public.crm_invoice_seq;
create sequence if not exists public.crm_talent_invoice_seq;
do $$
declare t text;
begin
  foreach t in array array['crm_settings','crm_documents','crm_invoices','crm_invoice_lines','crm_timesheets','crm_time_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists crm_read on public.%I', t);
    execute format('create policy crm_read on public.%I for select to authenticated using (public.crm_is_member())', t);
    execute format('drop policy if exists crm_write on public.%I', t);
    if t = 'crm_settings' then
      execute format('create policy crm_write on public.%I for all to authenticated using (public.crm_is_admin()) with check (public.crm_is_admin())', t);
    else
      execute format('create policy crm_write on public.%I for all to authenticated using (public.crm_is_member()) with check (public.crm_is_member())', t);
    end if;
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
grant usage on sequence public.crm_invoice_seq, public.crm_talent_invoice_seq to authenticated;
create or replace function public.crm_verified_email() returns text
language sql stable security definer set search_path = public, auth as $$
  select lower(u.email) from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
$$;
create or replace function public.crm_portal_applicant() returns uuid
language sql stable security definer set search_path = public as $$
  select a.id from crm_applicants a where lower(a.email) = crm_verified_email() order by a.created_at desc limit 1;
$$;
create or replace function public.crm_portal_contact() returns public.crm_contacts
language sql stable security definer set search_path = public as $$
  select c.* from crm_contacts c where c.portal_access and c.company_id is not null and lower(c.email) = crm_verified_email()
  order by c.created_at limit 1;
$$;
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg','image/png','image/webp','image/heic']
where id = 'crm-cvs';
drop policy if exists crm_talent_docs_insert on storage.objects;
create policy crm_talent_docs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'crm-cvs' and public.crm_portal_applicant() is not null
    and name like 'talent/' || public.crm_portal_applicant()::text || '/%');
drop policy if exists crm_talent_docs_read on storage.objects;
create policy crm_talent_docs_read on storage.objects for select to authenticated
  using (bucket_id = 'crm-cvs' and public.crm_portal_applicant() is not null
    and name like 'talent/' || public.crm_portal_applicant()::text || '/%');
create or replace function public.crm_week_start(d date) returns date
language sql immutable as $$ select (d - ((extract(isodow from d)::int) - 1))::date $$;
create or replace function public.crm_notify(et text, eid uuid, body text, task text, assignee uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into crm_activities (entity_type, entity_id, type, body) values (et, eid, 'system', body);
  if task is not null then
    insert into crm_tasks (title, due_at, entity_type, entity_id, assignee_id)
    values (task, now() + interval '1 day', et, eid,
      coalesce(assignee, (select id from crm_members where role = 'owner' and active order by created_at limit 1)));
  end if;
end $$;
create or replace function public.crm_settings_public() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('business_name', data->>'business_name', 'email', data->>'email', 'address', data->>'address',
    'tax_id', data->>'tax_id', 'wise', data->'wise', 'auto_approve_days', data->'auto_approve_days')
  from crm_settings where id = 1;
$$;
create or replace function public.crm_auto_approve() returns int
language plpgsql security definer set search_path = public as $$
declare n int; d int := coalesce((select (data->>'auto_approve_days')::int from crm_settings where id = 1), 2);
begin
  if d <= 0 then return 0; end if;
  update crm_timesheets set status = 'approved', approved_at = now(), approved_by = 'Auto-approved after ' || d || ' days'
  where status = 'submitted' and submitted_at < now() - make_interval(days => d);
  get diagnostics n = row_count; return n;
end $$;
create or replace function public.portal_me() returns jsonb
language plpgsql security definer set search_path = public as $$
declare em text := crm_verified_email(); aid uuid; c crm_contacts; res jsonb;
begin
  if em is null then return jsonb_build_object('email', null); end if;
  aid := crm_portal_applicant(); c := crm_portal_contact();
  res := jsonb_build_object('email', em, 'settings', crm_settings_public(), 'talent', null, 'client', null);
  if aid is not null then
    res := res || jsonb_build_object('talent', (select jsonb_build_object(
      'id', a.id, 'first_name', a.first_name, 'last_name', a.last_name, 'email', a.email, 'phone', a.phone, 'role', a.role,
      'country', a.country, 'headline', a.headline, 'summary', a.summary, 'video_url', a.video_url, 'cv_path', a.cv_path,
      'payout', a.payout, 'props', a.props, 'stage', s.name, 'stage_kind', s.kind, 'created_at', a.created_at)
      from crm_applicants a left join crm_stages s on s.id = a.stage_id where a.id = aid));
  end if;
  if c.id is not null then
    res := res || jsonb_build_object('client', (select jsonb_build_object(
      'contact_id', c.id, 'first_name', c.first_name, 'last_name', c.last_name, 'company_id', co.id, 'company', co.name, 'currency', co.currency)
      from crm_companies co where co.id = c.company_id));
  end if;
  return res;
end $$;
create or replace function public.portal_talent_apply(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare em text := crm_verified_email(); pl uuid; st uuid;
begin
  if em is null then raise exception 'Please confirm your email first'; end if;
  if crm_portal_applicant() is not null then return jsonb_build_object('ok', true); end if;
  if crm_clean(p->>'first_name', 80) is null then raise exception 'Please add your first name'; end if;
  select id into pl from crm_pipelines where object = 'applicant' order by position, created_at limit 1;
  select id into st from crm_stages where pipeline_id = pl order by position limit 1;
  insert into crm_applicants (first_name, last_name, email, phone, role, country, pipeline_id, stage_id, source, position)
  values (crm_clean(p->>'first_name', 80), coalesce(crm_clean(p->>'last_name', 80), ''), em, crm_clean(p->>'phone', 40),
          crm_clean(p->>'role', 120), coalesce(crm_clean(p->>'country', 80), 'Philippines'), pl, st, 'Talent portal', -extract(epoch from now()));
  insert into crm_activities (entity_type, entity_id, type, body, meta)
  values ('applicant', crm_portal_applicant(), 'form', 'Signed up in the talent portal', jsonb_build_object('form', 'Portal sign-up', 'email', em));
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.portal_talent_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare aid uuid := crm_portal_applicant(); allowed text[] := array['skills','years_experience','availability','hours','expected_rate','linkedin'];
  k text; pr jsonb;
begin
  if aid is null then raise exception 'No talent profile for this email'; end if;
  select props into pr from crm_applicants where id = aid;
  foreach k in array allowed loop
    if p ? k then
      if nullif(btrim(p->>k), '') is null then pr := pr - k;
      elsif k = 'years_experience' then
        if (p->>k) ~ '^\d{1,2}(\.\d)?$' then pr := pr || jsonb_build_object(k, (p->>k)::numeric); end if;
      else pr := pr || jsonb_build_object(k, left(p->>k, 2000)); end if;
    end if;
  end loop;
  update crm_applicants set
    first_name = coalesce(crm_clean(p->>'first_name', 80), first_name),
    last_name = coalesce(crm_clean(p->>'last_name', 80), ''),
    phone = crm_clean(p->>'phone', 40), role = crm_clean(p->>'role', 120), country = crm_clean(p->>'country', 80),
    headline = crm_clean(p->>'headline', 160), summary = crm_clean(p->>'summary', 3000),
    video_url = case when (p->>'video_url') ~* '^https?://' then left(p->>'video_url', 500) else null end,
    payout = coalesce(p->'payout', payout), props = pr
  where id = aid;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.portal_talent_data() returns jsonb
language plpgsql security definer set search_path = public as $$
declare aid uuid := crm_portal_applicant();
begin
  if aid is null then raise exception 'No talent profile for this email'; end if;
  perform crm_auto_approve();
  return jsonb_build_object(
    'documents', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'kind', d.kind, 'name', d.name, 'path', d.path, 'status', d.status, 'note', d.note, 'created_at', d.created_at) order by d.created_at desc)
      from crm_documents d where d.applicant_id = aid), '[]'),
    'placements', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'job', j.title, 'company', co.name, 'stage', s.name, 'stage_kind', s.kind,
        'start_date', p.start_date, 'rate', p.talent_rate, 'currency', p.talent_currency))
      from crm_placements p join crm_jobs j on j.id = p.job_id left join crm_companies co on co.id = j.company_id
      join crm_stages s on s.id = p.stage_id where p.applicant_id = aid and s.kind = 'won'), '[]'),
    'timesheets', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'placement_id', t.placement_id, 'week_start', t.week_start, 'status', t.status,
        'client_note', t.client_note, 'entries', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'work_date', e.work_date, 'minutes', e.minutes, 'note', e.note) order by e.work_date, e.created_at)
          from crm_time_entries e where e.timesheet_id = t.id), '[]')) order by t.week_start desc)
      from crm_timesheets t join crm_placements p on p.id = t.placement_id where p.applicant_id = aid and t.week_start > current_date - 120), '[]'),
    'invoices', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'number', i.number, 'issue_date', i.issue_date, 'status', i.status, 'total', i.total, 'currency', i.currency, 'paid_at', i.paid_at) order by i.issue_date desc)
      from crm_invoices i where i.applicant_id = aid and i.kind = 'talent' and i.status <> 'void'), '[]'));
end $$;
create or replace function public.portal_doc_add(p_kind text, p_name text, p_path text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare aid uuid := crm_portal_applicant();
begin
  if aid is null then raise exception 'No talent profile for this email'; end if;
  if p_path not like 'talent/' || aid::text || '/%' then raise exception 'Invalid file'; end if;
  insert into crm_documents (applicant_id, kind, name, path) values (aid, left(coalesce(p_kind,'other'), 40), left(p_name, 200), p_path);
  if p_kind = 'cv' then update crm_applicants set cv_path = p_path where id = aid; end if;
  perform crm_notify('applicant', aid, 'Uploaded a document: ' || left(p_name, 200), null, null);
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.portal_doc_delete(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  delete from crm_documents where id = p_id and applicant_id = crm_portal_applicant() and status <> 'approved';
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.portal_time_add(p_placement uuid, p_date date, p_minutes int, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare aid uuid := crm_portal_applicant(); ts crm_timesheets;
begin
  if aid is null or not exists (select 1 from crm_placements p join crm_stages s on s.id = p.stage_id
      where p.id = p_placement and p.applicant_id = aid and s.kind = 'won') then
    raise exception 'You can only log time on your active placements';
  end if;
  if p_date > current_date + 1 or p_date < current_date - 60 then raise exception 'Pick a date within the last 60 days'; end if;
  if p_minutes is null or p_minutes < 1 or p_minutes > 1440 then raise exception 'Time must be between 1 minute and 24 hours'; end if;
  insert into crm_timesheets (placement_id, week_start) values (p_placement, crm_week_start(p_date))
  on conflict (placement_id, week_start) do nothing;
  select * into ts from crm_timesheets where placement_id = p_placement and week_start = crm_week_start(p_date);
  if ts.status in ('submitted','approved') then raise exception 'That week is already submitted'; end if;
  insert into crm_time_entries (timesheet_id, work_date, minutes, note) values (ts.id, p_date, p_minutes, left(p_note, 500));
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.portal_time_delete(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  delete from crm_time_entries e using crm_timesheets t, crm_placements p
  where e.id = p_id and t.id = e.timesheet_id and p.id = t.placement_id
    and p.applicant_id = crm_portal_applicant() and t.status in ('draft','queried');
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.portal_timesheet_submit(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare ts crm_timesheets; nm text;
begin
  select t.* into ts from crm_timesheets t join crm_placements p on p.id = t.placement_id
  where t.id = p_id and p.applicant_id = crm_portal_applicant();
  if ts.id is null then raise exception 'Timesheet not found'; end if;
  if ts.status not in ('draft','queried') then raise exception 'Already submitted'; end if;
  if not exists (select 1 from crm_time_entries where timesheet_id = ts.id) then raise exception 'Add some time first'; end if;
  update crm_timesheets set status = 'submitted', submitted_at = now() where id = ts.id;
  select first_name || ' ' || last_name into nm from crm_applicants where id = crm_portal_applicant();
  perform crm_notify('placement', ts.placement_id, nm || ' submitted a timesheet for the week of ' || to_char(ts.week_start, 'DD Mon'), null, null);
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.portal_client_data() returns jsonb
language plpgsql security definer set search_path = public as $$
declare c crm_contacts := crm_portal_contact();
begin
  if c.id is null then raise exception 'No client access for this email'; end if;
  perform crm_auto_approve();
  return jsonb_build_object(
    'candidates', coalesce((select jsonb_agg(jsonb_build_object(
        'placement_id', p.id, 'job', j.title, 'job_id', j.id, 'stage', s.name, 'stage_kind', s.kind,
        'client_status', p.client_status, 'client_feedback', p.client_feedback,
        'name', case when s.kind = 'won' then a.first_name || ' ' || a.last_name else a.first_name || coalesce(' ' || nullif(left(a.last_name, 1), '') || '.', '') end,
        'role', a.role, 'headline', a.headline, 'summary', a.summary, 'video_url', a.video_url, 'country', a.country,
        'skills', a.props->>'skills', 'years_experience', a.props->'years_experience', 'availability', a.props->>'availability', 'hours', a.props->>'hours',
        'rate', p.client_rate, 'currency', co.currency, 'start_date', p.start_date) order by p.created_at desc)
      from crm_placements p join crm_jobs j on j.id = p.job_id join crm_companies co on co.id = j.company_id
      join crm_applicants a on a.id = p.applicant_id join crm_stages s on s.id = p.stage_id
      where j.company_id = c.company_id and p.shared_with_client), '[]'),
    'jobs', coalesce((select jsonb_agg(jsonb_build_object('id', j.id, 'title', j.title, 'status', j.status, 'openings', j.openings, 'created_at', j.created_at) order by j.created_at desc)
      from crm_jobs j where j.company_id = c.company_id), '[]'),
    'timesheets', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'week_start', t.week_start, 'status', t.status, 'client_note', t.client_note,
        'approved_by', t.approved_by, 'name', a.first_name || ' ' || a.last_name, 'job', j.title,
        'minutes', (select coalesce(sum(minutes), 0) from crm_time_entries e where e.timesheet_id = t.id),
        'entries', coalesce((select jsonb_agg(jsonb_build_object('work_date', e.work_date, 'minutes', e.minutes, 'note', e.note) order by e.work_date) from crm_time_entries e where e.timesheet_id = t.id), '[]'))
        order by t.week_start desc)
      from crm_timesheets t join crm_placements p on p.id = t.placement_id join crm_jobs j on j.id = p.job_id
      join crm_applicants a on a.id = p.applicant_id
      where j.company_id = c.company_id and t.status <> 'draft' and t.week_start > current_date - 120), '[]'),
    'invoices', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'number', i.number, 'issue_date', i.issue_date, 'due_date', i.due_date,
        'status', i.status, 'total', i.total, 'currency', i.currency, 'paid_at', i.paid_at) order by i.issue_date desc)
      from crm_invoices i where i.company_id = c.company_id and i.kind = 'client' and i.status in ('sent','paid')), '[]'));
end $$;
create or replace function public.portal_client_action(p_placement uuid, p_action text, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c crm_contacts := crm_portal_contact(); pl crm_placements; who text; nm text; msg text;
begin
  select p.* into pl from crm_placements p join crm_jobs j on j.id = p.job_id
  where p.id = p_placement and j.company_id = c.company_id and p.shared_with_client;
  if c.id is null or pl.id is null then raise exception 'Candidate not found'; end if;
  if p_action not in ('interview','hire','pass') then raise exception 'Unknown action'; end if;
  who := trim(c.first_name || ' ' || c.last_name);
  select a.first_name || ' ' || a.last_name into nm from crm_applicants a where a.id = pl.applicant_id;
  update crm_placements set client_status = case p_action when 'interview' then 'interview_requested' when 'hire' then 'hire_requested' else 'passed' end,
    client_feedback = coalesce(crm_clean(p_note, 2000), client_feedback) where id = pl.id;
  msg := who || case p_action when 'interview' then ' requested an interview with ' when 'hire' then ' wants to hire ' else ' passed on ' end || nm
    || coalesce(': "' || crm_clean(p_note, 2000) || '"', '');
  perform crm_notify('placement', pl.id, msg,
    case p_action when 'interview' then 'Set up client interview with ' || nm when 'hire' then 'Confirm hire of ' || nm else null end, pl.owner_id);
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.portal_client_timesheet(p_id uuid, p_action text, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c crm_contacts := crm_portal_contact(); ts crm_timesheets;
begin
  select t.* into ts from crm_timesheets t join crm_placements p on p.id = t.placement_id join crm_jobs j on j.id = p.job_id
  where t.id = p_id and j.company_id = c.company_id;
  if c.id is null or ts.id is null then raise exception 'Timesheet not found'; end if;
  if ts.status <> 'submitted' then raise exception 'This timesheet is not waiting for approval'; end if;
  if p_action = 'approve' then
    update crm_timesheets set status = 'approved', approved_at = now(), approved_by = trim(c.first_name || ' ' || c.last_name), client_note = crm_clean(p_note, 1000) where id = ts.id;
  elsif p_action = 'query' then
    if crm_clean(p_note, 1000) is null then raise exception 'Tell us what looks wrong'; end if;
    update crm_timesheets set status = 'queried', client_note = crm_clean(p_note, 1000) where id = ts.id;
    perform crm_notify('placement', ts.placement_id, 'Client queried the timesheet for the week of ' || to_char(ts.week_start, 'DD Mon') || ': "' || crm_clean(p_note, 1000) || '"',
      'Resolve timesheet query', null);
  else raise exception 'Unknown action'; end if;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.portal_client_request_role(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c crm_contacts := crm_portal_contact(); jid uuid; t text := crm_clean(p->>'title', 160);
begin
  if c.id is null then raise exception 'No client access for this email'; end if;
  if t is null then raise exception 'Add a job title'; end if;
  insert into crm_jobs (title, company_id, status, openings, props)
  values (t, c.company_id, 'requested', greatest(1, least(50, coalesce(nullif(p->>'openings','')::int, 1))),
    jsonb_strip_nulls(jsonb_build_object('description', crm_clean(p->>'description', 4000), 'hours', crm_clean(p->>'hours', 60), 'timezone', crm_clean(p->>'timezone', 80))))
  returning id into jid;
  perform crm_notify('job', jid, trim(c.first_name || ' ' || c.last_name) || ' requested a new role in the client portal', 'Review new role request: ' || t, null);
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.portal_invoice(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare i crm_invoices; c crm_contacts := crm_portal_contact(); aid uuid := crm_portal_applicant();
begin
  select * into i from crm_invoices where id = p_id;
  if i.id is null or not (crm_is_member()
      or (i.kind = 'client' and c.id is not null and i.company_id = c.company_id and i.status in ('sent','paid'))
      or (i.kind = 'talent' and aid is not null and i.applicant_id = aid and i.status <> 'void')) then
    raise exception 'Invoice not found';
  end if;
  return jsonb_build_object('invoice', to_jsonb(i),
    'lines', coalesce((select jsonb_agg(to_jsonb(l) order by l.position) from crm_invoice_lines l where l.invoice_id = i.id), '[]'),
    'settings', crm_settings_public(),
    'company', (select jsonb_build_object('name', co.name, 'country', co.country, 'billing_email', co.billing_email) from crm_companies co where co.id = i.company_id),
    'talent', (select jsonb_build_object('name', a.first_name || ' ' || a.last_name, 'email', a.email, 'country', a.country, 'payout', a.payout) from crm_applicants a where a.id = i.applicant_id));
end $$;
create or replace function public.crm_create_client_invoices() returns int
language plpgsql security definer set search_path = public as $$
declare r record; inv uuid; n int := 0; pos int; s jsonb;
begin
  if not crm_is_member() then raise exception 'Not allowed'; end if;
  perform crm_auto_approve();
  select data into s from crm_settings where id = 1;
  for r in
    select j.company_id, co.currency from crm_timesheets t join crm_placements p on p.id = t.placement_id
    join crm_jobs j on j.id = p.job_id join crm_companies co on co.id = j.company_id
    where t.status = 'approved' and t.client_invoice_id is null and j.company_id is not null
    group by j.company_id, co.currency
  loop
    insert into crm_invoices (number, kind, company_id, currency, due_date)
    values (coalesce(nullif(s->>'invoice_prefix', ''), 'BUH') || '-' || lpad(nextval('crm_invoice_seq')::text, 4, '0'), 'client', r.company_id, r.currency,
            current_date + coalesce((s->>'terms_days')::int, 7))
    returning id into inv;
    pos := 0;
    insert into crm_invoice_lines (invoice_id, placement_id, timesheet_id, description, hours, rate, amount, position)
    select inv, p.id, t.id,
      a.first_name || ' ' || a.last_name || ' – ' || j.title || ', week of ' || to_char(t.week_start, 'DD Mon YYYY'),
      round(m.mins / 60.0, 2), coalesce(p.client_rate, 0), round(round(m.mins / 60.0, 2) * coalesce(p.client_rate, 0), 2),
      row_number() over (order by a.first_name, t.week_start)
    from crm_timesheets t join crm_placements p on p.id = t.placement_id join crm_jobs j on j.id = p.job_id
    join crm_applicants a on a.id = p.applicant_id
    cross join lateral (select coalesce(sum(e.minutes), 0) mins from crm_time_entries e where e.timesheet_id = t.id) m
    where t.status = 'approved' and t.client_invoice_id is null and j.company_id = r.company_id;
    update crm_timesheets t set client_invoice_id = inv from crm_placements p, crm_jobs j
    where p.id = t.placement_id and j.id = p.job_id and t.status = 'approved' and t.client_invoice_id is null and j.company_id = r.company_id;
    update crm_invoices set total = (select coalesce(sum(amount), 0) from crm_invoice_lines where invoice_id = inv) where id = inv;
    insert into crm_activities (entity_type, entity_id, type, body) values ('company', r.company_id, 'system',
      'Invoice ' || (select number from crm_invoices where id = inv) || ' created');
    n := n + 1;
  end loop;
  return n;
end $$;
create or replace function public.crm_mark_invoice_paid(p_id uuid) returns int
language plpgsql security definer set search_path = public as $$
declare i crm_invoices; r record; inv uuid; n int := 0;
begin
  if not crm_is_member() then raise exception 'Not allowed'; end if;
  select * into i from crm_invoices where id = p_id;
  if i.id is null or i.status = 'void' then raise exception 'Invoice not found'; end if;
  update crm_invoices set status = 'paid', paid_at = coalesce(paid_at, now()) where id = i.id;
  if i.kind = 'client' then
    for r in
      select p.applicant_id, p.talent_currency from crm_invoice_lines l join crm_placements p on p.id = l.placement_id
      join crm_timesheets t on t.id = l.timesheet_id
      where l.invoice_id = i.id and t.talent_invoice_id is null group by p.applicant_id, p.talent_currency
    loop
      insert into crm_invoices (number, kind, applicant_id, currency, due_date, source_invoice_id)
      values ('TAL-' || lpad(nextval('crm_talent_invoice_seq')::text, 4, '0'), 'talent', r.applicant_id, r.talent_currency, current_date + 3, i.id)
      returning id into inv;
      insert into crm_invoice_lines (invoice_id, placement_id, timesheet_id, description, hours, rate, amount, position)
      select inv, p.id, t.id, j.title || coalesce(' for ' || co.name, '') || ', week of ' || to_char(t.week_start, 'DD Mon YYYY'),
        l.hours, coalesce(p.talent_rate, 0), round(l.hours * coalesce(p.talent_rate, 0), 2), l.position
      from crm_invoice_lines l join crm_timesheets t on t.id = l.timesheet_id join crm_placements p on p.id = l.placement_id
      join crm_jobs j on j.id = p.job_id left join crm_companies co on co.id = j.company_id
      where l.invoice_id = i.id and p.applicant_id = r.applicant_id and t.talent_invoice_id is null;
      update crm_timesheets t set talent_invoice_id = inv from crm_invoice_lines l, crm_placements p
      where l.invoice_id = i.id and t.id = l.timesheet_id and p.id = l.placement_id and p.applicant_id = r.applicant_id and t.talent_invoice_id is null;
      update crm_invoices set total = (select coalesce(sum(amount), 0) from crm_invoice_lines where invoice_id = inv) where id = inv;
      n := n + 1;
    end loop;
  end if;
  return n;
end $$;
create or replace function public.crm_void_invoice(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare i crm_invoices;
begin
  if not crm_is_member() then raise exception 'Not allowed'; end if;
  select * into i from crm_invoices where id = p_id;
  if i.status = 'paid' then raise exception 'Paid invoices can''t be voided'; end if;
  update crm_invoices set status = 'void' where id = p_id;
  update crm_timesheets set client_invoice_id = null where client_invoice_id = p_id;
  update crm_timesheets set talent_invoice_id = null where talent_invoice_id = p_id;
end $$;
do $$
declare f text;
begin
  foreach f in array array['portal_me()','portal_talent_apply(jsonb)','portal_talent_save(jsonb)','portal_talent_data()',
    'portal_doc_add(text,text,text)','portal_doc_delete(uuid)','portal_time_add(uuid,date,int,text)','portal_time_delete(uuid)',
    'portal_timesheet_submit(uuid)','portal_client_data()','portal_client_action(uuid,text,text)','portal_client_timesheet(uuid,text,text)',
    'portal_client_request_role(jsonb)','portal_invoice(uuid)','crm_create_client_invoices()','crm_mark_invoice_paid(uuid)','crm_void_invoice(uuid)',
    'crm_auto_approve()','crm_notify(text,uuid,text,text,uuid)','crm_settings_public()','crm_verified_email()','crm_portal_applicant()','crm_portal_contact()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
revoke execute on function public.crm_notify(text,uuid,text,text,uuid) from authenticated;
revoke execute on function public.crm_auto_approve() from authenticated;
select 'Portals installed' as result;
