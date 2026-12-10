import { addDays, daysBetween, range } from "../dates";
import type { ChallengeParticipation, ChallengeRules, DayKey, Snapshot, UserGoal } from "../types";
import { completionFor, fraction, isComplete, isRestDay, isScheduled } from "./habits";
import { sleepMinutes } from "./sleep";
import { bests, sessionDistance } from "./workouts";
import { isPlannedWorkoutDay, showUpStreak, type Index } from "./score";

/* ───────────────────────────── Achievements ───────────────────────────── */

export interface AchievementDef {
  key: string;
  name: string;
  description: string;
  icon: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { key: "first_step", name: "First Step", description: "Log your first workout, sleep, habit or check-in.", icon: "footprints" },
  { key: "early_bird", name: "Early Bird", description: "Complete 7 morning check-ins.", icon: "sunrise" },
  { key: "seven_days", name: "Seven Days Strong", description: "Show up 7 days in a row. Rest days count.", icon: "flame" },
  { key: "consistency_crown", name: "Consistency Crown", description: "Show up 30 days in a row. Rest days count.", icon: "crown" },
  { key: "personal_best", name: "Personal Best", description: "Beat one of your own records.", icon: "trophy" },
  { key: "recovery_master", name: "Recovery Master", description: "Meet your sleep goal 7 nights in a row.", icon: "moon" },
  { key: "welcome_back", name: "Welcome Back", description: "Return after a week away. Coming back is what counts.", icon: "rotate" },
  { key: "hundred_workouts", name: "100 Workouts", description: "Complete 100 workouts.", icon: "dumbbell" },
  { key: "one_year", name: "One Year Strong", description: "Keep showing up a full year after your first log.", icon: "calendar" },
  { key: "dream_builder", name: "Dream Builder", description: "Complete a goal or a challenge.", icon: "sparkles" },
];

export function achievementName(def: AchievementDef, crown: "King" | "Queen" | "Champion"): string {
  return def.key === "consistency_crown" ? `Consistency ${crown}` : def.name;
}

/** Keys of every achievement the data supports right now. */
export function earnedAchievements(snap: Snapshot, ix: Index): Set<string> {
  const out = new Set<string>();
  const activeDays = [...new Set([...ix.sessionsByDay.keys(), ...ix.sleepByDay.keys(), ...ix.checkinDays, ...[...ix.completionsByDay.entries()].filter(([, cs]) => cs.some((c) => c.value > 0)).map(([d]) => d)])].sort();
  if (activeDays.length) out.add("first_step");

  const mornings = snap.daily_checkins.filter((c) => c.kind === "morning");
  if (mornings.length >= 7) out.add("early_bird");

  const { longest } = showUpStreak(ix);
  if (longest >= 7) out.add("seven_days");
  if (longest >= 30) out.add("consistency_crown");

  // Any later session that beat an earlier one.
  const done = snap.workout_sessions.filter((s) => s.status === "completed").sort((a, b) => a.started_at.localeCompare(b.started_at));
  if (done.length >= 2) {
    const all = bests(done, snap.workout_exercises, snap.exercise_sets);
    for (const b of all.values()) {
      const before = done.filter((s) => s.date < b.date);
      const prev = bests(before, snap.workout_exercises, snap.exercise_sets).get(`${b.exercise_id}|${b.kind}`);
      if (prev && b.value > prev.value) {
        out.add("personal_best");
        break;
      }
    }
  }
  if (done.length >= 100) out.add("hundred_workouts");

  // Sleep goal 7 nights in a row (within 15 minutes of goal).
  const goal = ix.prefs.sleep_goal_minutes;
  const sleepDays = [...ix.sleepByDay.keys()].sort();
  let run = 0;
  let prev: DayKey | null = null;
  for (const d of sleepDays) {
    const ok = sleepMinutes(ix.sleepByDay.get(d)!) >= goal - 15;
    run = ok ? (prev && addDays(prev, 1) === d ? run + 1 : 1) : 0;
    prev = ok ? d : null;
    if (run >= 7) {
      out.add("recovery_master");
      break;
    }
  }

  for (let i = 1; i < activeDays.length; i++) if (daysBetween(activeDays[i - 1]!, activeDays[i]!) >= 8) out.add("welcome_back");

  const first = activeDays[0];
  if (first && daysBetween(first, ix.today) >= 365 && activeDays.some((d) => daysBetween(d, ix.today) <= 7)) out.add("one_year");

  if (snap.user_goals.some((g) => g.completed_at) || snap.challenge_participation.some((c) => c.status === "completed")) out.add("dream_builder");
  return out;
}

/* ───────────────────────────── Challenges ───────────────────────────── */

export interface ChallengeDef {
  key: string;
  name: string;
  days: number;
  description: string;
  pro: boolean;
  grace: number;
  rules: ChallengeRules;
}

export const CHALLENGES: ChallengeDef[] = [
  { key: "reset_7", name: "7-Day Reset", days: 7, pro: false, grace: 1, description: "One week to rebuild the basics: log your sleep and complete your habits.", rules: { workouts: false, sleep: true, habits: true, checkin: false } },
  { key: "momentum_21", name: "21-Day Momentum", days: 21, pro: false, grace: 3, description: "Three weeks of planned workouts and daily habits.", rules: { workouts: true, sleep: false, habits: true, checkin: false } },
  { key: "discipline_30", name: "30-Day Discipline", days: 30, pro: true, grace: 4, description: "A month of workouts, habits and your sleep goal.", rules: { workouts: true, sleep: true, habits: true, checkin: false } },
  { key: "transformation_60", name: "60-Day Transformation", days: 60, pro: true, grace: 8, description: "Two months of steady training, recovery and habits, with a daily check-in.", rules: { workouts: true, sleep: true, habits: true, checkin: true } },
  { key: "dreamr_90", name: "90-Day Dreamr", days: 90, pro: true, grace: 12, description: "The full commitment. Ninety days of showing up for yourself.", rules: { workouts: true, sleep: true, habits: true, checkin: true } },
];

