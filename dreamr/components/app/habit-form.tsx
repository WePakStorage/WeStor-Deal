"use client";

import { useState } from "react";
import { NamedIcon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/modal";
import { Field, Stepper } from "@/components/ui/primitives";
import { WEEKDAY_SHORT } from "@/lib/dates";
import { nowIso, uid } from "@/lib/defaults";
import { HABIT_CATEGORIES, HABIT_COLORS, HABIT_ICONS, HABIT_SUGGESTIONS } from "@/lib/domain/habits";
import { cx } from "@/lib/cx";
import type { DayPart, Habit, HabitFrequency, HabitGoalType } from "@/lib/types";
import { useDreamr } from "./provider";

type Draft = Omit<Habit, "id" | "user_id" | "created_at" | "archived_at" | "sort_order">;

export function HabitSheet({ open, onClose, habit }: { open: boolean; onClose: () => void; habit?: Habit }) {
  if (!open) return null;
  return <HabitForm onClose={onClose} habit={habit} />;
}

function HabitForm({ onClose, habit }: { onClose: () => void; habit?: Habit }) {
  const { today, snap, insert, update, toast } = useDreamr();
  const [step, setStep] = useState<"pick" | "edit">(habit ? "edit" : "pick");
  const [d, setD] = useState<Draft>(
    habit ?? {
      name: "",
      category: "Health",
      icon: "check",
      color: HABIT_COLORS[0]!,
      frequency: "daily",
      days_of_week: [1, 2, 3, 4, 5],
      times_per_week: 3,
      goal_type: "binary",
      target: 1,
      unit: "",
      preferred_time: "anytime",
      reminder_time: null,
      start_date: today,
    },
  );
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const valid = d.name.trim().length > 0 && d.target > 0 && (d.frequency !== "custom" || d.days_of_week.length > 0) && (d.goal_type === "binary" || d.unit.trim().length > 0);

  const save = async () => {
    const row = { ...d, name: d.name.trim(), unit: d.goal_type === "binary" ? "" : d.unit.trim(), target: d.goal_type === "binary" ? 1 : d.target };
    const ok = habit ? await update("habits", habit.id, row) : await insert("habits", { ...row, id: uid(), archived_at: null, sort_order: snap.habits.length, created_at: nowIso() });
    if (ok) {
      toast({ tone: "success", title: habit ? "Habit updated" : "Habit added", body: habit ? undefined : "Small steps, every day." });
      onClose();
    }
  };

  return (
    <Sheet open onClose={onClose} title={habit ? "Edit habit" : "New habit"} wide>
      {step === "pick" ? (
        <div>
          <p className="mb-3 text-sm text-muted">Start from an idea or make your own.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {HABIT_SUGGESTIONS.map((s) => (
              <button
                key={s.name}
                className="card-soft flex items-center gap-3 p-3 text-left hover:border-purple/40"
                onClick={() => {
                  set({ ...s });
                  setStep("edit");
                }}
              >
                <NamedIcon name={s.icon} className="text-purple" />
                <span>
                  <span className="block font-medium">{s.name}</span>
                  <span className="text-xs text-muted">{s.goal_type === "binary" ? "Daily check-off" : `${s.target} ${s.unit} a day`}</span>
                </span>
              </button>
            ))}
          </div>
          <button className="btn btn-primary mt-4 w-full" onClick={() => setStep("edit")}>
            Create my own
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <Field label="Habit name" htmlFor="h-name">
            <input id="h-name" className="field" value={d.name} onChange={(e) => set({ name: e.target.value })} maxLength={60} placeholder="e.g. Drink water" />
          </Field>
          <div>
            <p className="label">Icon and color</p>
            <div className="flex flex-wrap gap-2">
              {HABIT_ICONS.map((i) => (
                <button key={i} onClick={() => set({ icon: i })} aria-pressed={d.icon === i} aria-label={`Icon ${i}`} className={cx("grid size-10 place-items-center rounded-xl border", d.icon === i ? "border-purple bg-purple-soft" : "border-line")}>
                  <NamedIcon name={i} size={18} />
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {HABIT_COLORS.map((c) => (
                <button key={c} onClick={() => set({ color: c })} aria-pressed={d.color === c} aria-label={`Color ${c}`} className={cx("size-9 rounded-full border-2", d.color === c ? "border-text" : "border-transparent")} style={{ background: c }} />
              ))}
            </div>
          </div>
          <Field label="Category" htmlFor="h-cat">
            <select id="h-cat" className="field" value={d.category} onChange={(e) => set({ category: e.target.value })}>
              {HABIT_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <div>
            <p className="label">How often</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["daily", "Every day"],
                  ["custom", "Specific days"],
                  ["weekly", "Times per week"],
                ] as [HabitFrequency, string][]
              ).map(([k, l]) => (
                <button key={k} className="chip" aria-pressed={d.frequency === k} onClick={() => set({ frequency: k })}>
                  {l}
                </button>
              ))}
            </div>
            {d.frequency === "custom" && (
              <div className="mt-3 grid grid-cols-7 gap-1.5">
                {WEEKDAY_SHORT.map((w, i) => (
                  <button key={w} className="chip !min-h-10 justify-center !px-0" aria-pressed={d.days_of_week.includes(i)} onClick={() => set({ days_of_week: d.days_of_week.includes(i) ? d.days_of_week.filter((x) => x !== i) : [...d.days_of_week, i].sort() })}>
                    {w}
                  </button>
                ))}
              </div>
            )}
            {d.frequency === "weekly" && (
              <div className="mt-3">
                <Stepper value={d.times_per_week} onChange={(v) => set({ times_per_week: v })} min={1} max={7} label="times per week" suffix="× / week" />
              </div>
            )}
          </div>
          <div>
            <p className="label">Goal</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["binary", "Done / not done"],
                  ["count", "A number"],
                  ["duration", "Minutes"],
                ] as [HabitGoalType, string][]
              ).map(([k, l]) => (
                <button key={k} className="chip" aria-pressed={d.goal_type === k} onClick={() => set({ goal_type: k, unit: k === "duration" ? "min" : k === "count" ? d.unit || "times" : "", target: k === "binary" ? 1 : Math.max(d.target, k === "duration" ? 10 : 1) })}>
                  {l}
                </button>
              ))}
            </div>
            {d.goal_type !== "binary" && (
              <div className="mt-3 grid grid-cols-2 items-end gap-3">
                <Stepper value={d.target} onChange={(v) => set({ target: v })} min={1} max={1000} step={d.goal_type === "duration" ? 5 : 1} label="daily target" />
                <Field label="Unit" htmlFor="h-unit">
                  <input id="h-unit" className="field" value={d.unit} onChange={(e) => set({ unit: e.target.value.slice(0, 20) })} placeholder="glasses, pages…" />
                </Field>
              </div>
            )}
          </div>
          <div>
            <p className="label">Best time</p>
            <div className="flex flex-wrap gap-2">
              {(["morning", "afternoon", "evening", "anytime"] as DayPart[]).map((t) => (
                <button key={t} className="chip capitalize" aria-pressed={d.preferred_time === t} onClick={() => set({ preferred_time: t })}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Reminder (optional)" htmlFor="h-rem" hint="Habit reminders must be on in Settings.">
              <input id="h-rem" type="time" className="field" value={d.reminder_time ?? ""} onChange={(e) => set({ reminder_time: e.target.value || null })} />
            </Field>
            <Field label="Start date" htmlFor="h-start">
              <input id="h-start" type="date" className="field" value={d.start_date} onChange={(e) => e.target.value && set({ start_date: e.target.value })} />
            </Field>
          </div>
          <button className="btn btn-primary w-full" disabled={!valid} onClick={() => void save()}>
            {habit ? "Save changes" : "Add habit"}
          </button>
        </div>
      )}
    </Sheet>
  );
}
