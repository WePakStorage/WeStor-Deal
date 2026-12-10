import { describe, expect, it } from "vitest";
import { completionRate, isScheduled, streaks } from "@/lib/domain/habits";
import type { HabitSchedule } from "@/lib/types";
import { done, habit } from "./fixtures";

describe("habit streaks", () => {
  it("counts consecutive completed days", () => {
    const h = habit();
    const c = ["2026-03-01", "2026-03-02", "2026-03-03"].map((d) => done("h1", d));
    expect(streaks(h, "2026-03-03", [], c)).toEqual({ current: 3, longest: 3 });
  });

  it("doesn't break the streak because today isn't done yet", () => {
    const c = ["2026-03-01", "2026-03-02"].map((d) => done("h1", d));
    expect(streaks(habit(), "2026-03-03", [], c).current).toBe(2);
  });

  it("resets after a missed scheduled day but keeps the longest", () => {
    const c = ["2026-03-01", "2026-03-02", "2026-03-04"].map((d) => done("h1", d));
    expect(streaks(habit(), "2026-03-04", [], c)).toEqual({ current: 1, longest: 2 });
  });

  it("skips unscheduled days for custom schedules", () => {
    const h = habit({ frequency: "custom", days_of_week: [1, 3] }); // Mon, Wed
    const c = ["2026-03-02", "2026-03-04"].map((d) => done("h1", d));
    expect(isScheduled(h, "2026-03-03", [])).toBe(false);
    expect(streaks(h, "2026-03-05", [], c).current).toBe(2);
  });

  it("skips rest days and pauses", () => {
    const rest: HabitSchedule = { id: "r", user_id: "u1", habit_id: null, kind: "rest", start_date: "2026-03-02", end_date: "2026-03-02", created_at: "" };
    const c = ["2026-03-01", "2026-03-03"].map((d) => done("h1", d));
    expect(streaks(habit(), "2026-03-03", [rest], c).current).toBe(2);
  });

  it("counts weekly habits by weeks that met the target", () => {
    const h = habit({ frequency: "weekly", times_per_week: 2, start_date: "2026-02-23" });
    const c = ["2026-02-23", "2026-02-25", "2026-03-02", "2026-03-04"].map((d) => done("h1", d));
    expect(streaks(h, "2026-03-05", [], c).current).toBe(2);
  });

  it("requires count habits to reach their target", () => {
    const h = habit({ goal_type: "count", target: 8 });
    expect(streaks(h, "2026-03-01", [], [done("h1", "2026-03-01", 5)]).current).toBe(0);
    expect(streaks(h, "2026-03-01", [], [done("h1", "2026-03-01", 8)]).current).toBe(1);
  });

  it("returns null completion rate when nothing was scheduled", () => {
    const h = habit({ start_date: "2026-04-01" });
    expect(completionRate(h, "2026-03-01", "2026-03-07", [], [])).toBeNull();
  });
});
