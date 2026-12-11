-- Allow-list matches the signed-in user's id against confirmed accounts only (not the JWT email claim).
create or replace function public.ps_is_allowed() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join public.ps_allowed_users a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;
revoke all on function public.ps_is_allowed() from public, anon;
grant execute on function public.ps_is_allowed() to authenticated;
