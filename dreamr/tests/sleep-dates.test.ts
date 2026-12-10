import { describe, expect, it } from "vitest";
import { addDays, dayKey, daysBetween, duration, minutesOfDay, startOfWeek, zonedInstant } from "@/lib/dates";
import { averageClock, sleepAdherence, sleepMinutes, sleepStats } from "@/lib/domain/sleep";
import { sleep } from "./fixtures";

describe("dates", () => {
  it("files instants under the user's local day", () => {
    expect(dayKey("2026-03-02T03:00:00Z", "America/New_York")).toBe("2026-03-01");
    expect(dayKey("2026-03-02T03:00:00Z", "Asia/Tokyo")).toBe("2026-03-02");
  });
  it("does calendar arithmetic across DST and month ends", () => {
    expect(addDays("2026-03-31", 1)).toBe("2026-04-01");
    expect(daysBetween("2026-03-01", "2026-04-01")).toBe(31);
    expect(startOfWeek("2026-03-08")).toBe("2026-03-02"); // Sunday → previous Monday
  });
  it("converts local wall time to an instant in a time zone", () => {
    const d = zonedInstant("2026-07-01", 22 * 60 + 30, "America/New_York");
    expect(d.toISOString()).toBe("2026-07-02T02:30:00.000Z");
    expect(minutesOfDay(d, "America/New_York")).toBe(1350);
  });
  it("formats durations", () => {
    expect(duration(452)).toBe("7h 32m");
  });
});

describe("sleep", () => {
  it("uses time in bed minus time awake unless the user gave an estimate", () => {
    expect(sleepMinutes(sleep("2026-03-02", "2026-03-01T23:00:00Z", "2026-03-02T07:00:00Z", { awake_minutes: 20 }))).toBe(460);
    expect(sleepMinutes(sleep("2026-03-02", "2026-03-01T23:00:00Z", "2026-03-02T07:00:00Z", { asleep_minutes: 400 }))).toBe(400);
  });
  it("caps adherence at the goal: oversleeping earns nothing extra", () => {
    expect(sleepAdherence(600, 480)).toBe(1);
    expect(sleepAdherence(240, 480)).toBe(0);
    expect(sleepAdherence(360, 480)).toBe(0.5);
  });
  it("averages bedtimes across midnight correctly", () => {
    expect(averageClock([23 * 60, 60])).toBe(0);
  });
  it("needs 3 nights before reporting consistency", () => {
    const two = [sleep("2026-03-02", "2026-03-01T23:00:00Z", "2026-03-02T07:00:00Z"), sleep("2026-03-03", "2026-03-02T23:00:00Z", "2026-03-03T07:00:00Z")];
    expect(sleepStats(two, 480, "UTC").consistency).toBeNull();
    const three = [...two, sleep("2026-03-04", "2026-03-03T23:00:00Z", "2026-03-04T07:00:00Z")];
    expect(sleepStats(three, 480, "UTC").consistency).toBe(100);
  });
});
