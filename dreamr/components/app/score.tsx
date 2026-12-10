"use client";

import { Info } from "lucide-react";
import { useState } from "react";
import { Ring } from "@/components/ui/ring";
import { Sheet } from "@/components/ui/modal";
import { BANDS, WEIGHTS, band, type DayScore } from "@/lib/domain/score";
import { formatDay } from "@/lib/dates";
import { cx } from "@/lib/cx";

const STATUS_TEXT: Record<string, string> = {
  done: "Complete",
  partial: "Partial",
  missed: "Not met",
  rest: "Rest day",
  pending: "Not logged yet",
  unlogged: "Not logged",
  na: "Not scheduled",
};

export function ScoreRing({ s, size = 150 }: { s: DayScore; size?: number }) {
  const b = s.score === null ? null : band(s.score);
  return (
    <Ring value={(s.score ?? 0) / 100} size={size} stroke={Math.round(size / 12)} tone={b?.tone === "lime" ? "lime" : b?.tone === "blue" ? "blue" : "purple"} label={s.score === null ? "Dream Score not available yet" : `Dream Score ${s.score}${s.provisional ? ", provisional" : ""}`} dashed={s.score === null}>
      <div>
        <div className="display num font-semibold leading-none" style={{ fontSize: size / 3.4 }}>
          {s.score ?? "—"}
        </div>
        <div className="mt-1 text-[11px] text-muted">{s.score === null ? "No data yet" : s.provisional ? "Provisional" : "Dream Score"}</div>
      </div>
    </Ring>
  );
}

/** Tappable Dream Score that opens a full, honest breakdown. */
export function ScoreCard({ s, compact = false }: { s: DayScore; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const b = s.score === null ? null : band(s.score);
  return (
    <>
      <button onClick={() => setOpen(true)} className={cx("card flex w-full items-center gap-5 p-5 text-left transition hover:border-purple/50", compact && "p-4")} aria-label="Dream Score: see how it's calculated">
        <ScoreRing s={s} size={compact ? 96 : 128} />
        <div className="min-w-0 flex-1">
          <p className="eyebrow">Dream Score</p>
          <p className="display mt-1 text-xl font-semibold">{b ? b.label : "Log something to start"}</p>
          <p className="mt-1 text-sm text-muted">
            {s.provisional ? "Provisional: some parts aren't logged yet." : s.score === null ? "Your score appears after your first log of the day." : "Based on everything planned today."}
          </p>
          <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-purple">
            <Info size={14} /> How it&apos;s calculated
          </span>
        </div>
      </button>
      <ScoreSheet s={s} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function ScoreSheet({ s, open, onClose }: { s: DayScore; open: boolean; onClose: () => void }) {
  const counted = s.components.filter((c) => !["na", "unlogged"].includes(c.status) && !(c.status === "pending" && c.key !== "grow"));
  const max = counted.reduce((a, c) => a + c.max, 0);
  const earned = counted.reduce((a, c) => a + c.points, 0);
  return (
    <Sheet open={open} onClose={onClose} title="Your Dream Score">
      <p className="text-sm text-muted">{formatDay(s.date)}</p>
      <div className="mt-4 space-y-3">
        {s.components.map((c) => {
          const counts = counted.includes(c);
          return (
            <div key={c.key} className="card-soft p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold">
                  {c.label} <span className="text-sm font-normal text-muted">· up to {c.max}</span>
                </span>
                <span className={cx("num font-semibold", counts ? "text-text" : "text-muted")}>{counts ? `${Math.round(c.points * 10) / 10} / ${c.max}` : "Not counted"}</span>
              </div>
              <p className="mt-1 text-sm text-muted">
                {STATUS_TEXT[c.status]} · {c.detail}
              </p>
            </div>
          );
        })}
      </div>
      {s.score !== null && (
        <p className="mt-4 text-sm">
          {Math.round(earned * 10) / 10} of {max} available points = <strong>{s.score}</strong>
          {max < 100 && " (scaled to 100 from the parts that could be measured)"}.
        </p>
      )}
      {s.provisional && <p className="mt-2 text-sm text-muted">This score is provisional. Parts that aren&apos;t logged yet are left out rather than counted as zero. Missing data is never treated as a miss.</p>}
      <div className="mt-5 border-t border-line pt-4">
        <p className="text-sm font-semibold">How the score works</p>
        <ul className="mt-2 space-y-1.5 text-sm text-muted">
          <li>Train ({WEIGHTS.train}): full points for a completed workout, or on a planned rest day.</li>
          <li>Recover ({WEIGHTS.recover}): sleep compared with your goal. Sleeping past your goal doesn&apos;t earn extra.</li>
          <li>Grow ({WEIGHTS.grow}): share of today&apos;s scheduled habits completed. Paused habits and rest days don&apos;t count.</li>
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          {BANDS.map((b, i) => (
            <span key={b.label} className="rounded-full border border-line px-2.5 py-1 text-xs text-muted">
              {b.min}
              {i === 0 ? "–100" : `–${BANDS[i - 1]!.min - 1}`}: {b.label}
            </span>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">The Dream Score measures how closely you followed your own plan. It is not a medical, recovery or readiness measurement.</p>
      </div>
    </Sheet>
  );
}
