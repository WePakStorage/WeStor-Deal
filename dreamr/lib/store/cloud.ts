import type { SupabaseClient } from "@supabase/supabase-js";
import { emptySnapshot, type ListTable, type Prefs, type Profile, type RowOf, type Snapshot } from "../types";
import type { Store } from "./types";

const LIST_TABLES: ListTable[] = [
  "habits",
  "habit_schedules",
  "habit_completions",
  "sleep_logs",
  "bedtime_routines",
  "bedtime_routine_logs",
  "exercises",
  "workout_templates",
  "workout_sessions",
  "workout_exercises",
  "exercise_sets",
  "personal_records",
  "daily_checkins",
  "user_goals",
  "challenge_participation",
  "user_achievements",
  "dream_scores",
];

/** Turn a Supabase/PostgREST error into something a person can act on. */
function friendly(e: { message?: string; code?: string } | null): Error {
  const msg = e?.message ?? "Something went wrong.";
  if (e?.code === "23505") return new Error("That's already saved.");
  if (e?.code === "23514" || msg.includes("violates check constraint")) return new Error("Some of those values aren't allowed. Check them and try again.");
  if (msg.includes("plan_limit")) return new Error(msg.replace(/^.*plan_limit:\s*/, ""));
  if (msg.includes("JWT") || e?.code === "PGRST301") return new Error("Your session expired. Sign in again.");
  if (msg.toLowerCase().includes("fetch")) return new Error("Can't reach Dreamr right now. Check your connection.");
  return new Error(msg);
}

async function all<T>(q: PromiseLike<{ data: T[] | null; error: { message: string; code?: string } | null }>): Promise<T[]> {
  const { data, error } = await q;
  if (error) throw friendly(error);
  return data ?? [];
}

export function cloudStore(sb: SupabaseClient, userId: string, email: string | null): Store {
  return {
    mode: "cloud",
    userId,
    email,
    async load() {
      const snap = emptySnapshot();
      const [profile, prefs, sub, ...lists] = await Promise.all([
        sb.from("profiles").select("*").eq("id", userId).maybeSingle(),
        sb.from("user_preferences").select("*").eq("user_id", userId).maybeSingle(),
        sb.from("subscriptions").select("user_id,status,plan,interval,current_period_end").eq("user_id", userId).maybeSingle(),
        ...LIST_TABLES.map((t) => all(sb.from(t).select("*").eq("user_id", userId).limit(50_000))),
      ]);
      if (profile.error) throw friendly(profile.error);
      if (prefs.error) throw friendly(prefs.error);
      snap.profile = profile.data as Profile | null;
      snap.prefs = prefs.data as Prefs | null;
      snap.subscription = (sub.data as Snapshot["subscription"]) ?? null;
      LIST_TABLES.forEach((t, i) => {
        (snap[t] as unknown[]) = lists[i] as unknown[];
      });
      return snap;
    },
    async insert<T extends ListTable>(table: T, row: RowOf<T>) {
      const { error } = await sb.from(table).insert(row);
      if (error) throw friendly(error);
    },
    async update<T extends ListTable>(table: T, id: string, patch: Partial<RowOf<T>>) {
      const { error } = await sb.from(table).update(patch as Record<string, unknown>).eq("id", id);
      if (error) throw friendly(error);
    },
    async remove(table, id) {
      const { error } = await sb.from(table).delete().eq("id", id);
      if (error) throw friendly(error);
    },
    async saveProfile(p) {
      const { error } = await sb.from("profiles").upsert(p);
      if (error) throw friendly(error);
    },
    async savePrefs(p) {
      const { error } = await sb.from("user_preferences").upsert(p);
      if (error) throw friendly(error);
    },
    async reset() {},
  };
}
