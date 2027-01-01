-- Problem reports (1 Jan 2027). Anyone using the app, signed in or not, can report a problem with a
-- question or the app: the report carries the question, their answers and what the checker made of
-- them, and pages that crash send their error by themselves. Reports are checked and answered; the
-- person who sent one sees its status and the reply.
--
-- Nobody can read reports except admins (and the secret key). Sending goes through report_problem()
-- only, which limits how many a device (and everyone together) can send in a day. The sender's device
-- keeps a random token for each report and reads back just the status and reply with report_replies().
create table public.problem_reports (
  id bigint generated always as identity primary key,
  token uuid not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  user_id uuid references auth.users (id) on delete set null,
  device text not null check (device ~ '^[A-Za-z0-9_-]{8,64}$'),
  kind text not null check (kind in ('marking', 'question', 'display', 'crash', 'other')),
  message text not null default '' check (char_length(message) <= 2000),
  place text not null default '' check (char_length(place) <= 300),
  question text check (char_length(question) <= 160),
  context jsonb not null default '{}'::jsonb check (jsonb_typeof(context) = 'object' and pg_column_size(context) <= 32768),
  app text not null default '' check (char_length(app) <= 60),
  status text not null default 'new' check (status in ('new', 'checking', 'fixed', 'not-a-fault', 'need-more')),
  reply text not null default '' check (char_length(reply) <= 1000)
);
create index problem_reports_by_device on public.problem_reports (device, created_at);
create index problem_reports_by_status on public.problem_reports (status, created_at);

alter table public.problem_reports enable row level security;
revoke all on public.problem_reports from anon, authenticated;
-- admins read them all and answer them (the status and the reply only: the report itself can't be changed)
grant select, update (status, reply) on public.problem_reports to authenticated;
create policy "admins read reports" on public.problem_reports for select to authenticated using (public.is_admin());
create policy "admins answer reports" on public.problem_reports for update to authenticated using (public.is_admin()) with check (public.is_admin());

create function public.touch_problem_report() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger touch_problem_report before update on public.problem_reports
  for each row execute function public.touch_problem_report();

-- send a report: true once it's stored (sending the same token again, a retry, stores nothing more)
create function public.report_problem(p_token uuid, p_device text, p_kind text, p_message text, p_place text, p_question text, p_context jsonb, p_app text)
  returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.problem_reports where token = p_token) then
    return true;
  end if;
  if (select count(*) from public.problem_reports where device = p_device and created_at > now() - interval '1 day') >= 20
    or (select count(*) from public.problem_reports where created_at > now() - interval '1 day') >= 300 then
    raise exception 'too many problem reports today' using errcode = 'P0001';
  end if;
  insert into public.problem_reports (token, user_id, device, kind, message, place, question, context, app)
  values (p_token, auth.uid(), p_device, p_kind, coalesce(p_message, ''), coalesce(p_place, ''), nullif(p_question, ''), coalesce(p_context, '{}'::jsonb), coalesce(p_app, ''))
  on conflict (token) do nothing;
  return true;
end $$;
revoke execute on function public.report_problem(uuid, text, text, text, text, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.report_problem(uuid, text, text, text, text, text, jsonb, text) to anon, authenticated;

-- the status and reply of your own reports, by the tokens your device kept (up to 100 at a time)
create function public.report_replies(p_tokens uuid[])
  returns table (token uuid, status text, reply text, updated_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select r.token, r.status, r.reply, r.updated_at
  from public.problem_reports r
  where r.token = any (p_tokens[1:100])
$$;
revoke execute on function public.report_replies(uuid[]) from public, anon, authenticated;
grant execute on function public.report_replies(uuid[]) to anon, authenticated;
