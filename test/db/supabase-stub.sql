-- the parts of Supabase the migrations lean on
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; create role authenticator login noinherit; grant anon, authenticated, service_role to authenticator;
create schema auth; create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role; grant execute on all functions in schema auth to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create schema storage; create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text); create function storage.foldername(n text) returns text[] language sql as $$ select string_to_array(n,'/') $$; alter table storage.objects enable row level security;
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1','dan@x.test',now()),('00000000-0000-0000-0000-0000000000b2','other@x.test',now()),('00000000-0000-0000-0000-0000000000c3','stranger@x.test',now());
