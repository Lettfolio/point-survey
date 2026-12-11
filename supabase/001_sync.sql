-- Point Survey cloud sync schema. One generic table of records plus a private photo bucket.
-- Access: a row or photo is visible only to its owner, and only owners on the allow-list can use sync.

create table if not exists public.ps_allowed_users (
  email text primary key
);
alter table public.ps_allowed_users enable row level security; -- no policies: not readable by clients

create or replace function public.ps_is_allowed() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.ps_allowed_users a where lower(a.email) = lower(auth.jwt() ->> 'email'));
$$;
revoke all on function public.ps_is_allowed() from public;
grant execute on function public.ps_is_allowed() to authenticated;

create table if not exists public.ps_records (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  store text not null check (store in ('properties','rooms','photos','utilities','works','settings')),
  id text not null check (length(id) between 1 and 100),
  property_id text,
  data jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp(),
  primary key (owner, store, id)
);
create index if not exists ps_records_owner_updated on public.ps_records (owner, updated_at);

create or replace function public.ps_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := clock_timestamp(); return new; end $$;
drop trigger if exists ps_records_touch on public.ps_records;
create trigger ps_records_touch before insert or update on public.ps_records for each row execute function public.ps_touch();

alter table public.ps_records enable row level security;
create policy ps_select on public.ps_records for select to authenticated using (owner = (select auth.uid()) and (select public.ps_is_allowed()));
create policy ps_insert on public.ps_records for insert to authenticated with check (owner = (select auth.uid()) and (select public.ps_is_allowed()));
create policy ps_update on public.ps_records for update to authenticated using (owner = (select auth.uid()) and (select public.ps_is_allowed())) with check (owner = (select auth.uid()));
create policy ps_delete on public.ps_records for delete to authenticated using (owner = (select auth.uid()) and (select public.ps_is_allowed()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ps-photos', 'ps-photos', false, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy ps_photos_select on storage.objects for select to authenticated
  using (bucket_id = 'ps-photos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.ps_is_allowed()));
create policy ps_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'ps-photos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.ps_is_allowed()));
create policy ps_photos_update on storage.objects for update to authenticated
  using (bucket_id = 'ps-photos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.ps_is_allowed()));
create policy ps_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'ps-photos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.ps_is_allowed()));
