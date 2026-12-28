-- Signing links (v66): a tenant opens a private web page, reads the locked check-in inventory, comments and signs it there. What they send waits here until the
-- owner looks it through and saves it into the inventory.
--
-- Its own tables, not more rows in ps_links: a phone still on v65 tidies away any link in there that isn't for one of the house's builders.
-- As with 009_links.sql, people without a sign-in get three functions and nothing else. Each needs the link's token (32 random bytes) and reaches only that link's row.
-- What the tenant sees is a copy the app made when the owner tapped the button (pack, and small copies of the check-in photos), never the house's own records.
-- A link stops working when it is deleted, when it runs out, when its house is deleted, or when its owner comes off the allow-list.
--
-- What makes it a signature and not only a form:
--   it is signed once. After that nobody can change the row, its owner included: not what was shown, the photos, what was sent, or when. It can only be deleted
--   the time is this server's
--   it is taken only for the copy that was on the tenant's screen (pack_at): if the owner has sent a newer one since, the page has to be read again first
--
-- To undo (links stop working at once, and signatures not yet saved in the app are lost):
--   drop function public.ps_sign_open(text), public.ps_sign_photo(text, int), public.ps_sign_send(text, timestamptz, jsonb), public.ps_sign_live(text);
--   drop table public.ps_sign_photos, public.ps_signs; drop function public.ps_sign_keep();

create table public.ps_signs (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{43}$'),
  property_id text not null check (length(property_id) between 1 and 100),
  lock text not null check (length(lock) between 1 and 40), -- when the check-in was locked, which says which check-in it is
  signer text not null default '' check (length(signer) <= 100), -- the tenant it is for, as named on the tenancy
  pack jsonb not null check (jsonb_typeof(pack) = 'object' and octet_length(pack::text) <= 1000000), -- what the tenant sees
  pack_at timestamptz not null default clock_timestamp(), -- when that copy was made
  mark text not null default '' check (length(mark) <= 100), -- which version of the record that is, so the app can say when it has changed since
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  opened_at timestamptz, -- the first time it was opened
  reply jsonb,           -- the name, the signature and the comments, exactly as sent: the app checks them before it shows them
  signed_at timestamptz,
  unique (owner, property_id, lock, signer) -- one link for each tenant on a check-in
);
create table public.ps_sign_photos (
  link uuid not null references public.ps_signs (id) on delete cascade,
  n int not null check (n >= 0),
  jpg text not null check (length(jpg) <= 700000 and jpg ~ '^[A-Za-z0-9+/]+=*$'), -- base64, about 500 KB at most
  primary key (link, n)
);

-- once signed, nothing on the row moves; until then a new copy of the record gets a new time
create function public.ps_sign_keep() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.signed_at is not null then raise exception 'already signed' using errcode = '42501'; end if;
  if new.pack is distinct from old.pack then new.pack_at := clock_timestamp(); end if;
  return new;
end $$;
create trigger ps_signs_keep before update on public.ps_signs for each row execute function public.ps_sign_keep();

alter table public.ps_signs enable row level security;
alter table public.ps_sign_photos enable row level security;
revoke all on public.ps_signs, public.ps_sign_photos from public, anon, authenticated;
-- by column: the app can't write a signature, or the times, itself
grant select, delete on public.ps_signs, public.ps_sign_photos to authenticated;
grant insert (token, property_id, lock, signer, pack, mark, expires_at) on public.ps_signs to authenticated;
grant update (pack, mark, expires_at) on public.ps_signs to authenticated;
grant insert on public.ps_sign_photos to authenticated;

create policy ps_signs_select on public.ps_signs for select to authenticated using (owner = (select auth.uid()) and (select public.ps_is_allowed()));
create policy ps_signs_insert on public.ps_signs for insert to authenticated
  with check (owner = (select auth.uid()) and (select public.ps_is_allowed()) and expires_at < now() + interval '91 days');
create policy ps_signs_update on public.ps_signs for update to authenticated using (owner = (select auth.uid()) and (select public.ps_is_allowed()) and signed_at is null)
  with check (owner = (select auth.uid()) and expires_at < now() + interval '91 days');