export type ChallengeDayState = "met" | "rest" | "missed" | "today" | "future";

/** Whether a day meets the challenge's rules. Planned rest days and marked rest days never count against you. */
export function challengeDay(ix: Index, rules: ChallengeRules, day: DayKey): ChallengeDayState {
  if (day > ix.today) return "future";
  if (isRestDay(day, ix.schedules)) return "rest";
  const checks: boolean[] = [];
  if (rules.workouts && isPlannedWorkoutDay(ix, day)) checks.push((ix.sessionsByDay.get(day)?.length ?? 0) > 0);
  if (rules.sleep) {
    const s = ix.sleepByDay.get(day);
    checks.push(!!s && sleepMinutes(s) >= ix.prefs.sleep_goal_minutes - 15);
  }
  if (rules.habits) {
    const scheduled = ix.habits.filter((h) => isScheduled(h, day, ix.schedules));
    const cs = ix.completionsByDay.get(day) ?? [];
    if (scheduled.length) checks.push(scheduled.every((h) => isComplete(h, completionFor(h.id, day, cs))));
  }
  if (rules.checkin) checks.push(ix.checkinDays.has(day));
  if (!checks.length) return "rest";
  if (checks.every(Boolean)) return "met";
  return day === ix.today ? "today" : "missed";
}

export interface ChallengeProgress {
  days: { date: DayKey; state: ChallengeDayState }[];
  met: number;
  rest: number;
  missed: number;
  graceLeft: number;
  dayNumber: number;
  finished: boolean;
  success: boolean;
}

export function challengeProgress(ix: Index, p: ChallengeParticipation): ChallengeProgress {
  const days = range(p.start_date, addDays(p.start_date, p.days - 1)).map((date) => ({ date, state: challengeDay(ix, p.rules, date) }));
  const met = days.filter((d) => d.state === "met").length;
  const rest = days.filter((d) => d.state === "rest").length;
  const missed = days.filter((d) => d.state === "missed").length;
  const dayNumber = Math.min(p.days, Math.max(1, daysBetween(p.start_date, ix.today) + 1));
  const finished = daysBetween(p.start_date, ix.today) >= p.days - 1 && days.every((d) => d.state !== "today" && d.state !== "future");
  return { days, met, rest, missed, graceLeft: Math.max(0, p.grace_days - missed), dayNumber, finished, success: finished && missed <= p.grace_days };
}

/* ───────────────────────────── Goals ───────────────────────────── */

export const GOAL_METRICS: { key: UserGoal["metric"]; label: string; unit: string }[] = [
  { key: "workouts", label: "Workouts completed", unit: "workouts" },
  { key: "habit", label: "Days a habit is completed", unit: "days" },
  { key: "sleep_nights", label: "Nights meeting your sleep goal", unit: "nights" },
  { key: "distance_km", label: "Distance covered", unit: "km" },
  { key: "checkins", label: "Check-ins completed", unit: "check-ins" },
  { key: "manual", label: "Something else (update it yourself)", unit: "" },
];

/** Progress toward a goal, counted from the goal's start date (through its target date if set). */
export function goalProgress(snap: Snapshot, ix: Index, g: UserGoal): number {
  const inRange = (d: DayKey) => d >= g.start_date && (!g.target_date || d <= g.target_date);
  switch (g.metric) {
    case "workouts":
      return snap.workout_sessions.filter((s) => s.status === "completed" && inRange(s.date)).length;
    case "habit": {
      const h = snap.habits.find((x) => x.id === g.habit_id);
      if (!h) return 0;
      return snap.habit_completions.filter((c) => c.habit_id === h.id && inRange(c.date) && fraction(h, c) >= 1).length;
    }
    case "sleep_nights":
      return snap.sleep_logs.filter((s) => inRange(s.date) && sleepMinutes(s) >= ix.prefs.sleep_goal_minutes - 15).length;
    case "distance_km": {
      const m = snap.workout_sessions
        .filter((s) => s.status === "completed" && inRange(s.date))
        .reduce((a, s) => a + sessionDistance(s, snap.exercise_sets.filter((x) => x.session_id === s.id)), 0);
      // Stored in metres; goal unit follows the user's units (km or mi).
      return Math.round((ix.prefs.units === "imperial" ? m / 1609.344 : m / 1000) * 10) / 10;
    }
    case "checkins":
      return snap.daily_checkins.filter((c) => inRange(c.date)).length;
    default:
      return g.manual_progress;
  }
}

/* ───────────────────────────── Copy ───────────────────────────── */

const DAILY = [
  "Another day to become who you want to be.",
  "Small steps, repeated, become who you are.",
  "Show up for the person you're becoming.",
  "Today counts. Make one good choice, then another.",
  "Progress, not perfection.",
  "Consistency beats intensity.",
  "You don't have to be extreme, just consistent.",
  "A little progress is still progress.",
  "Your future self is counting on you.",
  "Discipline is remembering what you want.",
  "Do the next right thing.",
  "Rest is part of the plan.",
  "Energy follows intention.",
  "Be proud of how far you've come.",
];

export function dailyMessage(day: DayKey): string {
  let h = 0;
  for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return DAILY[h % DAILY.length]!;
}

/** Supportive, never shaming, when yesterday didn't go to plan. */
export const COMEBACK = "Yesterday is gone. Today is yours.";
