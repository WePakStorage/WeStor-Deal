import { addDays, lastNDays, weekday, WEEKDAY_SHORT } from "../dates";
import type { Snapshot } from "../types";
import { completionFor, fraction, isScheduled } from "./habits";
import { scoreDay, type Index } from "./score";
import { sleepMinutes } from "./sleep";
import { sessionMinutes } from "./workouts";

/**
 * A compact, factual summary of the user's last 14 days for Dreamr Coach.
 * Only numbers and names the user logged; no journal text is ever included.
 */
export function coachFacts(snap: Snapshot, ix: Index, name: string) {
  const days = lastNDays(ix.today, 14);
  return {
    name: name || null,
    today: ix.today,
    today_weekday: WEEKDAY_SHORT[weekday(ix.today)],
    goals: {
      focus: snap.profile?.focus_goals ?? [],
      experience: snap.profile?.experience ?? null,
      workouts_per_week: ix.prefs.workouts_per_week,
      planned_workout_days: ix.prefs.workout_days.map((d) => WEEKDAY_SHORT[d]),
      sleep_goal_minutes: ix.prefs.sleep_goal_minutes,
      target_bedtime: ix.prefs.target_bedtime,
    },
    habits: snap.habits.filter((h) => !h.archived_at).map((h) => ({ name: h.name, frequency: h.frequency, target: h.goal_type === "binary" ? null : `${h.target} ${h.unit}` })),
    days: days.map((d) => {
      const s = scoreDay(ix, d);
      const sleep = ix.sleepByDay.get(d);
      const sessions = ix.sessionsByDay.get(d) ?? [];
      const sch = snap.habits.filter((h) => isScheduled(h, d, snap.habit_schedules));
      const morning = snap.daily_checkins.find((c) => c.date === d && c.kind === "morning");
      return {
        date: d,
        weekday: WEEKDAY_SHORT[weekday(d)],
        planned_workout: ix.prefs.workout_days.includes(weekday(d)),
        workouts: sessions.map((w) => ({ name: w.name, category: w.category, minutes: sessionMinutes(w), effort_1_10: w.rpe })),
        sleep_minutes: sleep ? sleepMinutes(sleep) : null,
        sleep_quality_1_5: sleep?.quality ?? null,
        habits_scheduled: sch.length,
        habits_completed: sch.filter((h) => fraction(h, completionFor(h.id, d, snap.habit_completions)) >= 1).length,
        energy_1_5: morning?.energy ?? null,
        mood_1_5: morning?.mood ?? null,
        dream_score: s.score,
        dream_score_provisional: s.provisional,
      };
    }),
    workouts_last_week: days.filter((d) => d > addDays(ix.today, -7)).reduce((a, d) => a + (ix.sessionsByDay.get(d)?.length ?? 0), 0),
  };
}

export type CoachFacts = ReturnType<typeof coachFacts>;
