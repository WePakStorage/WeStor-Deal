-- Smoke test for row-level security, plan limits and account deletion. Expected errors are marked.
grant usage on schema public to authenticated;
grant all on all tables in schema public to authenticated;
\set ON_ERROR_STOP 0
insert into auth.users values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into profiles (id, display_name) values ('11111111-1111-1111-1111-111111111111', 'A');
insert into profiles (id, display_name) values ('22222222-2222-2222-2222-222222222222', 'spoof'); -- expect RLS error
insert into habits (user_id, name, start_date) select '11111111-1111-1111-1111-111111111111', 'h'||g, '2026-01-01' from generate_series(1,8) g;
insert into habits (user_id, name, start_date) values ('11111111-1111-1111-1111-111111111111', 'ninth', '2026-01-01'); -- expect plan_limit
insert into challenge_participation (user_id, challenge_key, start_date, days, rules) values ('11111111-1111-1111-1111-111111111111', 'dreamr_90', '2026-01-01', 90, '{}'); -- expect plan_limit
insert into challenge_participation (user_id, challenge_key, start_date, days, rules) values ('11111111-1111-1111-1111-111111111111', 'reset_7', '2026-01-01', 7, '{}');
insert into subscriptions (user_id, plan, status) values ('11111111-1111-1111-1111-111111111111', 'pro', 'active'); -- expect denied
insert into sleep_logs (user_id, date, bedtime, wake_time) values ('11111111-1111-1111-1111-111111111111', '2026-01-02', '2026-01-01T23:00Z', '2026-01-02T07:00Z');
select count(*) as my_habits from habits;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select count(*) as other_sees_habits from habits;
select count(*) as other_sees_challenges_catalog from challenges;
reset role;
insert into subscriptions (user_id, plan, status) values ('11111111-1111-1111-1111-111111111111', 'pro', 'active');
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into habits (user_id, name, start_date) values ('11111111-1111-1111-1111-111111111111', 'ninth-pro', '2026-01-01');
select count(*) as habits_after_pro from habits;
reset role;
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select (select count(*) from habits) h, (select count(*) from sleep_logs) s, (select count(*) from subscriptions) sub;
