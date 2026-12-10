"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { CustomExerciseForm, ExerciseFilter, filterExercises, useAllExercises } from "@/components/app/exercise-picker";
import { useDreamr } from "@/components/app/provider";
import { Sheet } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/primitives";
import { TRACKING_LABEL, muscleLabel } from "@/lib/exercises";
import type { Exercise, Muscle } from "@/lib/types";
import { plural } from "@/lib/cx";

export default function ExercisesPage() {
  const all = useAllExercises();
  const { remove, snap } = useDreamr();
  const [q, setQ] = useState("");
  const [muscle, setMuscle] = useState<Muscle | "all">("all");
  const [open, setOpen] = useState<Exercise | null>(null);
  const [creating, setCreating] = useState(false);
  const list = filterExercises(all, q, muscle);
  const used = open ? snap.workout_exercises.some((w) => w.exercise_id === open.id) : false;

  return (
    <div className="animate-rise">
      <PageHeader
        title="Exercise library"
        subtitle={plural(all.length, "exercise")}
        action={
          <button className="btn btn-primary btn-sm" onClick={() => setCreating(true)}>
            <Plus size={16} /> Custom exercise
          </button>
        }
      />
      <ExerciseFilter q={q} setQ={setQ} muscle={muscle} setMuscle={setMuscle} />
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {list.map((e) => (
          <li key={e.id}>
            <button className="card-soft flex w-full flex-col items-start p-4 text-left hover:border-purple/40" onClick={() => setOpen(e)}>
              <span className="font-semibold">{e.name}</span>
              <span className="mt-0.5 text-xs text-muted">
                {muscleLabel(e.primary_muscle)}
                {e.secondary_muscles.length > 0 && ` + ${e.secondary_muscles.map(muscleLabel).join(", ")}`} · {e.equipment} · <span className="capitalize">{e.difficulty}</span>
                {!e.id.startsWith("lib:") && " · Custom"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <p className="mt-6 text-center text-muted">No exercises match your filters.</p>}

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""}>
        {open && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="card-soft p-3">
                <dt className="eyebrow">Primary</dt>
                <dd className="mt-1 font-medium">{muscleLabel(open.primary_muscle)}</dd>
              </div>
              <div className="card-soft p-3">
                <dt className="eyebrow">Secondary</dt>
                <dd className="mt-1 font-medium">{open.secondary_muscles.map(muscleLabel).join(", ") || "—"}</dd>
              </div>
              <div className="card-soft p-3">
                <dt className="eyebrow">Equipment</dt>
                <dd className="mt-1 font-medium">{open.equipment}</dd>
              </div>
              <div className="card-soft p-3">
                <dt className="eyebrow">Difficulty · tracking</dt>
                <dd className="mt-1 font-medium capitalize">
                  {open.difficulty} · {TRACKING_LABEL[open.tracking]}
                </dd>
              </div>
            </dl>
            <p className="leading-relaxed">{open.instructions || "No instructions saved."}</p>
            {open.media_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={open.media_url} alt={`${open.name} demonstration`} className="w-full rounded-2xl" />
            ) : (
              <p className="text-xs text-muted">No demonstration media for this exercise yet.</p>
            )}
            {!open.id.startsWith("lib:") && (
              <button
                className="btn btn-danger w-full"
                disabled={used}
                onClick={async () => {
                  if (await remove("exercises", open.id)) setOpen(null);
                }}
              >
                <Trash2 size={16} /> {used ? "Used in workouts, can't delete" : "Delete custom exercise"}
              </button>
            )}
          </div>
        )}
      </Sheet>
      <Sheet open={creating} onClose={() => setCreating(false)} title="New exercise">
        <CustomExerciseForm onDone={() => setCreating(false)} />
      </Sheet>
    </div>
  );
}
