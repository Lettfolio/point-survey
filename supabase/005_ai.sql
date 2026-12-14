-- AI reading of floor plans and photos (edge function ps-ai).
-- ps_ai_take() checks the caller is on the allow-list, applies a daily cap and logs the call.
-- The log has RLS on and no policies, so clients can't read or write it directly.
create table if not exists public.ps_ai_log (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mode text not null,
  images int not null default 1,
  created_at timestamptz not null default now()
);
create index if not exists ps_ai_log_owner_created on public.ps_ai_log (owner, created_at);
alter table public.ps_ai_log enable row level security;

-- Returns the id of the log row, so the edge function can give back exactly this read if the AI call fails.
drop function if exists public.ps_ai_take(text, int);
create function public.ps_ai_take(p_mode text, p_images int) returns bigint
language plpgsql security definer set search_path = '' as $$
declare used int; new_id bigint; cap constant int := 100;
begin
  if auth.uid() is null or not public.ps_is_allowed() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_mode not in ('plan', 'photo') then raise exception 'bad mode' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('ps_ai:' || auth.uid()::text)); -- one count-and-insert at a time per user
  select count(*) into used from public.ps_ai_log where owner = auth.uid() and created_at > now() - interval '1 day';
  if used >= cap then raise exception 'daily limit reached' using errcode = 'P0001'; end if;
  insert into public.ps_ai_log (owner, mode, images) values (auth.uid(), p_mode, greatest(1, least(p_images, 4))) returning id into new_id;
  return new_id;
end $$;
revoke all on function public.ps_ai_take(text, int) from public, anon;
grant execute on function public.ps_ai_take(text, int) to authenticated;
