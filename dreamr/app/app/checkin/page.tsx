"use client";

import { Moon, Sun } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { useDreamr } from "@/components/app/provider";
import { LineChart } from "@/components/ui/charts";
import { Field, PageHeader, Scale, Section, Segmented } from "@/components/ui/primitives";
import { lastNDays, shortDay } from "@/lib/dates";
import { nowIso, uid } from "@/lib/defaults";
import type { DailyCheckin } from "@/lib/types";
import { fromDisplayWeight, round1, toDisplayWeight, weightUnit } from "@/lib/domain/workouts";

export default function CheckinPage() {
  return (
    <Suspense>
      <Checkin />
    </Suspense>
  );
}

function Checkin() {
  const params = useSearchParams();
  const { nowMinutes } = useDreamr();
  const [kind, setKind] = useState<"morning" | "evening">(params.get("kind") === "evening" || (!params.get("kind") && nowMinutes >= 17 * 60) ? "evening" : "morning");
  return (
    <div className="animate-rise">
      <PageHeader title="Check-in" subtitle="Thirty seconds, just for you. Everything here is private and optional." />
      <Segmented
        label="Check-in type"
        value={kind}
        onChange={setKind}
        options={[
          { value: "morning", label: "Morning" },
          { value: "evening", label: "Evening reflection" },
        ]}
      />
      <div className="mt-5">{kind === "morning" ? <Morning key="m" /> : <Evening key="e" />}</div>
      <Patterns />
    </div>
  );
}

function useEntry(kind: "morning" | "evening") {
  const { snap, today } = useDreamr();
  return snap.daily_checkins.find((c) => c.date === today && c.kind === kind);
}

function useSave(kind: "morning" | "evening", existing?: DailyCheckin) {
  const { insert, update, toast, today } = useDreamr();
  const router = useRouter();
  return async (p: Partial<DailyCheckin>) => {
    const ok = existing
      ? await update("daily_checkins", existing.id, p)
      : await insert("daily_checkins", { id: uid(), date: today, kind, sleep_rating: null, energy: null, mood: null, motivation: null, focus: null, body_weight_kg: null, went_well: null, improve: null, grateful: null, created_at: nowIso(), ...p });
    if (ok) {
      toast({ tone: "success", title: kind === "morning" ? "Checked in" : "Reflection saved", body: kind === "morning" ? "Go make it a good one." : "Rest well." });
      router.push("/app");
    }
  };
}

function Morning() {
  const existing = useEntry("morning");
  const save = useSave("morning", existing);
  const [sleep, setSleep] = useState(existing?.sleep_rating ?? null);
  const [energy, setEnergy] = useState(existing?.energy ?? null);
  const [mood, setMood] = useState(existing?.mood ?? null);
  const [motivation, setMotivation] = useState(existing?.motivation ?? null);
  const [focus, setFocus] = useState(existing?.focus ?? "");
  const { prefs } = useDreamr();
  const [weight, setWeight] = useState(existing?.body_weight_kg ? String(round1(toDisplayWeight(existing.body_weight_kg, prefs.units))) : "");
  const w = weight.trim() ? Number(weight) : null;
  const weightOk = w === null || (Number.isFinite(w) && w > 20 && w < 700);
  return (
    <div className="card space-y-6 p-5">
      <p className="flex items-center gap-2 font-semibold">
        <Sun size={18} className="text-lime" /> Good morning
      </p>
      <Scale label="How did you sleep?" value={sleep} onChange={setSleep} low="Badly" high="Great" />
      <Scale label="How is your energy?" value={energy} onChange={setEnergy} low="Low" high="High" />
      <Scale label="How are you feeling?" value={mood} onChange={setMood} low="Down" high="Great" />
      <Scale label="How motivated are you?" value={motivation} onChange={setMotivation} low="Not much" high="Fired up" />
      <Field label="What is your main focus today?" htmlFor="focus">
        <input id="focus" className="field" value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="One thing that would make today a win" maxLength={200} />
      </Field>
      <Field label={`Body weight (optional, ${weightUnit(prefs.units)})`} hint="Only you see this. Leave it blank if you don't track it." htmlFor="bw">
        <input id="bw" inputMode="decimal" className="field" value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^0-9.]/g, ""))} />
      </Field>
      <button className="btn btn-primary w-full" disabled={!weightOk || (!sleep && !energy && !mood && !motivation && !focus.trim() && w === null)} onClick={() => void save({ sleep_rating: sleep, energy, mood, motivation, focus: focus.trim() || null, body_weight_kg: w === null ? null : fromDisplayWeight(w, prefs.units) })}>
        {existing ? "Update check-in" : "Save check-in"}
      </button>
    </div>
  );
}

