"use client";

import { Bell, Download, HelpCircle, Moon, Shield, Sun, Trash2, Watch } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useDreamr } from "@/components/app/provider";
import { Sheet } from "@/components/ui/modal";
import { Field, PageHeader, Section, Segmented, Stepper, Toggle } from "@/components/ui/primitives";
import { WEEKDAY_SHORT, duration, isValidTimeZone } from "@/lib/dates";
import { defaultWorkoutDays } from "@/lib/domain/workouts";
import { exportJson } from "@/lib/export";
import { INTEGRATIONS } from "@/lib/integrations";
import type { NotificationPrefs } from "@/lib/types";

export default function SettingsPage() {
  const { prefs, savePrefs, snap, today, mode, toast } = useDreamr();
  const n = prefs.notifications;
  const setN = (p: Partial<NotificationPrefs>) => void savePrefs({ notifications: { ...n, ...p } });
  const [tz, setTz] = useState(prefs.time_zone);
  const [permission, setPermission] = useState(typeof Notification !== "undefined" ? Notification.permission : "unsupported");
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [prefs.time_zone];

  const askPermission = async () => {
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setPermission(p);
    if (p === "granted") toast({ tone: "success", title: "Notifications allowed", body: "Reminders will appear while Dreamr is open." });
  };

  return (
    <div className="animate-rise">
      <PageHeader title="Settings" />

      <Section title="Appearance and units">
        <div className="card space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-medium">Theme</span>
            <Segmented
              label="Theme"
              value={prefs.theme}
              onChange={(v) => void savePrefs({ theme: v })}
              options={[
                { value: "dark", label: "Dark" },
                { value: "light", label: "Light" },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-medium">Units</span>
            <Segmented
              label="Units"
              value={prefs.units}
              onChange={(v) => void savePrefs({ units: v })}
              options={[
                { value: "metric", label: "Metric (kg, km)" },
                { value: "imperial", label: "Imperial (lb, mi)" },
              ]}
            />
          </div>
          <Field label="Time zone" hint="Your days, streaks and reminders follow this time zone." htmlFor="tz">
            <select
              id="tz"
              className="field"
              value={tz}
              onChange={(e) => {
                setTz(e.target.value);
                if (isValidTimeZone(e.target.value)) void savePrefs({ time_zone: e.target.value });
              }}
            >
              {zones.map((z) => (
                <option key={z}>{z}</option>
              ))}
            </select>
          </Field>
        </div>
      </Section>

      <Section title="Workout preferences">
        <div className="card space-y-4 p-4">
          <div>
            <p className="label">Workouts per week</p>
            <Stepper value={prefs.workouts_per_week} onChange={(v) => void savePrefs({ workouts_per_week: v, workout_days: defaultWorkoutDays(v) })} min={0} max={7} label="workouts per week" />
          </div>
          <div>
            <p className="label">Planned workout days</p>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAY_SHORT.map((w, i) => (
                <button
                  key={w}
                  className="chip !min-h-10 justify-center !px-0"
                  aria-pressed={prefs.workout_days.includes(i)}
                  onClick={() => {
                    const days = prefs.workout_days.includes(i) ? prefs.workout_days.filter((x) => x !== i) : [...prefs.workout_days, i].sort();
                    void savePrefs({ workout_days: days, workouts_per_week: days.length });
                  }}
                >
                  {w}
                </button>
              ))}
            </div>
            <p className="hint">Other days are planned rest days. Rest days earn full Train points in your Dream Score.</p>
          </div>
        </div>
      </Section>

      <Section title="Sleep goals">
        <div className="card space-y-4 p-4">
          <div>
            <p className="label">Sleep goal: {duration(prefs.sleep_goal_minutes)}</p>
            <Stepper value={prefs.sleep_goal_minutes / 60} onChange={(v) => void savePrefs({ sleep_goal_minutes: Math.round(v * 60) })} min={5} max={11} step={0.25} label="sleep goal in hours" suffix="h" />
            <p className="hint">Most adults need 7 to 9 hours. Sleeping past your goal doesn&apos;t raise your Dream Score.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target bedtime" htmlFor="s-bed">
              <input id="s-bed" type="time" className="field" value={prefs.target_bedtime ?? ""} onChange={(e) => void savePrefs({ target_bedtime: e.target.value || null })} />
            </Field>
            <Field label="Target wake-up" htmlFor="s-wake">
              <input id="s-wake" type="time" className="field" value={prefs.target_wake ?? ""} onChange={(e) => void savePrefs({ target_wake: e.target.value || null })} />
            </Field>
          </div>
        </div>
      </Section>

      <Section title="Habit preferences">
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-muted">
            {snap.habits.filter((h) => !h.archived_at).length} active, {snap.habits.filter((h) => h.archived_at).length} archived. Set each habit&apos;s schedule, target and reminder on the habit itself.
          </p>
          <Link href="/app/grow" className="btn btn-quiet btn-sm">
            Manage habits
          </Link>
        </div>
      </Section>

      <section id="notifications" className="mb-8 scroll-mt-20">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
          <Bell size={18} /> Notifications
        </h2>
        <div className="card space-y-2 p-4">
          <p className="text-sm text-muted">
            Every reminder is off until you turn it on. Reminders show while Dreamr is open in a tab or installed app. Background push notifications need a push service that isn&apos;t set up yet, so nothing is sent while Dreamr is closed.
          </p>
          <div className="flex flex-wrap items-center gap-3 py-2">
            <span className="text-sm">Browser notifications: {permission === "granted" ? "allowed" : permission === "denied" ? "blocked in your browser settings" : permission === "unsupported" ? "not supported here" : "not allowed yet"}</span>
            {permission === "default" && (
              <button className="btn btn-quiet btn-sm" onClick={() => void askPermission()}>
                Allow notifications
              </button>
            )}
          </div>
          <Reminder label="Workout reminders" sub="Only on planned workout days you haven't trained yet" on={n.workout.enabled} time={n.workout.time} set={(enabled, time) => setN({ workout: { enabled, time } })} />
          <Reminder label="Habit reminders" sub="Only when habits are still open" on={n.habit.enabled} time={n.habit.time} set={(enabled, time) => setN({ habit: { enabled, time } })} />
          <Reminder label="Bedtime reminders" on={n.bedtime.enabled} time={n.bedtime.time} set={(enabled, time) => setN({ bedtime: { enabled, time } })} />
          <Reminder label="Morning check-ins" on={n.morning.enabled} time={n.morning.time} set={(enabled, time) => setN({ morning: { enabled, time } })} />
          <Reminder label={`Weekly report (${WEEKDAY_SHORT[n.weekly.weekday]})`} on={n.weekly.enabled} time={n.weekly.time} set={(enabled, time) => setN({ weekly: { ...n.weekly, enabled, time } })} />
          <Toggle checked={n.achievements.enabled} onChange={(v) => setN({ achievements: { enabled: v } })} label="Achievement celebrations" />
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Field label="Quiet hours start" htmlFor="q-start">
              <input id="q-start" type="time" className="field" value={n.quiet_start} onChange={(e) => e.target.value && setN({ quiet_start: e.target.value })} />
            </Field>
            <Field label="Quiet hours end" htmlFor="q-end">
              <input id="q-end" type="time" className="field" value={n.quiet_end} onChange={(e) => e.target.value && setN({ quiet_end: e.target.value })} />
            </Field>
          </div>
        </div>
      </section>

      <Section title="Privacy">
        <div className="card space-y-2 p-4 text-sm">
          <p className="flex items-start gap-2">
            <Shield size={16} className="mt-0.5 shrink-0 text-purple" />
            {mode === "cloud" ? "Your records are tied to your account and protected by row-level security: no other user can read them." : "Local mode: everything is stored only in this browser. Clearing browser data deletes it."}
          </p>
          <p className="text-muted">Nothing is shared automatically. Share cards include only the stats you choose, and never journal entries or notes. Dreamr Coach reads your recent numbers only when you ask it something, and never your written reflections.</p>
          <p className="text-muted">Dreamr doesn&apos;t use advertising or third-party tracking.</p>
        </div>
      </Section>

      <Section title="Connected devices">
        <ul className="card divide-y divide-line">
          {INTEGRATIONS.map((i) => (
            <li key={i.key} className="flex items-center justify-between gap-3 p-4">
              <span className="flex items-center gap-3">
                <Watch size={18} className="text-muted" />
                <span>
                  <span className="block font-medium">{i.name}</span>
                  <span className="text-xs text-muted">{i.note}</span>
                </span>
              </span>
              <span className="shrink-0 rounded-full border border-line px-2.5 py-1 text-xs text-muted">Not available yet</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Your data">
        <div className="card flex flex-wrap gap-2 p-4">
          <button className="btn btn-quiet btn-sm" onClick={() => exportJson(snap, today)}>
            <Download size={16} /> Export all data (JSON)
          </button>
          <Link href="/app/progress" className="btn btn-quiet btn-sm">
            CSV exports
          </Link>
          <DeleteAccount />
        </div>
      </Section>

      <Section title="Help and support">
        <div className="card space-y-2 p-4 text-sm">
          <p className="flex items-center gap-2">
            <HelpCircle size={16} className="text-purple" /> Answers to common questions are on the <Link href="/#faq" className="text-purple">FAQ</Link>.
          </p>
          <p className="text-muted">Dreamr is a wellness tracker, not a medical device. For health concerns, talk to a qualified professional.</p>
          <p className="flex items-center gap-2 text-muted">
            {prefs.theme === "dark" ? <Moon size={14} /> : <Sun size={14} />} Dreamr · Dream big. Show up daily.
          </p>
        </div>
      </Section>
    </div>
  );
}

function Reminder({ label, sub, on, time, set }: { label: string; sub?: string; on: boolean; time: string; set: (on: boolean, time: string) => void }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1">
        <Toggle checked={on} onChange={(v) => set(v, time)} label={label} description={sub} />
      </div>
      <input type="time" className="field !w-32" value={time} onChange={(e) => e.target.value && set(on, e.target.value)} aria-label={`${label} time`} disabled={!on} />
    </div>
  );
}

function DeleteAccount() {
  const { mode, resetLocal } = useDreamr();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setError(null);
    if (mode === "local") return resetLocal();
    const res = await fetch("/api/account/delete", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Couldn't delete your account.");
      setBusy(false);
      return;
    }
    window.location.href = "/?deleted=1";
  };
  return (
    <>
      <button className="btn btn-danger btn-sm" onClick={() => setOpen(true)}>
        <Trash2 size={16} /> {mode === "local" ? "Erase all data" : "Delete account"}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={mode === "local" ? "Erase all data?" : "Delete your account?"}>
        <p className="text-sm text-muted">
          {mode === "local" ? "This permanently erases every workout, sleep log, habit and check-in stored in this browser." : "This permanently deletes your account and every record in it, and cancels any subscription. Export your data first if you want a copy."} This can&apos;t be undone.
        </p>
        <Field label='Type "DELETE" to confirm' htmlFor="del-confirm">
          <input id="del-confirm" className="field mt-1" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
        </Field>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        <button className="btn btn-danger mt-4 w-full" disabled={text !== "DELETE" || busy} onClick={() => void go()}>
          {busy ? "Deleting…" : "Delete permanently"}
        </button>
      </Sheet>
    </>
  );
}
