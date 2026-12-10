"use client";

import { useRouter } from "next/navigation";
import { dayKey } from "@/lib/dates";
import { nowIso, uid } from "@/lib/defaults";
import { recordsInSession } from "@/lib/domain/workouts";
import { findExercise } from "@/lib/exercises";
import type { Exercise, TemplateExercise, WorkoutCategory, WorkoutSession, WorkoutTemplate } from "@/lib/types";
import { useDreamr } from "./provider";

export function useTrainActions() {
  const router = useRouter();
  const { snap, prefs, insert, update, remove, toast } = useDreamr();

  const addExercise = async (sessionId: string, ex: Pick<Exercise, "id" | "name" | "tracking" | "primary_muscle">, plan?: Partial<TemplateExercise>, at?: number) => {
    const position = at ?? snap.workout_exercises.filter((w) => w.session_id === sessionId).length;
    const weId = uid();
    const ok = await insert("workout_exercises", {
      id: weId,
      session_id: sessionId,
      exercise_id: ex.id,
      name: ex.name,
      tracking: ex.tracking,
      primary_muscle: ex.primary_muscle,
      position,
      rest_sec: plan?.rest_sec ?? (ex.tracking === "weight_reps" ? 90 : 60),
      notes: null,
    });
    if (!ok) return null;
    const sets = Math.max(1, plan?.sets ?? 1);
    for (let i = 0; i < sets; i++) {
      await insert("exercise_sets", {
        id: uid(),
        session_id: sessionId,
        workout_exercise_id: weId,
        position: i,
        reps: plan?.reps ?? null,
        weight_kg: plan?.weight_kg ?? null,
        duration_sec: plan?.duration_sec ?? null,
        distance_m: plan?.distance_m ?? null,
        completed: false,
      });
    }
    return weId;
  };

  const start = async (opts: { name: string; category: WorkoutCategory; template?: WorkoutTemplate }) => {
    const existing = snap.workout_sessions.find((s) => s.status === "active");
    if (existing) {
      toast({ tone: "info", title: "You have a workout in progress", body: "Finish or discard it first." });
      router.push(`/app/train/session/${existing.id}`);
      return;
    }
    const id = uid();
    const at = nowIso();
    const ok = await insert("workout_sessions", {
      id,
      name: opts.name.trim() || "Workout",
      category: opts.category,
      template_id: opts.template?.id ?? null,
      status: "active",
      date: dayKey(at, prefs.time_zone),
      started_at: at,
      ended_at: null,
      duration_minutes: null,
      distance_m: null,
      rpe: null,
      notes: null,
      created_at: at,
    });
    if (!ok) return;
    if (opts.template) {
      for (const [i, te] of opts.template.exercises.entries()) {
        const ex = findExercise(te.exercise_id, snap.exercises);
        await addExercise(id, { id: te.exercise_id, name: te.name, tracking: te.tracking, primary_muscle: ex?.primary_muscle ?? "full_body" }, te, i);
      }
    }
    router.push(`/app/train/session/${id}`);
  };

  /** Removes a session and everything logged in it. */
  const discard = async (sessionId: string) => {
    for (const s of snap.exercise_sets.filter((x) => x.session_id === sessionId)) await remove("exercise_sets", s.id);
    for (const e of snap.workout_exercises.filter((x) => x.session_id === sessionId)) await remove("workout_exercises", e.id);
    for (const p of snap.personal_records.filter((x) => x.session_id === sessionId)) await remove("personal_records", p.id);
    return remove("workout_sessions", sessionId);
  };

  const finish = async (session: WorkoutSession, patch: { rpe: number | null; notes: string | null }) => {
    const ended = nowIso();
    const ok = await update("workout_sessions", session.id, { status: "completed", ended_at: ended, rpe: patch.rpe, notes: patch.notes });
    if (!ok) return false;
    // Record any personal bests from this session.
    const sessions = snap.workout_sessions.map((s) => (s.id === session.id ? { ...s, status: "completed" as const, ended_at: ended } : s));
    const prs = recordsInSession(session.id, sessions, snap.workout_exercises, snap.exercise_sets);
    for (const pr of prs) {
      await insert("personal_records", { id: uid(), exercise_id: pr.exercise_id, exercise_name: pr.exercise_name, kind: pr.kind, value: pr.value, session_id: session.id, date: session.date, created_at: ended });
    }
    router.push(`/app/train/workout/${session.id}?done=1`);
    return true;
  };

  /** Log an activity after the fact (a run, a class, a game). */
  const logActivity = async (a: { name: string; category: WorkoutCategory; date: string; minutes: number | null; distance_m: number | null; rpe: number | null; notes: string | null }) => {
    const id = uid();
    const at = nowIso();
    const ok = await insert("workout_sessions", {
      id,
      name: a.name.trim() || "Activity",
      category: a.category,
      template_id: null,
      status: "completed",
      date: a.date,
      started_at: at,
      ended_at: at,
      duration_minutes: a.minutes,
      distance_m: a.distance_m,
      rpe: a.rpe,
      notes: a.notes,
      created_at: at,
    });
    if (ok) router.push(`/app/train/workout/${id}?done=1`);
  };

  const saveAsTemplate = async (session: WorkoutSession, name: string) => {
    const exercises = snap.workout_exercises
      .filter((e) => e.session_id === session.id)
      .sort((a, b) => a.position - b.position)
      .map((e): TemplateExercise => {
        const sets = snap.exercise_sets.filter((s) => s.workout_exercise_id === e.id).sort((a, b) => a.position - b.position);
        const last = sets.filter((s) => s.completed).at(-1) ?? sets.at(-1);
        return {
          exercise_id: e.exercise_id,
          name: e.name,
          tracking: e.tracking,
          sets: Math.max(1, sets.length),
          reps: last?.reps ?? null,
          weight_kg: last?.weight_kg ?? null,
          duration_sec: last?.duration_sec ?? null,
          distance_m: last?.distance_m ?? null,
          rest_sec: e.rest_sec,
        };
      });
    return insert("workout_templates", { id: uid(), name: name.trim() || session.name, category: session.category, exercises, notes: null, created_at: nowIso() });
  };

  return { start, addExercise, discard, finish, logActivity, saveAsTemplate };
}