function Evening() {
  const existing = useEntry("evening");
  const save = useSave("evening", existing);
  const [well, setWell] = useState(existing?.went_well ?? "");
  const [improve, setImprove] = useState(existing?.improve ?? "");
  const [grateful, setGrateful] = useState(existing?.grateful ?? "");
  const [mood, setMood] = useState(existing?.mood ?? null);
  return (
    <div className="card space-y-5 p-5">
      <p className="flex items-center gap-2 font-semibold">
        <Moon size={18} className="text-blue" /> Evening reflection
      </p>
      <Field label="What went well today?" htmlFor="well">
        <textarea id="well" className="field" value={well} onChange={(e) => setWell(e.target.value)} maxLength={1000} />
      </Field>
      <Field label="What could you improve tomorrow?" htmlFor="improve">
        <textarea id="improve" className="field" value={improve} onChange={(e) => setImprove(e.target.value)} maxLength={1000} />
      </Field>
      <Field label="What are you grateful for?" htmlFor="grateful">
        <textarea id="grateful" className="field" value={grateful} onChange={(e) => setGrateful(e.target.value)} maxLength={1000} />
      </Field>
      <Scale label="How was your day overall?" value={mood} onChange={setMood} low="Hard" high="Great" tone="blue" />
      <button className="btn btn-primary w-full" disabled={!well.trim() && !improve.trim() && !grateful.trim() && !mood} onClick={() => void save({ went_well: well.trim() || null, improve: improve.trim() || null, grateful: grateful.trim() || null, mood })}>
        {existing ? "Update reflection" : "Save reflection"}
      </button>
    </div>
  );
}

function Patterns() {
  const { snap, today } = useDreamr();
  const [metric, setMetric] = useState<"energy" | "mood" | "motivation">("energy");
  const days = lastNDays(today, 30);
  const data = useMemo(
    () =>
      days.map((d) => {
        const c = snap.daily_checkins.find((x) => x.date === d && x.kind === "morning");
        const v = c ? c[metric] : null;
        return { label: shortDay(d), value: v ?? null };
      }),
    [snap.daily_checkins, days, metric],
  );
  const entries = snap.daily_checkins.slice().sort((a, b) => b.date.localeCompare(a.date) || a.kind.localeCompare(b.kind));
  if (!entries.length) return null;
  return (
    <>
      <Section
        className="mt-8"
        title="Your patterns (30 days)"
        action={
          <Segmented
            label="Metric"
            value={metric}
            onChange={setMetric}
            options={[
              { value: "energy", label: "Energy" },
              { value: "mood", label: "Mood" },
              { value: "motivation", label: "Motivation" },
            ]}
          />
        }
      >
        <div className="card p-4">
          {data.filter((d) => d.value !== null).length >= 2 ? <LineChart title={`Morning ${metric}, 1 to 5, last 30 days`} data={data} min={1} max={5} format={(v) => String(Math.round(v * 10) / 10)} /> : <p className="py-6 text-center text-sm text-muted">Check in a few mornings to see your pattern.</p>}
        </div>
      </Section>
      <Section title="Past entries">
        <ul className="space-y-2">
          {entries.slice(0, 20).map((c) => (
            <li key={c.id} className="card-soft p-4 text-sm">
              <p className="font-medium">
                {shortDay(c.date)} · <span className="capitalize text-muted">{c.kind}</span>
              </p>
              {c.kind === "morning" ? (
                <p className="mt-1 text-muted">
                  {[c.sleep_rating && `Sleep ${c.sleep_rating}/5`, c.energy && `Energy ${c.energy}/5`, c.mood && `Mood ${c.mood}/5`, c.motivation && `Motivation ${c.motivation}/5`].filter(Boolean).join(" · ")}
                  {c.focus && (
                    <>
                      <br />
                      Focus: {c.focus}
                    </>
                  )}
                </p>
              ) : (
                <div className="mt-1 space-y-1 text-muted">
                  {c.went_well && <p>Went well: {c.went_well}</p>}
                  {c.improve && <p>Improve: {c.improve}</p>}
                  {c.grateful && <p>Grateful for: {c.grateful}</p>}
                </div>
              )}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
