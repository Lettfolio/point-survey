-- Builder links (v65): a builder opens a private web page, prices the job there, and the prices wait here until the owner looks through them.
--
-- What it opens to people without a sign-in: three functions, and nothing else. Each one needs the link's token (32 random bytes, so it can't be
-- guessed), and reaches only that link's own row. Nobody without a sign-in can read or write a table, list links, or reach ps_records or a photo in ps-photos.
-- What a builder sees is a copy the app made when the owner tapped the button (pack, and small copies of the photos), never the house's own records.
-- A link stops working when it is deleted, when it runs out, when its house is deleted, or when its owner comes off the allow-list.
--
-- The token is kept as it is, not hashed: the owner's other phone can then copy the link again, and all it unlocks is in the same row.
--
-- To undo (links stop working at once, and prices not yet used are lost):
--   drop function public.ps_link_open(text), public.ps_link_photo(text, int), public.ps_link_send(text, jsonb), public.ps_link_live(text);
--   drop table public.ps_link_photos, public.ps_links;

create table public.ps_links (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{43}$'),
  property_id text not null check (length(property_id) between 1 and 100),
  builder_id text not null check (length(builder_id) between 1 and 100),
  pack jsonb not null check (jsonb_typeof(pack) = 'object' and octet_length(pack::text) <= 500000), -- what the builder sees
  mark text not null default '' check (length(mark) <= 100), -- which version of the works that is, so the app can say when they have changed since
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  opened_at timestamptz,  -- the first time it was opened
  reply jsonb,            -- the prices last sent, exactly as sent: the app checks them before it shows them
  replied_at timestamptz,
  replies int not null default 0,
  unique (owner, property_id, builder_id) -- one link at a time for each builder on a house
);
create table public.ps_link_photos (
  link uuid not null references public.ps_links (id) on delete cascade,
  n int not null check (n between 0 and 9999),
  jpg text not null check (length(jpg) <= 700000 and jpg ~ '^[A-Za-z0-9+/]+=*$'), -- base64, about 500 KB at most
  primary key (link, n)
);

alter table public.ps_links enable row level security;
alter table public.ps_link_photos enable row level security;
revoke all on public.ps_links, public.ps_link_photos from public, anon, authenticated;
grant select, insert, update, delete on public.ps_links, public.ps_link_photos to authenticated;

create policy ps_links_select on public.ps_links for select to authenticated using (owner = (select auth.uid()) and (select public.ps_is_allowed()));
create policy ps_links_insert on public.ps_links for insert to authenticated
  with check (owner = (select auth.uid()) and (select public.ps_is_allowed()) and expires_at < now() + interval '91 days');
create policy ps_links_update on public.ps_links for update to authenticated using (owner = (select auth.uid()) and (select public.ps_is_allowed()))
  with check (owner = (select auth.uid()) and expires_at < now() + interval '91 days');
create policy ps_links_delete on public.ps_links for delete to authenticated using (owner = (select auth.uid()) and (select public.ps_is_allowed()));
-- a photo belongs to whoever owns its link (the select inside is itself held to the owner's links by the policy above)
create policy ps_link_photos_all on public.ps_link_photos for all to authenticated
  using (exists (select 1 from public.ps_links l where l.id = link)) with check (exists (select 1 from public.ps_links l where l.id = link));

-- The id of the link this token opens, if it still works. Only the three functions below may call it
create function public.ps_link_live(p_token text) returns uuid
language sql stable security definer set search_path = '' as $$
  select l.id from public.ps_links l
  where length(p_token) = 43 and l.token = p_token and l.expires_at > now()
    and exists (select 1 from auth.users u join public.ps_allowed_users a on lower(a.email) = lower(u.email) where u.id = l.owner and u.email_confirmed_at is not null)
    and not exists (select 1 from public.ps_records r where r.owner = l.owner and r.store = 'properties' and r.id = l.property_id and r.deleted);
$$;

-- What the builder sees, or null when the link doesn't work (the page doesn't learn why). Prices already sent are never given back: a link can be passed on
create function public.ps_link_open(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v uuid := public.ps_link_live(p_token); out jsonb;
begin
  if v is null then return null; end if;
  update public.ps_links set opened_at = now() where id = v and opened_at is null;
  select jsonb_build_object('id', l.id, 'pack', l.pack, 'expires', l.expires_at, 'sent', l.replied_at) into out from public.ps_links l where l.id = v;
  return out;
end $$;

create function public.ps_link_photo(p_token text, p_n int) returns text
language sql stable security definer set search_path = '' as $$
  select p.jpg from public.ps_link_photos p where p.link = public.ps_link_live(p_token) and p.n = p_n;
$$;

-- The builder's prices. A later send replaces the one before. Returns when they were saved, or null when the link doesn't work
create function public.ps_link_send(p_token text, p_reply jsonb) returns timestamptz
language plpgsql volatile security definer set search_path = '' as $$
declare v uuid := public.ps_link_live(p_token); at timestamptz;
begin
  if v is null then return null; end if;
  if p_reply is null or jsonb_typeof(p_reply) <> 'object' or octet_length(p_reply::text) > 200000 then raise exception 'bad reply' using errcode = '22023'; end if;
  update public.ps_links set reply = p_reply, replied_at = clock_timestamp(), replies = replies + 1 where id = v and replies < 100 returning replied_at into at;
  if at is null then raise exception 'sent too many times' using errcode = 'P0001'; end if;
  return at;
end $$;

revoke all on function public.ps_link_live(text), public.ps_link_open(text), public.ps_link_photo(text, int), public.ps_link_send(text, jsonb) from public, anon, authenticated;
grant execute on function public.ps_link_open(text), public.ps_link_photo(text, int), public.ps_link_send(text, jsonb) to anon, authenticated;
