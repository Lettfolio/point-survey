-- Checks supabase/009_links.sql against a real Postgres: who can do what with a builder link. Run by test/links-db.sh
\set ON_ERROR_STOP 1
\set QUIET 1
\t on
insert into public.ps_allowed_users values ('dan@x.test'), ('other@x.test');
create schema t; grant usage on schema t to anon, authenticated;
create function t.ok(n text, c boolean) returns text language sql as $$ select case when c then 'PASS  ' else 'FAIL  ' end || n $$;
-- runs a statement as somebody, and gives the error code it ended with ('' when it went through)
create function t.try(who text, uid text, q text) returns text language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when uid = '' then '' else json_build_object('sub', uid)::text end, true); execute format('set local role %I', who);
  begin execute q; exception when others then reset role; return sqlstate; end; reset role; return '';
end $$;
-- the same, giving the one value the query returns
create function t.val(who text, uid text, q text) returns text language plpgsql as $$
declare v text; begin perform set_config('request.jwt.claims', case when uid = '' then '' else json_build_object('sub', uid)::text end, true); execute format('set local role %I', who); execute q into v; reset role; return v; end $$;
\set dan '''00000000-0000-0000-0000-0000000000a1'''
\set other '''00000000-0000-0000-0000-0000000000b2'''
\set stranger '''00000000-0000-0000-0000-0000000000c3'''
create table t.k as select repeat('A', 43) a, repeat('B', 43) b, repeat('C', 43) c; grant select on t.k to anon, authenticated;
create function t.mk(tok text, b text, days int default 30, o text default null) returns text language sql as $$ select format('insert into public.ps_links (%s token, property_id, builder_id, pack, expires_at) values (%s %L, ''p1'', %L, ''{"v":1,"address":"1 Test Street"}'', now() + interval ''%s days'')', case when o is null then '' else 'owner,' end, case when o is null then '' else quote_literal(o) || ',' end, tok, b, days) $$;

select t.ok('an approved account can make a link', t.try('authenticated', :dan, t.mk(a, 'b1')) = '') from t.k;
select t.ok('and put a photo on it', t.try('authenticated', :dan, 'insert into public.ps_link_photos select id, 0, ''QUJD'' from public.ps_links') = '');
select t.ok('another account can too, for its own', t.try('authenticated', :other, t.mk(b, 'b1')) = '') from t.k;
select t.ok('an account that is not approved cannot', t.try('authenticated', :stranger, t.mk(c, 'b1')) = '42501') from t.k;
select t.ok('nobody can make one in another name', t.try('authenticated', :other, t.mk(c, 'b9', 30, :dan)) = '42501') from t.k;
select t.ok('no link lasts longer than three months', t.try('authenticated', :dan, t.mk(c, 'b9', 120)) = '42501' and t.try('authenticated', :dan, 'update public.ps_links set expires_at = now() + interval ''1 year''') = '42501') from t.k;
select t.ok('one link at a time for a builder on a house', t.try('authenticated', :dan, t.mk(c, 'b1')) = '23505') from t.k;
select t.ok('a short or odd token is refused', t.try('authenticated', :dan, t.mk('abc', 'b9')) = '23514');
select t.ok('each account sees only its own links and photos', t.val('authenticated', :dan, 'select count(*) from public.ps_links') = '1' and t.val('authenticated', :other, 'select count(*) from public.ps_link_photos') = '0' and t.val('authenticated', :stranger, 'select count(*) from public.ps_links') = '0');
select t.ok('nobody can put a photo on another account''s link', t.try('authenticated', :other, format('insert into public.ps_link_photos values (%L, 1, ''QUJD'')', (select id from public.ps_links where owner = :dan))) = '42501');
select t.ok('a photo that is not base64 is refused', t.try('authenticated', :dan, 'insert into public.ps_link_photos select id, 2, ''<script>'' from public.ps_links') = '23514');

select t.ok('with no sign-in, no table can be read or written: ' || x, t.try('anon', '', x) = '42501') from unnest(array['select * from public.ps_links', 'select * from public.ps_link_photos', 'update public.ps_links set reply = ''{}''', 'delete from public.ps_links',
  'insert into public.ps_link_photos values (gen_random_uuid(), 1, ''QUJD'')', 'select public.ps_link_live(repeat(''A'', 43))']) x;
insert into public.ps_records (owner, store, id, data) values (:dan, 'properties', 'p0', '{}');
select t.ok('nor any record of a house, or the approved list', t.val('anon', '', 'select count(*) from public.ps_records') = '0' and t.val('anon', '', 'select count(*) from public.ps_allowed_users') = '0');
select t.ok('nor can a signed-in account call the inner function', t.try('authenticated', :dan, 'select public.ps_link_live(repeat(''A'', 43))') = '42501');

