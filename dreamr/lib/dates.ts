import type { DayKey } from "./types";

/** Calendar-day helpers. Day keys are "YYYY-MM-DD" in the user's own time zone. */

export const browserTimeZone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** The calendar day an instant falls on, in a time zone. */
export function dayKey(at: Date | string | number, tz: string): DayKey {
  const d = at instanceof Date ? at : new Date(at);
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Minutes since local midnight for an instant, in a time zone. */
export function minutesOfDay(at: Date | string, tz: string): number {
  const d = at instanceof Date ? at : new Date(at);
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

const toUTC = (k: DayKey) => new Date(`${k}T12:00:00Z`);
const fromUTC = (d: Date): DayKey => d.toISOString().slice(0, 10);

export function addDays(k: DayKey, n: number): DayKey {
  const d = toUTC(k);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUTC(d);
}

/** Whole days from a to b (b − a). */
export function daysBetween(a: DayKey, b: DayKey): number {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday. */
export const weekday = (k: DayKey): number => toUTC(k).getUTCDay();

/** Monday that starts the week containing k. */
export function startOfWeek(k: DayKey): DayKey {
  const wd = weekday(k);
  return addDays(k, wd === 0 ? -6 : 1 - wd);
}

export const startOfMonth = (k: DayKey): DayKey => `${k.slice(0, 8)}01`;

/** Inclusive list of day keys from a to b. */
export function range(a: DayKey, b: DayKey): DayKey[] {
  const out: DayKey[] = [];
  const n = daysBetween(a, b);
  for (let i = 0; i <= n; i++) out.push(addDays(a, i));
  return out;
}

export const lastNDays = (end: DayKey, n: number): DayKey[] => range(addDays(end, -(n - 1)), end);

export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEKDAY_LETTER = ["S", "M", "T", "W", "T", "F", "S"];

export function formatDay(k: DayKey, opts: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" }): string {
  return new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" }).format(toUTC(k));
}

export const shortDay = (k: DayKey) => formatDay(k, { month: "short", day: "numeric" });

/** "HH:MM" → minutes since midnight. */
export function parseHM(hm: string | null | undefined): number | null {
  if (!hm) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

export function hm(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** "22:30" → "10:30 PM". */
export function clock(minutes: number | string | null): string {
  const v = typeof minutes === "string" ? parseHM(minutes) : minutes;
  if (v === null) return "—";
  const m = ((Math.round(v) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  return `${h % 12 === 0 ? 12 : h % 12}:${mm} ${h < 12 ? "AM" : "PM"}`;
}

export function duration(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return "—";
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  return h ? `${h}h ${String(m % 60).padStart(2, "0")}m` : `${m}m`;
}

/**
 * The instant for a local wall-clock time on a given day in a time zone.
 * Works without a tz library: guess in UTC, then correct by the zone's offset at that guess (twice, for DST edges).
 */
export function zonedInstant(day: DayKey, minutes: number, tz: string): Date {
  const [y, mo, d] = day.split("-").map(Number) as [number, number, number];
  const target = Date.UTC(y, mo - 1, d, Math.floor(minutes / 60), minutes % 60);
  let guess = target;
  for (let i = 0; i < 2; i++) {
    const shown = wallClockUTC(new Date(guess), tz);
    guess += target - shown;
  }
  return new Date(guess);
}

function wallClockUTC(at: Date, tz: string): number {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(at);
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"));
}

export function greeting(minutesNow: number): string {
  if (minutesNow < 5 * 60) return "Good evening";
  if (minutesNow < 12 * 60) return "Good morning";
  if (minutesNow < 17 * 60) return "Good afternoon";
  return "Good evening";
}
