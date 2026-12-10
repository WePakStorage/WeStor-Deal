import { minutesOfDay } from "../dates";
import type { SleepLog } from "../types";

/** Minutes asleep: the user's estimate if given, else time in bed minus time awake. */
export function sleepMinutes(s: SleepLog): number {
  if (s.asleep_minutes !== null && s.asleep_minutes !== undefined) return Math.max(0, s.asleep_minutes);
  const inBed = (new Date(s.wake_time).getTime() - new Date(s.bedtime).getTime()) / 60_000;
  return Math.max(0, Math.round(inBed - (s.awake_minutes || 0)));
}

export const inBedMinutes = (s: SleepLog) => Math.max(0, Math.round((new Date(s.wake_time).getTime() - new Date(s.bedtime).getTime()) / 60_000));

/**
 * Sleep goal adherence, 0–1. Linear from half the goal (0) to the goal (1), capped at 1,
 * so sleeping beyond the goal earns nothing extra.
 */
export function sleepAdherence(minutes: number, goal: number): number {
  if (goal <= 0) return 0;
  const floor = goal * 0.5;
  if (minutes <= floor) return 0;
  return Math.min(1, (minutes - floor) / (goal - floor));
}

/** Clock minutes re-based so times around midnight average correctly (noon = 0). */
const fromNoon = (m: number) => (m + 720) % 1440;
const toClock = (m: number) => (m + 720) % 1440;

export function averageClock(minutes: number[]): number | null {
  if (!minutes.length) return null;
  const avg = minutes.reduce((a, m) => a + fromNoon(m), 0) / minutes.length;
  return toClock(avg);
}

/** Standard deviation in minutes of a set of clock times (around midnight-safe). */
export function clockSpread(minutes: number[]): number | null {
  if (minutes.length < 2) return null;
  const xs = minutes.map(fromNoon);
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / xs.length);
}

export interface SleepStats {
  nights: number;
  avgMinutes: number | null;
  avgBedtime: number | null;
  avgWake: number | null;
  /** 0–100. Based on how much bedtime and wake time vary; 100 = same times every night. Needs 3+ nights. */
  consistency: number | null;
  /** Average minutes short of the goal per night (0 when meeting it). */
  avgShortfall: number | null;
  goalNights: number;
}

export function sleepStats(logs: SleepLog[], goal: number, tz: string): SleepStats {
  if (!logs.length) return { nights: 0, avgMinutes: null, avgBedtime: null, avgWake: null, consistency: null, avgShortfall: null, goalNights: 0 };
  const mins = logs.map(sleepMinutes);
  const beds = logs.map((l) => minutesOfDay(l.bedtime, tz));
  const wakes = logs.map((l) => minutesOfDay(l.wake_time, tz));
  const spreadBed = clockSpread(beds);
  const spreadWake = clockSpread(wakes);
  let consistency: number | null = null;
  if (logs.length >= 3 && spreadBed !== null && spreadWake !== null) {
    // 0 min spread → 100; 90 min average spread → 0.
    const spread = (spreadBed + spreadWake) / 2;
    consistency = Math.round(Math.max(0, Math.min(100, 100 - (spread / 90) * 100)));
  }
  return {
    nights: logs.length,
    avgMinutes: mins.reduce((a, b) => a + b, 0) / mins.length,
    avgBedtime: averageClock(beds),
    avgWake: averageClock(wakes),
    consistency,
    avgShortfall: mins.reduce((a, m) => a + Math.max(0, goal - m), 0) / mins.length,
    goalNights: mins.filter((m) => m >= goal - 15).length,
  };
}

export const DEFAULT_ROUTINE = ["Put phone away", "Read a book", "Stretch", "Prepare for tomorrow", "Meditate", "Turn off lights"];
