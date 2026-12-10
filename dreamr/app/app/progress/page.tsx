"use client";

import { BarChart3, Download, FileJson, Trophy } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useDreamr } from "@/components/app/provider";
import { BarChart, Heatmap, LineChart, type Point } from "@/components/ui/charts";
import { Empty, PageHeader, ProGate, Section, Segmented, Stat } from "@/components/ui/primitives";
import { addDays, daysBetween, duration, range, shortDay, startOfMonth, startOfWeek } from "@/lib/dates";
import { completionFor, fraction, isScheduled } from "@/lib/domain/habits";
import { scoreDay } from "@/lib/domain/score";
import { sleepMinutes, sleepStats } from "@/lib/domain/sleep";
import { PR_LABEL, bests, fmtPR, fmtWeight, round1, toDisplayWeight, volume, weightUnit } from "@/lib/domain/workouts";
import { exportCsv, exportJson } from "@/lib/export";
import type { DayKey } from "@/lib/types";

const RANGES = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 365, label: "1 year" },
  { value: 0, label: "All time" },
];

interface Bucket {
  label: string;
  tip: string;
  days: DayKey[];
}

/** Daily points up to a month, weekly up to ~4 months, monthly beyond. */
function buckets(from: DayKey, to: DayKey): Bucket[] {
  const n = daysBetween(from, to) + 1;
  if (n <= 31) return range(from, to).map((d) => ({ label: shortDay(d), tip: shortDay(d), days: [d] }));
  const out: Bucket[] = [];
  if (n <= 120) {
    for (let w = startOfWeek(from); w <= to; w = addDays(w, 7)) out.push({ label: shortDay(w), tip: `Week of ${shortDay(w)}`, days: range(w < from ? from : w, addDays(w, 6) > to ? to : addDays(w, 6)) });
    return out;
  }
  for (let m = startOfMonth(from); m <= to; ) {
    const next = startOfMonth(addDays(m, 32));
    const end = addDays(next, -1);
    const label = new Intl.DateTimeFormat("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(`${m}T12:00:00Z`));
    out.push({ label, tip: label, days: range(m < from ? from : m, end > to ? to : end) });
    m = next;
  }
  return out;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export default function ProgressPage() {
  const { snap, prefs, today, ix, limits } = useDreamr();
  const [span, setSpan] = useState(30);
  const allowed = limits.ranges.includes(span);

  const firstDay = useMemo(() => {
    const dates = [...snap.workout_sessions.map((s) => s.date), ...snap.sleep_logs.map((s) => s.date), ...snap.habit_completions.map((c) => c.date), ...snap.daily_checkins.map((c) => c.date)].sort();
    return dates[0] ?? today;
  }, [snap, today]);
  const from = span === 0 ? firstDay : addDays(today, -(span - 1));
  const prevFrom = span === 0 ? null : addDays(from, -span);
  const bs = useMemo(() => buckets(from, today), [from, today]);

  const data = useMemo(() => {
    const completed = snap.workout_sessions.filter((s) => s.status === "completed");
    const inDays = (days: DayKey[]) => {
      const set = new Set(days);
      const sessions = completed.filter((s) => set.has(s.date));
      const ids = new Set(sessions.map((s) => s.id));
      const sleeps = snap.sleep_logs.filter((s) => set.has(s.date));
      const scores = days.map((d) => scoreDay(ix, d).score).filter((x): x is number => x !== null);
      const habitRates = days
        .map((d) => {
          const sch = snap.habits.filter((h) => isScheduled(h, d, snap.habit_schedules));
          return sch.length ? sch.reduce((a, h) => a + fraction(h, completionFor(h.id, d, snap.habit_completions)), 0) / sch.length : null;
        })
        .filter((x): x is number => x !== null);
      const mornings = snap.daily_checkins.filter((c) => set.has(c.date) && c.kind === "morning");
      return {
        workouts: sessions.length,
        volume: volume(snap.exercise_sets.filter((x) => ids.has(x.session_id))),
        sleep: avg(sleeps.map(sleepMinutes)),
        sleepLogs: sleeps,
        score: avg(scores),
        habits: avg(habitRates),
        energy: avg(mornings.map((c) => c.energy).filter((x): x is number => x !== null)),
        mood: avg(mornings.map((c) => c.mood).filter((x): x is number => x !== null)),
        weight: avg(mornings.map((c) => c.body_weight_kg).filter((x): x is number => x !== null)),
      };
    };
    const series = bs.map((b) => ({ b, d: inDays(b.days) }));
    const total = inDays(range(from, today));
    const prev = prevFrom ? inDays(range(prevFrom, addDays(from, -1))) : null;
    return { series, total, prev };
  }, [snap, ix, bs, from, today, prevFrom]);

  const pts = (f: (d: (typeof data.series)[number]["d"]) => number | null): Point[] => data.series.map(({ b, d }) => ({ label: b.label, tip: b.tip, value: f(d) }));
  const t = data.total;
  const p = data.prev;
  const sStats = sleepStats(t.sleepLogs, prefs.sleep_goal_minutes, prefs.time_zone);
  const hasAny = snap.workout_sessions.length + snap.sleep_logs.length + snap.habit_completions.length + snap.daily_checkins.length > 0;
  const heat = range(addDays(today, -181), today).map((d) => ({ date: d, value: scoreDay(ix, d).score === null ? null : scoreDay(ix, d).score! / 100 }));
  const prs = [...bests(snap.workout_sessions, snap.workout_exercises, snap.exercise_sets).values()].filter((b) => b.kind !== "weight").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const vs = (cur: number | null, prev: number | null | undefined, fmt: (n: number) => string, higherIsBetter = true) => {
    if (cur === null || prev === null || prev === undefined) return undefined;
    const d = cur - prev;
    if (Math.abs(d) < 0.005 * Math.max(1, Math.abs(prev))) return "same as previous period";
    return `${d > 0 ? "+" : "−"}${fmt(Math.abs(d))} vs previous ${span} days${higherIsBetter ? "" : ""}`;
  };

  return (
    <div className="animate-rise">
      <PageHeader
        title="Progress"
        subtitle="You, compared with you."
        action={
          <Link href="/app/progress/week" className="btn btn-quiet btn-sm">
            <BarChart3 size={16} /> Your Week in Review
          </Link>
        }
      />
      <div className="mb-6 overflow-x-auto">
        <Segmented label="Time range" value={span} onChange={setSpan} options={RANGES.map((r) => ({ ...r, label: limits.ranges.includes(r.value) ? r.label : `${r.label} · Pro` }))} />
      </div>

      {!allowed ? (
        <ProGate feature={`The ${RANGES.find((r) => r.value === span)?.label} view`} />
      ) : !hasAny ? (
        <Empty icon={<BarChart3 />} title="Your progress starts with one log" body="Charts fill in from your workouts, sleep, habits and check-ins. Nothing here is estimated or made up." action={<Link href="/app" className="btn btn-primary">Go to Today</Link>} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Workouts" value={t.workouts} sub={vs(t.workouts, p?.workouts, (n) => String(Math.round(n)))} />
            <Stat label="Avg sleep" value={duration(t.sleep)} sub={vs(t.sleep, p?.sleep, (n) => duration(n))} tone="blue" />
            <Stat label="Habit completion" value={t.habits === null ? "—" : `${Math.round(t.habits * 100)}%`} sub={vs(t.habits === null ? null : t.habits * 100, p?.habits === null || p?.habits === undefined ? null : p.habits * 100, (n) => `${Math.round(n)} pts`)} tone="lime" />
            <Stat label="Avg Dream Score" value={t.score === null ? "—" : Math.round(t.score)} sub={vs(t.score, p?.score, (n) => String(Math.round(n)))} tone="purple" />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <ChartCard title="Workout frequency">
              <BarChart title="Workouts completed per period" data={pts((d) => d.workouts)} />
            </ChartCard>
            <ChartCard title={`Training volume (${weightUnit(prefs.units)})`}>
              {t.volume > 0 ? <BarChart title="Training volume per period" data={pts((d) => (d.volume ? Math.round(toDisplayWeight(d.volume, prefs.units)) : 0))} format={(v) => (v >= 1000 ? `${round1(v / 1000)}k` : String(Math.round(v)))} /> : <Muted>Volume counts weight × reps from completed sets.</Muted>}
            </ChartCard>
            <ChartCard title="Sleep duration">
              <LineChart title="Average hours asleep per period" data={pts((d) => (d.sleep === null ? null : round1(d.sleep / 60)))} tone="blue" goal={prefs.sleep_goal_minutes / 60} goalLabel="Goal" format={(v) => `${round1(v)}h`} />
              <p className="mt-2 text-xs text-muted">Consistency {sStats.consistency === null ? "needs 3+ nights" : `${sStats.consistency}/100`} · {sStats.goalNights} of {sStats.nights} nights at goal</p>
            </ChartCard>
            <ChartCard title="Habit completion">
              <LineChart title="Habit completion percent per period" data={pts((d) => (d.habits === null ? null : Math.round(d.habits * 100)))} tone="lime" max={100} format={(v) => `${Math.round(v)}%`} />
            </ChartCard>
            <ChartCard title="Dream Score">
              <LineChart title="Average Dream Score per period" data={pts((d) => (d.score === null ? null : Math.round(d.score)))} max={100} />
            </ChartCard>
            <ChartCard title="Energy and mood (morning check-ins, 1–5)">
              {t.energy !== null || t.mood !== null ? (
                <div className="space-y-3">
                  <p className="text-xs text-muted">Energy</p>
                  <LineChart title="Average morning energy, 1 to 5" data={pts((d) => (d.energy === null ? null : round1(d.energy)))} min={1} max={5} format={(v) => String(round1(v))} />
                  <p className="text-xs text-muted">Mood</p>
                  <LineChart title="Average morning mood, 1 to 5" data={pts((d) => (d.mood === null ? null : round1(d.mood)))} tone="blue" min={1} max={5} format={(v) => String(round1(v))} />
                </div>
              ) : (
                <Muted>Complete morning check-ins to see energy and mood.</Muted>
              )}
            </ChartCard>
            {t.weight !== null && (
              <ChartCard title={`Body weight (${weightUnit(prefs.units)})`}>
                <LineChart
                  title="Average body weight per period"
                  data={pts((d) => (d.weight === null ? null : round1(toDisplayWeight(d.weight, prefs.units))))}
                  min={Math.floor(toDisplayWeight(t.weight, prefs.units) * 0.9)}
                  format={(v) => String(round1(v))}
                />
              </ChartCard>
            )}
          </div>

          <Section className="mt-8" title="Daily consistency (last 26 weeks)">
            <div className="card p-4">
              <Heatmap title="Dream Score by day, last 26 weeks" days={heat} tone="purple" format={(v) => `Dream Score ${Math.round(v * 100)}`} />
            </div>
          </Section>

          {prs.length > 0 && (
            <Section title="Personal records" action={<Link href="/app/train" className="text-sm text-purple">All records</Link>}>
              <ul className="grid gap-2 sm:grid-cols-2">
                {prs.map((b) => (
                  <li key={`${b.exercise_id}|${b.kind}`} className="card-soft flex items-center gap-3 p-3">
                    <Trophy size={18} className="text-lime" />
                    <span className="flex-1">
                      <span className="block font-medium">{b.exercise_name}</span>
                      <span className="text-xs text-muted">{PR_LABEL[b.kind]}</span>
                    </span>
                    <span className="num font-semibold">{fmtPR(b.kind, b.value, prefs.units)}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </>
      )}

      <Section title="Export your data">
        <div className="card flex flex-wrap gap-2 p-4">
          <button className="btn btn-quiet btn-sm" onClick={() => exportJson(snap, today)}>
            <FileJson size={16} /> Everything (JSON)
          </button>
          <button className="btn btn-quiet btn-sm" onClick={() => exportCsv(`dreamr-workouts-${today}.csv`, snap.workout_sessions.filter((s) => s.status === "completed").map((s) => ({ date: s.date, name: s.name, category: s.category, minutes: s.duration_minutes, distance_m: s.distance_m, rpe: s.rpe, notes: s.notes })))}>
            <Download size={16} /> Workouts (CSV)
          </button>
          <button className="btn btn-quiet btn-sm" onClick={() => exportCsv(`dreamr-sleep-${today}.csv`, snap.sleep_logs.map((s) => ({ date: s.date, bedtime: s.bedtime, wake_time: s.wake_time, minutes_asleep: sleepMinutes(s), quality: s.quality, interruptions: s.interruptions, nap_minutes: s.nap_minutes, morning_energy: s.morning_energy })))}>
            <Download size={16} /> Sleep (CSV)
          </button>
          <button className="btn btn-quiet btn-sm" onClick={() => exportCsv(`dreamr-habits-${today}.csv`, snap.habit_completions.map((c) => ({ date: c.date, habit: snap.habits.find((h) => h.id === c.habit_id)?.name ?? "", value: c.value })))}>
            <Download size={16} /> Habits (CSV)
          </button>
          <p className="w-full text-xs text-muted">Volume shown in {fmtWeight(1, prefs.units).split(" ")[1]}. Exports are generated in your browser.</p>
        </div>
      </Section>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-4">
      <p className="mb-2 text-sm font-semibold">{title}</p>
      {children}
    </div>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted">{children}</p>;
}
