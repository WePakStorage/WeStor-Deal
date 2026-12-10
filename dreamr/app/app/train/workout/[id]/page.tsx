"use client";

import { Copy, Dumbbell, Pencil, Trash2, Trophy } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, use, useState } from "react";
import { useDreamr } from "@/components/app/provider";
import { useTrainActions } from "@/components/app/train-actions";
import { Sheet } from "@/components/ui/modal";
import { Empty, Field, Stat } from "@/components/ui/primitives";
import { duration, formatDay } from "@/lib/dates";
import { PR_LABEL, fmtDistance, fmtPR, fmtWeight, sessionDistance, sessionMinutes, volume } from "@/lib/domain/workouts";
import { categoryLabel } from "@/lib/exercises";
import { plural } from "@/lib/cx";

export default function WorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense>
      <Summary id={id} />
    </Suspense>
  );
}

function Summary({ id }: { id: string }) {
  const done = useSearchParams().get("done") === "1";
  const router = useRouter();
  const { snap, prefs, update, toast } = useDreamr();
  const { discard, saveAsTemplate } = useTrainActions();
  const [edit, setEdit] = useState(false);
  const [del, setDel] = useState(false);
  const s = snap.workout_sessions.find((x) => x.id === id);
  if (!s) return <Empty icon={<Dumbbell />} title="Workout not found" body="It may have been deleted." action={<Link href="/app/train" className="btn btn-primary">Back to Train</Link>} />;

  const exercises = snap.workout_exercises.filter((e) => e.session_id === id).sort((a, b) => a.position - b.position);
  const sets = snap.exercise_sets.filter((x) => x.session_id === id);
  const doneSets = sets.filter((x) => x.completed);
  const prs = snap.personal_records.filter((p) => p.session_id === id);
  const mins = sessionMinutes(s);
  const dist = sessionDistance(s, sets);
  const vol = volume(sets);
  const reps = doneSets.reduce((a, x) => a + (x.reps ?? 0), 0);

  return (
    <div className="animate-rise">
      {done && (
        <div className="card mb-6 overflow-hidden border-lime/30 p-6 text-center">
          <div className="animate-pop mx-auto mb-3 grid size-16 place-items-center rounded-full bg-lime text-on-lime">
            <Trophy size={30} />
          </div>
          <h1 className="display text-3xl font-semibold">You showed up.</h1>
          <p className="display text-xl text-muted">That&apos;s what matters.</p>
        </div>
      )}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            {formatDay(s.date)} · {categoryLabel(s.category)}
          </p>
          <h2 className="display text-2xl font-semibold">{s.name}</h2>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-quiet btn-sm" onClick={() => setEdit(true)}>
            <Pencil size={16} /> Edit
          </button>
          {exercises.length > 0 && (
            <button
              className="btn btn-quiet btn-sm"
              onClick={async () => {
                if (await saveAsTemplate(s, s.name)) toast({ tone: "success", title: "Saved as a routine", body: "Start it any time from Train." });
              }}
            >
              <Copy size={16} /> Save as routine
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Duration" value={duration(mins)} />
        {exercises.length > 0 && <Stat label="Sets" value={doneSets.length} sub={plural(exercises.length, "exercise")} />}
        {vol > 0 && <Stat label="Volume" value={fmtWeight(vol, prefs.units)} sub={`${reps} reps`} />}
        {dist > 0 && <Stat label="Distance" value={fmtDistance(dist, prefs.units)} />}
        <Stat label="Effort" value={s.rpe ? `${s.rpe}/10` : "—"} />
      </div>

      {prs.length > 0 && (
        <div className="card mt-5 border-lime/30 p-5">
          <p className="flex items-center gap-2 font-semibold text-lime">
            <Trophy size={18} /> {prs.length === 1 ? "New personal record" : `${prs.length} new personal records`}
          </p>
          <ul className="mt-3 space-y-1.5">
            {prs.map((p) => (
              <li key={p.id} className="flex justify-between text-sm">
                <span>
                  {p.exercise_name} <span className="text-muted">· {PR_LABEL[p.kind]}</span>
                </span>
                <span className="num font-semibold">{fmtPR(p.kind, p.value, prefs.units)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {exercises.length > 0 && (
        <div className="card mt-5 divide-y divide-line">
          {exercises.map((e) => {
            const es = sets.filter((x) => x.workout_exercise_id === e.id && x.completed).sort((a, b) => a.position - b.position);
            return (
              <div key={e.id} className="p-4">
                <p className="font-semibold">{e.name}</p>
                <p className="mt-1 text-sm text-muted num">
                  {es.length
                    ? es
                        .map((x) =>
                          e.tracking === "weight_reps"
                            ? `${fmtWeight(x.weight_kg, prefs.units)} × ${x.reps}`
                            : e.tracking === "reps"
                              ? `${x.reps} reps`
                              : e.tracking === "duration"
                                ? `${x.duration_sec}s`
                                : fmtDistance(x.distance_m, prefs.units),
                        )
                        .join("  ·  ")
                    : "No completed sets"}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {s.notes && (
        <div className="card-soft mt-5 p-4">
          <p className="eyebrow">Notes</p>
          <p className="mt-1 whitespace-pre-wrap">{s.notes}</p>
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/app" className="btn btn-primary">
          Back to Today
        </Link>
        <Link href="/app/train" className="btn btn-ghost">
          Train
        </Link>
        <button className="btn btn-danger ml-auto" onClick={() => setDel(true)}>
          <Trash2 size={16} /> Delete
        </button>
      </div>

      <EditSheet open={edit} onClose={() => setEdit(false)} name={s.name} notes={s.notes} rpe={s.rpe} minutes={s.duration_minutes ?? mins} date={s.date} onSave={(p) => update("workout_sessions", s.id, p)} />
      <Sheet open={del} onClose={() => setDel(false)} title="Delete this workout?">
        <p className="text-sm text-muted">This removes the workout, its sets and any records it set.</p>
        <div className="mt-5 flex gap-2">
          <button className="btn btn-ghost flex-1" onClick={() => setDel(false)}>
            Cancel
          </button>
          <button
            className="btn btn-danger flex-1"
            onClick={async () => {
              router.push("/app/train");
              await discard(s.id);
            }}
          >
            Delete
          </button>
        </div>
      </Sheet>
    </div>
  );
}

function EditSheet({ open, onClose, name, notes, rpe, minutes, date, onSave }: { open: boolean; onClose: () => void; name: string; notes: string | null; rpe: number | null; minutes: number | null; date: string; onSave: (p: { name: string; notes: string | null; rpe: number | null; duration_minutes: number | null; date: string }) => Promise<boolean> }) {
  const [n, setN] = useState(name);
  const [no, setNo] = useState(notes ?? "");
  const [r, setR] = useState(rpe ? String(rpe) : "");
  const [m, setM] = useState(minutes !== null ? String(minutes) : "");
  const [d, setD] = useState(date);
  return (
    <Sheet open={open} onClose={onClose} title="Edit workout">
      <div className="space-y-4">
        <Field label="Name" htmlFor="ew-name">
          <input id="ew-name" className="field" value={n} onChange={(e) => setN(e.target.value)} maxLength={80} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Date" htmlFor="ew-date">
            <input id="ew-date" type="date" className="field" value={d} onChange={(e) => setD(e.target.value)} />
          </Field>
          <Field label="Minutes" htmlFor="ew-min">
            <input id="ew-min" inputMode="numeric" className="field" value={m} onChange={(e) => setM(e.target.value.replace(/\D/g, ""))} />
          </Field>
          <Field label="Effort 1–10" htmlFor="ew-rpe">
            <input id="ew-rpe" inputMode="numeric" className="field" value={r} onChange={(e) => setR(e.target.value.replace(/\D/g, "").slice(0, 2))} />
          </Field>
        </div>
        <Field label="Notes" htmlFor="ew-notes">
          <textarea id="ew-notes" className="field" value={no} onChange={(e) => setNo(e.target.value)} maxLength={2000} />
        </Field>
        <button
          className="btn btn-primary w-full"
          disabled={!n.trim() || !d || (r !== "" && (Number(r) < 1 || Number(r) > 10)) || (m !== "" && Number(m) > 1440)}
          onClick={async () => {
            if (await onSave({ name: n.trim(), notes: no.trim() || null, rpe: r ? Number(r) : null, duration_minutes: m ? Number(m) : null, date: d })) onClose();
          }}
        >
          Save
        </button>
      </div>
    </Sheet>
  );
}