create policy ps_signs_delete on public.ps_signs for delete to authenticated using (owner = (select auth.uid()) and (select public.ps_is_allowed()));
-- a photo belongs to whoever owns its link (the select inside is itself held to the owner's links by the policy above), and stays put once that is signed
create policy ps_sign_photos_select on public.ps_sign_photos for select to authenticated using (exists (select 1 from public.ps_signs l where l.id = link));
create policy ps_sign_photos_insert on public.ps_sign_photos for insert to authenticated with check (exists (select 1 from public.ps_signs l where l.id = link and l.signed_at is null));
create policy ps_sign_photos_delete on public.ps_sign_photos for delete to authenticated using (exists (select 1 from public.ps_signs l where l.id = link and l.signed_at is null));

-- The id of the link this token opens, if it still works. Only the three functions below may call it
create function public.ps_sign_live(p_token text) returns uuid
language sql stable security definer set search_path = '' as $$
  select l.id from public.ps_signs l
  where length(p_token) = 43 and l.token = p_token and l.expires_at > now()
    and exists (select 1 from auth.users u join public.ps_allowed_users a on lower(a.email) = lower(u.email) where u.id = l.owner and u.email_confirmed_at is not null)
    and not exists (select 1 from public.ps_records r where r.owner = l.owner and r.store = 'properties' and r.id = l.property_id and r.deleted);
$$;

-- What the tenant sees, or null when the link doesn't work (the page doesn't learn why). The signature and comments are never given back: a link can be passed on
create function public.ps_sign_open(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v uuid := public.ps_sign_live(p_token); out jsonb;
begin
  if v is null then return null; end if;
  update public.ps_signs set opened_at = now() where id = v and opened_at is null and signed_at is null;
  select jsonb_build_object('id', l.id, 'pack', l.pack, 'pack_at', l.pack_at, 'expires', l.expires_at, 'signed', l.signed_at) into out from public.ps_signs l where l.id = v;
  return out;
end $$;

create function public.ps_sign_photo(p_token text, p_n int) returns text
language sql stable security definer set search_path = '' as $$
  select p.jpg from public.ps_sign_photos p where p.link = public.ps_sign_live(p_token) and p.n = p_n;
$$;

-- Signs it, once. Gives { at } when it is signed; { why: 'signed', at } when it already was, { why: 'changed' } when p_seen isn't the copy there is now, and null when the
-- link doesn't work. The same send again (reply.key, made by the page) gives { at } too: the answer to the first may have been lost on the way
create function public.ps_sign_send(p_token text, p_seen timestamptz, p_reply jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v uuid := public.ps_sign_live(p_token); at timestamptz; r record;
begin
  if v is null then return null; end if;
  if p_reply is null or jsonb_typeof(p_reply) <> 'object' or octet_length(p_reply::text) > 200000 or length(btrim(coalesce(p_reply ->> 'name', ''))) not between 1 and 200
    or coalesce(p_reply ->> 'img', '') !~ '^data:image/png;base64,[A-Za-z0-9+/]+=*$' or length(coalesce(p_reply ->> 'key', '')) not between 16 and 100 then raise exception 'bad reply' using errcode = '22023'; end if;
  update public.ps_signs set reply = p_reply, signed_at = clock_timestamp() where id = v and signed_at is null and pack_at = p_seen returning signed_at into at;
  if at is not null then return jsonb_build_object('at', at); end if;
  select l.signed_at, l.reply ->> 'key' as key into r from public.ps_signs l where l.id = v;
  if r.signed_at is null then return jsonb_build_object('why', 'changed'); end if;
  if r.key = p_reply ->> 'key' then return jsonb_build_object('at', r.signed_at); end if;
  return jsonb_build_object('why', 'signed', 'at', r.signed_at);
end $$;

revoke all on function public.ps_sign_live(text), public.ps_sign_open(text), public.ps_sign_photo(text, int), public.ps_sign_send(text, timestamptz, jsonb), public.ps_sign_keep() from public, anon, authenticated;
grant execute on function public.ps_sign_open(text), public.ps_sign_photo(text, int), public.ps_sign_send(text, timestamptz, jsonb) to anon, authenticated;
