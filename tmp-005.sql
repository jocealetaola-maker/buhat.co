-- buhat CRM: yes/no branches in workflows and sequences. Safe to run more than once.
alter table public.crm_workflow_runs add column if not exists cursor jsonb;
alter table public.crm_enrollments add column if not exists cursor jsonb;
alter table public.crm_sequence_steps add column if not exists parent_id uuid references public.crm_sequence_steps(id) on delete cascade;
alter table public.crm_sequence_steps add column if not exists arm text;
alter table public.crm_sequence_steps add column if not exists conditions jsonb not null default '[]'::jsonb;
alter table public.crm_sequence_steps drop constraint if exists crm_sequence_steps_arm_check;
alter table public.crm_sequence_steps add constraint crm_sequence_steps_arm_check check (arm is null or arm in ('yes','no'));
alter table public.crm_sequence_steps drop constraint if exists crm_sequence_steps_kind_check;
alter table public.crm_sequence_steps add constraint crm_sequence_steps_kind_check check (kind in ('email','task','linkedin','branch'));
select 'Branches installed' as result;
