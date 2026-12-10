-- Dreamr schema. Every user-owned table carries user_id, is protected by row-level security
-- (a user can only see and change their own rows) and is removed when the auth user is deleted.
-- Column names match lib/types.ts exactly.

create extension if not exists pgcrypto;

-- ───────────────────────── profile & preferences ─────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 200000),
  focus_goals text[] not null default '{}' check (cardinality(focus_goals) <= 12),
  experience text check (experience in ('new', 'returning', 'regular', 'advanced', 'athlete')),
  crown_title text not null default 'Champion' check (crown_title in ('King', 'Queen', 'Champion')),
  onboarded_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  units text not null default 'metric' check (units in ('metric', 'imperial')),
  time_zone text not null default 'UTC' check (char_length(time_zone) between 1 and 64),
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  workouts_per_week smallint not null default 3 check (workouts_per_week between 0 and 7),
  workout_days smallint[] not null default '{1,3,5}' check (workout_days <@ '{0,1,2,3,4,5,6}'::smallint[]),
  sleep_goal_minutes smallint not null default 480 check (sleep_goal_minutes between 180 and 840),
  target_bedtime text check (target_bedtime ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  target_wake text check (target_wake ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  reminder_time text check (reminder_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  notifications jsonb not null default '{}'::jsonb,
  share_defaults jsonb not null default '{"workouts": true, "habits": true, "score": true, "sleep": false}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Users write goals onto their own rows; this table is for longer-lived goals.
create table public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  metric text not null check (metric in ('workouts', 'habit', 'sleep_nights', 'distance_km', 'checkins', 'manual')),
  habit_id uuid,
  target numeric not null check (target > 0 and target <= 1000000),
  unit text not null default '' check (char_length(unit) <= 30),
  start_date date not null,
  target_date date,
  milestones numeric[] not null default '{}',
  manual_progress numeric not null default 0 check (manual_progress >= 0),
  completed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  check (target_date is null or target_date >= start_date)
);

-- ───────────────────────── training ─────────────────────────

-- Global library rows have user_id null. The app also ships its library in code (ids "lib:<slug>"),
-- so workout rows store exercise_id as text rather than a foreign key.
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  primary_muscle text not null check (primary_muscle in ('chest', 'back', 'shoulders', 'arms', 'legs', 'glutes', 'core', 'full_body')),
  secondary_muscles text[] not null default '{}',
  equipment text not null default '' check (char_length(equipment) <= 60),
  instructions text not null default '' check (char_length(instructions) <= 2000),
  difficulty text not null default 'beginner' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  tracking text not null check (tracking in ('weight_reps', 'reps', 'duration', 'distance')),
  media_url text
);

create table public.workout_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  category text not null,
  exercises jsonb not null default '[]'::jsonb check (jsonb_typeof(exercises) = 'array' and jsonb_array_length(exercises) <= 40),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  category text not null check (category in ('strength', 'bodyweight', 'running', 'walking', 'cycling', 'swimming', 'mobility', 'yoga', 'sports', 'conditioning', 'custom')),
  template_id uuid references public.workout_templates (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'completed')),
  date date not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_minutes integer check (duration_minutes between 0 and 1440),
  distance_m numeric check (distance_m >= 0 and distance_m <= 1000000),
  rpe smallint check (rpe between 1 and 10),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at)
);

create table public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  exercise_id text not null check (char_length(exercise_id) <= 80),
  name text not null check (char_length(name) between 1 and 80),
  tracking text not null check (tracking in ('weight_reps', 'reps', 'duration', 'distance')),
  primary_muscle text,
  position integer not null default 0,
  rest_sec integer not null default 90 check (rest_sec between 0 and 1800),
  notes text check (char_length(notes) <= 1000)
);

create table public.exercise_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  workout_exercise_id uuid not null references public.workout_exercises (id) on delete cascade,
  position integer not null default 0,
  reps integer check (reps between 0 and 10000),
  weight_kg numeric check (weight_kg >= 0 and weight_kg <= 2000),
  duration_sec integer check (duration_sec between 0 and 86400),
  distance_m numeric check (distance_m >= 0 and distance_m <= 1000000),
  completed boolean not null default false
);

create table public.personal_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id text not null,
  exercise_name text not null,
  kind text not null check (kind in ('weight', 'e1rm', 'reps', 'duration', 'distance')),
  value numeric not null check (value >= 0),
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  date date not null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── sleep ─────────────────────────

create table public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  bedtime timestamptz not null,
  wake_time timestamptz not null,
  asleep_minutes integer check (asleep_minutes between 0 and 1200),
  awake_minutes integer not null default 0 check (awake_minutes between 0 and 1200),
  quality smallint check (quality between 1 and 5),
  interruptions smallint not null default 0 check (interruptions between 0 and 50),
  nap_minutes integer not null default 0 check (nap_minutes between 0 and 600),
  morning_energy smallint check (morning_energy between 1 and 5),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  unique (user_id, date),
  check (wake_time > bedtime and wake_time - bedtime <= interval '20 hours')
);

