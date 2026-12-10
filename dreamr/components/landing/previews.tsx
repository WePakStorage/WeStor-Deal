"use client";
import { Check, Dumbbell, Flame, Moon, Sparkles } from "lucide-react";
import { useState } from "react";
import { Ring, TripleRing } from "@/components/ui/ring";
import { cx } from "@/lib/cx";

/** Every preview on the landing page is illustrative and says so. */
export function ExampleTag() {
  return <span className="absolute right-3 top-3 rounded-full border border-line bg-surface/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">Example</span>;
}

export function TodayPreview() {
  return (
    <div className="card relative mx-auto w-full max-w-[340px] p-5 shadow-2xl shadow-purple/10">
      <ExampleTag />
      <p className="eyebrow">Good morning</p>
      <p className="display mt-1 text-xl font-semibold">Today</p>
      <div className="mt-4 flex items-center gap-5">
        <TripleRing train={1} recover={0.86} grow={0.6} size={120} />
        <div>
          <p className="eyebrow">Dream Score</p>
          <p className="display num text-4xl font-semibold">82</p>
          <p className="text-sm text-lime">Building Momentum</p>
        </div>
      </div>
      <ul className="mt-5 space-y-2 text-sm">
        {[
          { icon: Dumbbell, label: "Upper body · 48 min", done: true, tone: "text-purple" },
          { icon: Moon, label: "7h 12m sleep · goal 7h 30m", done: true, tone: "text-blue" },
          { icon: Sparkles, label: "3 of 5 habits", done: false, tone: "text-lime" },
        ].map((r) => (
          <li key={r.label} className="card-soft flex items-center gap-3 px-3 py-2.5">
            <r.icon className={cx("size-4", r.tone)} aria-hidden />
            <span className="flex-1">{r.label}</span>
            {r.done && <Check className="size-4 text-lime" aria-label="done" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

function WorkoutPreview() {
  const sets = [
    { w: 60, r: 8, done: true },
    { w: 62.5, r: 8, done: true },
    { w: 65, r: 6, done: false },
  ];
  return (
    <div className="card relative p-5">
      <ExampleTag />
      <p className="eyebrow text-purple">Train</p>
      <p className="mt-1 font-semibold">Bench Press</p>
      <div className="mt-3 space-y-2 text-sm">
        {sets.map((s, i) => (
          <div key={i} className={cx("card-soft grid grid-cols-[2rem_1fr_1fr_1.5rem] items-center px-3 py-2", s.done && "border-purple/40")}>
            <span className="text-muted">{i + 1}</span>
            <span className="num">{s.w} kg</span>
            <span className="num">{s.r} reps</span>
            {s.done ? <Check className="size-4 text-lime" aria-label="done" /> : <span />}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Rest 1:30 · previous best 62.5 kg × 8</p>
    </div>
  );
}

function SleepPreview() {
  return (
    <div className="card relative p-5">
      <ExampleTag />
      <p className="eyebrow text-blue">Recover</p>
      <div className="mt-3 flex items-center gap-4">
        <Ring value={0.92} size={96} stroke={10} tone="blue" label="Sleep goal 92%">
          <span className="display num text-lg font-semibold">7h 2m</span>
        </Ring>
        <div className="text-sm">
          <p>
            Bed <span className="num">23:05</span> · Wake <span className="num">06:30</span>
          </p>
          <p className="mt-1 text-muted">Quality 4/5 · logged by you</p>
          <p className="mt-1 text-blue">Bedtime routine 4 of 5</p>
        </div>
      </div>
    </div>
  );
}

function HabitPreview() {
  const habits = [
    { n: "Drink water", d: true },
    { n: "Read 10 minutes", d: true },
    { n: "Stretch", d: false },
    { n: "No phone after 10 PM", d: false },
  ];
  return (
    <div className="card relative p-5">
      <ExampleTag />
      <p className="eyebrow text-lime">Grow</p>
      <ul className="mt-3 space-y-2 text-sm">
        {habits.map((h) => (
          <li key={h.n} className="card-soft flex items-center gap-3 px-3 py-2">
            <span className={cx("grid size-5 place-items-center rounded-full border", h.d ? "border-lime bg-lime text-on-lime" : "border-line")}>{h.d && <Check className="size-3" aria-hidden />}</span>
            <span className={cx("flex-1", h.d && "text-muted line-through")}>{h.n}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex items-center gap-1 text-xs text-muted">
        <Flame className="size-3.5 text-lime" aria-hidden /> Streaks skip days you didn&apos;t plan.
      </p>
    </div>
  );
}

export function PillarPreviews() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <WorkoutPreview />
      <SleepPreview />
      <HabitPreview />
    </div>
  );
}

export function ProgressPreview() {
  // Illustrative shape only. Marks are thin, gaps would show missing days.
  const vals = [62, 70, null, 74, 78, 81, 77, 84, 80, 86, null, 83, 88, 85];
  const max = 100;
  return (
    <div className="card relative p-5">
      <ExampleTag />
      <p className="eyebrow">Dream Score · 14 days</p>
      <svg viewBox="0 0 280 110" className="mt-4 w-full" role="img" aria-label="Example Dream Score trend rising from the low 60s to the high 80s over two weeks">
        {[25, 50, 75].map((g) => (
          <line key={g} x1="0" x2="280" y1={100 - g} y2={100 - g} stroke="var(--line-soft)" strokeWidth="1" />
        ))}
        {vals.map((v, i) =>
          v == null ? null : <rect key={i} x={i * 20 + 4} y={100 - (v / max) * 100} width="12" height={(v / max) * 100} rx="4" fill="var(--purple)" opacity={i === vals.length - 1 ? 1 : 0.55} />,
        )}
      </svg>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="card-soft p-2">
          <p className="display num text-lg font-semibold text-purple">4</p>
          <p className="text-muted">workouts</p>
        </div>
        <div className="card-soft p-2">
          <p className="display num text-lg font-semibold text-blue">7h 6m</p>
          <p className="text-muted">avg sleep</p>
        </div>
        <div className="card-soft p-2">
          <p className="display num text-lg font-semibold text-lime">78%</p>
          <p className="text-muted">habits</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">Gaps are days with nothing logged. Missing data is never counted as failure.</p>
    </div>
  );
}

const SLIDES = [
  { title: "Dream Score", body: "One number for your day: 35% training, 35% sleep, 30% habits. Tap it to see exactly how it was built." },
  { title: "Live workouts", body: "Log sets, reps and weight as you go, with a rest timer and your previous numbers beside every set." },
  { title: "Sleep you log yourself", body: "Bedtime, wake time and how you felt. No invented sleep stages, no guesswork dressed up as data." },
  { title: "Flexible habits", body: "Daily, weekly or custom schedules, rest days and pauses. A planned day off never breaks a streak." },
  { title: "Challenges", body: "7 to 90-day challenges with built-in grace days, because real life happens." },
  { title: "Your Week in Review", body: "A weekly summary with one highlight and one thing to try next. Share a card only if you choose to." },
];

export function FeatureCarousel() {
  const [i, setI] = useState(0);
  const s = SLIDES[i]!;
  return (
    <div className="card p-6 sm:p-8">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Dreamr features">
        {SLIDES.map((sl, k) => (
          <button key={sl.title} role="tab" aria-selected={k === i} className={cx("chip", k === i && "border-purple bg-purple-soft text-text")} onClick={() => setI(k)}>
            {sl.title}
          </button>
        ))}
      </div>
      <div key={i} className="rise mt-6 min-h-28" role="tabpanel">
        <p className="display text-2xl font-semibold">{s.title}</p>
        <p className="mt-2 max-w-xl text-muted">{s.body}</p>
      </div>
      <div className="mt-4 flex gap-2">
        <button className="btn btn-ghost btn-sm" onClick={() => setI((i + SLIDES.length - 1) % SLIDES.length)} aria-label="Previous feature">
          Previous
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => setI((i + 1) % SLIDES.length)} aria-label="Next feature">
          Next
        </button>
      </div>
    </div>
  );
}
