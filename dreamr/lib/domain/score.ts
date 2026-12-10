import { addDays, weekday } from "../dates";
import type { DayKey, Habit, HabitCompletion, HabitSchedule, Prefs, SleepLog, Snapshot, WorkoutSession } from "../types";
import { completionFor, fraction, isRestDay, isScheduled } from "./habits";
import { sleepAdherence, sleepMinutes } from "./sleep";

/**
 * Dream Score: a transparent, non-medical daily consistency score (0–100) that measures
 * adherence to the user's OWN goals. Train 35 + Recover 35 + Grow 30.
 *
 * Every component is one of:
 *  - measured  (points earned out of max)
 *  - rest      (planned rest day: full workout points, nothing to do)
 *  - pending   (today, not logged yet)        → score is provisional
 *  - unlogged  (past day, no entry)           → score is provisional; missing data is NOT a failure
 *  - n/a       (nothing scheduled, e.g. no habits) → excluded from the score entirely
 */

export type ComponentStatus = "done" | "partial" | "missed" | "rest" | "pending" | "unlogged" | "na";

export interface Component {
  key: "train" | "recover" | "grow";
  label: string;
  max: number;
  points: number;
  status: ComponentStatus;
  detail: string;
}

export interface DayScore {
  date: DayKey;
  score: number | null;
  provisional: boolean;
  components: [Component, Component, Component];
  /** Any user activity logged that day (workout, sleep, habit, check-in). */
  active: boolean;
}

export const WEIGHTS = { train: 35, recover: 35, grow: 30 } as const;

export interface Index {
  prefs: Prefs;
  today: DayKey;
  habits: Habit[];
  schedules: HabitSchedule[];
  completions: HabitCompletion[];
  completionsByDay: Map<DayKey, HabitCompletion[]>;
  sessionsByDay: Map<DayKey, WorkoutSession[]>;
  sleepByDay: Map<DayKey, SleepLog>;
  checkinDays: Set<DayKey>;
}

function group<T>(rows: T[], key: (r: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const r of rows) {
    const k = key(r);
    const list = m.get(k);
    if (list) list.push(r);
    else m.set(k, [r]);
  }
  return m;
}

export function buildIndex(snap: Snapshot, prefs: Prefs, today: DayKey): Index {
  return {
    prefs,
    today,
    habits: snap.habits,
    schedules: snap.habit_schedules,
    completions: snap.habit_completions,
    completionsByDay: group(snap.habit_completions, (c) => c.date),
    sessionsByDay: group(
      snap.workout_sessions.filter((s) => s.status === "completed"),
      (s) => s.date,
    ),
    sleepByDay: new Map(snap.sleep_logs.map((s) => [s.date, s])),
    checkinDays: new Set(snap.daily_checkins.map((c) => c.date)),
  };
}

export function isActive(ix: Index, day: DayKey): boolean {
  return (
    (ix.sessionsByDay.get(day)?.length ?? 0) > 0 ||
    ix.sleepByDay.has(day) ||
    (ix.completionsByDay.get(day)?.some((c) => c.value > 0) ?? false) ||
    ix.checkinDays.has(day)
  );
}

export const isPlannedWorkoutDay = (ix: Index, day: DayKey) => ix.prefs.workout_days.includes(weekday(day)) && !isRestDay(day, ix.schedules);

