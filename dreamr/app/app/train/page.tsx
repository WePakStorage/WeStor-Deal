"use client";

import { BookOpen, ChevronRight, Dumbbell, History, Pencil, Play, Plus, Timer, Trash2, Trophy } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ExercisePicker } from "@/components/app/exercise-picker";
import { useDreamr } from "@/components/app/provider";
import { useTrainActions } from "@/components/app/train-actions";
import { BarChart, Heatmap, LineChart } from "@/components/ui/charts";
import { Sheet } from "@/components/ui/modal";
import { Empty, Field, PageHeader, ProGate, Section, Segmented, Stat } from "@/components/ui/primitives";
import { addDays, duration, lastNDays, shortDay, startOfWeek } from "@/lib/dates";
import { nowIso, uid } from "@/lib/defaults";
import { PR_LABEL, bests, distanceUnit, e1rm, fmtPR, fmtWeight, fromDisplayDistance, fromDisplayWeight, round1, sessionMinutes, toDisplayWeight, volume, weightUnit } from "@/lib/domain/workouts";
import { CATEGORIES, MUSCLES, categoryLabel } from "@/lib/exercises";
import type { TemplateExercise, WorkoutCategory, WorkoutTemplate } from "@/lib/types";
import { plural } from "@/lib/cx";

export default function TrainPage() {
  return (
    <Suspense>
      <Train />
    </Suspense>
  );
}

