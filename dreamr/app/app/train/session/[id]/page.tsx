"use client";

import { Check, Plus, Timer, Trash2, X } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { ExercisePicker } from "@/components/app/exercise-picker";
import { useDreamr } from "@/components/app/provider";
import { useTrainActions } from "@/components/app/train-actions";
import { Sheet } from "@/components/ui/modal";
import { Empty, Field } from "@/components/ui/primitives";
import { uid } from "@/lib/defaults";
import { distanceUnit, fromDisplayDistance, fromDisplayWeight, round1, toDisplayDistance, toDisplayWeight, weightUnit } from "@/lib/domain/workouts";
import { categoryLabel, findExercise } from "@/lib/exercises";
import { cx, plural } from "@/lib/cx";
import type { ExerciseSet, Units, WorkoutExercise } from "@/lib/types";

export default function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { snap, prefs, update } = useDreamr();
  const { addExercise, discard, finish } = useTrainActions();
  const session = snap.workout_sessions.find((s) => s.id === id);
  const [picker, setPicker] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (rest && now >= rest.endsAt) {
      setRest(null);
      try {
        navigator.vibrate?.([200, 100, 200]);
      } catch {}
    }
  }, [now, rest]);

  const exercises = useMemo(() => snap.workout_exercises.filter((e) => e.session_id === id).sort((a, b) => a.position - b.position), [snap.workout_exercises, id]);

  if (!session) return <Empty icon={<Timer />} title="Workout not found" body="It may have been discarded." action={<Link href="/app/train" className="btn btn-primary">Back to Train</Link>} />;
  if (session.status === "completed")
    return <Empty icon={<Check />} title="This workout is finished" body="See the summary for your results." action={<Link href={`/app/train/workout/${id}`} className="btn btn-primary">View summary</Link>} />;

  const elapsed = Math.max(0, Math.floor((now - new Date(session.started_at).getTime()) / 1000));
  const setsDone = snap.exercise_sets.filter((s) => s.session_id === id && s.completed).length;

  return (
    <div className="animate-rise">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <input className="display w-full bg-transparent text-2xl font-semibold outline-none sm:text-3xl" defaultValue={session.name} onBlur={(e) => e.target.value.trim() && e.target.value !== session.name && void update("workout_sessions", id, { name: e.target.value.trim() })} aria-label="Workout name" />
          <p className="text-sm text-muted">
            {session.name !== categoryLabel(session.category) && <>{categoryLabel(session.category)} · </>}<span className="num">{fmtClock(elapsed)}</span> · {plural(setsDone, "set")} done
          </p>
        </div>
        <button className="btn btn-quiet btn-icon" onClick={() => setConfirmDiscard(true)} aria-label="Discard workout">
          <Trash2 size={18} />
        </button>
      </div>

      {exercises.length === 0 ? (
        <Empty
          icon={<Plus />}
          title="Add your first exercise"
          body="Pick from the library or create your own. You can also finish without exercises to log a timed session."
          action={
            <button className="btn btn-primary" onClick={() => setPicker(true)}>
              <Plus size={18} /> Add exercise
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {exercises.map((e) => (
            <ExerciseCard key={e.id} we={e} units={prefs.units} onRest={(sec) => setRest({ endsAt: Date.now() + sec * 1000, total: sec })} />
          ))}
          <button className="btn btn-ghost w-full" onClick={() => setPicker(true)}>
            <Plus size={18} /> Add exercise
          </button>
        </div>
      )}

      <div className="sticky bottom-[calc(96px+env(safe-area-inset-bottom))] z-20 mt-6 lg:bottom-6">
        <div className="mx-auto flex max-w-xl items-center gap-2 rounded-full border border-line bg-surface/95 p-2 shadow-2xl backdrop-blur">
          {rest ? (
            <div className="flex flex-1 items-center gap-2 pl-3">
              <Timer size={18} className="text-lime" />
              <span className="num font-semibold">Rest {fmtClock(Math.ceil((rest.endsAt - now) / 1000))}</span>
              <button className="btn btn-quiet btn-sm ml-auto" onClick={() => setRest({ ...rest, endsAt: rest.endsAt + 15000 })}>
                +15s
              </button>
              <button className="btn btn-quiet btn-sm" onClick={() => setRest(null)}>
                Skip
              </button>
            </div>
          ) : (
            <div className="flex flex-1 items-center gap-1 pl-2">
              {[60, 90, 120].map((s) => (
                <button key={s} className="btn btn-quiet btn-sm" onClick={() => setRest({ endsAt: Date.now() + s * 1000, total: s })} aria-label={`Start ${s} second rest timer`}>
                  <Timer size={14} /> {s}s
                </button>
              ))}
            </div>
          )}
          <button className="btn btn-lime" onClick={() => setFinishing(true)}>
            Finish
          </button>
        </div>
      </div>

      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        onPick={(ex) => {
          setPicker(false);
          void addExercise(id, ex);
        }}
      />
      <FinishSheet open={finishing} onClose={() => setFinishing(false)} onFinish={(rpe, notes) => finish(session, { rpe, notes })} />
      <Sheet open={confirmDiscard} onClose={() => setConfirmDiscard(false)} title="Discard this workout?">
        <p className="text-sm text-muted">Everything logged in this session will be deleted. This can&apos;t be undone.</p>
        <div className="mt-5 flex gap-2">
          <button className="btn btn-ghost flex-1" onClick={() => setConfirmDiscard(false)}>
            Keep going
          </button>
          <Link
            href="/app/train"
            className="btn btn-danger flex-1"
            onClick={() => {
              void discard(id);
            }}
          >
            Discard
          </Link>
        </div>
      </Sheet>
    </div>
  );
}

