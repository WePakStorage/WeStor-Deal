/**
 * Row types. Field names match the Postgres columns in supabase/migrations, so the same
 * objects move between the local (browser) store and Supabase without mapping.
 * Dates are local calendar days ("YYYY-MM-DD") in the user's time zone; instants are ISO strings.
 */

export type DayKey = string;

export type Experience = "new" | "returning" | "regular" | "advanced" | "athlete";
export type Units = "metric" | "imperial";
export type Theme = "dark" | "light";

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  focus_goals: string[];
  experience: Experience | null;
  crown_title: "King" | "Queen" | "Champion";
  onboarded_at: string | null;
  created_at: string;
}

export interface NotificationPrefs {
  workout: { enabled: boolean; time: string };
  habit: { enabled: boolean; time: string };
  bedtime: { enabled: boolean; time: string };
  morning: { enabled: boolean; time: string };
  weekly: { enabled: boolean; time: string; weekday: number };
  achievements: { enabled: boolean };
  quiet_start: string;
  quiet_end: string;
}

export interface Prefs {
  user_id: string;
  units: Units;
  time_zone: string;
  theme: Theme;
  workouts_per_week: number;
  /** 0 = Sunday … 6 = Saturday. Days not listed are planned rest days. */
  workout_days: number[];
  sleep_goal_minutes: number;
  target_bedtime: string | null;
  target_wake: string | null;
  reminder_time: string | null;
  notifications: NotificationPrefs;
  share_defaults: { workouts: boolean; habits: boolean; score: boolean; sleep: boolean };
  updated_at: string;
}

export type HabitFrequency = "daily" | "weekly" | "custom";
export type HabitGoalType = "binary" | "count" | "duration";
export type DayPart = "morning" | "afternoon" | "evening" | "anytime";

export interface Habit {
  id: string;
  user_id: string;
  name: string;
  category: string;
  icon: string;
  color: string;
  frequency: HabitFrequency;
  /** For "custom": which weekdays. */
  days_of_week: number[];
  /** For "weekly": completions wanted per week. */
  times_per_week: number;
  goal_type: HabitGoalType;
  target: number;
  unit: string;
  preferred_time: DayPart;
  reminder_time: string | null;
  start_date: DayKey;
  archived_at: string | null;
  sort_order: number;
  created_at: string;
}

/** A pause (one habit) or a rest day (habit_id null = every habit, and no workout expected). */
export interface HabitSchedule {
  id: string;
  user_id: string;
  habit_id: string | null;
  kind: "pause" | "rest";
  start_date: DayKey;
  /** Inclusive. null = open-ended pause. */
  end_date: DayKey | null;
  created_at: string;
}

export interface HabitCompletion {
  id: string;
  user_id: string;
  habit_id: string;
  date: DayKey;
  value: number;
  note: string | null;
  created_at: string;
}

export interface SleepLog {
  id: string;
  user_id: string;
  /** The morning you woke up. */
  date: DayKey;
  bedtime: string;
  wake_time: string;
  /** The user's own estimate; when null, time in bed minus time awake is used. */
  asleep_minutes: number | null;
  awake_minutes: number;
  quality: number | null;
  interruptions: number;
  nap_minutes: number;
  morning_energy: number | null;
  notes: string | null;
  created_at: string;
}

export interface RoutineItem {
  id: string;
  label: string;
}

export interface BedtimeRoutine {
  id: string;
  user_id: string;
  items: RoutineItem[];
  start_time: string | null;
  created_at: string;
}

export interface BedtimeRoutineLog {
  id: string;
  user_id: string;
  date: DayKey;
  completed: string[];
  created_at: string;
}

export type WorkoutCategory =
  | "strength"
  | "bodyweight"
  | "running"
  | "walking"
  | "cycling"
  | "swimming"
  | "mobility"
  | "yoga"
  | "sports"
  | "conditioning"
  | "custom";

export type Tracking = "weight_reps" | "reps" | "duration" | "distance";
export type Muscle = "chest" | "back" | "shoulders" | "arms" | "legs" | "glutes" | "core" | "full_body";
export type Difficulty = "beginner" | "intermediate" | "advanced";

export interface Exercise {
  id: string;
  user_id: string | null;
  name: string;
  primary_muscle: Muscle;
  secondary_muscles: Muscle[];
  equipment: string;
  instructions: string;
  difficulty: Difficulty;
  tracking: Tracking;
  media_url: string | null;
}

export interface TemplateExercise {
  exercise_id: string;
  name: string;
  tracking: Tracking;
  sets: number;
  reps: number | null;
  weight_kg: number | null;
  duration_sec: number | null;
  distance_m: number | null;
  rest_sec: number;
}

export interface WorkoutTemplate {
  id: string;
  user_id: string;
  name: string;
  category: WorkoutCategory;
  exercises: TemplateExercise[];
  notes: string | null;
  created_at: string;
}