function Train() {
  const { snap, prefs, today, limits, remove } = useDreamr();
  const { start } = useTrainActions();
  const params = useSearchParams();
  const router = useRouter();
  const [startOpen, setStartOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [routine, setRoutine] = useState<WorkoutTemplate | "new" | null>(null);
  useEffect(() => {
    if (params.get("start") === "1") {
      setStartOpen(true);
      router.replace("/app/train");
    }
  }, [params, router]);

  const active = snap.workout_sessions.find((s) => s.status === "active");
  const done = useMemo(() => snap.workout_sessions.filter((s) => s.status === "completed").sort((a, b) => b.date.localeCompare(a.date) || b.started_at.localeCompare(a.started_at)), [snap.workout_sessions]);

  return (
    <div className="animate-rise">
      <PageHeader
        title="Train"
        subtitle="Build your body."
        action={
          <Link href="/app/train/exercises" className="btn btn-ghost btn-sm">
            <BookOpen size={16} /> Exercise library
          </Link>
        }
      />

      {active && (
        <Link href={`/app/train/session/${active.id}`} className="card mb-6 flex items-center gap-4 border-purple/50 p-4">
          <span className="grid size-11 place-items-center rounded-2xl bg-purple text-white">
            <Timer size={20} />
          </span>
          <span className="flex-1">
            <span className="block font-semibold">{active.name} in progress</span>
            <span className="text-sm text-muted">Tap to resume</span>
          </span>
          <ChevronRight className="text-muted" />
        </Link>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <button className="card flex items-center gap-4 p-5 text-left transition hover:border-purple/50" onClick={() => setStartOpen(true)}>
          <span className="grid size-12 place-items-center rounded-2xl bg-purple text-white">
            <Play size={22} />
          </span>
          <span>
            <span className="block text-lg font-semibold">Start a workout</span>
            <span className="text-sm text-muted">Log sets live with a rest timer</span>
          </span>
        </button>
        <button className="card flex items-center gap-4 p-5 text-left transition hover:border-purple/50" onClick={() => setLogOpen(true)}>
          <span className="grid size-12 place-items-center rounded-2xl bg-raised text-text">
            <History size={22} />
          </span>
          <span>
            <span className="block text-lg font-semibold">Log a past activity</span>
            <span className="text-sm text-muted">A run, a class, a game</span>
          </span>
        </button>
      </div>

      <Section
        className="mt-8"
        title="Routines"
        action={
          <button className="btn btn-quiet btn-sm" onClick={() => setRoutine("new")} disabled={snap.workout_templates.length >= limits.routines}>
            <Plus size={16} /> New routine
          </button>
        }
      >
        {snap.workout_templates.length >= limits.routines && <div className="mb-3"><ProGate feature={`More than ${limits.routines} routines`} /></div>}
        {snap.workout_templates.length ? (
          <div className="scroll-x -mx-4 px-4 sm:mx-0 sm:px-0">
            {snap.workout_templates.map((t) => (
              <div key={t.id} className="card flex w-64 flex-col p-4">
                <p className="font-semibold">{t.name}</p>
                <p className="text-xs text-muted">
                  {categoryLabel(t.category)} · {plural(t.exercises.length, "exercise")}
                </p>
                <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted">{t.exercises.map((e) => e.name).join(", ") || "No exercises yet"}</p>
                <div className="mt-3 flex gap-2">
                  <button className="btn btn-primary btn-sm flex-1" onClick={() => void start({ name: t.name, category: t.category, template: t })}>
                    <Play size={14} /> Start
                  </button>
                  <button className="btn btn-quiet btn-icon !min-h-9 !min-w-9" onClick={() => setRoutine(t)} aria-label={`Edit ${t.name}`}>
                    <Pencil size={14} />
                  </button>
                  <button className="btn btn-quiet btn-icon !min-h-9 !min-w-9" onClick={() => void remove("workout_templates", t.id)} aria-label={`Delete ${t.name}`}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="card-soft p-4 text-sm text-muted">Save a routine to start the same workout in one tap. Create one here, or save any finished workout as a routine.</p>
        )}
      </Section>

      {done.length === 0 ? (
        <Empty icon={<Dumbbell />} title="No workouts yet" body="Your first workout is the hardest one to start. It doesn't need to be long. Just show up." action={<button className="btn btn-primary" onClick={() => setStartOpen(true)}><Play size={16} /> Start your first workout</button>} />
      ) : (
        <>
          <Analytics />
          <Records />
          <Section title="History">
            <ul className="card divide-y divide-line">
              {done.slice(0, 25).map((s) => (
                <li key={s.id}>
                  <Link href={`/app/train/workout/${s.id}`} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 hover:bg-raised/50">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{s.name}</span>
                      <span className="text-xs text-muted">
                        {shortDay(s.date)} · {categoryLabel(s.category)}
                      </span>
                    </span>
                    <span className="num text-sm text-muted">{duration(sessionMinutes(s))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}

      <StartSheet open={startOpen} onClose={() => setStartOpen(false)} />
      <LogSheet open={logOpen} onClose={() => setLogOpen(false)} today={today} units={prefs.units} />
      {routine && <RoutineSheet template={routine === "new" ? null : routine} onClose={() => setRoutine(null)} />}
    </div>
  );
}

function StartSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { start } = useTrainActions();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<WorkoutCategory>("strength");
  return (
    <Sheet open={open} onClose={onClose} title="Start a workout">
      <div className="space-y-4">
        <Field label="Name (optional)" htmlFor="sw-name">
          <input id="sw-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={categoryLabel(category)} maxLength={80} />
        </Field>
        <div>
          <p className="label">Type</p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c.key} className="chip" aria-pressed={category === c.key} onClick={() => setCategory(c.key)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <button
          className="btn btn-primary w-full"
          onClick={() => {
            onClose();
            void start({ name: name || categoryLabel(category), category });
          }}
        >
          <Play size={16} /> Start
        </button>
      </div>
    </Sheet>
  );
}

function LogSheet({ open, onClose, today, units }: { open: boolean; onClose: () => void; today: string; units: "metric" | "imperial" }) {
  const { logActivity } = useTrainActions();
  const [category, setCategory] = useState<WorkoutCategory>("running");
  const [name, setName] = useState("");
  const [date, setDate] = useState(today);
  const [mins, setMins] = useState("30");
  const [dist, setDist] = useState("");
  const [rpe, setRpe] = useState("");
  const [notes, setNotes] = useState("");
  const timed = CATEGORIES.find((c) => c.key === category)?.timed;
  const bad = !date || date > today || !mins || Number(mins) <= 0 || Number(mins) > 1440 || (dist !== "" && !(Number(dist) >= 0)) || (rpe !== "" && (Number(rpe) < 1 || Number(rpe) > 10));
  return (
    <Sheet open={open} onClose={onClose} title="Log an activity">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button key={c.key} className="chip" aria-pressed={category === c.key} onClick={() => setCategory(c.key)}>
              {c.label}
            </button>
          ))}
        </div>
        <Field label="Name (optional)" htmlFor="la-name">
          <input id="la-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={categoryLabel(category)} maxLength={80} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" htmlFor="la-date">
            <input id="la-date" type="date" className="field" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Minutes" htmlFor="la-min">
            <input id="la-min" inputMode="numeric" className="field" value={mins} onChange={(e) => setMins(e.target.value.replace(/\D/g, ""))} />
          </Field>
          {timed && (
            <Field label={`Distance (${distanceUnit(units)})`} htmlFor="la-dist">
              <input id="la-dist" inputMode="decimal" className="field" value={dist} onChange={(e) => setDist(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="Optional" />
            </Field>
          )}
          <Field label="Effort 1–10" htmlFor="la-rpe">
            <input id="la-rpe" inputMode="numeric" className="field" value={rpe} onChange={(e) => setRpe(e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="Optional" />
          </Field>
        </div>
        <Field label="Notes" htmlFor="la-notes">
          <textarea id="la-notes" className="field" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} />
        </Field>
        <button
          className="btn btn-primary w-full"
          disabled={bad}
          onClick={() => {
            onClose();
            void logActivity({ name: name || categoryLabel(category), category, date, minutes: Number(mins), distance_m: dist ? fromDisplayDistance(Number(dist), units) : null, rpe: rpe ? Number(rpe) : null, notes: notes.trim() || null });
          }}
        >
          Save activity
        </button>
      </div>
    </Sheet>
  );
}

function RoutineSheet({ template, onClose }: { template: WorkoutTemplate | null; onClose: () => void }) {
  const { insert, update, prefs } = useDreamr();
  const units = prefs.units;
  const [name, setName] = useState(template?.name ?? "");
  const [category, setCategory] = useState<WorkoutCategory>(template?.category ?? "strength");
  const [items, setItems] = useState<TemplateExercise[]>(template?.exercises ?? []);
  const [picker, setPicker] = useState(false);
  const setItem = (i: number, p: Partial<TemplateExercise>) => setItems((xs) => xs.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const save = async () => {
    const row = { name: name.trim(), category, exercises: items, notes: null };
    const ok = template ? await update("workout_templates", template.id, row) : await insert("workout_templates", { id: uid(), created_at: nowIso(), ...row });
    if (ok) onClose();
  };
  return (
    <Sheet open onClose={onClose} title={template ? "Edit routine" : "New routine"} wide>
      <div className="space-y-4">
        <Field label="Routine name" htmlFor="rt-name">
          <input id="rt-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Upper body A" maxLength={80} />
        </Field>
        <select className="field" value={category} onChange={(e) => setCategory(e.target.value as WorkoutCategory)} aria-label="Routine type">
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
        <ul className="space-y-2">
          {items.map((it, i) => (
            <li key={i} className="card-soft p-3">
              <div className="flex items-center justify-between">
                <p className="font-medium">{it.name}</p>
                <button className="btn btn-quiet btn-icon !min-h-8 !min-w-8" onClick={() => setItems((xs) => xs.filter((_, k) => k !== i))} aria-label={`Remove ${it.name}`}>
                  <Trash2 size={14} />
                </button>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <NumIn label="Sets" value={it.sets} onChange={(v) => setItem(i, { sets: Math.max(1, Math.min(20, Math.round(v ?? 1))) })} />
                {(it.tracking === "weight_reps" || it.tracking === "reps") && <NumIn label="Reps" value={it.reps} onChange={(v) => setItem(i, { reps: v === null ? null : Math.round(v) })} />}
                {it.tracking === "weight_reps" && <NumIn label={weightUnit(units)} value={it.weight_kg === null ? null : round1(toDisplayWeight(it.weight_kg, units))} onChange={(v) => setItem(i, { weight_kg: v === null ? null : fromDisplayWeight(v, units) })} />}
                {it.tracking === "duration" && <NumIn label="Seconds" value={it.duration_sec} onChange={(v) => setItem(i, { duration_sec: v === null ? null : Math.round(v) })} />}
              </div>
            </li>
          ))}
        </ul>
        <button className="btn btn-ghost w-full" onClick={() => setPicker(true)}>
          <Plus size={16} /> Add exercise
        </button>
        <button className="btn btn-primary w-full" disabled={!name.trim()} onClick={() => void save()}>
          Save routine
        </button>
      </div>
      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        onPick={(e) => {
          setPicker(false);
          setItems((xs) => [...xs, { exercise_id: e.id, name: e.name, tracking: e.tracking, sets: 3, reps: e.tracking === "weight_reps" || e.tracking === "reps" ? 10 : null, weight_kg: null, duration_sec: e.tracking === "duration" ? 30 : null, distance_m: null, rest_sec: e.tracking === "weight_reps" ? 90 : 60 }]);
        }}
      />
    </Sheet>
  );
}

function NumIn({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  const [v, setV] = useState(value === null ? "" : String(value));
  return (
    <label className="text-xs text-muted">
      {label}
      <input
        inputMode="decimal"
        className="field !min-h-10 mt-1 num"
        value={v}
        onChange={(e) => setV(e.target.value.replace(/[^0-9.]/g, ""))}
        onBlur={() => onChange(v === "" ? null : Number(v))}
      />
    </label>
  );
}

function Analytics() {
  const { snap, prefs, today } = useDreamr();
  const done = snap.workout_sessions.filter((s) => s.status === "completed");
  const last30 = addDays(today, -29);
  const recent = done.filter((s) => s.date >= last30);
  const recentIds = new Set(recent.map((s) => s.id));
  const recentSets = snap.exercise_sets.filter((x) => recentIds.has(x.session_id));
  const durations = recent.map(sessionMinutes).filter((x): x is number => x !== null);

  const weeks = Array.from({ length: 12 }, (_, i) => addDays(startOfWeek(today), -7 * (11 - i)));
  const freq = weeks.map((w) => ({ label: shortDay(w), tip: `Week of ${shortDay(w)}`, value: done.filter((s) => s.date >= w && s.date <= addDays(w, 6)).length }));

  const muscleSets = MUSCLES.map((m) => {
    const ids = new Set(snap.workout_exercises.filter((e) => e.primary_muscle === m.key && recentIds.has(e.session_id)).map((e) => e.id));
    return { ...m, n: recentSets.filter((x) => x.completed && ids.has(x.workout_exercise_id)).length };
  }).filter((m) => m.n > 0);
  const maxSets = Math.max(1, ...muscleSets.map((m) => m.n));

  const days = lastNDays(today, 91).map((d) => ({ date: d, value: done.some((s) => s.date === d) ? 1 : 0 }));

  // Exercise progression.
  const tracked = useMemo(() => {
    const ids = new Map<string, string>();
    for (const e of snap.workout_exercises) if (e.tracking === "weight_reps") ids.set(e.exercise_id, e.name);
    return [...ids.entries()];
  }, [snap.workout_exercises]);
  const [ex, setEx] = useState<string>("");
  const exId = ex || tracked[0]?.[0] || "";
  const prog = useMemo(() => {
    const sessions = done.slice().sort((a, b) => a.started_at.localeCompare(b.started_at));
    return sessions
      .map((s) => {
        const weIds = snap.workout_exercises.filter((e) => e.session_id === s.id && e.exercise_id === exId).map((e) => e.id);
        const best = snap.exercise_sets.filter((x) => weIds.includes(x.workout_exercise_id) && x.completed && x.weight_kg && x.reps && x.reps <= 12).reduce((a, x) => Math.max(a, e1rm(x.weight_kg!, x.reps!)), 0);
        return best ? { label: shortDay(s.date), value: round1(toDisplayWeight(best, prefs.units)) } : null;
      })
      .filter((x): x is { label: string; value: number } => x !== null)
      .slice(-20);
  }, [done, snap, exId, prefs.units]);

  return (
    <Section title="Your training">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total workouts" value={done.length} />
        <Stat label="Last 30 days" value={recent.length} sub={`${round1((recent.length / 30) * 7)} per week`} />
        <Stat label="Avg duration" value={durations.length ? duration(durations.reduce((a, b) => a + b, 0) / durations.length) : "—"} sub="last 30 days" />
        <Stat label="Volume" value={fmtWeight(volume(recentSets), prefs.units)} sub="last 30 days" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <p className="mb-2 text-sm font-semibold">Workouts per week (last 12 weeks)</p>
          <BarChart title="Workouts per week, last 12 weeks" data={freq} goal={prefs.workouts_per_week} goalLabel="Goal" />
        </div>
        <div className="card p-4">
          <p className="mb-3 text-sm font-semibold">Sets by muscle group (last 30 days)</p>
          {muscleSets.length ? (
            <ul className="space-y-2.5">
              {muscleSets.map((m) => (
                <li key={m.key} className="grid grid-cols-[5.5rem_1fr_2rem] items-center gap-3 text-sm">
                  <span className="text-muted">{m.label}</span>
                  <span className="h-2.5 rounded-full bg-raised">
                    <span className="block h-full rounded-full bg-purple" style={{ width: `${(m.n / maxSets) * 100}%` }} />
                  </span>
                  <span className="num text-right">{m.n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Log sets in a workout to see which muscle groups you train.</p>
          )}
        </div>
        <div className="card p-4">
          <p className="mb-3 text-sm font-semibold">Training days (last 13 weeks)</p>
          <Heatmap title="Days with a workout, last 13 weeks" days={days} tone="purple" format={(v) => (v ? "Workout" : "No workout")} />
        </div>
        <div className="card p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">Strength progression</p>
            {tracked.length > 0 && (
              <select className="field !min-h-9 !w-auto max-w-[60%] !py-0 text-sm" value={exId} onChange={(e) => setEx(e.target.value)} aria-label="Exercise">
                {tracked.map(([id, n]) => (
                  <option key={id} value={id}>
                    {n}
                  </option>
                ))}
              </select>
            )}
          </div>
          {prog.length >= 2 ? (
            <LineChart title={`Estimated one-rep max over time (${weightUnit(prefs.units)})`} data={prog} format={(v) => `${round1(v)}`} min={Math.floor(Math.min(...prog.map((p) => p.value)) * 0.9)} />
          ) : (
            <p className="text-sm text-muted">Log the same weighted exercise in two workouts to see your progression (estimated one-rep max, from sets of 12 reps or fewer).</p>
          )}
        </div>
      </div>
    </Section>
  );
}

function Records() {
  const { snap, prefs } = useDreamr();
  const [kind, setKind] = useState<"strength" | "other">("strength");
  const all = [...bests(snap.workout_sessions, snap.workout_exercises, snap.exercise_sets).values()];
  const list = all.filter((b) => (kind === "strength" ? b.kind === "weight" || b.kind === "e1rm" : b.kind !== "weight" && b.kind !== "e1rm")).sort((a, b) => a.exercise_name.localeCompare(b.exercise_name));
  if (!all.length) return null;
  return (
    <Section
      title="Personal records"
      action={
        <Segmented
          label="Record type"
          value={kind}
          onChange={setKind}
          options={[
            { value: "strength", label: "Strength" },
            { value: "other", label: "Reps, time, distance" },
          ]}
        />
      }
    >
      {list.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {list.map((b) => (
            <li key={`${b.exercise_id}|${b.kind}`} className="card-soft flex items-center gap-3 p-3">
              <Trophy size={18} className="shrink-0 text-lime" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{b.exercise_name}</span>
                <span className="text-xs text-muted">
                  {PR_LABEL[b.kind]} · {shortDay(b.date)}
                </span>
              </span>
              <span className="num font-semibold">{fmtPR(b.kind, b.value, prefs.units)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">No records of this type yet.</p>
      )}
    </Section>
  );
}
