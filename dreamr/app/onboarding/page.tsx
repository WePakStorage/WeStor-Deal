"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useDreamrRaw } from "@/components/app/provider";
import { Logo } from "@/components/brand/logo";
import { NamedIcon } from "@/components/ui/icon";
import { Stepper } from "@/components/ui/primitives";
import { dayKey, duration } from "@/lib/dates";
import { defaultPrefs, defaultProfile, nowIso, uid } from "@/lib/defaults";
import { HABIT_COLORS, HABIT_SUGGESTIONS } from "@/lib/domain/habits";
import { defaultWorkoutDays } from "@/lib/domain/workouts";
import { EXPERIENCE, FOCUS_GOALS } from "@/lib/goals-copy";
import { cx } from "@/lib/cx";
import type { Experience, Habit, Snapshot } from "@/lib/types";

const STEPS = ["name", "goals", "experience", "days", "sleep", "habits", "reminders", "done"] as const;

export default function Onboarding() {
  const router = useRouter();
  const { store, snap, loaded, setSnap } = useDreamrRaw();
  const [i, setI] = useState(0);
  const [name, setName] = useState("");
  const [goals, setGoals] = useState<string[]>([]);
  const [experience, setExperience] = useState<Experience | null>(null);
  const [days, setDays] = useState(3);
  const [sleep, setSleep] = useState(8);
  const [habits, setHabits] = useState<string[]>([]);
  const [reminder, setReminder] = useState<string>("07:30");
  const [remind, setRemind] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loaded && snap.profile?.onboarded_at && snap.prefs) router.replace("/app");
    if (snap.profile?.display_name) setName((n) => n || snap.profile!.display_name);
  }, [loaded, snap, router]);

  const step = STEPS[i]!;
  const next = () => setI((x) => Math.min(STEPS.length - 1, x + 1));
  const back = () => setI((x) => Math.max(0, x - 1));

  const finish = async () => {
    if (!store) return;
    setSaving(true);
    setError(null);
    try {
      const base = defaultProfile(store.userId, name.trim());
      const profile = { ...base, ...(snap.profile ?? {}), display_name: name.trim(), focus_goals: goals, experience, onboarded_at: nowIso() };
      const p = defaultPrefs(store.userId);
      const prefs = {
        ...p,
        ...(snap.prefs ?? {}),
        workouts_per_week: days,
        workout_days: defaultWorkoutDays(days),
        sleep_goal_minutes: Math.round(sleep * 60),
        reminder_time: remind ? reminder : null,
        notifications: { ...p.notifications, morning: { enabled: remind, time: reminder } },
      };
      await store.saveProfile(profile);
      await store.savePrefs(prefs);
      const today = dayKey(new Date(), prefs.time_zone);
      const created: Habit[] = [];
      for (const [k, h] of HABIT_SUGGESTIONS.filter((s) => habits.includes(s.name)).entries()) {
        const row: Habit = {
          id: uid(),
          user_id: store.userId,
          ...h,
          color: HABIT_COLORS[k % HABIT_COLORS.length]!,
          frequency: "daily",
          days_of_week: [],
          times_per_week: 3,
          reminder_time: null,
          start_date: today,
          archived_at: null,
          sort_order: k,
          created_at: nowIso(),
        };
        await store.insert("habits", row);
        created.push(row);
      }
      const nextSnap: Snapshot = { ...snap, profile, prefs, habits: [...snap.habits, ...created] };
      setSnap(nextSnap);
      router.replace("/app");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Try again.");
      setSaving(false);
    }
  };

  const canNext = step === "name" ? name.trim().length > 0 : true;
  const optional = ["goals", "experience", "habits", "reminders"].includes(step);

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pb-8 pt-6">
      <div className="flex items-center justify-between">
        <Logo />
        {step !== "done" && <span className="num text-sm text-muted">{i + 1} / {STEPS.length - 1}</span>}
      </div>
      <div className="mt-5 h-1 overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS.length - 1} aria-valuenow={i}>
        <div className="h-full rounded-full bg-purple transition-all duration-500" style={{ width: `${(i / (STEPS.length - 1)) * 100}%` }} />
      </div>

      <div key={step} className="animate-rise flex flex-1 flex-col justify-center py-10">
        {step === "name" && (
          <Q title="What should we call you?">
            <input
              autoFocus
              className="field !min-h-14 text-lg"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && canNext && next()}
              placeholder="Your first name"
              maxLength={40}
              aria-label="Your name"
            />
          </Q>
        )}
        {step === "goals" && (
          <Q title="What are you working toward?" sub="Pick as many as you like.">
            <div className="flex flex-wrap gap-2">
              {FOCUS_GOALS.map((g) => (
                <button key={g} className="chip" aria-pressed={goals.includes(g)} onClick={() => setGoals((xs) => (xs.includes(g) ? xs.filter((x) => x !== g) : [...xs, g]))}>
                  {goals.includes(g) && <Check size={14} />} {g}
                </button>
              ))}
            </div>
          </Q>
        )}
        {step === "experience" && (
          <Q title="What is your current fitness experience?">
            <div className="space-y-2">
              {EXPERIENCE.map((x) => (
                <button key={x.key} onClick={() => setExperience(x.key)} aria-pressed={experience === x.key} className={cx("card-soft flex w-full items-center justify-between p-4 text-left", experience === x.key && "!border-purple bg-purple-soft")}>
                  <span>
                    <span className="block font-semibold">{x.label}</span>
                    <span className="text-sm text-muted">{x.sub}</span>
                  </span>
                  {experience === x.key && <Check className="text-purple" />}
                </button>
              ))}
            </div>
          </Q>
        )}
        {step === "days" && (
          <Q title="How many days per week do you want to exercise?" sub="Other days become planned rest days. Rest counts.">
            <div className="flex justify-center">
              <Stepper value={days} onChange={setDays} min={0} max={7} label="workout days per week" suffix="days" />
            </div>
          </Q>
        )}
        {step === "sleep" && (
          <Q title="How much sleep are you aiming for?" sub="Most adults do best with 7 to 9 hours.">
            <div className="flex flex-col items-center gap-2">
              <Stepper value={sleep} onChange={setSleep} min={5} max={11} step={0.25} label="hours of sleep" suffix="hours" />
              <span className="text-sm text-muted">{duration(sleep * 60)} a night</span>
            </div>
          </Q>
        )}
        {step === "habits" && (
          <Q title="What habits would you like to build?" sub="Start small. You can add or change these any time.">
            <div className="grid grid-cols-2 gap-2">
              {HABIT_SUGGESTIONS.map((h) => (
                <button key={h.name} onClick={() => setHabits((xs) => (xs.includes(h.name) ? xs.filter((x) => x !== h.name) : [...xs, h.name]))} aria-pressed={habits.includes(h.name)} className={cx("card-soft flex items-center gap-2 p-3 text-left text-sm", habits.includes(h.name) && "!border-purple bg-purple-soft")}>
                  <NamedIcon name={h.icon} className="shrink-0 text-purple" size={16} /> {h.name}
                </button>
              ))}
            </div>
          </Q>
        )}
        {step === "reminders" && (
          <Q title="When would you like your daily reminders?" sub="A gentle nudge for your morning check-in. You can turn on more in Settings.">
            <div className="space-y-3">
              <button onClick={() => setRemind(!remind)} aria-pressed={remind} className={cx("card-soft flex w-full items-center justify-between p-4 text-left", remind && "!border-purple bg-purple-soft")}>
                <span className="font-semibold">Remind me each morning</span>
                <span className={cx("grid size-6 place-items-center rounded-full border-2", remind ? "border-purple bg-purple text-white" : "border-line")}>{remind && <Check size={14} />}</span>
              </button>
              {remind && <input type="time" className="field !min-h-14 text-lg" value={reminder} onChange={(e) => setReminder(e.target.value || "07:30")} aria-label="Reminder time" />}
            </div>
          </Q>
        )}
        {step === "done" && (
          <div className="text-center">
            <div className="animate-pop mx-auto mb-6 grid size-20 place-items-center rounded-full bg-lime text-on-lime">
              <Check size={40} strokeWidth={3} />
            </div>
            <h1 className="display text-4xl font-semibold">Your dream starts today.</h1>
            <p className="mt-3 text-muted">{name.trim() ? `Welcome, ${name.trim()}.` : "Welcome."} Show up daily. We&apos;ll keep track.</p>
            {error && <p className="mt-4 text-sm text-danger">{error}</p>}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        {i > 0 && step !== "done" && (
          <button className="btn btn-quiet btn-icon" onClick={back} aria-label="Back">
            <ArrowLeft size={18} />
          </button>
        )}
        {step === "done" ? (
          <button className="btn btn-lime w-full !min-h-14 text-lg" onClick={() => void finish()} disabled={saving || !store}>
            {saving ? "Setting up…" : "Let's go"}
          </button>
        ) : (
          <>
            {optional && (
              <button className="btn btn-ghost" onClick={next}>
                Skip
              </button>
            )}
            <button className="btn btn-primary ml-auto !min-h-14 flex-1" onClick={next} disabled={!canNext}>
              Continue <ArrowRight size={18} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Q({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="display text-3xl font-semibold sm:text-4xl">{title}</h1>
      {sub && <p className="mt-2 text-muted">{sub}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}
