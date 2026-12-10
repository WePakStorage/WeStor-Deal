"use client";

import { Bed, CircleCheck, Dumbbell, Flame, MoonStar, Play, Sprout, Sunrise, Coffee } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { HabitRow } from "@/components/app/habit-row";
import { useDreamr } from "@/components/app/provider";
import { ScoreCard } from "@/components/app/score";
import { SleepSheet } from "@/components/app/sleep-form";
import { TripleRing } from "@/components/ui/ring";
import { Section } from "@/components/ui/primitives";
import { addDays, duration, formatDay, greeting, lastNDays, startOfWeek, WEEKDAY_LETTER, weekday, range } from "@/lib/dates";
import { COMEBACK, dailyMessage } from "@/lib/domain/engage";
import { isRestDay, isScheduled, isVisibleOn, completionFor, fraction } from "@/lib/domain/habits";
import { averageScore, isActive, isPlannedWorkoutDay, scoreDay, showUpStreak } from "@/lib/domain/score";
import { sleepAdherence, sleepMinutes } from "@/lib/domain/sleep";
import { nowIso, uid } from "@/lib/defaults";
import { cx } from "@/lib/cx";

export default function TodayPage() {
  const { profile, today, nowMinutes, ix, snap, prefs, insert, remove, toast } = useDreamr();
  const [sleepOpen, setSleepOpen] = useState(false);
  const s = useMemo(() => scoreDay(ix, today), [ix, today]);
  const streak = useMemo(() => showUpStreak(ix), [ix]);
  const yesterday = addDays(today, -1);
  const missedYesterday = useMemo(() => {
    const y = scoreDay(ix, yesterday);
    return y.score !== null && y.score < 40;
  }, [ix, yesterday]);

  const restToday = isRestDay(today, snap.habit_schedules);
  const planned = isPlannedWorkoutDay(ix, today);
  const sessionsToday = ix.sessionsByDay.get(today) ?? [];
  const active = snap.workout_sessions.find((w) => w.status === "active");
  const sleep = ix.sleepByDay.get(today);
  const visibleHabits = snap.habits.filter((h) => isVisibleOn(h, today, snap.habit_schedules, snap.habit_completions)).sort((a, b) => a.sort_order - b.sort_order);
  const scheduled = snap.habits.filter((h) => isScheduled(h, today, snap.habit_schedules));
  const habitFrac = scheduled.length ? scheduled.reduce((a, h) => a + fraction(h, completionFor(h.id, today, snap.habit_completions)), 0) / scheduled.length : 0;
  const habitsDone = scheduled.filter((h) => fraction(h, completionFor(h.id, today, snap.habit_completions)) >= 1).length;
  const morningDone = snap.daily_checkins.some((c) => c.date === today && c.kind === "morning");
  const eveningDone = snap.daily_checkins.some((c) => c.date === today && c.kind === "evening");

  const trainP = sessionsToday.length || !planned ? 1 : 0;
  const recoverP = sleep ? sleepAdherence(sleepMinutes(sleep), prefs.sleep_goal_minutes) : 0;

  const week = range(startOfWeek(today), addDays(startOfWeek(today), 6));
  const weekWorkouts = week.filter((d) => d <= today).reduce((a, d) => a + (ix.sessionsByDay.get(d)?.length ?? 0), 0);
  const weekSleep = week.filter((d) => ix.sleepByDay.has(d)).map((d) => sleepMinutes(ix.sleepByDay.get(d)!));
  const weekScore = averageScore(ix, week.filter((d) => d <= today));
  const isNew = !snap.workout_sessions.length && !snap.sleep_logs.length && !snap.habit_completions.length && !snap.daily_checkins.length;

  const toggleRest = async () => {
    const existing = snap.habit_schedules.find((x) => x.habit_id === null && x.kind === "rest" && x.start_date === today && x.end_date === today);
    if (existing) await remove("habit_schedules", existing.id);
    else if (await insert("habit_schedules", { id: uid(), habit_id: null, kind: "rest", start_date: today, end_date: today, created_at: nowIso() }))
      toast({ tone: "success", title: "Rest day set", body: "Rest is part of the plan. Your streak is safe." });
  };

  // "What do I need to do today?"
  const todo: { label: string; done: boolean; href?: string; onClick?: () => void; tone: "purple" | "blue" | "lime" }[] = [];
  if (!sleep) todo.push({ label: "Log last night's sleep", done: false, onClick: () => setSleepOpen(true), tone: "blue" });
  if (!morningDone && nowMinutes < 14 * 60) todo.push({ label: "Morning check-in (30 seconds)", done: false, href: "/app/checkin", tone: "purple" });
  if (planned) todo.push({ label: sessionsToday.length ? "Workout complete" : "Complete today's workout", done: sessionsToday.length > 0, href: "/app/train", tone: "purple" });
  if (scheduled.length) todo.push({ label: `Habits: ${habitsDone} of ${scheduled.length} done`, done: habitsDone === scheduled.length, href: "/app/grow", tone: "lime" });
  if (nowMinutes >= 17 * 60) todo.push({ label: "Evening reflection", done: eveningDone, href: "/app/checkin?kind=evening", tone: "purple" });

  return (
    <div className="animate-rise">
      <header className="mb-6">
        <p className="text-sm text-muted">{formatDay(today)}</p>
        <h1 className="display mt-1 text-3xl font-semibold sm:text-4xl">
          {greeting(nowMinutes)}, {profile.display_name || "friend"}.
        </h1>
        <p className="mt-1 text-muted">{missedYesterday ? COMEBACK : dailyMessage(today)}</p>
      </header>

      {isNew && (
        <div className="card mb-6 border-purple/40 p-5">
          <p className="display text-lg font-semibold">Your dream starts today.</p>
          <p className="mt-1 text-sm text-muted">Everything here fills in from what you log. Pick one thing to start: a workout, last night&apos;s sleep, or a habit.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/app/train" className="btn btn-primary btn-sm">
              <Dumbbell size={16} /> Start a workout
            </Link>
            <button onClick={() => setSleepOpen(true)} className="btn btn-quiet btn-sm">
              <Bed size={16} /> Log sleep
            </button>
            <Link href="/app/grow?new=1" className="btn btn-quiet btn-sm">
              <Sprout size={16} /> Add a habit
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-[1.1fr_1fr]">
        <div className="card flex flex-col items-center gap-5 p-6 sm:flex-row">
          <TripleRing train={trainP} recover={recoverP} grow={habitFrac} size={176} />
          <ul className="w-full space-y-3">
            <RingLegend tone="bg-purple" label="Train" value={sessionsToday.length ? "Done" : planned ? "Planned" : "Rest day"} sub={`${weekWorkouts} of ${prefs.workouts_per_week} this week`} />
            <RingLegend tone="bg-blue" label="Recover" value={sleep ? duration(sleepMinutes(sleep)) : "Not logged"} sub={`Goal ${duration(prefs.sleep_goal_minutes)}`} />
            <RingLegend tone="bg-lime" label="Grow" value={scheduled.length ? `${habitsDone}/${scheduled.length}` : "No habits today"} sub={scheduled.length ? `${Math.round(habitFrac * 100)}% complete` : "Add one in Grow"} />
          </ul>
        </div>
        <div className="flex flex-col gap-4">
          <ScoreCard s={s} compact />
          <div className="card flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-2xl bg-lime-soft text-lime">
                <Flame size={22} />
              </div>
              <div>
                <p className="display num text-2xl font-semibold">
                  {streak.current} <span className="text-base font-normal text-muted">{streak.current === 1 ? "day" : "days"}</span>
                </p>
                <p className="text-xs text-muted">Current streak · best {streak.longest}</p>
              </div>
            </div>
            <button onClick={() => void toggleRest()} className={cx("btn btn-sm", restToday ? "btn-lime" : "btn-ghost")} aria-pressed={restToday}>
              <Coffee size={16} /> {restToday ? "Rest day" : "Take a rest day"}
            </button>
          </div>
        </div>
      </div>

      {/* Seven-day strip */}
      <div className="card mt-4 p-4">
        <div className="grid grid-cols-7 gap-1.5">
          {lastNDays(addDays(today, 3), 7).map((d) => {
            const isToday = d === today;
            const future = d > today;
            const done = isActive(ix, d);
            const planD = isPlannedWorkoutDay(ix, d);
            const sc = future ? null : scoreDay(ix, d).score;
            return (
              <div key={d} className={cx("flex flex-col items-center gap-1.5 rounded-2xl py-2", isToday && "bg-purple-soft")}>
                <span className="text-[11px] text-muted">{WEEKDAY_LETTER[weekday(d)]}</span>
                <span className={cx("grid size-9 place-items-center rounded-full text-sm font-semibold num", future ? "border border-dashed border-line text-muted" : done ? "bg-lime text-on-lime" : "bg-raised text-muted")}>{Number(d.slice(8))}</span>
                <span className="h-4 text-[10px] text-muted num">{future ? (planD ? "Train" : "") : sc !== null ? sc : ""}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick actions */}
      <div className="scroll-x -mx-4 mt-4 px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
        <Quick href={active ? `/app/train/session/${active.id}` : "/app/train?start=1"} icon={<Play size={20} />} label={active ? "Resume workout" : "Start workout"} tone="purple" />
        <Quick onClick={() => setSleepOpen(true)} icon={<MoonStar size={20} />} label={sleep ? "Edit sleep" : "Log sleep"} tone="blue" />
        <Quick href="/app/grow" icon={<Sprout size={20} />} label="Complete habit" tone="lime" />
        <Quick href="/app/checkin" icon={<Sunrise size={20} />} label="Daily check-in" tone="purple" />
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <Section title="Today's plan">
          {todo.length ? (
            <ul className="space-y-2">
              {todo.map((t) => {
                const inner = (
                  <>
                    <span className={cx("grid size-7 place-items-center rounded-full border-2", t.done ? "border-lime bg-lime text-on-lime" : "border-line")}>{t.done && <CircleCheck size={16} />}</span>
                    <span className={cx("flex-1", t.done && "text-muted line-through")}>{t.label}</span>
                  </>
                );
                return (
                  <li key={t.label}>
                    {t.href ? (
                      <Link href={t.href} className="card-soft flex min-h-12 items-center gap-3 px-4 py-2 hover:border-purple/40">
                        {inner}
                      </Link>
                    ) : (
                      <button onClick={t.onClick} className="card-soft flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left hover:border-purple/40">
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="card-soft p-4 text-sm text-muted">Nothing else planned. Enjoy your day.</p>
          )}
        </Section>

        <Section title="Habits" action={<Link href="/app/grow" className="text-sm text-purple">All habits</Link>}>
          {visibleHabits.length ? (
            <div className="space-y-2">
              {visibleHabits.slice(0, 6).map((h) => (
                <HabitRow key={h.id} habit={h} day={today} />
              ))}
            </div>
          ) : (
            <div className="card-soft p-4 text-sm text-muted">
              {restToday ? "Rest day. Habits are off today." : "No habits scheduled today."}{" "}
              <Link href="/app/grow?new=1" className="text-purple">
                Add a habit
              </Link>
            </div>
          )}
        </Section>
      </div>

      <Section title="This week">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <WeekStat label="Workouts" value={`${weekWorkouts}/${prefs.workouts_per_week}`} />
          <WeekStat label="Avg sleep" value={weekSleep.length ? duration(weekSleep.reduce((a, b) => a + b, 0) / weekSleep.length) : "—"} />
          <WeekStat label="Avg Dream Score" value={weekScore ?? "—"} />
          <Link href="/app/progress/week" className="card-soft flex flex-col justify-center p-4 hover:border-purple/40">
            <p className="eyebrow">Report</p>
            <p className="mt-1 font-semibold text-purple">Your Week in Review →</p>
          </Link>
        </div>
      </Section>

      <SleepSheet open={sleepOpen} onClose={() => setSleepOpen(false)} existing={sleep} date={today} />
    </div>
  );
}

function RingLegend({ tone, label, value, sub }: { tone: string; label: string; value: string; sub: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className={cx("h-8 w-1.5 rounded-full", tone)} />
      <div className="flex-1">
        <p className="text-xs text-muted">{label}</p>
        <p className="num font-semibold">{value}</p>
      </div>
      <p className="text-right text-xs text-muted">{sub}</p>
    </li>
  );
}

function Quick({ href, onClick, icon, label, tone }: { href?: string; onClick?: () => void; icon: React.ReactNode; label: string; tone: "purple" | "blue" | "lime" }) {
  const cls = cx("card flex w-36 flex-col gap-3 p-4 transition hover:-translate-y-0.5 sm:w-auto", tone === "purple" && "hover:border-purple/50", tone === "blue" && "hover:border-blue/50", tone === "lime" && "hover:border-lime/50");
  const ic = <span className={cx("grid size-10 place-items-center rounded-2xl", tone === "purple" && "bg-purple-soft text-purple", tone === "blue" && "bg-blue-soft text-blue", tone === "lime" && "bg-lime-soft text-lime")}>{icon}</span>;
  return href ? (
    <Link href={href} className={cls}>
      {ic}
      <span className="font-semibold">{label}</span>
    </Link>
  ) : (
    <button onClick={onClick} className={cx(cls, "text-left")}>
      {ic}
      <span className="font-semibold">{label}</span>
    </button>
  );
}

function WeekStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="card-soft p-4">
      <p className="eyebrow">{label}</p>
      <p className="display num mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}
