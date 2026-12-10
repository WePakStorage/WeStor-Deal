import { describe, expect, it } from "vitest";
import { CHALLENGES, challengeProgress } from "@/lib/domain/engage";
import { e1rm, recordsInSession } from "@/lib/domain/workouts";
import { toCsv } from "@/lib/export";
import type { ChallengeParticipation, ExerciseSet, WorkoutExercise } from "@/lib/types";
import { done, habit, ix, workout } from "./fixtures";

describe("challenges", () => {
  const p = (start: string, days: number, grace: number): ChallengeParticipation => ({
    id: "c", user_id: "u1", challenge_key: "reset_7", start_date: start, days, rules: { workouts: false, sleep: false, habits: true, checkin: false }, grace_days: grace, status: "active", ended_at: null, created_at: "",
  });
  it("uses grace days so one missed day doesn't end the challenge", () => {
    const days = ["2026-03-01", "2026-03-02", "2026-03-04", "2026-03-05", "2026-03-06", "2026-03-07"];
    const i = ix("2026-03-08", { habits: [habit()], habit_completions: days.map((d) => done("h1", d)) });
    const prog = challengeProgress(i, p("2026-03-01", 7, 1));
    expect(prog.missed).toBe(1);
    expect(prog.finished).toBe(true);
    expect(prog.success).toBe(true);
  });
  it("defines the free and Pro challenges from the spec", () => {
    expect(CHALLENGES.map((c) => [c.days, c.pro])).toEqual([[7, false], [21, false], [30, true], [60, true], [90, true]]);
  });
});

describe("personal records", () => {
  it("estimates one-rep max with Epley", () => {
    expect(e1rm(100, 1)).toBe(100);
    expect(Math.round(e1rm(100, 5))).toBe(117);
  });
  it("doesn't call the first ever log a PR, but does flag a later improvement", () => {
    const s1 = workout("2026-03-02", { id: "a" });
    const s2 = workout("2026-03-04", { id: "b" });
    const we = (id: string, session_id: string): WorkoutExercise => ({ id, user_id: "u1", session_id, exercise_id: "lib:bench", name: "Bench", tracking: "weight_reps", primary_muscle: "chest", position: 0, rest_sec: 90, notes: null });
    const set = (id: string, session_id: string, wid: string, kg: number): ExerciseSet => ({ id, user_id: "u1", session_id, workout_exercise_id: wid, position: 0, reps: 5, weight_kg: kg, duration_sec: null, distance_m: null, completed: true });
    const exs = [we("e1", "a"), we("e2", "b")];
    const sets = [set("x1", "a", "e1", 60), set("x2", "b", "e2", 65)];
    expect(recordsInSession("a", [s1], [exs[0]!], [sets[0]!])).toHaveLength(0);
    expect(recordsInSession("b", [s1, s2], exs, sets).map((r) => r.kind)).toContain("weight");
  });
});

describe("csv export", () => {
  it("quotes commas and neutralises spreadsheet formulas", () => {
    expect(toCsv([{ a: "x,y", b: "=SUM(A1)", c: null }])).toBe('a,b,c\n"x,y",\'=SUM(A1),');
  });
});
