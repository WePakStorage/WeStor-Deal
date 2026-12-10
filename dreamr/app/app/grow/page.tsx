"use client";

import { Archive, ChevronLeft, ChevronRight, Plus, Sprout } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { HabitSheet } from "@/components/app/habit-form";
import { HabitRow } from "@/components/app/habit-row";
import { useDreamr } from "@/components/app/provider";
import { Heatmap } from "@/components/ui/charts";
import { NamedIcon } from "@/components/ui/icon";
import { Empty, PageHeader, ProGate, Section, Stat } from "@/components/ui/primitives";
import { addDays, formatDay, lastNDays } from "@/lib/dates";
import { COMEBACK } from "@/lib/domain/engage";
import { completionFor, fraction, isScheduled, isVisibleOn, streaks } from "@/lib/domain/habits";
import type { DayKey, Habit } from "@/lib/types";

export default function GrowPage() {
  return (
    <Suspense>
      <Grow />
    </Suspense>
  );
}

const PARTS: { key: Habit["preferred_time"]; label: string }[] = [
  { key: "morning", label: "Morning" },
  { key: "afternoon", label: "Afternoon" },
  { key: "evening", label: "Evening" },
  { key: "anytime", label: "Anytime" },
];

function Grow() {
  const { snap, today, limits } = useDreamr();
  const params = useSearchParams();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [day, setDay] = useState(today);
  useEffect(() => {
    if (params.get("new") === "1") {
      setCreating(true);
      router.replace("/app/grow");
    }
  }, [params, router]);

  const live = snap.habits.filter((h) => !h.archived_at).sort((a, b) => a.sort_order - b.sort_order);
  const archived = snap.habits.filter((h) => h.archived_at);
  const atLimit = live.length >= limits.habits;
  const visible = live.filter((h) => isVisibleOn(h, day, snap.habit_schedules, snap.habit_completions));

  const rate = (d: DayKey) => {
    const sch = snap.habits.filter((h) => isScheduled(h, d, snap.habit_schedules));
    if (!sch.length) return null;
    return sch.reduce((a, h) => a + fraction(h, completionFor(h.id, d, snap.habit_completions)), 0) / sch.length;
  };
  const avg = (days: DayKey[]) => {
    const xs = days.map(rate).filter((x): x is number => x !== null);
    return xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) : null;
  };
  const todayRate = rate(today);
  const yesterdayRate = rate(addDays(today, -1));
  const heat = useMemo(() => lastNDays(today, 119).map((d) => ({ date: d, value: rate(d) })), [snap, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const best = live.map((h) => ({ h, s: streaks(h, today, snap.habit_schedules, snap.habit_completions) })).sort((a, b) => b.s.current - a.s.current)[0];

  return (
    <div className="animate-rise">
      <PageHeader
        title="Grow"
        subtitle="Master your habits."
        action={
          <button className="btn btn-primary btn-sm" onClick={() => setCreating(true)} disabled={atLimit}>
            <Plus size={16} /> New habit
          </button>
        }
      />
      {atLimit && (
        <div className="mb-5">
          <ProGate feature={`Tracking more than ${limits.habits} habits`} />
        </div>
      )}

      {live.length === 0 ? (
        <Empty icon={<Sprout />} title="Plant your first habit" body="Pick one small thing you want to do every day. Consistency beats intensity." action={<button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> Add a habit</button>} />
      ) : (
        <>
          {yesterdayRate !== null && yesterdayRate < 0.5 && day === today && <p className="card-soft mb-5 p-4 text-sm">{COMEBACK}</p>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Today" value={todayRate === null ? "—" : `${Math.round(todayRate * 100)}%`} tone="lime" />
            <Stat label="Last 7 days" value={avg(lastNDays(today, 7)) === null ? "—" : `${avg(lastNDays(today, 7))}%`} />
            <Stat label="Last 30 days" value={avg(lastNDays(today, 30)) === null ? "—" : `${avg(lastNDays(today, 30))}%`} />
            <Stat label="Best current streak" value={best && best.s.current ? best.s.current : "—"} sub={best && best.s.current ? best.h.name : undefined} />
          </div>

          <div className="mb-4 mt-8 flex items-center justify-between">
            <button className="btn btn-quiet btn-icon" onClick={() => setDay(addDays(day, -1))} aria-label="Previous day">
              <ChevronLeft size={18} />
            </button>
            <div className="text-center">
              <p className="font-semibold">{day === today ? "Today" : day === addDays(today, -1) ? "Yesterday" : formatDay(day)}</p>
              {day !== today && <p className="text-xs text-muted">Editing a past day</p>}
            </div>
            <button className="btn btn-quiet btn-icon" onClick={() => setDay(addDays(day, 1))} disabled={day >= today} aria-label="Next day">
              <ChevronRight size={18} />
            </button>
          </div>

          {visible.length ? (
            PARTS.map((p) => {
              const list = visible.filter((h) => h.preferred_time === p.key);
              if (!list.length) return null;
              return (
                <div key={p.key} className="mb-5">
                  <p className="eyebrow mb-2">{p.label}</p>
                  <div className="space-y-2">
                    {list.map((h) => (
                      <HabitRow key={h.id} habit={h} day={day} />
                    ))}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="card-soft p-4 text-sm text-muted">No habits scheduled for this day.</p>
          )}

          <Section className="mt-8" title="Consistency (last 17 weeks)">
            <div className="card p-4">
              <Heatmap title="Daily habit completion, last 17 weeks" days={heat} tone="lime" />
            </div>
          </Section>

          <Section title="All habits">
            <ul className="grid gap-2 sm:grid-cols-2">
              {live.map((h) => {
                const s = streaks(h, today, snap.habit_schedules, snap.habit_completions);
                return (
                  <li key={h.id}>
                    <Link href={`/app/grow/${h.id}`} className="card-soft flex items-center gap-3 p-3 hover:border-purple/40">
                      <span className="grid size-10 place-items-center rounded-xl" style={{ background: `${h.color}22`, color: h.color }}>
                        <NamedIcon name={h.icon} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{h.name}</span>
                        <span className="text-xs text-muted">
                          {s.current} current · {s.longest} best
                        </span>
                      </span>
                      <ChevronRight size={18} className="text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Section>
        </>
      )}

      {archived.length > 0 && (
        <Section title="Archived">
          <ul className="space-y-2">
            {archived.map((h) => (
              <li key={h.id}>
                <Link href={`/app/grow/${h.id}`} className="card-soft flex items-center gap-3 p-3 text-muted hover:text-text">
                  <Archive size={16} /> {h.name}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <HabitSheet open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
