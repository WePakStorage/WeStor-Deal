-- Stand-ins for what Supabase provides (auth schema, roles), so the migration can be tested on plain Postgres.
-- Run: psql -f supabase/tests/local-stub.sql -f supabase/migrations/0001_dreamr.sql -f supabase/tests/rls-smoke.sql
do $$ begin create role authenticated nologin; exception when others then null; end $$; do $$ begin create role anon nologin; exception when others then null; end $$; do $$ begin create role service_role nologin bypassrls; exception when others then null; end $$;
create schema auth; create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated, anon;
