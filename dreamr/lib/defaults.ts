import { browserTimeZone } from "./dates";
import { defaultWorkoutDays } from "./domain/workouts";
import type { NotificationPrefs, Prefs, Profile } from "./types";

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16));

export const nowIso = () => new Date().toISOString();

/** Every reminder starts OFF. Users opt in. */
export const defaultNotifications = (): NotificationPrefs => ({
  workout: { enabled: false, time: "17:30" },
  habit: { enabled: false, time: "19:00" },
  bedtime: { enabled: false, time: "21:30" },
  morning: { enabled: false, time: "07:30" },
  weekly: { enabled: false, time: "18:00", weekday: 0 },
  achievements: { enabled: true },
  quiet_start: "22:30",
  quiet_end: "07:00",
});

export function defaultPrefs(userId: string): Prefs {
  const tz = browserTimeZone();
  const imperial = /^America\/(?!Sao_Paulo|Argentina|Bogota|Lima|Santiago|Caracas|Mexico_City)/.test(tz);
  return {
    user_id: userId,
    units: imperial ? "imperial" : "metric",
    time_zone: tz,
    theme: "dark",
    workouts_per_week: 3,
    workout_days: defaultWorkoutDays(3),
    sleep_goal_minutes: 480,
    target_bedtime: "22:30",
    target_wake: "06:30",
    reminder_time: null,
    notifications: defaultNotifications(),
    share_defaults: { workouts: true, habits: true, score: true, sleep: false },
    updated_at: nowIso(),
  };
}

export function defaultProfile(userId: string, name = ""): Profile {
  return {
    id: userId,
    display_name: name,
    avatar_url: null,
    focus_goals: [],
    experience: null,
    crown_title: "Champion",
    onboarded_at: null,
    created_at: nowIso(),
  };
}
