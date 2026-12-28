-- Checks supabase/010_signs.sql against a real Postgres: who can do what with a signing link, and that a signature can't be changed. Runs after links.sql, whose t.* helpers it uses
\set QUIET 1
\t on
\set dan '''00000000-0000-0000-0000-0000000000a1'''
\set other '''00000000-0000-0000-0000-0000000000b2'''
\set stranger '''00000000-0000-0000-0000-0000000000c3'''
create function t.sg(tok text, who text, days int default 30, extra text default '', val text default '') returns text language sql as $$ select format('insert into public.ps_signs (%s token, property_id, lock, signer, pack, expires_at) values (%s %L, ''s1'', ''L1'', %L, ''{"v":1,"address":"1 Test Street"}'', now() + interval ''%s days'')', extra, val, tok, who, days) $$;
create function t.send(tok text, seen text, k text default 'k', nm text default 'Sam', img text default 'data:image/png;base64,QUJD') returns text language sql as $$ select format('select public.ps_sign_send(%L, %L, %L)', tok, seen, jsonb_build_object('name', nm, 'img', img, 'key', repeat(k, 20))) $$;
create function t.seen() returns text language sql as $$ select pack_at::text from public.ps_signs where owner = '00000000-0000-0000-0000-0000000000a1' and signer = 'Sam' $$;

