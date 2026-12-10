"use client";
import { useEffect, useState, type ReactNode } from "react";

const TONES = { purple: "var(--purple)", lime: "var(--lime)", blue: "var(--blue)", muted: "var(--muted)" } as const;
export type Tone = keyof typeof TONES;

/** Animated progress ring. value 0–1. */
export function Ring({
  value,
  size = 120,
  stroke = 12,
  tone = "purple",
  children,
  label,
  dashed = false,
}: {
  value: number;
  size?: number;
  stroke?: number;
  tone?: Tone;
  children?: ReactNode;
  label: string;
  dashed?: boolean;
}) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const t = requestAnimationFrame(() => setShown(Math.max(0, Math.min(1, value))));
    return () => cancelAnimationFrame(t);
  }, [value]);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring-anim relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--raised)" strokeWidth={stroke} strokeDasharray={dashed ? "2 6" : undefined} />
        <circle
          data-progress
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={TONES[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown)}
          style={{ opacity: shown > 0 ? 1 : 0 }}
        />
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center text-center">{children}</div>}
    </div>
  );
}

/** Three concentric rings: Train (purple), Recover (blue), Grow (lime). */
export function TripleRing({ train, recover, grow, size = 180 }: { train: number; recover: number; grow: number; size?: number }) {
  const stroke = Math.round(size / 13);
  const gap = stroke + 4;
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`Train ${Math.round(train * 100)}%, Recover ${Math.round(recover * 100)}%, Grow ${Math.round(grow * 100)}%`}>
      <div className="absolute inset-0">
        <Ring value={train} size={size} stroke={stroke} tone="purple" label="Train" />
      </div>
      <div className="absolute" style={{ inset: gap }}>
        <Ring value={recover} size={size - gap * 2} stroke={stroke} tone="blue" label="Recover" />
      </div>
      <div className="absolute" style={{ inset: gap * 2 }}>
        <Ring value={grow} size={size - gap * 4} stroke={stroke} tone="lime" label="Grow" />
      </div>
    </div>
  );
}
