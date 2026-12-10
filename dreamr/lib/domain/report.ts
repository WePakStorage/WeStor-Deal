import { addDays, range, weekday } from "../dates";
import type { DayKey, Snapshot, UserAchievement } from "../types";
import { ACHIEVEMENTS } from "./engage";
import { completionFor, fraction, isRestDay, isScheduled } from "./habits";
import { scoreDay, type Index } from "./score";
import { sleepMinutes } from "./sleep";
import { recordsInSession, sessionMinutes, type Best } from "./workouts";

export interface WeekReport {
  start: DayKey;
  end: DayKey;
  workouts: number;
  planned: number;
  trainingMinutes: number;
  avgSleep: number | null;
  sleepNights: number;
  habitRate: number | null;
  avgScore: number | null;
  prs: Best[];
  achievements: UserAchievement[];
  highlight: string | null;
  improvement: string | null;
  loggedDays: number;
}

/** Everything in "Your Week in Review", computed only from the user's own logs. */
export function weekReport(snap: Snapshot, ix: Index, start: DayKey): WeekReport {
  const end = addDays(start, 6);
  const days = range(start, end).filter((d) => d <= ix.today);
  const set = new Set(days);
  const sessions = snap.workout_sessions.filter((s) => s.status === "completed" && set.has(s.date));
  const planned = days.filter((d) => ix.prefs.workout_days.includes(weekday(d)) && !isRestDay(d, ix.schedules)).length;
  const sleeps = snap.sleep_logs.filter((s) => set.has(s.date));
  const rates = days
    .map((d) => {
      const sch = snap.habits.filter((h) => isScheduled(h, d, snap.habit_schedules));
      return sch.length ? sch.reduce((a, h) => a + fraction(h, completionFor(h.id, d, snap.habit_completions)), 0) / sch.length : null;
    })
    .filter((x): x is number => x !== null);
  const scores = days.map((d) => scoreDay(ix, d)).filter((s) => s.score !== null);
  const prs = sessions.flatMap((s) => recordsInSession(s.id, snap.workout_sessions, snap.workout_exercises, snap.exercise_sets));
  const achievements = snap.user_achievements.filter((a) => {
    const d = a.unlocked_at.slice(0, 10);
    return d >= start && d <= end;
  });

  const avgSleep = sleeps.length ? sleeps.reduce((a, s) => a + sleepMinutes(s), 0) / sleeps.length : null;
  const habitRate = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null;
  const avgScore = scores.length ? Math.round(scores.reduce((a, s) => a + s.score!, 0) / scores.length) : null;

  // Biggest achievement: an unlocked badge, then a record, then the best day.
  let highlight: string | null = null;
  const firstBadge = achievements[0] && ACHIEVEMENTS.find((a) => a.key === achievements[0]!.achievement_key);
  if (firstBadge) highlight = `You unlocked ${firstBadge.name}.`;
  else if (prs.length) highlight = `New personal record: ${prs[0]!.exercise_name}.`;
  else if (planned > 0 && sessions.length >= planned) highlight = `You completed every planned workout (${sessions.length}).`;
  else if (scores.length) {
    const best = scores.reduce((a, b) => (b.score! > a.score! ? b : a));
    highlight = `Your best day scored ${best.score}.`;
  }

  // One manageable improvement, aimed at whichever part fell furthest below its own goal.
  const gaps: { gap: number; text: string }[] = [];
  if (planned > 0) gaps.push({ gap: 1 - Math.min(1, sessions.length / planned), text: `Schedule your ${planned > sessions.length ? "missed" : "next"} workout at a set time, and keep it short if you need to. Showing up matters more than intensity.` });
  if (avgSleep !== null) gaps.push({ gap: Math.max(0, 1 - avgSleep / ix.prefs.sleep_goal_minutes), text: "Start your bedtime routine 15 minutes earlier on weeknights." });
  else gaps.push({ gap: 0.3, text: "Log your sleep each morning so your Recover ring and score have the full picture." });
  if (habitRate !== null) gaps.push({ gap: 1 - habitRate, text: "Pick the one habit you missed most and attach it to something you already do every day." });
  const worst = gaps.sort((a, b) => b.gap - a.gap)[0];
  const improvement = worst && worst.gap > 0.05 ? worst.text : "Keep the same plan next week. Consistency is the win.";

  return {
    start,
    end,
    workouts: sessions.length,
    planned,
    trainingMinutes: sessions.reduce((a, s) => a + (sessionMinutes(s) ?? 0), 0),
    avgSleep,
    sleepNights: sleeps.length,
    habitRate,
    avgScore,
    prs,
    achievements,
    highlight,
    improvement: days.length ? improvement : null,
    loggedDays: days.filter((d) => scoreDay(ix, d).active).length,
  };
}
