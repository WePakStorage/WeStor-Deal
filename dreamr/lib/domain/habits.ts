import { addDays, daysBetween, startOfWeek, weekday } from "../dates";
import type { DayKey, Habit, HabitCompletion, HabitSchedule } from "../types";

/** Whether a day falls inside a pause or rest entry that applies to this habit. */
export function isOff(habitId: string, day: DayKey, schedules: HabitSchedule[]): boolean {
  return schedules.some(
    (s) => (s.habit_id === null ? s.kind === "rest" : s.habit_id === habitId) && s.start_date <= day && (s.end_date === null || day <= s.end_date),
  );
}

export const isRestDay = (day: DayKey, schedules: HabitSchedule[]) =>
  schedules.some((s) => s.habit_id === null && s.kind === "rest" && s.start_date <= day && (s.end_date === null || day <= s.end_date));

export function isPaused(habit: Habit, day: DayKey, schedules: HabitSchedule[]): boolean {
  return schedules.some((s) => s.habit_id === habit.id && s.kind === "pause" && s.start_date <= day && (s.end_date === null || day <= s.end_date));
}

/** Whether the habit exists (started, not yet archived) on that day. */
export function isLive(habit: Habit, day: DayKey): boolean {
  if (day < habit.start_date) return false;
  if (habit.archived_at && day > habit.archived_at.slice(0, 10)) return false;
  return true;
}

/**
 * Scheduled on a specific day (daily or custom weekdays), not paused, not a rest day.
 * Weekly habits ("3× a week") have no fixed day, so they are never "scheduled" for a single day:
 * they are tracked against their weekly target instead.
 */
export function isScheduled(habit: Habit, day: DayKey, schedules: HabitSchedule[]): boolean {
  if (!isLive(habit, day) || isOff(habit.id, day, schedules)) return false;
  if (habit.frequency === "daily") return true;
  if (habit.frequency === "custom") return habit.days_of_week.includes(weekday(day));
  return false;
}

/** Whether to show the habit on the Today list for a day (weekly ones show until the week's target is met, and on days they were done). */
export function isVisibleOn(habit: Habit, day: DayKey, schedules: HabitSchedule[], completions: HabitCompletion[]): boolean {
  if (habit.frequency !== "weekly") return isScheduled(habit, day, schedules);
  if (!isLive(habit, day) || isOff(habit.id, day, schedules)) return false;
  const done = completions.some((c) => c.habit_id === habit.id && c.date === day);
  return done || weeklyCount(habit, day, completions) < habit.times_per_week;
}

/** 0–1 progress toward the habit's target from one completion row. */
export function fraction(habit: Habit, c: HabitCompletion | undefined): number {
  if (!c) return 0;
  if (habit.goal_type === "binary") return c.value > 0 ? 1 : 0;
  if (habit.target <= 0) return c.value > 0 ? 1 : 0;
  return Math.max(0, Math.min(1, c.value / habit.target));
}

export const isComplete = (habit: Habit, c: HabitCompletion | undefined) => fraction(habit, c) >= 1;

export function completionFor(habitId: string, day: DayKey, completions: HabitCompletion[]) {
  return completions.find((c) => c.habit_id === habitId && c.date === day);
}

/** Full completions in the Monday-based week containing day. */
export function weeklyCount(habit: Habit, day: DayKey, completions: HabitCompletion[]): number {
  const start = startOfWeek(day);
  const end = addDays(start, 6);
  return completions.filter((c) => c.habit_id === habit.id && c.date >= start && c.date <= end && isComplete(habit, c)).length;
}

export interface HabitStreaks {
  current: number;
  longest: number;
}

/**
 * Streaks count scheduled days completed in a row. Unscheduled, paused and rest days are skipped:
 * they neither break nor extend a streak. Today doesn't break the streak until it's over.
 * Weekly habits count weeks where the target was met.
 */