function fmtClock(sec: number) {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

function ExerciseCard({ we, units, onRest }: { we: WorkoutExercise; units: Units; onRest: (sec: number) => void }) {
  const { snap, insert, remove, update } = useDreamr();
  const [info, setInfo] = useState(false);
  const sets = snap.exercise_sets.filter((s) => s.workout_exercise_id === we.id).sort((a, b) => a.position - b.position);
  const ex = findExercise(we.exercise_id, snap.exercises);
  // Last time's numbers, to make progression easy.
  const previous = useMemo(() => {
    const prior = snap.workout_exercises
      .filter((x) => x.exercise_id === we.exercise_id && x.session_id !== we.session_id)
      .map((x) => ({ x, s: snap.workout_sessions.find((s) => s.id === x.session_id) }))
      .filter((p) => p.s?.status === "completed")
      .sort((a, b) => b.s!.started_at.localeCompare(a.s!.started_at))[0];
    return prior ? snap.exercise_sets.filter((s) => s.workout_exercise_id === prior.x.id && s.completed).sort((a, b) => a.position - b.position) : [];
  }, [snap, we]);

  const addSet = () => {
    const last = sets.at(-1);
    void insert("exercise_sets", {
      id: uid(),
      session_id: we.session_id,
      workout_exercise_id: we.id,
      position: (last?.position ?? -1) + 1,
      reps: last?.reps ?? null,
      weight_kg: last?.weight_kg ?? null,
      duration_sec: last?.duration_sec ?? null,
      distance_m: last?.distance_m ?? null,
      completed: false,
    });
  };

  const removeExercise = async () => {
    for (const s of sets) await remove("exercise_sets", s.id);
    await remove("workout_exercises", we.id);
  };

  const cols = we.tracking === "weight_reps" ? [weightUnit(units), "Reps"] : we.tracking === "reps" ? ["Reps"] : we.tracking === "duration" ? ["Seconds"] : [distanceUnit(units), "Min"];

  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button className="min-w-0 text-left" onClick={() => setInfo(true)}>
          <p className="truncate font-semibold">{we.name}</p>
          <p className="text-xs text-muted">Rest {we.rest_sec}s · tap for how-to</p>
        </button>
        <div className="flex items-center gap-1">
          <select className="field !min-h-9 !w-auto !rounded-full !py-0 text-sm" value={we.rest_sec} onChange={(e) => void update("workout_exercises", we.id, { rest_sec: Number(e.target.value) })} aria-label={`Rest time for ${we.name}`}>
            {[30, 45, 60, 90, 120, 180, 240].map((s) => (
              <option key={s} value={s}>
                {s}s rest
              </option>
            ))}
          </select>
          <button className="btn btn-quiet btn-icon !min-h-9 !min-w-9" onClick={() => void removeExercise()} aria-label={`Remove ${we.name}`}>
            <X size={16} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-[2rem_1fr_1fr_2.75rem] items-center gap-2 px-1 text-xs text-muted">
        <span>Set</span>
        <span>{cols[0]}</span>
        <span>{cols[1] ?? ""}</span>
        <span className="text-center">Done</span>
      </div>
      <div className="mt-1 space-y-1.5">
        {sets.map((s, i) => (
          <SetRow key={s.id} set={s} index={i} tracking={we.tracking} units={units} prev={previous[i]} onComplete={() => onRest(we.rest_sec)} />
        ))}
      </div>
      <button className="btn btn-quiet btn-sm mt-3 w-full" onClick={addSet}>
        <Plus size={16} /> Add set
      </button>
      <Sheet open={info} onClose={() => setInfo(false)} title={we.name}>
        <p className="text-sm text-muted">{ex?.equipment}</p>
        <p className="mt-3 leading-relaxed">{ex?.instructions || "No instructions saved for this exercise."}</p>
      </Sheet>
    </div>
  );
}

