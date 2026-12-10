"use client";

import { useMemo, useState } from "react";
import { Sheet } from "@/components/ui/modal";
import { Field, Scale, Stepper } from "@/components/ui/primitives";
import { addDays, duration, hm, minutesOfDay, parseHM, zonedInstant } from "@/lib/dates";
import { nowIso, uid } from "@/lib/defaults";
import type { SleepLog } from "@/lib/types";
import { useDreamr } from "./provider";

/** Log or edit one night of sleep. The night is filed under the morning you woke up. */
export function SleepSheet({ open, onClose, existing, date }: { open: boolean; onClose: () => void; existing?: SleepLog; date?: string }) {
  if (!open) return null;
  return <SleepForm key={existing?.id ?? date ?? "new"} onClose={onClose} existing={existing} date={date} />;
}

function SleepForm({ onClose, existing, date }: { onClose: () => void; existing?: SleepLog; date?: string }) {
  const { prefs, today, snap, insert, update, toast } = useDreamr();
  const tz = prefs.time_zone;
  const [wakeDate, setWakeDate] = useState(existing?.date ?? date ?? today);
  const [bed, setBed] = useState(existing ? hm(minutesOfDay(existing.bedtime, tz)) : prefs.target_bedtime ?? "22:30");
  const [wake, setWake] = useState(existing ? hm(minutesOfDay(existing.wake_time, tz)) : prefs.target_wake ?? "06:30");
  const [awake, setAwake] = useState(existing?.awake_minutes ?? 0);
  const [estimate, setEstimate] = useState<string>(existing?.asleep_minutes != null ? String(Math.round((existing.asleep_minutes / 60) * 100) / 100) : "");
  const [quality, setQuality] = useState<number | null>(existing?.quality ?? null);
  const [interruptions, setInterruptions] = useState(existing?.interruptions ?? 0);
  const [nap, setNap] = useState(existing?.nap_minutes ?? 0);
  const [energy, setEnergy] = useState<number | null>(existing?.morning_energy ?? null);
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [saving, setSaving] = useState(false);

  const calc = useMemo(() => {
    const b = parseHM(bed);
    const w = parseHM(wake);
    if (b === null || w === null) return null;
    // Bedtime after wake time on the clock means it was the evening before.
    const bedDay = b > w ? addDays(wakeDate, -1) : wakeDate;
    const bedAt = zonedInstant(bedDay, b, tz);
    const wakeAt = zonedInstant(wakeDate, w, tz);
    const inBed = Math.round((wakeAt.getTime() - bedAt.getTime()) / 60_000);
    return { bedAt, wakeAt, inBed };
  }, [bed, wake, wakeDate, tz]);

  const estMinutes = estimate.trim() ? Math.round(Number(estimate) * 60) : null;
  const asleep = estMinutes ?? (calc ? calc.inBed - awake : 0);
  const clash = !existing && snap.sleep_logs.some((s) => s.date === wakeDate);
  const invalid = !calc || calc.inBed <= 0 || calc.inBed > 20 * 60 || (estMinutes !== null && (!Number.isFinite(estMinutes) || estMinutes < 0 || estMinutes > calc.inBed)) || awake >= (calc?.inBed ?? 0) || wakeDate > today;

  const save = async () => {
    if (!calc || invalid) return;
    setSaving(true);
    const row = {
      date: wakeDate,
      bedtime: calc.bedAt.toISOString(),
      wake_time: calc.wakeAt.toISOString(),
      asleep_minutes: estMinutes,
      awake_minutes: awake,
      quality,
      interruptions,
      nap_minutes: nap,
      morning_energy: energy,
      notes: notes.trim() || null,
    };
    const target = existing ?? (clash ? snap.sleep_logs.find((s) => s.date === wakeDate) : undefined);
    const ok = target ? await update("sleep_logs", target.id, row) : await insert("sleep_logs", { id: uid(), created_at: nowIso(), ...row });
    setSaving(false);
    if (ok) {
      toast({ tone: "success", title: "Sleep saved", body: `${duration(asleep)} asleep` });
      onClose();
    }
  };

  return (
    <Sheet open onClose={onClose} title={existing ? "Edit sleep" : "Log sleep"}>
      <div className="space-y-5">
        <Field label="Morning you woke up" htmlFor="wake-date">
          <input id="wake-date" type="date" className="field" value={wakeDate} max={today} onChange={(e) => setWakeDate(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Bedtime" htmlFor="bed">
            <input id="bed" type="time" className="field" value={bed} onChange={(e) => setBed(e.target.value)} />
          </Field>
          <Field label="Wake-up time" htmlFor="wake">
            <input id="wake" type="time" className="field" value={wake} onChange={(e) => setWake(e.target.value)} />
          </Field>
        </div>
        <div className="card-soft flex items-center justify-between p-4">
          <div>
            <p className="eyebrow">Time asleep</p>
            <p className="display num text-3xl font-semibold text-blue">{calc && !invalid ? duration(asleep) : "—"}</p>
          </div>
          <p className="text-right text-xs text-muted">
            {calc ? `${duration(calc.inBed)} in bed` : ""}
            <br />
            Goal {duration(prefs.sleep_goal_minutes)}
          </p>
        </div>
        <div>
          <p className="label">Time awake during the night</p>
          <Stepper value={awake} onChange={setAwake} step={5} max={600} label="minutes awake" suffix="min" />
        </div>
        <Field label="Your own estimate of time asleep (optional)" hint="In hours, e.g. 7.25. Leave blank to use time in bed minus time awake." htmlFor="est">
          <input id="est" inputMode="decimal" className="field" placeholder="e.g. 7.5" value={estimate} onChange={(e) => setEstimate(e.target.value.replace(/[^0-9.]/g, ""))} />
        </Field>
        <Scale label="Sleep quality" value={quality} onChange={setQuality} low="Poor" high="Great" tone="blue" />
        <Scale label="Morning energy" value={energy} onChange={setEnergy} low="Drained" high="Energized" tone="blue" />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="label">Interruptions</p>
            <Stepper value={interruptions} onChange={setInterruptions} max={30} label="interruptions" />
          </div>
          <div>
            <p className="label">Naps</p>
            <Stepper value={nap} onChange={setNap} step={10} max={300} label="nap minutes" suffix="min" />
          </div>
        </div>
        <Field label="Notes (private)" htmlFor="sleep-notes">
          <textarea id="sleep-notes" className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything that affected your sleep?" maxLength={1000} />
        </Field>
        {clash && <p className="text-sm text-muted">You already logged this night. Saving will update it.</p>}
        {invalid && calc && <p className="text-sm text-danger">{wakeDate > today ? "That date is in the future." : "Check the times: time in bed must be under 20 hours and more than the time awake."}</p>}
        <button className="btn btn-primary w-full" disabled={invalid || saving} onClick={() => void save()}>
          {saving ? "Saving…" : "Save sleep"}
        </button>
      </div>
    </Sheet>
  );
}