export function streaks(habit: Habit, today: DayKey, schedules: HabitSchedule[], completions: HabitCompletion[]): HabitStreaks {
  const mine = completions.filter((c) => c.habit_id === habit.id);
  const byDay = new Map(mine.map((c) => [c.date, c]));
  const firstDay = habit.start_date;
  if (today < firstDay) return { current: 0, longest: 0 };

  if (habit.frequency === "weekly") {
    let current = 0;
    let longest = 0;
    let run = 0;
    let week = startOfWeek(firstDay);
    const thisWeek = startOfWeek(today);
    const results: boolean[] = [];
    while (week <= thisWeek) {
      results.push(weeklyCount(habit, week, mine) >= habit.times_per_week);
      week = addDays(week, 7);
    }
    results.forEach((ok) => {
      run = ok ? run + 1 : 0;
      longest = Math.max(longest, run);
    });
    // Current: trailing run, ignoring an unfinished current week.
    for (let i = results.length - 1; i >= 0; i--) {
      if (results[i]) current++;
      else if (i === results.length - 1) continue;
      else break;
    }
    return { current, longest };
  }

  let run = 0;
  let longest = 0;
  const n = daysBetween(firstDay, today);
  const states: ("done" | "miss" | "skip")[] = [];
  for (let i = 0; i <= n; i++) {
    const d = addDays(firstDay, i);
    if (!isScheduled(habit, d, schedules)) {
      states.push("skip");
      continue;
    }
    const ok = isComplete(habit, byDay.get(d));
    states.push(ok ? "done" : d === today ? "skip" : "miss");
  }
  for (const s of states) {
    if (s === "done") run++;
    else if (s === "miss") run = 0;
    longest = Math.max(longest, run);
  }
  let current = 0;
  for (let i = states.length - 1; i >= 0; i--) {
    const s = states[i];
    if (s === "done") current++;
    else if (s === "miss") break;
  }
  return { current, longest };
}

/** Share of scheduled days completed between two dates (inclusive). null when nothing was scheduled. */
export function completionRate(habit: Habit, from: DayKey, to: DayKey, schedules: HabitSchedule[], completions: HabitCompletion[]): number | null {
  let scheduled = 0;
  let done = 0;
  const n = daysBetween(from, to);
  for (let i = 0; i <= n; i++) {
    const d = addDays(from, i);
    if (!isScheduled(habit, d, schedules)) continue;
    scheduled++;
    done += fraction(habit, completionFor(habit.id, d, completions));
  }
  return scheduled ? done / scheduled : null;
}

export const HABIT_CATEGORIES = ["Health", "Fitness", "Mind", "Learning", "Relationships", "Productivity", "Faith", "Sleep", "Other"];

export const HABIT_COLORS = ["#8B5CF6", "#C8FF40", "#60A5FA", "#F472B6", "#FBBF24", "#34D399", "#F87171", "#A78BFA"];

export const HABIT_ICONS = ["droplet", "book", "dumbbell", "sparkles", "pen", "stretch", "sun", "phone", "smartphone-off", "brain", "alarm", "moon", "heart", "leaf", "music", "check"] as const;

export interface HabitSuggestion {
  name: string;
  category: string;
  icon: string;
  goal_type: Habit["goal_type"];
  target: number;
  unit: string;
  preferred_time: Habit["preferred_time"];
}

export const HABIT_SUGGESTIONS: HabitSuggestion[] = [
  { name: "Drink water", category: "Health", icon: "droplet", goal_type: "count", target: 8, unit: "glasses", preferred_time: "anytime" },
  { name: "Read 10 pages", category: "Learning", icon: "book", goal_type: "count", target: 10, unit: "pages", preferred_time: "evening" },
  { name: "Exercise", category: "Fitness", icon: "dumbbell", goal_type: "binary", target: 1, unit: "", preferred_time: "anytime" },
  { name: "Pray or meditate", category: "Mind", icon: "sparkles", goal_type: "duration", target: 10, unit: "min", preferred_time: "morning" },
  { name: "Journal", category: "Mind", icon: "pen", goal_type: "binary", target: 1, unit: "", preferred_time: "evening" },
  { name: "Stretch", category: "Fitness", icon: "stretch", goal_type: "duration", target: 10, unit: "min", preferred_time: "anytime" },
  { name: "Walk outside", category: "Health", icon: "sun", goal_type: "duration", target: 20, unit: "min", preferred_time: "afternoon" },
  { name: "Call a family member", category: "Relationships", icon: "phone", goal_type: "binary", target: 1, unit: "", preferred_time: "evening" },
  { name: "Limit social media", category: "Productivity", icon: "smartphone-off", goal_type: "binary", target: 1, unit: "", preferred_time: "anytime" },
  { name: "Practice a new skill", category: "Learning", icon: "brain", goal_type: "duration", target: 20, unit: "min", preferred_time: "anytime" },
  { name: "Wake up on time", category: "Sleep", icon: "alarm", goal_type: "binary", target: 1, unit: "", preferred_time: "morning" },
  { name: "Complete bedtime routine", category: "Sleep", icon: "moon", goal_type: "binary", target: 1, unit: "", preferred_time: "evening" },
];
