"use client";

import { Check, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { NamedIcon } from "@/components/ui/icon";
import { completionFor, fraction, streaks, weeklyCount } from "@/lib/domain/habits";
import { nowIso, uid } from "@/lib/defaults";
import { cx } from "@/lib/cx";
import type { DayKey, Habit } from "@/lib/types";
import { useDreamr } from "./provider";

/** Complete, undo, or step a habit's amount for a given day. */
export function useHabitActions() {
  const { snap, insert, update, remove } = useDreamr();
  const set = async (habit: Habit, day: DayKey, value: number) => {
    const existing = completionFor(habit.id, day, snap.habit_completions);
    const v = Math.max(0, Math.round(value * 100) / 100);
    if (existing) {
      if (v === 0) return remove("habit_completions", existing.id);
      return update("habit_completions", existing.id, { value: v });
    }
    if (v === 0) return true;
    return insert("habit_completions", { id: uid(), habit_id: habit.id, date: day, value: v, note: null, created_at: nowIso() });
  };
  return { set };
}

export function HabitRow({ habit, day, showStreak = true }: { habit: Habit; day: DayKey; showStreak?: boolean }) {
  const { snap, today } = useDreamr();
  const { set } = useHabitActions();
  const c = completionFor(habit.id, day, snap.habit_completions);
  const f = fraction(habit, c);
  const done = f >= 1;
  const value = c?.value ?? 0;
  const step = habit.goal_type === "duration" ? 5 : 1;
  const st = showStreak ? streaks(habit, today, snap.habit_schedules, snap.habit_completions) : null;

  return (
    <div className={cx("card-soft flex items-center gap-3 p-3 transition", done && "border-lime/30")}>
      <Link href={`/app/grow/${habit.id}`} className="grid size-11 shrink-0 place-items-center rounded-2xl" style={{ background: `${habit.color}22`, color: habit.color }} aria-label={`${habit.name} details`}>
        <NamedIcon name={habit.icon} size={20} />
      </Link>
      <Link href={`/app/grow/${habit.id}`} className="min-w-0 flex-1">
        <p className={cx("truncate font-medium", done && "text-muted line-through decoration-1")}>{habit.name}</p>
        <p className="truncate text-xs text-muted">
          {habit.goal_type === "binary" ? (habit.frequency === "weekly" ? `${weeklyCount(habit, day, snap.habit_completions)} of ${habit.times_per_week} this week` : "Tap the circle when done") : `${value} / ${habit.target} ${habit.unit}`}
          {st && st.current > 0 && ` · ${st.current} ${habit.frequency === "weekly" ? "wk" : "day"} streak`}
        </p>
        {habit.goal_type !== "binary" && (
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bg">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${f * 100}%`, background: done ? "var(--lime)" : habit.color }} />
          </div>
        )}
      </Link>
      {habit.goal_type !== "binary" && !done && (
        <div className="flex items-center gap-1">
          <button className="btn btn-quiet btn-icon !min-h-10 !min-w-10" onClick={() => void set(habit, day, value - step)} disabled={value <= 0} aria-label={`Decrease ${habit.name} by ${step}`}>
            <Minus size={16} />
          </button>
          <button className="btn btn-quiet btn-icon !min-h-10 !min-w-10" onClick={() => void set(habit, day, value + step)} aria-label={`Increase ${habit.name} by ${step}`}>
            <Plus size={16} />
          </button>
        </div>
      )}
      <button
        onClick={() => void set(habit, day, done ? 0 : habit.goal_type === "binary" ? 1 : habit.target)}
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `Mark ${habit.name} not done` : `Complete ${habit.name}`}
        className={cx("grid size-11 shrink-0 place-items-center rounded-full border-2 transition", done ? "animate-pop border-lime bg-lime text-on-lime" : "border-line hover:border-lime")}
      >
        {done && <Check size={20} strokeWidth={3} />}
      </button>
    </div>
  );
}