create table public.bedtime_routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 20),
  start_time text check (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  created_at timestamptz not null default now()
);

create table public.bedtime_routine_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  completed text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

-- ───────────────────────── habits ─────────────────────────

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  category text not null default 'other',
  icon text not null default 'sparkles',
  color text not null default 'purple',
  frequency text not null default 'daily' check (frequency in ('daily', 'weekly', 'custom')),
  days_of_week smallint[] not null default '{}' check (days_of_week <@ '{0,1,2,3,4,5,6}'::smallint[]),
  times_per_week smallint not null default 3 check (times_per_week between 1 and 7),
  goal_type text not null default 'binary' check (goal_type in ('binary', 'count', 'duration')),
  target numeric not null default 1 check (target > 0 and target <= 100000),
  unit text not null default '' check (char_length(unit) <= 30),
  preferred_time text not null default 'anytime' check (preferred_time in ('morning', 'afternoon', 'evening', 'anytime')),
  reminder_time text check (reminder_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  start_date date not null,
  archived_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.user_goals add constraint user_goals_habit_fk foreign key (habit_id) references public.habits (id) on delete set null;

-- A pause for one habit, or (habit_id null, kind 'rest') a rest day for everything.
create table public.habit_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id uuid references public.habits (id) on delete cascade,
  kind text not null check (kind in ('pause', 'rest')),
  start_date date not null,
  end_date date,
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  check (kind = 'rest' or habit_id is not null)
);

create table public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  date date not null,
  value numeric not null default 1 check (value >= 0 and value <= 100000),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (habit_id, date)
);

-- ───────────────────────── check-ins & score ─────────────────────────

create table public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  kind text not null check (kind in ('morning', 'evening')),
  sleep_rating smallint check (sleep_rating between 1 and 5),
  energy smallint check (energy between 1 and 5),
  mood smallint check (mood between 1 and 5),
  motivation smallint check (motivation between 1 and 5),
  focus text check (char_length(focus) <= 200),
  body_weight_kg numeric check (body_weight_kg > 0 and body_weight_kg < 500),
  went_well text check (char_length(went_well) <= 2000),
  improve text check (char_length(improve) <= 2000),
  grateful text check (char_length(grateful) <= 2000),
  created_at timestamptz not null default now(),
  unique (user_id, date, kind)
);

create table public.dream_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  score smallint check (score between 0 and 100),
  provisional boolean not null default false,
  components jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

-- ───────────────────────── challenges & achievements ─────────────────────────

-- Catalogs: readable by everyone signed in, written only by migrations.
create table public.challenges (
  key text primary key,
  name text not null,
  days smallint not null,
  grace_days smallint not null,
  pro boolean not null default false,
  description text not null
);

insert into public.challenges (key, name, days, grace_days, pro, description) values
  ('reset_7', '7-Day Reset', 7, 1, false, 'One week to rebuild the basics: log your sleep and complete your habits.'),
  ('momentum_21', '21-Day Momentum', 21, 3, false, 'Three weeks of planned workouts and daily habits.'),
  ('discipline_30', '30-Day Discipline', 30, 4, true, 'A month of workouts, habits and your sleep goal.'),
  ('transformation_60', '60-Day Transformation', 60, 8, true, 'Two months of steady training, recovery and habits, with a daily check-in.'),
  ('dreamr_90', '90-Day Dreamr', 90, 12, true, 'The full commitment. Ninety days of showing up for yourself.');

create table public.challenge_participation (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge_key text not null references public.challenges (key),
  start_date date not null,
  days smallint not null check (days between 1 and 365),
  rules jsonb not null,
  grace_days smallint not null default 0 check (grace_days between 0 and 60),
  status text not null default 'active' check (status in ('active', 'completed', 'ended')),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index challenge_one_active on public.challenge_participation (user_id, challenge_key) where status = 'active';

create table public.achievements (
  key text primary key,
  name text not null,
  description text not null
);

insert into public.achievements (key, name, description) values
  ('first_step', 'First Step', 'Log your first workout, sleep, habit or check-in.'),
  ('early_bird', 'Early Bird', 'Complete 7 morning check-ins.'),
  ('seven_days', 'Seven Days Strong', 'Show up 7 days in a row. Rest days count.'),
  ('consistency_crown', 'Consistency Crown', 'Show up 30 days in a row. Rest days count.'),
  ('personal_best', 'Personal Best', 'Beat one of your own records.'),
  ('recovery_master', 'Recovery Master', 'Meet your sleep goal 7 nights in a row.'),
  ('welcome_back', 'Welcome Back', 'Return after a week away. Coming back is what counts.'),
  ('hundred_workouts', '100 Workouts', 'Complete 100 workouts.'),
  ('one_year', 'One Year Strong', 'Keep showing up a full year after your first log.'),
  ('dream_builder', 'Dream Builder', 'Complete a goal or a challenge.');

create table public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_key text not null references public.achievements (key),
  unlocked_at timestamptz not null default now(),
  unique (user_id, achievement_key)
);

