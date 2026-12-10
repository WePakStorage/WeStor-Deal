"use client";

import { useEffect } from "react";
import { parseHM, weekday } from "@/lib/dates";
import { isScheduled, completionFor, isComplete } from "@/lib/domain/habits";
import type { NotificationPrefs } from "@/lib/types";
import { useDreamr } from "./provider";

/**
 * Opt-in reminders delivered while Dreamr is open (in-app toast, plus a system notification
 * if the user granted browser permission). Background push needs a push service and server
 * scheduler, which aren't configured, so nothing is sent when the app is closed.
 */

const MESSAGES = {
  workout: { title: "Time to train", body: "Your future self is counting on you." },
  habit: { title: "Habit check", body: "A little progress is still progress." },
  bedtime: { title: "Wind down", body: "Time to recharge. Tomorrow needs you." },
  morning: { title: "Good morning", body: "Take 30 seconds for your morning check-in." },
  weekly: { title: "Your week in review is ready", body: "See what you built this week." },
} as const;

type Cat = keyof typeof MESSAGES;

export function inQuietHours(now: number, n: NotificationPrefs): boolean {
  const s = parseHM(n.quiet_start);
  const e = parseHM(n.quiet_end);
  if (s === null || e === null || s === e) return false;
  return s < e ? now >= s && now < e : now >= s || now < e;
}

export function Reminders() {
  const { prefs, today, nowMinutes, ix, snap, toast } = useDreamr();

  useEffect(() => {
    const n = prefs.notifications;
    const due: Cat[] = [];
    const at = (t: string) => {
      const m = parseHM(t);
      return m !== null && nowMinutes >= m && nowMinutes < m + 30;
    };
    // Only remind when there's actually something to do.
    if (n.workout.enabled && at(n.workout.time) && prefs.workout_days.includes(weekday(today)) && !(ix.sessionsByDay.get(today)?.length)) due.push("workout");
    if (n.habit.enabled && at(n.habit.time)) {
      const open = snap.habits.filter((h) => isScheduled(h, today, snap.habit_schedules) && !isComplete(h, completionFor(h.id, today, snap.habit_completions)));
      if (open.length) due.push("habit");
    }
    if (n.bedtime.enabled && at(n.bedtime.time)) due.push("bedtime");
    if (n.morning.enabled && at(n.morning.time) && !snap.daily_checkins.some((c) => c.date === today && c.kind === "morning")) due.push("morning");
    if (n.weekly.enabled && at(n.weekly.time) && weekday(today) === n.weekly.weekday) due.push("weekly");

    // Per-habit reminder times.
    if (n.habit.enabled && !inQuietHours(nowMinutes, n)) {
      for (const h of snap.habits) {
        if (!h.reminder_time || h.archived_at || !at(h.reminder_time)) continue;
        if (!isScheduled(h, today, snap.habit_schedules) || isComplete(h, completionFor(h.id, today, snap.habit_completions))) continue;
        const key = `dreamr:reminded:habit-${h.id}:${today}`;
        try {
          if (localStorage.getItem(key)) continue;
          localStorage.setItem(key, "1");
        } catch {
          continue;
        }
        toast({ tone: "info", title: h.name, body: "A little progress is still progress." });
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          try {
            new Notification(h.name, { body: "A little progress is still progress.", icon: "/icon.svg", tag: `dreamr-habit-${h.id}` });
          } catch {}
        }
      }
    }

    for (const cat of due) {
      // Bedtime reminders are exempt: winding down is the point of quiet hours.
      if (cat !== "bedtime" && inQuietHours(nowMinutes, n)) continue;
      const key = `dreamr:reminded:${cat}:${today}`;
      try {
        if (localStorage.getItem(key)) continue;
        localStorage.setItem(key, "1");
      } catch {
        continue;
      }
      const msg = MESSAGES[cat];
      toast({ tone: "info", title: msg.title, body: msg.body });
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
          new Notification(msg.title, { body: msg.body, icon: "/icon.svg", tag: `dreamr-${cat}` });
        } catch {
          // Some mobile browsers only allow notifications from a service worker.
        }
      }
    }
  }, [prefs, today, nowMinutes, ix, snap, toast]);

  return null;
}
