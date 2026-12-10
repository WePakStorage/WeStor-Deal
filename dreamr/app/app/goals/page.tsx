"use client";

import { Check, Flag, Minus, Plus, Target, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useDreamr } from "@/components/app/provider";
import { Sheet } from "@/components/ui/modal";
import { Empty, Field, PageHeader, ProGate, Section, Stepper, Toggle } from "@/components/ui/primitives";
import { addDays, daysBetween, shortDay } from "@/lib/dates";
import { nowIso, uid } from "@/lib/defaults";
import { CHALLENGES, GOAL_METRICS, challengeProgress, goalProgress, type ChallengeDef } from "@/lib/domain/engage";
import { cx } from "@/lib/cx";
import type { ChallengeRules, GoalMetric, UserGoal } from "@/lib/types";

export default function GoalsPage() {
  const { snap } = useDreamr();
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState<ChallengeDef | null>(null);
  const goals = snap.user_goals.filter((g) => !g.archived_at);
  const active = snap.challenge_participation.filter((c) => c.status === "active");
  const past = snap.challenge_participation.filter((c) => c.status !== "active");

  return (
    <div className="animate-rise">
      <PageHeader
        title="Goals & challenges"
        subtitle="Milestones that matter to you."
        action={
          <button className="btn btn-primary btn-sm" onClick={() => setCreating(true)}>
            <Plus size={16} /> New goal
          </button>
        }
      />

      <Section title="Your goals">
        {goals.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {goals.map((g) => (
              <GoalCard key={g.id} g={g} />
            ))}
          </div>
        ) : (
          <Empty icon={<Target />} title="Set a milestone" body="Complete 20 workouts this month, read every day for 30 days, walk 100 miles. Progress counts itself from what you log." action={<button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> Create a goal</button>} />
        )}
      </Section>

      {active.length > 0 && (
        <Section title="Active challenges">
          <div className="space-y-3">
            {active.map((c) => (
              <ActiveChallenge key={c.id} id={c.id} />
            ))}
          </div>
        </Section>
      )}

      <Section title="Challenges">
        <div className="scroll-x -mx-4 px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-3">
          {CHALLENGES.map((c) => (
            <div key={c.key} className="card flex w-72 flex-col p-5 sm:w-auto">
              <div className="flex items-center justify-between">
                <span className="display num text-3xl font-semibold text-purple">{c.days}</span>
                {c.pro && <span className="rounded-full bg-purple-soft px-2.5 py-0.5 text-xs font-semibold text-purple">Pro</span>}
              </div>
              <p className="mt-2 font-semibold">{c.name}</p>
              <p className="mt-1 flex-1 text-sm text-muted">{c.description}</p>
              <p className="mt-2 text-xs text-muted">Includes {c.grace} recovery days. Planned rest days never count against you.</p>
              <button className="btn btn-ghost btn-sm mt-4" onClick={() => setJoining(c)} disabled={active.some((a) => a.challenge_key === c.key)}>
                {active.some((a) => a.challenge_key === c.key) ? "In progress" : "Start challenge"}
              </button>
            </div>
          ))}
        </div>
      </Section>

      {past.length > 0 && (
        <Section title="Past challenges">
          <ul className="space-y-2">
            {past.map((c) => (
              <li key={c.id} className="card-soft flex items-center justify-between p-3 text-sm">
                <span>
                  {CHALLENGES.find((x) => x.key === c.challenge_key)?.name ?? c.challenge_key} <span className="text-muted">· started {shortDay(c.start_date)}</span>
                </span>
                <span className={c.status === "completed" ? "font-semibold text-lime" : "text-muted"}>{c.status === "completed" ? "Completed" : "Ended"}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {creating && <GoalSheet onClose={() => setCreating(false)} />}
      {joining && <JoinSheet def={joining} onClose={() => setJoining(null)} />}
    </div>
  );
}

function GoalCard({ g }: { g: UserGoal }) {
  const { snap, ix, today, update, toast } = useDreamr();
  const [confirm, setConfirm] = useState(false);
  const value = goalProgress(snap, ix, g);
  const pct = Math.min(1, value / g.target);
  const done = value >= g.target;
  const daysLeft = g.target_date ? daysBetween(today, g.target_date) : null;

  // Mark complete once (this also unlocks Dream Builder).
  useEffect(() => {
    if (done && !g.completed_at) {
      void update("user_goals", g.id, { completed_at: nowIso() }).then((ok) => ok && toast({ tone: "celebrate", title: "Goal complete", body: g.name }));
    }
  }, [done, g, update, toast]);

  return (
    <div className={cx("card p-5", done && "border-lime/40")}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{g.name}</p>
          <p className="text-xs text-muted">
            {GOAL_METRICS.find((m) => m.key === g.metric)?.label} · since {shortDay(g.start_date)}
            {daysLeft !== null && (daysLeft >= 0 ? ` · ${daysLeft === 1 ? "1 day" : `${daysLeft} days`} left` : " · past target date")}
          </p>
        </div>
        <button className="btn btn-quiet btn-icon !min-h-8 !min-w-8" onClick={() => setConfirm(true)} aria-label={`Remove goal ${g.name}`}>
          <Trash2 size={14} />
        </button>
      </div>
      <div className="mt-4 flex items-end justify-between">
        <span className="display num text-3xl font-semibold">
          {value}
          <span className="text-base font-normal text-muted">
            {" "}
            / {g.target} {g.unit}
          </span>
        </span>
        {done && (
          <span className="flex items-center gap-1 text-sm font-semibold text-lime">
            <Check size={16} /> Done
          </span>
        )}
      </div>
      <div className="relative mt-3 h-2.5 rounded-full bg-raised">
        <div className="h-full rounded-full bg-purple transition-all duration-700" style={{ width: `${pct * 100}%`, background: done ? "var(--lime)" : undefined }} />
        {g.milestones.map((m) => (
          <span key={m} className={cx("absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface", pct * 100 >= m ? "bg-lime" : "bg-line")} style={{ left: `${m}%` }} title={`${m}% milestone`} />
        ))}
      </div>
      {g.metric === "manual" && !done && (
        <div className="mt-4 flex gap-2">
          <button className="btn btn-quiet btn-sm" onClick={() => void update("user_goals", g.id, { manual_progress: Math.max(0, g.manual_progress - 1) })} aria-label="Decrease progress">
            <Minus size={14} />
          </button>
          <button className="btn btn-quiet btn-sm" onClick={() => void update("user_goals", g.id, { manual_progress: g.manual_progress + 1 })}>
            <Plus size={14} /> Add 1
          </button>
        </div>
      )}
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Remove this goal?">
        <p className="text-sm text-muted">The goal will be archived. Your logged activity isn&apos;t affected.</p>
        <button
          className="btn btn-danger mt-5 w-full"
          onClick={async () => {
            await update("user_goals", g.id, { archived_at: nowIso() });
            setConfirm(false);
          }}
        >
          Remove goal
        </button>
      </Sheet>
    </div>
  );
}

function GoalSheet({ onClose }: { onClose: () => void }) {
  const { snap, today, prefs, insert } = useDreamr();
  const [name, setName] = useState("");
  const [metric, setMetric] = useState<GoalMetric>("workouts");
  const [habitId, setHabitId] = useState(snap.habits.find((h) => !h.archived_at)?.id ?? "");
  const [target, setTarget] = useState(20);
  const [unit, setUnit] = useState("");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(addDays(today, 30));
  const [milestones, setMilestones] = useState(true);
  const metricUnit = metric === "distance_km" ? (prefs.units === "imperial" ? "mi" : "km") : GOAL_METRICS.find((m) => m.key === metric)!.unit;
  const examples = [
    { name: "Complete 20 workouts this month", metric: "workouts" as const, target: 20, days: 30 },
    { name: "Maintain a consistent bedtime", metric: "sleep_nights" as const, target: 21, days: 30 },
    { name: `Walk 100 ${prefs.units === "imperial" ? "miles" : "km"}`, metric: "distance_km" as const, target: 100, days: 90 },
    { name: "Check in every day for 30 days", metric: "checkins" as const, target: 30, days: 30 },
  ];
  const save = async () => {
    const ok = await insert("user_goals", {
      id: uid(),
      name: name.trim(),
      metric,
      habit_id: metric === "habit" ? habitId : null,
      target,
      unit: metric === "manual" ? unit.trim() : metricUnit,
      start_date: start,
      target_date: end || null,
      milestones: milestones ? [25, 50, 75] : [],
      manual_progress: 0,
      completed_at: null,
      archived_at: null,
      created_at: nowIso(),
    });
    if (ok) onClose();
  };
  return (
    <Sheet open onClose={onClose} title="New goal" wide>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {examples.map((e) => (
            <button
              key={e.name}
              className="chip"
              onClick={() => {
                setName(e.name);
                setMetric(e.metric);
                setTarget(e.target);
                setEnd(addDays(start, e.days - 1));
              }}
            >
              {e.name}
            </button>
          ))}
        </div>
        <Field label="Goal name" htmlFor="g-name">
          <input id="g-name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        </Field>
        <Field label="Measure it by" htmlFor="g-metric">
          <select id="g-metric" className="field" value={metric} onChange={(e) => setMetric(e.target.value as GoalMetric)}>
            {GOAL_METRICS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.key === "distance_km" ? `Distance covered (${metricUnit})` : m.label}
              </option>
            ))}
          </select>
        </Field>
        {metric === "habit" && (
          <Field label="Habit" htmlFor="g-habit">
            <select id="g-habit" className="field" value={habitId} onChange={(e) => setHabitId(e.target.value)}>
              {snap.habits
                .filter((h) => !h.archived_at)
                .map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
            </select>
          </Field>
        )}
        <div className="grid grid-cols-2 items-end gap-3">
          <div>
            <p className="label">Target</p>
            <Stepper value={target} onChange={setTarget} min={1} max={100000} label="target" suffix={metric === "manual" ? undefined : metricUnit} />
          </div>
          {metric === "manual" && (
            <Field label="Unit" htmlFor="g-unit">
              <input id="g-unit" className="field" value={unit} onChange={(e) => setUnit(e.target.value.slice(0, 20))} placeholder="books, sessions…" />
            </Field>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start date" htmlFor="g-start">
            <input id="g-start" type="date" className="field" value={start} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="Target date (optional)" htmlFor="g-end">
            <input id="g-end" type="date" className="field" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
        <Toggle checked={milestones} onChange={setMilestones} label="Milestones at 25%, 50% and 75%" />
        <button className="btn btn-primary w-full" disabled={!name.trim() || !start || (metric === "habit" && !habitId) || (!!end && end < start)} onClick={() => void save()}>
          Create goal
        </button>
      </div>
    </Sheet>
  );
}

function JoinSheet({ def, onClose }: { def: ChallengeDef; onClose: () => void }) {
  const { today, insert, limits, toast } = useDreamr();
  const [rules, setRules] = useState<ChallengeRules>(def.rules);
  const [grace, setGrace] = useState(def.grace);
  const [start, setStart] = useState(today);
  const locked = def.pro && !limits.advancedChallenges;
  const none = !rules.workouts && !rules.sleep && !rules.habits && !rules.checkin;
  return (
    <Sheet open onClose={onClose} title={def.name}>
      {locked ? (
        <ProGate feature={`The ${def.name} challenge`} />
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted">{def.description} Make it yours: choose what counts each day.</p>
          <div className="card-soft px-4 py-2">
            <Toggle checked={rules.workouts} onChange={(v) => setRules({ ...rules, workouts: v })} label="Planned workouts" description="Only on your planned workout days" />
            <Toggle checked={rules.sleep} onChange={(v) => setRules({ ...rules, sleep: v })} label="Hit your sleep goal" />
            <Toggle checked={rules.habits} onChange={(v) => setRules({ ...rules, habits: v })} label="Complete scheduled habits" />
            <Toggle checked={rules.checkin} onChange={(v) => setRules({ ...rules, checkin: v })} label="Daily check-in" />
          </div>
          <div>
            <p className="label">Recovery days allowed</p>
            <Stepper value={grace} onChange={setGrace} min={0} max={Math.floor(def.days / 2)} label="recovery days" />
            <p className="hint">Life happens. These days can be missed without ending the challenge.</p>
          </div>
          <Field label="Start date" htmlFor="c-start">
            <input id="c-start" type="date" className="field" value={start} min={addDays(today, -6)} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <button
            className="btn btn-primary w-full"
            disabled={none}
            onClick={async () => {
              if (await insert("challenge_participation", { id: uid(), challenge_key: def.key, start_date: start, days: def.days, rules, grace_days: grace, status: "active", ended_at: null, created_at: nowIso() })) {
                toast({ tone: "success", title: `${def.name} started`, body: "Day one. Let's go." });
                onClose();
              }
            }}
          >
            <Flag size={16} /> Start challenge
          </button>
        </div>
      )}
    </Sheet>
  );
}

function ActiveChallenge({ id }: { id: string }) {
  const { snap, ix, update, toast } = useDreamr();
  const p = snap.challenge_participation.find((c) => c.id === id)!;
  const def = CHALLENGES.find((c) => c.key === p.challenge_key);
  const prog = useMemo(() => challengeProgress(ix, p), [ix, p]);
  useEffect(() => {
    if (prog.finished && p.status === "active") {
      void update("challenge_participation", p.id, { status: prog.success ? "completed" : "ended", ended_at: nowIso() }).then(
        (ok) => ok && toast(prog.success ? { tone: "celebrate", title: `${def?.name ?? "Challenge"} complete`, body: "You showed up. That's what matters." } : { tone: "info", title: "Challenge finished", body: "Every day you showed up still counts. Try again any time." }),
      );
    }
  }, [prog, p, update, toast, def]);
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-semibold">{def?.name ?? p.challenge_key}</p>
          <p className="text-xs text-muted">
            Day {prog.dayNumber} of {p.days} · {prog.met} met · {prog.graceLeft} recovery days left
          </p>
        </div>
        <button className="btn btn-quiet btn-sm" onClick={() => void update("challenge_participation", p.id, { status: "ended", ended_at: nowIso() })}>
          End
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-1">
        {prog.days.map((d) => (
          <span
            key={d.date}
            title={`${shortDay(d.date)}: ${d.state}`}
            className={cx("size-4 rounded-[5px]", d.state === "met" && "bg-lime", d.state === "rest" && "bg-blue/60", d.state === "missed" && "bg-raised ring-1 ring-line", d.state === "today" && "bg-purple/50 ring-2 ring-purple", d.state === "future" && "border border-dashed border-line")}
          />
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Lime: met · Blue: rest · Outlined: missed · Ring: today</p>
    </div>
  );
}