export interface WorkoutSession {
  id: string;
  user_id: string;
  name: string;
  category: WorkoutCategory;
  template_id: string | null;
  status: "active" | "completed";
  date: DayKey;
  started_at: string;
  ended_at: string | null;
  /** Manual duration for activities logged after the fact. */
  duration_minutes: number | null;
  distance_m: number | null;
  rpe: number | null;
  notes: string | null;
  created_at: string;
}

export interface WorkoutExercise {
  id: string;
  user_id: string;
  session_id: string;
  exercise_id: string;
  name: string;
  tracking: Tracking;
  primary_muscle: Muscle | null;
  position: number;
  rest_sec: number;
  notes: string | null;
}

export interface ExerciseSet {
  id: string;
  user_id: string;
  session_id: string;
  workout_exercise_id: string;
  position: number;
  reps: number | null;
  weight_kg: number | null;
  duration_sec: number | null;
  distance_m: number | null;
  completed: boolean;
}

export interface PersonalRecord {
  id: string;
  user_id: string;
  exercise_id: string;
  exercise_name: string;
  kind: "weight" | "e1rm" | "reps" | "duration" | "distance";
  value: number;
  session_id: string;
  date: DayKey;
  created_at: string;
}

export interface DailyCheckin {
  id: string;
  user_id: string;
  date: DayKey;
  kind: "morning" | "evening";
  sleep_rating: number | null;
  energy: number | null;
  mood: number | null;
  motivation: number | null;
  focus: string | null;
  /** Optional, morning only. */
  body_weight_kg: number | null;
  went_well: string | null;
  improve: string | null;
  grateful: string | null;
  created_at: string;
}

export type GoalMetric = "workouts" | "habit" | "sleep_nights" | "distance_km" | "checkins" | "manual";

export interface UserGoal {
  id: string;
  user_id: string;
  name: string;
  metric: GoalMetric;
  habit_id: string | null;
  target: number;
  unit: string;
  start_date: DayKey;
  target_date: DayKey | null;
  milestones: number[];
  manual_progress: number;
  completed_at: string | null;
  archived_at: string | null;
  created_at: string;
}

export interface ChallengeRules {
  workouts: boolean;
  sleep: boolean;
  habits: boolean;
  checkin: boolean;
}

export interface ChallengeParticipation {
  id: string;
  user_id: string;
  challenge_key: string;
  start_date: DayKey;
  days: number;
  rules: ChallengeRules;
  /** Recovery days allowed across the challenge without breaking it. */
  grace_days: number;
  status: "active" | "completed" | "ended";
  ended_at: string | null;
  created_at: string;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_key: string;
  unlocked_at: string;
}

export interface DreamScoreRow {
  id: string;
  user_id: string;
  date: DayKey;
  score: number | null;
  provisional: boolean;
  components: Record<string, { points: number; max: number; status: string }>;
  updated_at: string;
}

export interface Subscription {
  user_id: string;
  status: string;
  plan: "free" | "pro";
  interval: "month" | "year" | null;
  current_period_end: string | null;
}

export interface Snapshot {
  profile: Profile | null;
  prefs: Prefs | null;
  habits: Habit[];
  habit_schedules: HabitSchedule[];
  habit_completions: HabitCompletion[];
  sleep_logs: SleepLog[];
  bedtime_routines: BedtimeRoutine[];
  bedtime_routine_logs: BedtimeRoutineLog[];
  exercises: Exercise[];
  workout_templates: WorkoutTemplate[];
  workout_sessions: WorkoutSession[];
  workout_exercises: WorkoutExercise[];
  exercise_sets: ExerciseSet[];
  personal_records: PersonalRecord[];
  daily_checkins: DailyCheckin[];
  user_goals: UserGoal[];
  challenge_participation: ChallengeParticipation[];
  user_achievements: UserAchievement[];
  dream_scores: DreamScoreRow[];
  subscription: Subscription | null;
}

/** Tables that hold many rows per user and are edited through the generic store API. */
export type ListTable = Exclude<keyof Snapshot, "profile" | "prefs" | "subscription">;

export type RowOf<T extends ListTable> = Snapshot[T][number];

export const emptySnapshot = (): Snapshot => ({
  profile: null,
  prefs: null,
  habits: [],
  habit_schedules: [],
  habit_completions: [],
  sleep_logs: [],
  bedtime_routines: [],
  bedtime_routine_logs: [],
  exercises: [],
  workout_templates: [],
  workout_sessions: [],
  workout_exercises: [],
  exercise_sets: [],
  personal_records: [],
  daily_checkins: [],
  user_goals: [],
  challenge_participation: [],
  user_achievements: [],
  dream_scores: [],
  subscription: null,
});
