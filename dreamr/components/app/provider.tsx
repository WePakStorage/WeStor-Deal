"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { config } from "@/lib/config";
import { dayKey, minutesOfDay } from "@/lib/dates";
import { defaultPrefs, nowIso, uid } from "@/lib/defaults";
import { ACHIEVEMENTS, achievementName, earnedAchievements } from "@/lib/domain/engage";
import { buildIndex, scoreDay, type Index } from "@/lib/domain/score";
import { LIMITS, isProStatus, type PlanLimits } from "@/lib/plans";
import { cloudStore } from "@/lib/store/cloud";
import { localStore } from "@/lib/store/local";
import type { Store } from "@/lib/store/types";
import { supabaseBrowser } from "@/lib/supabase";
import { emptySnapshot, type ListTable, type Prefs, type Profile, type RowOf, type Snapshot } from "@/lib/types";
import { ToastHost, type Toast } from "@/components/ui/toast";

interface Ctx {
  ready: boolean;
  mode: "local" | "cloud";
  email: string | null;
  userId: string;
  snap: Snapshot;
  profile: Profile;
  prefs: Prefs;
  today: string;
  nowMinutes: number;
  ix: Index;
  isPro: boolean;
  limits: PlanLimits;
  insert<T extends ListTable>(table: T, row: Omit<RowOf<T>, "user_id">): Promise<boolean>;
  update<T extends ListTable>(table: T, id: string, patch: Partial<RowOf<T>>): Promise<boolean>;
  remove(table: ListTable, id: string): Promise<boolean>;
  saveProfile(patch: Partial<Profile>): Promise<boolean>;
  savePrefs(patch: Partial<Prefs>): Promise<boolean>;
  toast(t: Omit<Toast, "id">): void;
  reload(): Promise<void>;
  resetLocal(): Promise<void>;
}

const DreamrContext = createContext<Ctx | null>(null);

export function useDreamr(): Ctx {
  const c = useContext(DreamrContext);
  if (!c) throw new Error("useDreamr must be used inside <DreamrProvider>");
  return c;
}

/** Same as useDreamr, for pages that render before onboarding (no profile yet). */
export function useDreamrRaw() {
  return useContext(RawContext);
}

interface Raw {
  store: Store | null;
  snap: Snapshot;
  loaded: boolean;
  error: string | null;
  setSnap: (s: Snapshot) => void;
}
const RawContext = createContext<Raw>({ store: null, snap: emptySnapshot(), loaded: false, error: null, setSnap: () => {} });

/**
 * Loads the signed-in user's data once (or this browser's local data), keeps it in memory,
 * and writes every change through the store with an optimistic update that rolls back on error.
 */
