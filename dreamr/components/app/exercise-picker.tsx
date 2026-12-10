"use client";

import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Sheet } from "@/components/ui/modal";
import { Field } from "@/components/ui/primitives";
import { uid } from "@/lib/defaults";
import { LIBRARY, MUSCLES, TRACKING_LABEL, muscleLabel } from "@/lib/exercises";
import { cx } from "@/lib/cx";
import type { Difficulty, Exercise, Muscle, Tracking } from "@/lib/types";
import { useDreamr } from "./provider";

export function useAllExercises(): Exercise[] {
  const { snap } = useDreamr();
  return useMemo(() => [...snap.exercises, ...LIBRARY].sort((a, b) => a.name.localeCompare(b.name)), [snap.exercises]);
}

export function ExerciseFilter({ q, setQ, muscle, setMuscle }: { q: string; setQ: (s: string) => void; muscle: Muscle | "all"; setMuscle: (m: Muscle | "all") => void }) {
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input className="field !pl-10" placeholder="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search exercises" />
      </div>
      <div className="scroll-x" role="group" aria-label="Filter by muscle group">
        <button className="chip" aria-pressed={muscle === "all"} onClick={() => setMuscle("all")}>
          All
        </button>
        {MUSCLES.map((m) => (
          <button key={m.key} className="chip" aria-pressed={muscle === m.key} onClick={() => setMuscle(m.key)}>
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function filterExercises(all: Exercise[], q: string, muscle: Muscle | "all") {
  const s = q.trim().toLowerCase();
  return all.filter((e) => (muscle === "all" || e.primary_muscle === muscle || e.secondary_muscles.includes(muscle)) && (!s || e.name.toLowerCase().includes(s) || e.equipment.toLowerCase().includes(s)));
}

export function ExercisePicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (e: Exercise) => void }) {
  const all = useAllExercises();
  const [q, setQ] = useState("");
  const [muscle, setMuscle] = useState<Muscle | "all">("all");
  const [creating, setCreating] = useState(false);
  const list = filterExercises(all, q, muscle);
  return (
    <Sheet open={open} onClose={onClose} title={creating ? "New exercise" : "Add exercise"}>
      {creating ? (
        <CustomExerciseForm
          initialName={q}
          onDone={(e) => {
            setCreating(false);
            if (e) onPick(e);
          }}
        />
      ) : (
        <>
          <ExerciseFilter q={q} setQ={setQ} muscle={muscle} setMuscle={setMuscle} />
          <ul className="mt-4 max-h-[50dvh] space-y-1 overflow-y-auto">
            {list.map((e) => (
              <li key={e.id}>
                <button onClick={() => onPick(e)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-raised">
                  <span>
                    <span className="block font-medium">{e.name}</span>
                    <span className="block text-xs text-muted">
                      {muscleLabel(e.primary_muscle)} · {e.equipment} {e.user_id && "· Custom"}
                    </span>
                  </span>
                  <Plus size={18} className="shrink-0 text-purple" />
                </button>
              </li>
            ))}
            {!list.length && <li className="p-3 text-sm text-muted">No exercises match.</li>}
          </ul>
          <button className="btn btn-ghost mt-3 w-full" onClick={() => setCreating(true)}>
            <Plus size={16} /> Create a custom exercise
          </button>
        </>
      )}
    </Sheet>
  );
}

export function CustomExerciseForm({ initialName = "", onDone }: { initialName?: string; onDone: (e: Exercise | null) => void }) {
  const { insert } = useDreamr();
  const [name, setName] = useState(initialName);
  const [muscle, setMuscle] = useState<Muscle>("full_body");
  const [tracking, setTracking] = useState<Tracking>("weight_reps");
  const [equipment, setEquipment] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
  const [instructions, setInstructions] = useState("");
  const save = async () => {
    const e: Exercise = { id: uid(), user_id: null, name: name.trim(), primary_muscle: muscle, secondary_muscles: [], equipment: equipment.trim() || "None", instructions: instructions.trim(), difficulty, tracking, media_url: null };
    const { user_id: _u, ...row } = e;
    if (await insert("exercises", row)) onDone(e);
  };
  return (
    <div className="space-y-4">
      <Field label="Name" htmlFor="ex-name">
        <input id="ex-name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
      </Field>
      <Field label="Primary muscle group" htmlFor="ex-muscle">
        <select id="ex-muscle" className="field" value={muscle} onChange={(e) => setMuscle(e.target.value as Muscle)}>
          {MUSCLES.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
      </Field>
      <div>
        <p className="label">How you track it</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TRACKING_LABEL) as Tracking[]).map((t) => (
            <button key={t} className="chip" aria-pressed={tracking === t} onClick={() => setTracking(t)}>
              {TRACKING_LABEL[t]}
            </button>
          ))}
        </div>
      </div>
      <Field label="Equipment" htmlFor="ex-eq">
        <input id="ex-eq" className="field" value={equipment} onChange={(e) => setEquipment(e.target.value)} placeholder="e.g. Dumbbells" maxLength={80} />
      </Field>
      <div>
        <p className="label">Difficulty</p>
        <div className="flex gap-2">
          {(["beginner", "intermediate", "advanced"] as Difficulty[]).map((d) => (
            <button key={d} className={cx("chip capitalize")} aria-pressed={difficulty === d} onClick={() => setDifficulty(d)}>
              {d}
            </button>
          ))}
        </div>
      </div>
      <Field label="Instructions (optional)" htmlFor="ex-ins">
        <textarea id="ex-ins" className="field" value={instructions} onChange={(e) => setInstructions(e.target.value)} maxLength={2000} />
      </Field>
      <div className="flex gap-2">
        <button className="btn btn-ghost flex-1" onClick={() => onDone(null)}>
          Cancel
        </button>
        <button className="btn btn-primary flex-1" disabled={!name.trim()} onClick={() => void save()}>
          Save exercise
        </button>
      </div>
    </div>
  );
}
