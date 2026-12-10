"use client";

import { Bed, Check, MoonStar, Pencil, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useDreamr } from "@/components/app/provider";
import { SleepSheet } from "@/components/app/sleep-form";
import { LineChart } from "@/components/ui/charts";
import { Sheet } from "@/components/ui/modal";
import { Field, Section, Segmented, Stat, Toggle } from "@/components/ui/primitives";
import { Ring } from "@/components/ui/ring";
import { addDays, clock, duration, lastNDays, minutesOfDay, shortDay } from "@/lib/dates";
import { nowIso, uid } from "@/lib/defaults";
import { DEFAULT_ROUTINE, sleepAdherence, sleepMinutes, sleepStats } from "@/lib/domain/sleep";
import { cx } from "@/lib/cx";
import type { RoutineItem, SleepLog } from "@/lib/types";

export default function RecoverPage() {
  const { snap, prefs, today, savePrefs } = useDreamr();
  const tz = prefs.time_zone;
  const goal = prefs.sleep_goal_minutes;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SleepLog | undefined>();
  const [span, setSpan] = useState<14 | 30>(14);

  const logs = useMemo(() => snap.sleep_logs.slice().sort((a, b) => b.date.localeCompare(a.date)), [snap.sleep_logs]);
  const lastNight = logs.find((l) => l.date === today);
  const week = logs.filter((l) => l.date > addDays(today, -7));
  const prevWeek = logs.filter((l) => l.date <= addDays(today, -7) && l.date > addDays(today, -14));
  const stats = sleepStats(week, goal, tz);
  const prev = sleepStats(prevWeek, goal, tz);
  const chart = lastNDays(today, span).map((d) => {
    const l = logs.find((x) => x.date === d);
    return { label: shortDay(d), value: l ? Math.round((sleepMinutes(l) / 60) * 10) / 10 : null };
  });

  const openNew = () => {
    setEditing(undefined);
    setOpen(true);
  };

  return (
    <div className="animate-rise">
      <header className="mb-6">
        <p className="eyebrow !text-blue">Recover</p>
        <h1 className="display mt-1 text-3xl font-semibold sm:text-4xl">Restore your energy.</h1>
        <p className="mt-1 text-muted">Sleep goal {duration(goal)} · target bedtime {clock(prefs.target_bedtime)}</p>
      </header>

      <div className="grid gap-4 md:grid-cols-[1fr_1.2fr]">
        <div className="card flex items-center gap-5 bg-night p-6">
          <Ring value={lastNight ? sleepAdherence(sleepMinutes(lastNight), goal) : 0} size={140} stroke={12} tone="blue" label={lastNight ? `Slept ${duration(sleepMinutes(lastNight))} of ${duration(goal)} goal` : "Last night not logged"} dashed={!lastNight}>
            <div>
              <div className="display num text-2xl font-semibold">{lastNight ? duration(sleepMinutes(lastNight)) : "—"}</div>
              <div className="text-[11px] text-muted">last night</div>
            </div>
          </Ring>
          <div className="flex-1">
            {lastNight ? (
              <>
                <p className="font-semibold">{sleepMinutes(lastNight) >= goal ? "Sleep goal met" : `${duration(goal - sleepMinutes(lastNight))} under your goal`}</p>
                <p className="mt-1 text-sm text-muted">
                  {clock(minutesOfDay(lastNight.bedtime, tz))} → {clock(minutesOfDay(lastNight.wake_time, tz))}
                  {lastNight.quality && ` · quality ${lastNight.quality}/5`}
                </p>
                <button
                  className="btn btn-quiet btn-sm mt-3"
                  onClick={() => {
                    setEditing(lastNight);
                    setOpen(true);
                  }}
                >
                  <Pencil size={14} /> Edit
                </button>
              </>
            ) : (
              <>
                <p className="font-semibold">How did you sleep?</p>
                <p className="mt-1 text-sm text-muted">Log last night to update your Recover ring and Dream Score.</p>
                <button className="btn btn-primary btn-sm mt-3 !bg-blue" onClick={openNew}>
                  <Bed size={16} /> Log sleep
                </button>
              </>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="7-night average" value={duration(stats.avgMinutes)} sub={compare(stats.avgMinutes, prev.avgMinutes)} tone="blue" />
          <Stat label="Nights at goal" value={stats.nights ? `${stats.goalNights}/${stats.nights}` : "—"} sub="last 7 nights logged" />
          <Stat label="Avg bedtime" value={stats.avgBedtime === null ? "—" : clock(stats.avgBedtime)} sub={stats.avgWake === null ? undefined : `wake ${clock(stats.avgWake)}`} />
          <Stat label="Consistency" value={stats.consistency === null ? "—" : `${stats.consistency}`} sub={stats.consistency === null ? "needs 3+ nights" : "100 = same times nightly"} />
        </div>
      </div>

      {stats.avgShortfall !== null && stats.avgShortfall > 5 && (
        <p className="card-soft mt-4 p-4 text-sm">
          <span className="font-semibold">Estimated shortfall:</span> about {duration(stats.avgShortfall)} a night below your goal over your last {stats.nights} logged nights ({duration(stats.avgShortfall * stats.nights)} in total). An earlier bedtime routine tonight is a good place to start.
        </p>
      )}

      <Section className="mt-8" title="Sleep duration" action={<Segmented label="Range" value={span} onChange={setSpan} options={[{ value: 14, label: "14 nights" }, { value: 30, label: "30 nights" }]} />}>
        <div className="card p-4">
          {logs.length ? <LineChart title={`Hours asleep, last ${span} nights`} data={chart} tone="blue" goal={goal / 60} goalLabel={`Goal ${duration(goal)}`} format={(v) => `${Math.round(v * 10) / 10}h`} /> : <p className="py-8 text-center text-sm text-muted">Your sleep trend appears here after you log a few nights.</p>}
        </div>
      </Section>

      <BedtimeRoutine />

      <Section title="Reminders">
        <div className="card space-y-3 p-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target bedtime" htmlFor="tb">
              <input id="tb" type="time" className="field" value={prefs.target_bedtime ?? ""} onChange={(e) => void savePrefs({ target_bedtime: e.target.value || null })} />
            </Field>
            <Field label="Target wake-up" htmlFor="tw">
              <input id="tw" type="time" className="field" value={prefs.target_wake ?? ""} onChange={(e) => void savePrefs({ target_wake: e.target.value || null })} />
            </Field>
          </div>
          <Toggle
            checked={prefs.notifications.bedtime.enabled}
            onChange={(v) => void savePrefs({ notifications: { ...prefs.notifications, bedtime: { ...prefs.notifications.bedtime, enabled: v } } })}
            label={`Bedtime reminder at ${clock(prefs.notifications.bedtime.time)}`}
            description="Shown while Dreamr is open. Change times in Settings."
          />
          <Toggle
            checked={prefs.notifications.morning.enabled}
            onChange={(v) => void savePrefs({ notifications: { ...prefs.notifications, morning: { ...prefs.notifications.morning, enabled: v } } })}
            label={`Wake-up check-in at ${clock(prefs.notifications.morning.time)}`}
          />
          <Link href="/app/settings#notifications" className="text-sm text-purple">
            Notification settings →
          </Link>
        </div>
      </Section>

      <Section title="Sleep log" action={<button className="btn btn-quiet btn-sm" onClick={openNew}><Plus size={16} /> Log a night</button>}>
        {logs.length ? (
          <ul className="card divide-y divide-line">
            {logs.slice(0, 30).map((l) => (
              <li key={l.id}>
                <button
                  className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-raised/50"
                  onClick={() => {
                    setEditing(l);
                    setOpen(true);
                  }}
                >
                  <span>
                    <span className="block font-medium">{shortDay(l.date)}</span>
                    <span className="text-xs text-muted">
                      {clock(minutesOfDay(l.bedtime, tz))} → {clock(minutesOfDay(l.wake_time, tz))}
                      {l.interruptions > 0 && ` · ${l.interruptions} interruptions`}
                      {l.nap_minutes > 0 && ` · nap ${duration(l.nap_minutes)}`}
                    </span>
                  </span>
                  <span className={cx("num font-semibold", sleepMinutes(l) >= goal - 15 ? "text-blue" : "text-text")}>{duration(sleepMinutes(l))}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card-soft p-4 text-sm text-muted">No nights logged yet.</p>
        )}
      </Section>

      <div className="card-soft p-4 text-sm text-muted">
        <p className="flex items-center gap-2 font-medium text-text">
          <MoonStar size={16} className="text-blue" /> About sleep stages
        </p>
        <p className="mt-1">
          Dreamr shows only what you log. Sleep stages, heart rate variability and other biometric measurements appear only when a supported device is connected, and none is connected. Dreamr is a wellness tracker, not a medical device. If you have ongoing sleep problems, talk to a doctor.
        </p>
      </div>

      <SleepSheet open={open} onClose={() => setOpen(false)} existing={editing} date={today} />
    </div>
  );
}

function compare(cur: number | null, prev: number | null): string | undefined {
  if (cur === null || prev === null) return undefined;
  const d = Math.round(cur - prev);
  if (Math.abs(d) < 5) return "about the same as last week";
  return `${d > 0 ? "+" : "−"}${duration(Math.abs(d))} vs last week`;
}

function BedtimeRoutine() {
  const { snap, today, insert, update, toast } = useDreamr();
  const routine = snap.bedtime_routines[0];
  const log = snap.bedtime_routine_logs.find((l) => l.date === today);
  const [editing, setEditing] = useState(false);

  const create = async () => {
    await insert("bedtime_routines", { id: uid(), items: DEFAULT_ROUTINE.map((label) => ({ id: uid(), label })), start_time: "21:30", created_at: nowIso() });
  };

  const toggle = async (item: RoutineItem) => {
    if (!routine) return;
    const done = new Set(log?.completed ?? []);
    const adding = !done.has(item.id);
    if (adding) done.add(item.id);
    else done.delete(item.id);
    const completed = [...done];
    if (log) await update("bedtime_routine_logs", log.id, { completed });
    else await insert("bedtime_routine_logs", { id: uid(), date: today, completed, created_at: nowIso() });
    if (adding && routine.items.every((i) => done.has(i.id))) toast({ tone: "celebrate", title: "Routine complete", body: "Time to recharge. Tomorrow needs you." });
  };

  if (!routine)
    return (
      <Section title="Bedtime routine">
        <div className="card flex flex-col items-start gap-3 bg-night p-5">
          <p className="font-semibold">Build a wind-down routine</p>
          <p className="text-sm text-muted">A few small steps before bed. Start with ours and make it yours.</p>
          <button className="btn btn-primary btn-sm !bg-blue" onClick={() => void create()}>
            <Plus size={16} /> Create my routine
          </button>
        </div>
      </Section>
    );

  const done = new Set(log?.completed ?? []);
  return (
    <Section title="Tonight's routine" action={<button className="btn btn-quiet btn-sm" onClick={() => setEditing(true)}><Pencil size={14} /> Edit</button>}>
      <div className="card bg-night p-4">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="text-muted">Starts {clock(routine.start_time)}</span>
          <span className="num font-semibold">
            {routine.items.filter((i) => done.has(i.id)).length}/{routine.items.length}
          </span>
        </div>
        <ul className="space-y-2">
          {routine.items.map((i) => (
            <li key={i.id}>
              <button role="checkbox" aria-checked={done.has(i.id)} onClick={() => void toggle(i)} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-2 text-left hover:bg-surface/50">
                <span className={cx("grid size-8 place-items-center rounded-full border-2 transition", done.has(i.id) ? "border-blue bg-blue text-white" : "border-line")}>{done.has(i.id) && <Check size={16} strokeWidth={3} />}</span>
                <span className={cx(done.has(i.id) && "text-muted line-through")}>{i.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {editing && <RoutineEditor items={routine.items} start={routine.start_time} onClose={() => setEditing(false)} onSave={(items, start_time) => update("bedtime_routines", routine.id, { items, start_time })} />}
    </Section>
  );
}

function RoutineEditor({ items, start, onClose, onSave }: { items: RoutineItem[]; start: string | null; onClose: () => void; onSave: (items: RoutineItem[], start: string | null) => Promise<boolean> }) {
  const [list, setList] = useState(items);
  const [time, setTime] = useState(start ?? "");
  const [draft, setDraft] = useState("");
  const add = () => {
    if (!draft.trim()) return;
    setList((l) => [...l, { id: uid(), label: draft.trim().slice(0, 80) }]);
    setDraft("");
  };
  return (
    <Sheet open onClose={onClose} title="Edit bedtime routine">
      <div className="space-y-4">
        <Field label="Start time" htmlFor="rt-start">
          <input id="rt-start" type="time" className="field" value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
        <ul className="space-y-2">
          {list.map((i, k) => (
            <li key={i.id} className="flex items-center gap-2">
              <input className="field" value={i.label} onChange={(e) => setList((l) => l.map((x, j) => (j === k ? { ...x, label: e.target.value.slice(0, 80) } : x)))} aria-label={`Step ${k + 1}`} />
              <button className="btn btn-quiet btn-icon" onClick={() => setList((l) => l.filter((_, j) => j !== k))} aria-label={`Remove ${i.label}`}>
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input className="field" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Add a step" />
          <button className="btn btn-quiet" onClick={add} disabled={!draft.trim()}>
            Add
          </button>
        </div>
        <button
          className="btn btn-primary w-full"
          disabled={!list.length || list.some((i) => !i.label.trim())}
          onClick={async () => {
            if (await onSave(list, time || null)) onClose();
          }}
        >
          Save routine
        </button>
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <Trash2 size={12} /> Removing a step keeps past nights&apos; records.
        </p>
      </div>
    </Sheet>
  );
}
