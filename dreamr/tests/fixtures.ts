import { defaultPrefs } from "@/lib/defaults";
import { buildIndex } from "@/lib/domain/score";
import { emptySnapshot, type Habit, type HabitCompletion, type SleepLog, type Snapshot, type WorkoutSession } from "@/lib/types";

export const U = "u1";
// 2026-03-02 is a Monday.
export const prefs = () => ({ ...defaultPrefs(U), time_zone: "UTC", workout_days: [1, 3, 5], sleep_goal_minutes: 480 });

export const habit = (p: Partial<Habit> = {}): Habit => ({
  id: "h1", user_id: U, name: "Read", category: "Mind", icon: "book", color: "#8B5CF6", frequency: "daily", days_of_week: [], times_per_week: 3,
  goal_type: "binary", target: 1, unit: "", preferred_time: "anytime", reminder_time: null, start_date: "2026-03-01", archived_at: null, sort_order: 0, created_at: "2026-03-01T00:00:00Z", ...p,
});

export const done = (habit_id: string, date: string, value = 1): HabitCompletion => ({ id: `${habit_id}-${date}`, user_id: U, habit_id, date, value, note: null, created_at: `${date}T12:00:00Z` });

export const sleep = (date: string, bed: string, wake: string, p: Partial<SleepLog> = {}): SleepLog => ({
  id: `s-${date}`, user_id: U, date, bedtime: bed, wake_time: wake, asleep_minutes: null, awake_minutes: 0, quality: null, interruptions: 0, nap_minutes: 0, morning_energy: null, notes: null, created_at: wake, ...p,
});

export const workout = (date: string, p: Partial<WorkoutSession> = {}): WorkoutSession => ({
  id: `w-${date}`, user_id: U, name: "Push", category: "strength", template_id: null, status: "completed", date, started_at: `${date}T17:00:00Z`, ended_at: `${date}T18:00:00Z`,
  duration_minutes: null, distance_m: null, rpe: null, notes: null, created_at: `${date}T17:00:00Z`, ...p,
});

export function ix(today: string, patch: Partial<Snapshot> = {}) {
  const snap = { ...emptySnapshot(), ...patch };
  return buildIndex(snap, prefs(), today);
}
