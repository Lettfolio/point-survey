-- Talk it through (v70): ps_ai_take also accepts 'talk', which sends words and no images. Same allow-list, same 40 a day shared with the other reads.
-- Everything else is as 008 left it. To undo, run 008 again.
create or replace function public.ps_ai_take(p_mode text, p_images int) returns bigint
language plpgsql security definer set search_path = '' as $$
declare used int; refunds int; new_id bigint; cap constant int := 40; free_refunds constant int := 20;
begin
  if auth.uid() is null or not public.ps_is_allowed() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_mode not in ('plan', 'photo', 'brief', 'talk') then raise exception 'bad mode' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('ps_ai:' || auth.uid()::text)); -- one count-and-insert at a time per user
  select count(*) filter (where not refunded), count(*) filter (where refunded) into used, refunds
    from public.ps_ai_log where owner = auth.uid() and created_at > now() - interval '1 day';
  if used + greatest(0, refunds - free_refunds) >= cap then raise exception 'daily limit reached' using errcode = 'P0001'; end if;
  insert into public.ps_ai_log (owner, mode, images) values (auth.uid(), p_mode, case when p_mode in ('brief', 'talk') then 0 else greatest(1, least(p_images, 4)) end) returning id into new_id;
  return new_id;
end $$;
revoke all on function public.ps_ai_take(text, int) from public, anon;
grant execute on function public.ps_ai_take(text, int) to authenticated;