-- ───────────────────────── notifications, billing, devices ─────────────────────────

-- Delivery log for scheduled reminders (used once a push or email sender is configured).
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  scheduled_for timestamptz not null,
  sent_at timestamptz,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Written only by the server (service role) from verified Stripe webhooks.
create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status text not null default 'none',
  plan text not null default 'free' check (plan in ('free', 'pro')),
  interval text check (interval in ('month', 'year')),
  price_id text,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Reserved for wearable integrations. No integration writes here yet.
create table public.device_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null,
  status text not null default 'disconnected',
  connected_at timestamptz,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, provider)
);

-- ───────────────────────── indexes ─────────────────────────

create index on public.user_goals (user_id);
create index on public.exercises (user_id);
create index on public.workout_templates (user_id);
create index on public.workout_sessions (user_id, date);
create index on public.workout_exercises (user_id);
create index on public.workout_exercises (session_id);
create index on public.exercise_sets (user_id);
create index on public.exercise_sets (workout_exercise_id);
create index on public.exercise_sets (session_id);
create index on public.personal_records (user_id, exercise_id);
create index on public.personal_records (session_id);
create index on public.bedtime_routines (user_id);
create index on public.habits (user_id);
create index on public.habit_schedules (user_id);
create index on public.habit_schedules (habit_id);
create index on public.habit_completions (user_id, date);
create index on public.challenge_participation (user_id);
create index on public.notifications (user_id, scheduled_for);
create index on public.user_goals (habit_id);
create index on public.workout_sessions (template_id);

-- ───────────────────────── row-level security ─────────────────────────

do $$
declare t text;
begin
  foreach t in array array[
    'user_goals', 'workout_templates', 'workout_sessions', 'workout_exercises', 'exercise_sets',
    'personal_records', 'sleep_logs', 'bedtime_routines', 'bedtime_routine_logs', 'habits',
    'habit_schedules', 'habit_completions', 'daily_checkins', 'dream_scores',
    'challenge_participation', 'user_achievements', 'notifications'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy "own profile" on public.profiles for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter table public.user_preferences enable row level security;
create policy "own preferences" on public.user_preferences for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Custom exercises are private; global library rows (user_id null) are readable by everyone signed in.
alter table public.exercises enable row level security;
create policy "read library and own" on public.exercises for select to authenticated using (user_id is null or user_id = (select auth.uid()));
create policy "insert own" on public.exercises for insert to authenticated with check (user_id = (select auth.uid()));
create policy "update own" on public.exercises for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "delete own" on public.exercises for delete to authenticated using (user_id = (select auth.uid()));

alter table public.challenges enable row level security;
create policy "read catalog" on public.challenges for select to authenticated using (true);
alter table public.achievements enable row level security;
create policy "read catalog" on public.achievements for select to authenticated using (true);

-- Users can read their own billing and device state but never write it.
alter table public.subscriptions enable row level security;
create policy "read own" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));
alter table public.device_connections enable row level security;
create policy "read own" on public.device_connections for select to authenticated using (user_id = (select auth.uid()));

-- ───────────────────────── helpers ─────────────────────────

create or replace function public.dreamr_is_pro(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = uid and s.plan = 'pro' and s.status in ('active', 'trialing', 'past_due')
  );
$$;

-- ───────────────────────── plan limits (enforced server-side) ─────────────────────────

create or replace function public.dreamr_habit_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.archived_at is null
     and (tg_op = 'INSERT' or old.archived_at is not null)
     and not public.dreamr_is_pro(new.user_id)
     and (select count(*) from public.habits h where h.user_id = new.user_id and h.archived_at is null and h.id <> new.id) >= 8 then
    raise exception 'plan_limit: The free plan tracks up to 8 habits. Archive one or upgrade to Pro.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger habits_limit before insert or update of archived_at on public.habits for each row execute function public.dreamr_habit_limit();

create or replace function public.dreamr_template_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.dreamr_is_pro(new.user_id)
     and (select count(*) from public.workout_templates t where t.user_id = new.user_id) >= 3 then
    raise exception 'plan_limit: The free plan saves up to 3 routines. Delete one or upgrade to Pro.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger templates_limit before insert on public.workout_templates for each row execute function public.dreamr_template_limit();

create or replace function public.dreamr_challenge_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select pro from public.challenges c where c.key = new.challenge_key) and not public.dreamr_is_pro(new.user_id) then
    raise exception 'plan_limit: This challenge is part of Dreamr Pro.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger challenge_limit before insert on public.challenge_participation for each row execute function public.dreamr_challenge_limit();

revoke execute on function public.dreamr_is_pro(uuid) from public, anon;