export function DreamrProvider({ children, requireOnboarded = true }: { children: ReactNode; requireOnboarded?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [store, setStore] = useState<Store | null>(null);
  const [snap, setSnapState] = useState<Snapshot>(emptySnapshot);
  const snapRef = useRef(snap);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [clockTick, setClockTick] = useState(() => Date.now());

  const setSnap = useCallback((s: Snapshot) => {
    snapRef.current = s;
    setSnapState(s);
  }, []);

  const toast = useCallback((t: Omit<Toast, "id">) => {
    const id = uid();
    setToasts((xs) => [...xs, { ...t, id }]);
    setTimeout(() => setToasts((xs) => xs.filter((x) => x.id !== id)), t.tone === "celebrate" ? 6000 : 3500);
  }, []);

  const load = useCallback(async () => {
    setError(null);
    try {
      let s: Store;
      if (config.cloud) {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) {
          router.replace(`/login?next=${encodeURIComponent(pathname)}`);
          return;
        }
        s = cloudStore(sb, data.user.id, data.user.email ?? null);
      } else s = localStore();
      setStore(s);
      setSnap(await s.load());
      setLoaded(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your data.");
    }
  }, [router, pathname, setSnap]);

  useEffect(() => {
    void load();
    // Load once per mount; navigation inside the app keeps the same provider.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep "today" current across midnight.
  useEffect(() => {
    const t = setInterval(() => setClockTick(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const needsOnboarding = loaded && (!snap.profile?.onboarded_at || !snap.prefs);
  useEffect(() => {
    if (requireOnboarded && needsOnboarding) router.replace("/onboarding");
  }, [requireOnboarded, needsOnboarding, router]);

  // Theme.
  const theme = snap.prefs?.theme ?? "dark";
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("dreamr:theme", theme);
    } catch {}
  }, [theme]);

  const raw: Raw = { store, snap, loaded, error, setSnap };

  if (error)
    return (
      <RawContext.Provider value={raw}>
        <div className="grid min-h-dvh place-items-center p-6">
          <div className="card max-w-md p-6 text-center">
            <p className="text-lg font-semibold">We couldn&apos;t load your data</p>
            <p className="mt-2 text-sm text-muted">{error}</p>
            <button className="btn btn-primary mt-5" onClick={() => void load()}>
              Try again
            </button>
          </div>
        </div>
      </RawContext.Provider>
    );

  if (!loaded || !store) return <RawContext.Provider value={raw}><LoadingScreen /></RawContext.Provider>;
  if (!requireOnboarded || needsOnboarding) return <RawContext.Provider value={raw}>{needsOnboarding && requireOnboarded ? <LoadingScreen /> : children}<ToastHost toasts={toasts} /></RawContext.Provider>;

  return (
    <RawContext.Provider value={raw}>
      <Inner store={store} snap={snap} snapRef={snapRef} setSnap={setSnap} toast={toast} reload={load} clockTick={clockTick}>
        {children}
      </Inner>
      <ToastHost toasts={toasts} />
    </RawContext.Provider>
  );
}

function Inner({
  store,
  snap,
  snapRef,
  setSnap,
  toast,
  reload,
  clockTick,
  children,
}: {
  store: Store;
  snap: Snapshot;
  snapRef: React.MutableRefObject<Snapshot>;
  setSnap: (s: Snapshot) => void;
  toast: (t: Omit<Toast, "id">) => void;
  reload: () => Promise<void>;
  clockTick: number;
  children: ReactNode;
}) {
  const profile = snap.profile!;
  const prefs = snap.prefs ?? defaultPrefs(store.userId);
  const tz = prefs.time_zone;
  const today = dayKey(clockTick, tz);
  const nowMinutes = minutesOfDay(new Date(clockTick), tz);
  const ix = useMemo(() => buildIndex(snap, prefs, today), [snap, prefs, today]);
  const isPro = config.billing && isProStatus(snap.subscription?.status) && snap.subscription?.plan === "pro";
  const limits = LIMITS[isPro ? "pro" : "free"];

  const fail = useCallback(
    (e: unknown, before: Snapshot) => {
      setSnap(before);
      toast({ tone: "error", title: "Not saved", body: e instanceof Error ? e.message : "Something went wrong. Try again." });
      return false;
    },
    [setSnap, toast],
  );

  const insert = useCallback(
    async <T extends ListTable>(table: T, row: Omit<RowOf<T>, "user_id">) => {
      const before = snapRef.current;
      const full = { ...row, user_id: store.userId } as RowOf<T>;
      setSnap({ ...before, [table]: [...(before[table] as RowOf<T>[]), full] });
      try {
        await store.insert(table, full);
        return true;
      } catch (e) {
        return fail(e, before);
      }
    },
    [store, setSnap, snapRef, fail],
  );

  const update = useCallback(
    async <T extends ListTable>(table: T, id: string, patch: Partial<RowOf<T>>) => {
      const before = snapRef.current;
      setSnap({ ...before, [table]: (before[table] as (RowOf<T> & { id: string })[]).map((r) => (r.id === id ? { ...r, ...patch } : r)) });
      try {
        await store.update(table, id, patch);
        return true;
      } catch (e) {
        return fail(e, before);
      }
    },
    [store, setSnap, snapRef, fail],
  );

  const remove = useCallback(
    async (table: ListTable, id: string) => {
      const before = snapRef.current;
      setSnap({ ...before, [table]: (before[table] as { id: string }[]).filter((r) => r.id !== id) });
      try {
        await store.remove(table, id);
        return true;
      } catch (e) {
        return fail(e, before);
      }
    },
    [store, setSnap, snapRef, fail],
  );

  const saveProfile = useCallback(
    async (patch: Partial<Profile>) => {
      const before = snapRef.current;
      const next = { ...before.profile!, ...patch };
      setSnap({ ...before, profile: next });
      try {
        await store.saveProfile(next);
        return true;
      } catch (e) {
        return fail(e, before);
      }
    },
    [store, setSnap, snapRef, fail],
  );

  const savePrefs = useCallback(
    async (patch: Partial<Prefs>) => {
      const before = snapRef.current;
      const next = { ...(before.prefs ?? defaultPrefs(store.userId)), ...patch, updated_at: nowIso() };
      setSnap({ ...before, prefs: next });
      try {
        await store.savePrefs(next);
        return true;
      } catch (e) {
        return fail(e, before);
      }
    },
    [store, setSnap, snapRef, fail],
  );

  // Unlock achievements the data now supports (and celebrate them).
  const earned = useMemo(() => earnedAchievements(snap, ix), [snap, ix]);
  const unlocking = useRef(new Set<string>());
  useEffect(() => {
    const have = new Set(snap.user_achievements.map((a) => a.achievement_key));
    for (const key of earned) {
      if (have.has(key) || unlocking.current.has(key)) continue;
      unlocking.current.add(key);
      const def = ACHIEVEMENTS.find((a) => a.key === key);
      void insert("user_achievements", { id: uid(), achievement_key: key, unlocked_at: nowIso() }).then((ok) => {
        if (ok && def && prefs.notifications.achievements.enabled) toast({ tone: "celebrate", title: `Achievement unlocked: ${achievementName(def, profile.crown_title)}`, body: def.description });
      });
    }
  }, [earned, snap.user_achievements, insert, toast, prefs.notifications.achievements.enabled, profile.crown_title]);

  // Keep a stored snapshot of today's Dream Score (the live value is always recomputed from logs).
  const todayScore = useMemo(() => scoreDay(ix, today), [ix, today]);
  const scoreSig = `${today}|${todayScore.score}|${todayScore.provisional}`;
  const lastSig = useRef<string | null>(null);
  useEffect(() => {
    if (lastSig.current === scoreSig) return;
    const t = setTimeout(() => {
      lastSig.current = scoreSig;
      const components = Object.fromEntries(todayScore.components.map((c) => [c.key, { points: c.points, max: c.max, status: c.status }]));
      const existing = snapRef.current.dream_scores.find((r) => r.date === today);
      if (existing) {
        if (existing.score === todayScore.score && existing.provisional === todayScore.provisional) return;
        void store.update("dream_scores", existing.id, { score: todayScore.score, provisional: todayScore.provisional, components, updated_at: nowIso() }).catch(() => {});
        setSnap({ ...snapRef.current, dream_scores: snapRef.current.dream_scores.map((r) => (r.id === existing.id ? { ...r, score: todayScore.score, provisional: todayScore.provisional, components } : r)) });
      } else if (todayScore.score !== null) {
        const row = { id: uid(), user_id: store.userId, date: today, score: todayScore.score, provisional: todayScore.provisional, components, updated_at: nowIso() };
        setSnap({ ...snapRef.current, dream_scores: [...snapRef.current.dream_scores, row] });
        void store.insert("dream_scores", row).catch(() => {});
      }
    }, 1500);
    return () => clearTimeout(t);
  }, [scoreSig, todayScore, today, store, setSnap, snapRef]);

  const value: Ctx = {
    ready: true,
    mode: store.mode,
    email: store.email,
    userId: store.userId,
    snap,
    profile,
    prefs,
    today,
    nowMinutes,
    ix,
    isPro,
    limits,
    insert,
    update,
    remove,
    saveProfile,
    savePrefs,
    toast,
    reload,
    resetLocal: async () => {
      await store.reset();
      window.location.href = "/";
    },
  };
  return <DreamrContext.Provider value={value}>{children}</DreamrContext.Provider>;
}

export function LoadingScreen() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <div className="size-10 animate-spin rounded-full border-2 border-line border-t-purple" />
        <span className="text-sm text-muted">Loading Dreamr…</span>
      </div>
    </div>
  );
}
