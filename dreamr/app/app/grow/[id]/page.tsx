"use client";

import { Archive, ArchiveRestore, Pause, Pencil, Play, Sprout, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { HabitSheet } from "@/components/app/habit-form";
import { useHabitActions } from "@/components/app/habit-row";
import { useDreamr } from "@/components/app/provider";
import { Heatmap } from "@/components/ui/charts";
import { NamedIcon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/modal";
import { Empty, Section, Stat } from "@/components/ui/primitives";
import { WEEKDAY_SHORT, addDays, lastNDays, shortDay } from "@/lib/dates";
import { nowIso, uid } from "@/lib/defaults";
import { completionFor, completionRate, fraction, isPaused, isScheduled, streaks } from "@/lib/domain/habits";
import { cx } from "@/lib/cx";

export default function HabitDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { snap, today, update, insert, remove, limits, toast } = useDreamr();
  const { set } = useHabitActions();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const h = snap.habits.find((x) => x.id === id);
  if (!h) return <Empty icon={<Sprout />} title="Habit not found" body="It may have been deleted." action={<Link href="/app/grow" className="btn btn-primary">Back to Grow</Link>} />;

  const s = streaks(h, today, snap.habit_schedules, snap.habit_completions);
  const week = completionRate(h, addDays(today, -6), today, snap.habit_schedules, snap.habit_completions);
  const month = completionRate(h, addDays(today, -29), today, snap.habit_schedules, snap.habit_completions);
  const paused = isPaused(h, today, snap.habit_schedules);
  const pause = snap.habit_schedules.find((x) => x.habit_id === h.id && x.kind === "pause" && x.start_date <= today && (x.end_date === null || x.end_date >= today));
  const history = snap.habit_completions.filter((c) => c.habit_id === h.id).sort((a, b) => b.date.localeCompare(a.date));
  const days = lastNDays(today, 182).map((d) => ({
    date: d,
    value: d < h.start_date ? null : isScheduled(h, d, snap.habit_schedules) || completionFor(h.id, d, snap.habit_completions) ? fraction(h, completionFor(h.id, d, snap.habit_completions)) : null,
  }));
  const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)}%`);
  const liveCount = snap.habits.filter((x) => !x.archived_at).length;

  const togglePause = async () => {
    if (pause) {
      // End the pause yesterday so today counts again; drop it entirely if it started today.
      if (pause.start_date >= today) await remove("habit_schedules", pause.id);
      else await update("habit_schedules", pause.id, { end_date: addDays(today, -1) });
      toast({ tone: "success", title: "Habit resumed" });
    } else {
      await insert("habit_schedules", { id: uid(), habit_id: h.id, kind: "pause", start_date: today, end_date: null, created_at: nowIso() });
      toast({ tone: "success", title: "Habit paused", body: "Your streak and history are kept." });
    }
  };

  return (
    <div className="animate-rise">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-4">
          <span className="grid size-14 place-items-center rounded-2xl" style={{ background: `${h.color}22`, color: h.color }}>
            <NamedIcon name={h.icon} size={26} />
          </span>
          <div>
            <h1 className="display text-2xl font-semibold sm:text-3xl">{h.name}</h1>
            <p className="text-sm text-muted">
              {h.category} · {h.frequency === "daily" ? "Every day" : h.frequency === "weekly" ? `${h.times_per_week}× a week` : h.days_of_week.map((d) => WEEKDAY_SHORT[d]).join(", ")}
              {h.goal_type !== "binary" && ` · ${h.target} ${h.unit}`}
              {h.archived_at ? " · Archived" : paused ? " · Paused" : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-quiet btn-sm" onClick={() => setEditing(true)}>
            <Pencil size={14} /> Edit
          </button>
          {!h.archived_at && (
            <button className="btn btn-quiet btn-sm" onClick={() => void togglePause()}>
              {pause ? <Play size={14} /> : <Pause size={14} />} {pause ? "Resume" : "Pause"}
            </button>
          )}
          <button
            className="btn btn-quiet btn-sm"
            disabled={!!h.archived_at && liveCount >= limits.habits}
            onClick={() => void update("habits", h.id, { archived_at: h.archived_at ? null : nowIso() })}
          >
            {h.archived_at ? <ArchiveRestore size={14} /> : <Archive size={14} />} {h.archived_at ? "Restore" : "Archive"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Current streak" value={s.current} sub={h.frequency === "weekly" ? "weeks" : "scheduled days"} tone="lime" />
        <Stat label="Longest streak" value={s.longest} />
        <Stat label="Last 7 days" value={pct(week)} />
        <Stat label="Last 30 days" value={pct(month)} />
      </div>

      <Section className="mt-8" title="Last 6 months">
        <div className="card p-4">
          <Heatmap title={`${h.name}, completion over the last 6 months`} days={days} tone="lime" />
          <p className="mt-2 text-xs text-muted">Dashed squares weren&apos;t scheduled (or were paused or rest days). They never break a streak.</p>
        </div>
      </Section>

      <Section title="Edit the last two weeks">
        <div className="grid grid-cols-7 gap-1.5">
          {lastNDays(today, 14).map((d) => {
            const c = completionFor(h.id, d, snap.habit_completions);
            const f = fraction(h, c);
            const sched = isScheduled(h, d, snap.habit_schedules) || h.frequency === "weekly";
            return (
              <button
                key={d}
                onClick={() => void set(h, d, f >= 1 ? 0 : h.goal_type === "binary" ? 1 : h.target)}
                disabled={d < h.start_date}
                aria-pressed={f >= 1}
                aria-label={`${shortDay(d)}: ${f >= 1 ? "done" : "not done"}`}
                className={cx("flex min-h-16 flex-col items-center justify-center rounded-2xl border text-xs transition disabled:opacity-30", f >= 1 ? "border-lime bg-lime-soft" : f > 0 ? "border-lime/40" : sched ? "border-line" : "border-dashed border-line text-muted")}
              >
                <span className="text-muted">{WEEKDAY_SHORT[new Date(`${d}T12:00:00Z`).getUTCDay()]}</span>
                <span className="num text-base font-semibold">{Number(d.slice(8))}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted">Tap a day to mark it done or not done.</p>
      </Section>

      <Section title="History">
        {history.length ? (
          <ul className="card divide-y divide-line">
            {history.slice(0, 60).map((c) => (
              <li key={c.id} className="flex min-h-12 items-center justify-between px-4 py-2 text-sm">
                <span>{shortDay(c.date)}</span>
                <span className="num text-muted">{h.goal_type === "binary" ? "Done" : `${c.value} / ${h.target} ${h.unit}`}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card-soft p-4 text-sm text-muted">No completions yet. Today is a great day to start.</p>
        )}
      </Section>

      <button className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
        <Trash2 size={16} /> Delete habit
      </button>

      <HabitSheet open={editing} onClose={() => setEditing(false)} habit={h} />
      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this habit?">
        <p className="text-sm text-muted">This deletes the habit and all {history.length} completions. To keep your history, archive it instead.</p>
        <div className="mt-5 flex gap-2">
          <button
            className="btn btn-ghost flex-1"
            onClick={async () => {
              await update("habits", h.id, { archived_at: nowIso() });
              setConfirmDelete(false);
            }}
          >
            Archive instead
          </button>
          <button
            className="btn btn-danger flex-1"
            onClick={async () => {
              router.push("/app/grow");
              for (const c of history) await remove("habit_completions", c.id);
              for (const x of snap.habit_schedules.filter((x) => x.habit_id === h.id)) await remove("habit_schedules", x.id);
              await remove("habits", h.id);
            }}
          >
            Delete
          </button>
        </div>
      </Sheet>
    </div>
  );
}
