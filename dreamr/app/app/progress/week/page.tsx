"use client";

import { ChevronLeft, ChevronRight, Download, Share2, Sparkles, Trophy } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDreamr } from "@/components/app/provider";
import { Section, Stat, Toggle } from "@/components/ui/primitives";
import { addDays, duration, shortDay, startOfWeek } from "@/lib/dates";
import { weekReport, type WeekReport } from "@/lib/domain/report";
import { PR_LABEL, fmtPR } from "@/lib/domain/workouts";

export default function WeekPage() {
  const { snap, ix, today, prefs, savePrefs } = useDreamr();
  const [start, setStart] = useState(startOfWeek(today));
  const r = useMemo(() => weekReport(snap, ix, start), [snap, ix, start]);
  const share = prefs.share_defaults;

  return (
    <div className="animate-rise">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Weekly report</p>
          <h1 className="display mt-1 text-3xl font-semibold sm:text-4xl">Your Week in Review</h1>
          <p className="mt-1 text-muted">
            {shortDay(r.start)} – {shortDay(r.end)}
            {start === startOfWeek(today) && " · so far"}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-quiet btn-icon" onClick={() => setStart(addDays(start, -7))} aria-label="Previous week">
            <ChevronLeft size={18} />
          </button>
          <button className="btn btn-quiet btn-icon" onClick={() => setStart(addDays(start, 7))} disabled={start >= startOfWeek(today)} aria-label="Next week">
            <ChevronRight size={18} />
          </button>
        </div>
      </header>

      {r.loggedDays === 0 ? (
        <div className="card p-6 text-center">
          <p className="font-semibold">Nothing logged this week</p>
          <p className="mt-1 text-sm text-muted">Yesterday is gone. Today is yours. Log one thing and this report starts filling in.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="Workouts" value={`${r.workouts}${r.planned ? `/${r.planned}` : ""}`} sub={r.planned ? "completed / planned" : "no workouts planned"} tone="purple" />
            <Stat label="Training time" value={duration(r.trainingMinutes)} />
            <Stat label="Avg sleep" value={duration(r.avgSleep)} sub={`${r.sleepNights} ${r.sleepNights === 1 ? "night" : "nights"} logged`} tone="blue" />
            <Stat label="Habit completion" value={r.habitRate === null ? "—" : `${Math.round(r.habitRate * 100)}%`} tone="lime" />
            <Stat label="Avg Dream Score" value={r.avgScore ?? "—"} />
            <Stat label="Records" value={r.prs.length} />
          </div>

          {r.highlight && (
            <div className="card mt-5 flex items-start gap-3 border-lime/30 p-5">
              <Sparkles className="mt-0.5 shrink-0 text-lime" size={20} />
              <div>
                <p className="eyebrow">Biggest achievement</p>
                <p className="mt-1 font-semibold">{r.highlight}</p>
              </div>
            </div>
          )}
          {r.improvement && (
            <div className="card-soft mt-3 p-5">
              <p className="eyebrow">One thing for next week</p>
              <p className="mt-1">{r.improvement}</p>
            </div>
          )}
          {r.prs.length > 0 && (
            <Section className="mt-6" title="Personal records">
              <ul className="space-y-2">
                {r.prs.map((p, i) => (
                  <li key={i} className="card-soft flex items-center gap-3 p-3 text-sm">
                    <Trophy size={16} className="text-lime" />
                    <span className="flex-1">
                      {p.exercise_name} <span className="text-muted">· {PR_LABEL[p.kind]}</span>
                    </span>
                    <span className="num font-semibold">{fmtPR(p.kind, p.value, prefs.units)}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section className="mt-8" title="Share a progress card">
            <div className="grid gap-5 md:grid-cols-[1fr_1fr]">
              <ShareCard r={r} include={share} />
              <div className="card space-y-1 p-4">
                <p className="mb-2 text-sm text-muted">Choose what goes on the card. Nothing is shared until you download or share it yourself. Journal entries and notes are never included.</p>
                <Toggle checked={share.workouts} onChange={(v) => void savePrefs({ share_defaults: { ...share, workouts: v } })} label="Workouts and training time" />
                <Toggle checked={share.habits} onChange={(v) => void savePrefs({ share_defaults: { ...share, habits: v } })} label="Habit completion" />
                <Toggle checked={share.score} onChange={(v) => void savePrefs({ share_defaults: { ...share, score: v } })} label="Average Dream Score" />
                <Toggle checked={share.sleep} onChange={(v) => void savePrefs({ share_defaults: { ...share, sleep: v } })} label="Average sleep" description="Off by default: sleep is health information." />
              </div>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}

function ShareCard({ r, include }: { r: WeekReport; include: { workouts: boolean; habits: boolean; score: boolean; sleep: boolean } }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const W = 1080;
    const H = 1350;
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    if (!g) return;
    g.fillStyle = "#0B0D12";
    g.fillRect(0, 0, W, H);
    const grad = g.createRadialGradient(W * 0.8, 0, 0, W * 0.8, 0, 900);
    grad.addColorStop(0, "rgba(139,92,246,0.35)");
    grad.addColorStop(1, "rgba(139,92,246,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    const font = (w: number, s: number) => `${w} ${s}px "Sora Variable", "Inter Variable", system-ui, sans-serif`;
    g.fillStyle = "#8B92A5";
    g.font = font(600, 30);
    g.fillText("YOUR WEEK IN REVIEW", 90, 150);
    g.fillStyle = "#F8F9FC";
    g.font = font(600, 64);
    g.fillText(`${shortDay(r.start)} – ${shortDay(r.end)}`, 90, 230);

    const items: [string, string, string][] = [];
    if (include.workouts) items.push(["Workouts", `${r.workouts}${r.planned ? `/${r.planned}` : ""}`, "#8B5CF6"], ["Training time", duration(r.trainingMinutes), "#8B5CF6"]);
    if (include.habits && r.habitRate !== null) items.push(["Habits", `${Math.round(r.habitRate * 100)}%`, "#C8FF40"]);
    if (include.score && r.avgScore !== null) items.push(["Dream Score", String(r.avgScore), "#C8FF40"]);
    if (include.sleep && r.avgSleep !== null) items.push(["Avg sleep", duration(r.avgSleep), "#60A5FA"]);

    items.slice(0, 6).forEach(([label, value, color], i) => {
      const x = 90 + (i % 2) * 460;
      const y = 340 + Math.floor(i / 2) * 260;
      g.fillStyle = "#12151C";
      g.strokeStyle = "#242A37";
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(x, y, 430, 220, 36);
      g.fill();
      g.stroke();
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x + 36, y + 40, 10, 44, 5);
      g.fill();
      g.fillStyle = "#8B92A5";
      g.font = font(500, 30);
      g.fillText(label, x + 66, y + 72);
      g.fillStyle = "#F8F9FC";
      g.font = font(600, 84);
      g.fillText(value, x + 36, y + 180);
    });
    if (!items.length) {
      g.fillStyle = "#8B92A5";
      g.font = font(500, 36);
      g.fillText("Turn on at least one stat to share.", 90, 420);
    }

    g.fillStyle = "#F8F9FC";
    g.font = font(600, 52);
    g.fillText("Dreamr", 90, H - 130);
    g.fillStyle = "#8B92A5";
    g.font = font(500, 32);
    g.fillText("Dream big. Show up daily.", 90, H - 80);
    setUrl(c.toDataURL("image/png"));
  }, [r, include]);

  const shareIt = async () => {
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], "dreamr-week.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "My week with Dreamr" });
      } catch {}
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = "dreamr-week.png";
      a.click();
    }
  };

  return (
    <div>
      <canvas ref={ref} className="w-full rounded-3xl border border-line" aria-label="Preview of your shareable progress card" />
      <div className="mt-3 flex gap-2">
        <button className="btn btn-primary flex-1" onClick={() => void shareIt()} disabled={!url}>
          <Share2 size={16} /> Share
        </button>
        {url && (
          <a className="btn btn-ghost flex-1" href={url} download="dreamr-week.png">
            <Download size={16} /> Download
          </a>
        )}
      </div>
    </div>
  );
}
