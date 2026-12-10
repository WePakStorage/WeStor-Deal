import { describe, expect, it } from "vitest";
import { band, scoreDay, showUpStreak } from "@/lib/domain/score";
import { done, habit, ix, sleep, workout } from "./fixtures";

const MON = "2026-03-02";
const TUE = "2026-03-03";

describe("Dream Score", () => {
  it("is 100 when every pillar is met on a planned workout day", () => {
    const i = ix(MON, { workout_sessions: [workout(MON)], sleep_logs: [sleep(MON, "2026-03-01T22:00:00Z", "2026-03-02T06:00:00Z")], habits: [habit()], habit_completions: [done("h1", MON)] });
    const s = scoreDay(i, MON);
    expect(s.score).toBe(100);
    expect(s.provisional).toBe(false);
  });

  it("weights components 35 / 35 / 30", () => {
    const i = ix(MON, { workout_sessions: [workout(MON)], sleep_logs: [sleep(MON, "2026-03-01T22:00:00Z", "2026-03-02T06:00:00Z")], habits: [habit()] });
    const s = scoreDay(i, MON);
    expect(s.components.map((c) => c.max)).toEqual([35, 35, 30]);
    // Habit not done yet today counts as 0 of 30.
    expect(s.score).toBe(70);
  });

  it("treats a planned rest day as full training points", () => {
    const i = ix(TUE, { sleep_logs: [sleep(TUE, "2026-03-02T22:00:00Z", "2026-03-03T06:00:00Z")] });
    const s = scoreDay(i, TUE);
    expect(s.components[0].status).toBe("rest");
    expect(s.score).toBe(100);
  });

  it("marks today provisional while things are pending, and excludes the pending workout", () => {
    const i = ix(MON, { sleep_logs: [sleep(MON, "2026-03-01T22:00:00Z", "2026-03-02T06:00:00Z")] });
    const s = scoreDay(i, MON);
    expect(s.provisional).toBe(true);
    expect(s.components[0].status).toBe("pending");
    expect(s.score).toBe(100);
  });

  it("never scores a past day with nothing logged: missing data is not failure", () => {
    const s = scoreDay(ix("2026-03-10"), MON);
    expect(s.score).toBeNull();
    expect(s.components.every((c) => c.status === "unlogged" || c.status === "na")).toBe(true);
  });

  it("gives partial sleep credit between half the goal and the goal", () => {
    const i = ix(TUE, { sleep_logs: [sleep(TUE, "2026-03-03T00:00:00Z", "2026-03-03T06:00:00Z")] }); // 6h of 8h
    expect(scoreDay(i, TUE).components[1].points).toBe(17.5);
  });

  it("does not produce a score from a rest day alone", () => {
    expect(scoreDay(ix(TUE), TUE).score).toBeNull();
  });

  it("maps scores to the published bands", () => {
    expect(band(95).label).toBe("Locked In");
    expect(band(80).label).toBe("Building Momentum");
    expect(band(60).label).toBe("Making Progress");
    expect(band(45).label).toBe("Room to Grow");
    expect(band(10).label).toBe("Fresh Start");
  });

  it("show-up streak doesn't break on today before anything is logged", () => {
    const i = ix(TUE, { workout_sessions: [workout(MON), workout("2026-03-01")] });
    expect(showUpStreak(i).current).toBe(2);
  });
});
