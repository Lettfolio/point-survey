-- Checks ps_ai_take as 011_ai_talk.sql leaves it. Run by test/links-db.sh after links.sql, which makes the helpers and the accounts
select t.ok('an approved account can use every mode, talk included', (select bool_and(t.try('authenticated', :dan, format('select public.ps_ai_take(%L, 1)', m)) = '') from unnest(array['plan', 'photo', 'brief', 'talk']) m));
select t.ok('a mode that does not exist is refused', t.try('authenticated', :dan, 'select public.ps_ai_take(''other'', 0)') = '22023');
select t.ok('an account that is not approved is refused', t.try('authenticated', :stranger, 'select public.ps_ai_take(''talk'', 0)') = '42501');
select t.ok('and so is somebody not signed in', t.try('anon', '', 'select public.ps_ai_take(''talk'', 0)') = '42501');
select t.ok('talk is logged with no images', (select images from public.ps_ai_log where mode = 'talk') = 0);
insert into public.ps_ai_log (owner, mode, images) select :dan, 'plan', 1 from generate_series(1, 36);
select t.ok('it shares the 40 a day', t.try('authenticated', :dan, 'select public.ps_ai_take(''talk'', 0)') = 'P0001');
