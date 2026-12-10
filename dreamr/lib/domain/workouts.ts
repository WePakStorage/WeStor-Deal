import type { ExerciseSet, PersonalRecord, Units, WorkoutExercise, WorkoutSession } from "../types";

export const KG_PER_LB = 0.45359237;
export const M_PER_MI = 1609.344;

export const toDisplayWeight = (kg: number, units: Units) => (units === "imperial" ? kg / KG_PER_LB : kg);
export const fromDisplayWeight = (v: number, units: Units) => (units === "imperial" ? v * KG_PER_LB : v);
export const weightUnit = (units: Units) => (units === "imperial" ? "lb" : "kg");
export const toDisplayDistance = (m: number, units: Units) => (units === "imperial" ? m / M_PER_MI : m / 1000);
export const fromDisplayDistance = (v: number, units: Units) => (units === "imperial" ? v * M_PER_MI : v * 1000);
export const distanceUnit = (units: Units) => (units === "imperial" ? "mi" : "km");

export const round1 = (n: number) => Math.round(n * 10) / 10;

export function fmtWeight(kg: number | null, units: Units): string {
  if (kg === null) return "—";
  return `${round1(toDisplayWeight(kg, units))} ${weightUnit(units)}`;
}

export function fmtDistance(m: number | null, units: Units): string {
  if (m === null) return "—";
  return `${round1(toDisplayDistance(m, units))} ${distanceUnit(units)}`;
}

/** Epley estimated one-rep max. Only meaningful up to ~12 reps. */
export const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + reps / 30));

export function sessionMinutes(s: WorkoutSession): number | null {
  if (s.duration_minutes !== null && s.duration_minutes !== undefined) return s.duration_minutes;
  if (!s.ended_at) return null;
  return Math.max(0, Math.round((new Date(s.ended_at).getTime() - new Date(s.started_at).getTime()) / 60_000));
}

/** Total volume (kg × reps) of completed sets. */
export function volume(sets: ExerciseSet[]): number {
  return sets.reduce((a, s) => a + (s.completed && s.weight_kg && s.reps ? s.weight_kg * s.reps : 0), 0);
}

export function sessionDistance(s: WorkoutSession, sets: ExerciseSet[]): number {
  const fromSets = sets.reduce((a, x) => a + (x.completed && x.distance_m ? x.distance_m : 0), 0);
  return (s.distance_m ?? 0) + fromSets;
}

export interface Best {
  exercise_id: string;
  exercise_name: string;
  kind: PersonalRecord["kind"];
  value: number;
  session_id: string;
  date: string;
}

/** Best value per exercise and kind across completed sets of completed sessions. */
export function bests(sessions: WorkoutSession[], exercises: WorkoutExercise[], sets: ExerciseSet[]): Map<string, Best> {
  const done = new Map(sessions.filter((s) => s.status === "completed").map((s) => [s.id, s]));
  const we = new Map(exercises.map((e) => [e.id, e]));
  const out = new Map<string, Best>();
  const consider = (b: Best) => {
    const k = `${b.exercise_id}|${b.kind}`;
    const cur = out.get(k);
    if (!cur || b.value > cur.value) out.set(k, b);
  };
  for (const s of sets) {
    if (!s.completed) continue;
    const session = done.get(s.session_id);
    const ex = we.get(s.workout_exercise_id);
    if (!session || !ex) continue;
    const base = { exercise_id: ex.exercise_id, exercise_name: ex.name, session_id: session.id, date: session.date };
    if (s.weight_kg && s.reps) {
      consider({ ...base, kind: "weight", value: s.weight_kg });
      if (s.reps <= 12) consider({ ...base, kind: "e1rm", value: Math.round(e1rm(s.weight_kg, s.reps) * 10) / 10 });
    } else if (s.reps) consider({ ...base, kind: "reps", value: s.reps });
    if (s.duration_sec) consider({ ...base, kind: "duration", value: s.duration_sec });
    if (s.distance_m) consider({ ...base, kind: "distance", value: s.distance_m });
  }
  return out;
}

/**
 * Records set in one session: bests from that session that beat every earlier completed session.
 * A first-ever log of an exercise isn't a "record", to avoid celebrating every new movement.
 */
export function recordsInSession(sessionId: string, sessions: WorkoutSession[], exercises: WorkoutExercise[], sets: ExerciseSet[]): Best[] {
  const session = sessions.find((s) => s.id === sessionId);
  if (!session) return [];
  const earlier = sessions.filter((s) => s.status === "completed" && s.id !== sessionId && (s.started_at < session.started_at));
  const before = bests(earlier, exercises, sets);
  const now = bests([{ ...session, status: "completed" }], exercises, sets.filter((x) => x.session_id === sessionId));
  const out: Best[] = [];
  for (const [k, b] of now) {
    const prev = before.get(k);
    if (prev && b.value > prev.value) out.push(b);
  }
  return out;
}

export const PR_LABEL: Record<PersonalRecord["kind"], string> = {
  weight: "Heaviest weight",
  e1rm: "Estimated 1RM",
  reps: "Most reps",
  duration: "Longest hold",
  distance: "Longest distance",
};

export function fmtPR(kind: PersonalRecord["kind"], value: number, units: Units): string {
  if (kind === "weight" || kind === "e1rm") return fmtWeight(value, units);
  if (kind === "reps") return `${value} reps`;
  if (kind === "duration") return value >= 60 ? `${Math.floor(value / 60)}m ${String(value % 60).padStart(2, "0")}s` : `${value}s`;
  return fmtDistance(value, units);
}

/** Planned workout days spread through the week for a target count (Mon-first). */
export function defaultWorkoutDays(perWeek: number): number[] {
  const presets: Record<number, number[]> = {
    0: [],
    1: [3],
    2: [2, 5],
    3: [1, 3, 5],
    4: [1, 2, 4, 5],
    5: [1, 2, 3, 4, 5],
    6: [1, 2, 3, 4, 5, 6],
    7: [0, 1, 2, 3, 4, 5, 6],
  };
  return presets[Math.max(0, Math.min(7, Math.round(perWeek)))] ?? [1, 3, 5];
}