select t.ok('a wrong, empty or missing token opens nothing', t.val('anon', '', 'select public.ps_link_open(repeat(''Z'', 43))') is null and t.val('anon', '', 'select public.ps_link_open('''')') is null and t.val('anon', '', 'select public.ps_link_open(null)') is null
  and t.val('anon', '', 'select public.ps_link_photo(repeat(''Z'', 43), 0)') is null and t.val('anon', '', 'select public.ps_link_send(repeat(''Z'', 43), ''{}'')') is null and t.val('anon', '', 'select public.ps_link_open(''%'')') is null);
select t.ok('not opened yet', (select opened_at is null from public.ps_links where owner = :dan));
select t.ok('the token opens its own link', t.val('anon', '', 'select public.ps_link_open(repeat(''A'', 43)) -> ''pack'' ->> ''address''') = '1 Test Street');
select t.ok('with these four things and no more', t.val('anon', '', 'select string_agg(k, '','' order by k) from jsonb_object_keys(public.ps_link_open(repeat(''A'', 43))) k') = 'expires,id,pack,sent');
select t.ok('its owner can see it was opened', (select opened_at is not null from public.ps_links where owner = :dan));
select t.ok('its photo comes, and another link''s token does not reach it', t.val('anon', '', 'select public.ps_link_photo(repeat(''A'', 43), 0)') = 'QUJD' and t.val('anon', '', 'select public.ps_link_photo(repeat(''B'', 43), 0)') is null);
select t.ok('prices can be sent', t.val('anon', '', 'select public.ps_link_send(repeat(''A'', 43), ''{"lines":[{"id":"w1","p":100}]}'')') is not null);
select t.ok('they reach that link only', (select reply is not null and replies = 1 from public.ps_links where owner = :dan) and (select reply is null and replies = 0 from public.ps_links where owner = :other));
select t.ok('what was sent is never given back by the link', t.val('anon', '', 'select public.ps_link_open(repeat(''A'', 43))::text') !~ 'w1');
select t.ok('sending changes nothing else on the link', (select pack ->> 'address' = '1 Test Street' and token = repeat('A', 43) and builder_id = 'b1' from public.ps_links where owner = :dan));
select t.ok('a list, a null or far too much is refused', t.try('anon', '', 'select public.ps_link_send(repeat(''A'', 43), ''[]'')') = '22023' and t.try('anon', '', 'select public.ps_link_send(repeat(''A'', 43), null)') = '22023'
  and t.try('anon', '', 'select public.ps_link_send(repeat(''A'', 43), jsonb_build_object(''x'', repeat(''y'', 200001)))') = '22023');
select t.ok('prices can be sent again', t.val('anon', '', 'select public.ps_link_send(repeat(''A'', 43), ''{"lines":[]}'')') is not null);
select t.ok('and replace the first', (select replies = 2 and reply = '{"lines":[]}' from public.ps_links where owner = :dan));
update public.ps_links set replies = 100 where owner = :dan;
select t.ok('after 100 sends it takes no more', t.try('anon', '', 'select public.ps_link_send(repeat(''A'', 43), ''{}'')') = 'P0001');
update public.ps_links set replies = 2 where owner = :dan;

create function t.shut() returns boolean language sql as $$ select t.val('anon', '', 'select public.ps_link_open(repeat(''A'', 43))') is null and t.val('anon', '', 'select public.ps_link_photo(repeat(''A'', 43), 0)') is null and t.val('anon', '', 'select public.ps_link_send(repeat(''A'', 43), ''{}'')') is null $$;
insert into public.ps_records (owner, store, id, data, deleted) values (:dan, 'properties', 'p1', '{}', false);
select t.ok('it works while its house is there', not t.shut());
update public.ps_records set deleted = true where id = 'p1'; select t.ok('the house is deleted: shut', t.shut()); update public.ps_records set deleted = false where id = 'p1';
update public.ps_links set expires_at = now() - interval '1 second' where owner = :dan; select t.ok('it has run out: shut', t.shut()); update public.ps_links set expires_at = now() + interval '9 days' where owner = :dan;
delete from public.ps_allowed_users where email = 'dan@x.test'; select t.ok('its owner is no longer approved: shut', t.shut()); insert into public.ps_allowed_users values ('dan@x.test');
select t.ok('open again once put right', not t.shut());
select t.ok('another account cannot turn it off', t.try('authenticated', :other, 'delete from public.ps_links where token = repeat(''A'', 43)') = '' and not t.shut());
select t.ok('its owner can', t.try('authenticated', :dan, 'delete from public.ps_links') = '');
select t.ok('which shuts it, and its photos go with it', t.shut() and (select count(*) = 0 from public.ps_link_photos));
select t.ok('the only new things open to people with no sign-in are the three functions', (select string_agg(proname, ',' order by proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where nspname = 'public' and proname like 'ps\_link%' and has_function_privilege('anon', p.oid, 'execute')) = 'ps_link_open,ps_link_photo,ps_link_send');
