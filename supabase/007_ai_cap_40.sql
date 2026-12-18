-- Lower the daily AI reading cap from 100 to 40 (CTO review, Daniel approved 18 Dec 2026). Free refunds stay at 20 a day;
-- the ps-ai function no longer refunds answers cut off at max_tokens.
create or replace function public.ps_ai_take(p_mode text, p_images int) returns bigint
language plpgsql security definer set search_path = '' as $$
declare used int; refunds int; new_id bigint; cap constant int := 40; free_refunds constant int := 20;
begin
  if auth.uid() is null or not public.ps_is_allowed() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_mode not in ('plan', 'photo') then raise exception 'bad mode' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('ps_ai:' || auth.uid()::text)); -- one count-and-insert at a time per user
  select count(*) filter (where not refunded), count(*) filter (where refunded) into used, refunds
    from public.ps_ai_log where owner = auth.uid() and created_at > now() - interval '1 day';
  if used + greatest(0, refunds - free_refunds) >= cap then raise exception 'daily limit reached' using errcode = 'P0001'; end if;
  insert into public.ps_ai_log (owner, mode, images) values (auth.uid(), p_mode, greatest(1, least(p_images, 4))) returning id into new_id;
  return new_id;
end $$;
revoke all on function public.ps_ai_take(text, int) from public, anon;
grant execute on function public.ps_ai_take(text, int) to authenticated;