select t.ok('signing: an approved account can make a link', t.try('authenticated', :dan, t.sg(a, 'Sam')) = '') from t.k;
select t.ok('signing: and put a photo on it', t.try('authenticated', :dan, 'insert into public.ps_sign_photos select id, 0, ''QUJD'' from public.ps_signs') = '');
select t.ok('signing: another account can, for its own', t.try('authenticated', :other, t.sg(b, 'Sam')) = '') from t.k;
select t.ok('signing: an account that is not approved cannot', t.try('authenticated', :stranger, t.sg(c, 'Sam')) = '42501') from t.k;
select t.ok('signing: nobody can make one in another name, already signed, or with its own times', t.try('authenticated', :other, t.sg(c, 'Z', 30, 'owner,', quote_literal(:dan) || ',')) = '42501'
  and t.try('authenticated', :dan, t.sg(c, 'Z', 30, 'signed_at,', 'now(),')) = '42501' and t.try('authenticated', :dan, t.sg(c, 'Z', 30, 'reply,', '''{}'',')) = '42501' and t.try('authenticated', :dan, t.sg(c, 'Z', 30, 'pack_at,', 'now(),')) = '42501') from t.k;
select t.ok('signing: no link lasts longer than three months', t.try('authenticated', :dan, t.sg(c, 'Z', 120)) = '42501' and t.try('authenticated', :dan, 'update public.ps_signs set expires_at = now() + interval ''1 year''') = '42501') from t.k;
select t.ok('signing: one link for each tenant on a check-in', t.try('authenticated', :dan, t.sg(c, 'Sam')) = '23505') from t.k;
select t.ok('signing: each account sees only its own', t.val('authenticated', :dan, 'select count(*) from public.ps_signs') = '1' and t.val('authenticated', :other, 'select count(*) from public.ps_sign_photos') = '0' and t.val('authenticated', :stranger, 'select count(*) from public.ps_signs') = '0');
select t.ok('signing: nobody can put a photo on another account''s link', t.try('authenticated', :other, format('insert into public.ps_sign_photos values (%L, 1, ''QUJD'')', (select id from public.ps_signs where owner = :dan))) = '42501');
select t.ok('signing: with no sign-in, no table can be read or written: ' || x, t.try('anon', '', x) = '42501') from unnest(array['select * from public.ps_signs', 'select * from public.ps_sign_photos', 'update public.ps_signs set signed_at = now()', 'delete from public.ps_signs',
  'insert into public.ps_sign_photos values (gen_random_uuid(), 1, ''QUJD'')', 'select public.ps_sign_live(repeat(''A'', 43))']) x;
select t.ok('signing: its owner cannot write the signature or the time', t.try('authenticated', :dan, 'update public.ps_signs set signed_at = now()') = '42501' and t.try('authenticated', :dan, 'update public.ps_signs set reply = ''{}''') = '42501' and t.try('authenticated', :dan, 'update public.ps_signs set pack_at = now()') = '42501');

select t.ok('signing: a wrong, empty or missing token opens nothing', t.val('anon', '', 'select public.ps_sign_open(repeat(''Z'', 43))') is null and t.val('anon', '', 'select public.ps_sign_open(null)') is null and t.val('anon', '', 'select public.ps_sign_photo(repeat(''Z'', 43), 0)') is null and t.val('anon', '', t.send(repeat('Z', 43), t.seen())) is null);
select t.ok('signing: a builder''s link does not open here, nor this one there', t.val('anon', '', 'select public.ps_link_open(repeat(''A'', 43))') is null);
select t.ok('signing: the token opens its own link, with these five things and no more', t.val('anon', '', 'select string_agg(k, '','' order by k) from jsonb_object_keys(public.ps_sign_open(repeat(''A'', 43))) k') = 'expires,id,pack,pack_at,signed');
select t.ok('signing: its owner can see it was opened', (select opened_at is not null from public.ps_signs where owner = :dan));
select t.ok('signing: its photo comes, and another link''s token does not reach it', t.val('anon', '', 'select public.ps_sign_photo(repeat(''A'', 43), 0)') = 'QUJD' and t.val('anon', '', 'select public.ps_sign_photo(repeat(''B'', 43), 0)') is null);
select t.ok('signing: no name, no signature, or something else in its place is refused', t.try('anon', '', t.send(a, t.seen(), 'k', ' ')) = '22023' and t.try('anon', '', t.send(a, t.seen(), 'k', 'Sam', '')) = '22023' and t.try('anon', '', t.send(a, t.seen(), 'k', 'Sam', 'data:image/svg+xml;base64,QUJD')) = '22023'
  and t.try('anon', '', 'select public.ps_sign_send(repeat(''A'', 43), now(), ''[]'')') = '22023' and t.try('anon', '', 'select public.ps_sign_send(repeat(''A'', 43), now(), null)') = '22023' and t.try('anon', '', t.send(a, t.seen(), 'k', 'Sam', 'data:image/png;base64,' || repeat('A', 200001))) = '22023' and (select signed_at is null from public.ps_signs where owner = :dan)) from t.k;

create table t.old as select t.seen() s;
select t.ok('signing: its owner can send a newer copy before it is signed', t.try('authenticated', :dan, 'update public.ps_signs set pack = ''{"v":1,"address":"2 Test Street"}'', mark = ''m2''') = '' and t.seen() <> s) from t.old;
select t.ok('signing: a signature for the older copy is not taken', t.val('anon', '', t.send(a, s)) = '{"why": "changed"}' and (select signed_at is null from public.ps_signs where owner = :dan)) from t.k, t.old;
select t.ok('signing: nor one that does not say which copy', t.val('anon', '', format('select public.ps_sign_send(%L, null, ''{"name":"Sam","img":"data:image/png;base64,QUJD","key":"kkkkkkkkkkkkkkkkkkkk"}'')', a)) = '{"why": "changed"}') from t.k;
select t.ok('signing: for the copy there is now, it is', t.val('anon', '', t.send(a, t.seen()))::jsonb ? 'at' and t.val('anon', '', 'select public.ps_sign_open(repeat(''A'', 43)) ->> ''signed''') is not null) from t.k;
create table t.was as select * from public.ps_signs where owner = :dan;
select t.ok('signing: that link only', (select signed_at is null and reply is null from public.ps_signs where owner = :other));
select t.ok('signing: the same send again is not an error, and somebody else''s is told it is signed', not t.val('anon', '', t.send(a, t.seen()))::jsonb ? 'why' and t.val('anon', '', t.send(a, t.seen(), 'x', 'Eve'))::jsonb ->> 'why' = 'signed') from t.k;
select t.ok('signing: the signature is never given back by the link', t.val('anon', '', 'select public.ps_sign_open(repeat(''A'', 43))::text') !~ 'QUJD|Sam');
select t.ok('signing: once signed, its owner cannot change what was shown', t.val('authenticated', :dan, 'with u as (update public.ps_signs set pack = ''{"v":2}'' returning 1) select count(*) from u') = '0');
select t.ok('signing: nor put a photo on it or take one off', t.try('authenticated', :dan, 'insert into public.ps_sign_photos select id, 7, ''QUJD'' from public.ps_signs') = '42501' and t.val('authenticated', :dan, 'with d as (delete from public.ps_sign_photos returning 1) select count(*) from d') = '0');
select t.ok('signing: not even past the access rules', t.try('postgres', '', 'update public.ps_signs set signed_at = now() where token = repeat(''A'', 43)') = '42501');
select t.ok('signing: so it is as it was signed', (select w = s from t.was w, public.ps_signs s where s.owner = :dan));

create function t.sshut() returns boolean language sql as $$ select t.val('anon', '', 'select public.ps_sign_open(repeat(''B'', 43))') is null and t.val('anon', '', 'select public.ps_sign_photo(repeat(''B'', 43), 0)') is null and t.val('anon', '', t.send(repeat('B', 43), now()::text)) is null $$;
insert into public.ps_records (owner, store, id, data, deleted) values (:other, 'properties', 's1', '{}', false);
select t.ok('signing: it works while its house is there', not t.sshut());
update public.ps_records set deleted = true where id = 's1'; select t.ok('signing: the house is deleted: shut', t.sshut()); update public.ps_records set deleted = false where id = 's1';
update public.ps_signs set expires_at = now() - interval '1 second' where owner = :other; select t.ok('signing: it has run out: shut', t.sshut()); update public.ps_signs set expires_at = now() + interval '9 days' where owner = :other;
delete from public.ps_allowed_users where email = 'other@x.test'; select t.ok('signing: its owner is no longer approved: shut', t.sshut()); insert into public.ps_allowed_users values ('other@x.test');
select t.ok('signing: another account cannot turn it off', t.try('authenticated', :dan, 'delete from public.ps_signs where token = repeat(''B'', 43)') = '' and not t.sshut());
select t.ok('signing: its owner can, signed or not', t.try('authenticated', :dan, 'delete from public.ps_signs') = '');
select t.ok('signing: and its photos go too, and nobody else''s link', (select count(*) = 1 from public.ps_signs) and (select count(*) = 0 from public.ps_sign_photos));
select t.ok('signing: the only new things open to people with no sign-in are the three functions', (select string_agg(proname, ',' order by proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where nspname = 'public' and proname like 'ps\_sign%' and has_function_privilege('anon', p.oid, 'execute')) = 'ps_sign_open,ps_sign_photo,ps_sign_send');