export function scoreDay(ix: Index, day: DayKey): DayScore {
  const active = isActive(ix, day);
  const isToday = day === ix.today;

  // Train
  const sessions = ix.sessionsByDay.get(day) ?? [];
  const planned = isPlannedWorkoutDay(ix, day);
  let train: Component;
  if (sessions.length) train = { key: "train", label: "Train", max: WEIGHTS.train, points: WEIGHTS.train, status: "done", detail: sessions.length > 1 ? `${sessions.length} workouts completed` : "Workout completed" };
  else if (!planned) train = { key: "train", label: "Train", max: WEIGHTS.train, points: WEIGHTS.train, status: "rest", detail: "Planned rest day. Rest counts." };
  else if (isToday) train = { key: "train", label: "Train", max: WEIGHTS.train, points: 0, status: "pending", detail: "Workout planned for today, not logged yet" };
  else if (active) train = { key: "train", label: "Train", max: WEIGHTS.train, points: 0, status: "missed", detail: "Planned workout not logged" };
  else train = { key: "train", label: "Train", max: WEIGHTS.train, points: 0, status: "unlogged", detail: "Nothing logged this day" };

  // Recover
  const sleep = ix.sleepByDay.get(day);
  const goal = ix.prefs.sleep_goal_minutes;
  let recover: Component;
  if (sleep) {
    const mins = sleepMinutes(sleep);
    const adh = sleepAdherence(mins, goal);
    const pts = Math.round(WEIGHTS.recover * adh * 10) / 10;
    recover = {
      key: "recover",
      label: "Recover",
      max: WEIGHTS.recover,
      points: pts,
      status: adh >= 1 ? "done" : adh > 0 ? "partial" : "missed",
      detail: adh >= 1 ? "Sleep goal met" : `${Math.round(goal - mins)} min short of your sleep goal`,
    };
  } else {
    recover = { key: "recover", label: "Recover", max: WEIGHTS.recover, points: 0, status: isToday ? "pending" : "unlogged", detail: isToday ? "Last night's sleep isn't logged yet" : "Sleep not logged" };
  }

  // Grow
  const scheduled = ix.habits.filter((h) => isScheduled(h, day, ix.schedules));
  let grow: Component;
  if (!scheduled.length) {
    grow = { key: "grow", label: "Grow", max: WEIGHTS.grow, points: 0, status: "na", detail: isRestDay(day, ix.schedules) ? "Rest day" : "No habits scheduled" };
  } else {
    const dayCompletions = ix.completionsByDay.get(day) ?? [];
    const sum = scheduled.reduce((a, h) => a + fraction(h, completionFor(h.id, day, dayCompletions)), 0);
    const done = scheduled.filter((h) => fraction(h, completionFor(h.id, day, dayCompletions)) >= 1).length;
    const pts = Math.round((WEIGHTS.grow * sum * 10) / scheduled.length) / 10;
    if (!isToday && !active) grow = { key: "grow", label: "Grow", max: WEIGHTS.grow, points: 0, status: "unlogged", detail: "Nothing logged this day" };
    else
      grow = {
        key: "grow",
        label: "Grow",
        max: WEIGHTS.grow,
        points: pts,
        status: done === scheduled.length ? "done" : sum > 0 ? "partial" : isToday ? "pending" : "missed",
        detail: `${done} of ${scheduled.length} ${scheduled.length === 1 ? "habit" : "habits"} complete`,
      };
  }

  const components: [Component, Component, Component] = [train, recover, grow];
  // Today's habits are measurable progress even when at 0, so they count toward today's score.
  const counted = components.filter((c) => c.status !== "na" && c.status !== "unlogged" && !(c.status === "pending" && c.key !== "grow"));
  const maxAvail = counted.reduce((a, c) => a + c.max, 0);
  const earned = counted.reduce((a, c) => a + c.points, 0);
  const provisional = components.some((c) => c.status === "pending" || c.status === "unlogged");
  // Needs at least one real measurement; a rest day on its own doesn't produce a score.
  const measured = counted.some((c) => c.status !== "rest");
  const score = (active || isToday) && measured && maxAvail > 0 ? Math.round((earned / maxAvail) * 100) : null;
  return { date: day, score, provisional, components, active };
}

export interface ScoreBand {
  min: number;
  label: string;
  tone: "lime" | "purple" | "blue" | "muted";
}

export const BANDS: ScoreBand[] = [
  { min: 90, label: "Locked In", tone: "lime" },
  { min: 75, label: "Building Momentum", tone: "lime" },
  { min: 60, label: "Making Progress", tone: "purple" },
  { min: 40, label: "Room to Grow", tone: "blue" },
  { min: 0, label: "Fresh Start", tone: "muted" },
];

export const band = (score: number): ScoreBand => BANDS.find((b) => score >= b.min) ?? BANDS[BANDS.length - 1]!;

export function averageScore(ix: Index, days: DayKey[]): number | null {
  const xs = days.map((d) => scoreDay(ix, d).score).filter((x): x is number => x !== null);
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
}

/**
 * "Show up" streak: consecutive days with any activity or a marked rest day, ending today
 * (or yesterday, if today has nothing yet: the day isn't over).
 */
export function showUpStreak(ix: Index): { current: number; longest: number } {
  const counts = (d: DayKey) => isActive(ix, d) || isRestDay(d, ix.schedules);
  let current = 0;
  let d = counts(ix.today) ? ix.today : addDays(ix.today, -1);
  while (counts(d) && current < 4000) {
    current++;
    d = addDays(d, -1);
  }
  // Longest across all history.
  const days = new Set<DayKey>([...ix.sessionsByDay.keys(), ...ix.sleepByDay.keys(), ...ix.completionsByDay.keys(), ...ix.checkinDays]);
  for (const s of ix.schedules) if (s.habit_id === null && s.kind === "rest" && s.end_date) for (let x = s.start_date; x <= s.end_date; x = addDays(x, 1)) days.add(x);
  const sorted = [...days].filter(counts).sort();
  let longest = 0;
  let run = 0;
  let prev: DayKey | null = null;
  for (const x of sorted) {
    run = prev && addDays(prev, 1) === x ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = x;
  }
  return { current, longest: Math.max(longest, current) };
}