function SetRow({ set, index, tracking, units, prev, onComplete }: { set: ExerciseSet; index: number; tracking: WorkoutExercise["tracking"]; units: Units; prev?: ExerciseSet; onComplete: () => void }) {
  const { update, remove } = useDreamr();
  const show = (n: number | null, f: (x: number) => number) => (n === null ? "" : String(round1(f(n))));
  const [a, setA] = useState(() =>
    tracking === "weight_reps" ? show(set.weight_kg, (x) => toDisplayWeight(x, units)) : tracking === "reps" ? show(set.reps, (x) => x) : tracking === "duration" ? show(set.duration_sec, (x) => x) : show(set.distance_m, (x) => toDisplayDistance(x, units)),
  );
  const [b, setB] = useState(() => (tracking === "weight_reps" ? show(set.reps, (x) => x) : tracking === "distance" ? show(set.duration_sec, (x) => x / 60) : ""));

  const num = (v: string) => (v.trim() === "" ? null : Number(v));
  const patch = (): Partial<ExerciseSet> => {
    const A = num(a);
    const B = num(b);
    if (tracking === "weight_reps") return { weight_kg: A === null ? null : fromDisplayWeight(A, units), reps: B === null ? null : Math.round(B) };
    if (tracking === "reps") return { reps: A === null ? null : Math.round(A) };
    if (tracking === "duration") return { duration_sec: A === null ? null : Math.round(A) };
    return { distance_m: A === null ? null : fromDisplayDistance(A, units), duration_sec: B === null ? null : Math.round(B * 60) };
  };
  const valid = [a, b].every((v) => v.trim() === "" || (Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) < 100000));
  const commit = () => valid && void update("exercise_sets", set.id, patch());
  const hasValue = a.trim() !== "" && (tracking !== "weight_reps" || b.trim() !== "");

  const placeholderA = prev ? (tracking === "weight_reps" ? show(prev.weight_kg, (x) => toDisplayWeight(x, units)) : tracking === "reps" ? show(prev.reps, (x) => x) : tracking === "duration" ? show(prev.duration_sec, (x) => x) : show(prev.distance_m, (x) => toDisplayDistance(x, units))) : "";
  const placeholderB = prev ? (tracking === "weight_reps" ? show(prev.reps, (x) => x) : tracking === "distance" ? show(prev.duration_sec, (x) => x / 60) : "") : "";

  return (
    <div className={cx("grid grid-cols-[2rem_1fr_1fr_2.75rem] items-center gap-2 rounded-xl px-1 py-0.5 transition", set.completed && "bg-lime-soft")}>
      <button className="num text-sm font-semibold text-muted" onClick={() => void remove("exercise_sets", set.id)} aria-label={`Delete set ${index + 1}`} title="Delete set">
        {index + 1}
      </button>
      <input inputMode="decimal" className={cx("field !min-h-10 num text-center", !valid && "!border-danger")} value={a} placeholder={placeholderA || "0"} onChange={(e) => setA(e.target.value)} onBlur={commit} aria-label={`Set ${index + 1} ${tracking === "weight_reps" ? "weight" : tracking}`} />
      {tracking === "weight_reps" || tracking === "distance" ? (
        <input inputMode="decimal" className="field !min-h-10 num text-center" value={b} placeholder={placeholderB || "0"} onChange={(e) => setB(e.target.value)} onBlur={commit} aria-label={`Set ${index + 1} ${tracking === "weight_reps" ? "reps" : "minutes"}`} />
      ) : (
        <span />
      )}
      <button
        role="checkbox"
        aria-checked={set.completed}
        aria-label={`Set ${index + 1} done`}
        disabled={!set.completed && !hasValue}
        onClick={() => {
          if (!valid) return;
          void update("exercise_sets", set.id, { ...patch(), completed: !set.completed });
          if (!set.completed) onComplete();
        }}
        className={cx("grid size-10 place-items-center rounded-xl border-2 transition disabled:opacity-30", set.completed ? "border-lime bg-lime text-on-lime" : "border-line")}
      >
        <Check size={18} strokeWidth={3} />
      </button>
    </div>
  );
}

function FinishSheet({ open, onClose, onFinish }: { open: boolean; onClose: () => void; onFinish: (rpe: number | null, notes: string | null) => Promise<boolean> }) {
  const [rpe, setRpe] = useState(6);
  const [rated, setRated] = useState(false);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const label = rpe <= 3 ? "Easy" : rpe <= 5 ? "Moderate" : rpe <= 7 ? "Hard" : rpe <= 9 ? "Very hard" : "Max effort";
  return (
    <Sheet open={open} onClose={onClose} title="Finish workout">
      <div className="space-y-5">
        <div>
          <p className="label">How hard did that feel? (optional)</p>
          <input
            type="range"
            min={1}
            max={10}
            value={rpe}
            onChange={(e) => {
              setRpe(Number(e.target.value));
              setRated(true);
            }}
            className="slider"
            style={{ ["--fill" as string]: `${((rpe - 1) / 9) * 100}%` }}
            aria-label="Perceived effort from 1 to 10"
          />
          <p className="mt-1 text-sm text-muted">{rated ? `${rpe}/10 · ${label}` : "Slide to rate your effort"}</p>
        </div>
        <Field label="Notes (optional)" htmlFor="wk-notes">
          <textarea id="wk-notes" className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="How did it go?" maxLength={2000} />
        </Field>
        <button
          className="btn btn-lime w-full"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const ok = await onFinish(rated ? rpe : null, notes.trim() || null);
            if (!ok) setBusy(false);
          }}
        >
          {busy ? "Saving…" : "Finish workout"}
        </button>
      </div>
    </Sheet>
  );
}
