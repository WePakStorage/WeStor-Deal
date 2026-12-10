"use client";
import { useMemo, useRef, useState } from "react";

/**
 * Small single-series SVG charts. Thin marks with 4px rounded data-ends anchored to the
 * baseline, 2px lines, recessive grid, a hover/tap tooltip, and a screen-reader table.
 * Text always uses text tokens; color only marks identity.
 */

export interface Point {
  label: string;
  /** null = no data (a gap, never drawn as zero). */
  value: number | null;
  /** Optional longer label for the tooltip. */
  tip?: string;
}

const TONE = { purple: "var(--purple)", lime: "var(--lime)", blue: "var(--blue)" } as const;
type ChartTone = keyof typeof TONE;

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

function useHover() {
  const [i, setI] = useState<number | null>(null);
  return { i, setI };
}

function Table({ title, data, format }: { title: string; data: Point[]; format: (v: number) => string }) {
  return (
    <table className="sr-only">
      <caption>{title}</caption>
      <tbody>
        {data.map((d, i) => (
          <tr key={i}>
            <th scope="row">{d.tip ?? d.label}</th>
            <td>{d.value === null ? "No data" : format(d.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const H = 180;
const PAD = { top: 16, right: 8, bottom: 26, left: 36 };

export function BarChart({
  title,
  data,
  tone = "purple",
  format = (v) => String(Math.round(v)),
  goal,
  goalLabel,
  max,
}: {
  title: string;
  data: Point[];
  tone?: ChartTone;
  format?: (v: number) => string;
  goal?: number;
  goalLabel?: string;
  max?: number;
}) {
  const { i, setI } = useHover();
  const W = 600;
  const top = max ?? niceMax(Math.max(goal ?? 0, ...data.map((d) => d.value ?? 0)));
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const slot = iw / Math.max(1, data.length);
  const bw = Math.max(2, Math.min(28, slot - 2));
  const y = (v: number) => PAD.top + ih - (v / top) * ih;
  const every = Math.ceil(data.length / 8);
  const hovered = i !== null ? data[i] : null;

  return (
    <figure className="relative">
      <figcaption className="sr-only">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={title} onMouseLeave={() => setI(null)}>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(top * t)} y2={y(top * t)} stroke="var(--line-soft)" strokeWidth={1} />
            <text x={PAD.left - 6} y={y(top * t) + 4} textAnchor="end" fontSize={11} fill="var(--muted)" className="num">
              {format(top * t)}
            </text>
          </g>
        ))}
        {goal !== undefined && goal > 0 && (
          <g>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(goal)} y2={y(goal)} stroke="var(--muted)" strokeDasharray="4 4" strokeWidth={1} />
            {goalLabel && (
              <text x={W - PAD.right} y={y(goal) - 5} textAnchor="end" fontSize={11} fill="var(--muted)">
                {goalLabel}
              </text>
            )}
          </g>
        )}
        {data.map((d, k) => {
          const cx = PAD.left + slot * k + slot / 2;
          const h = d.value ? Math.max(2, (Math.min(d.value, top) / top) * ih) : 0;
          const yTop = PAD.top + ih - h;
          const r = Math.min(4, bw / 2, h);
          return (
            <g key={k}>
              {d.value !== null && d.value > 0 && (
                <path
                  d={`M${cx - bw / 2},${PAD.top + ih} V${yTop + r} Q${cx - bw / 2},${yTop} ${cx - bw / 2 + r},${yTop} H${cx + bw / 2 - r} Q${cx + bw / 2},${yTop} ${cx + bw / 2},${yTop + r} V${PAD.top + ih} Z`}
                  fill={TONE[tone]}
                  opacity={i === null || i === k ? 1 : 0.45}
                />
              )}
              {k % every === 0 && (
                <text x={cx} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--muted)">
                  {d.label}
                </text>
              )}
              <rect x={PAD.left + slot * k} y={PAD.top} width={slot} height={ih} fill="transparent" onMouseEnter={() => setI(k)} onClick={() => setI(k)} />
            </g>
          );
        })}
        <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + ih} y2={PAD.top + ih} stroke="var(--line)" strokeWidth={1} />
      </svg>
      {hovered && i !== null && <Tip left={(PAD.left + slot * i + slot / 2) / W} text={hovered.tip ?? hovered.label} value={hovered.value === null ? "No data" : format(hovered.value)} />}
      <Table title={title} data={data} format={format} />
    </figure>
  );
}

export function LineChart({
  title,
  data,
  tone = "purple",
  format = (v) => String(Math.round(v)),
  min = 0,
  max,
  goal,
  goalLabel,
}: {
  title: string;
  data: Point[];
  tone?: ChartTone;
  format?: (v: number) => string;
  min?: number;
  max?: number;
  goal?: number;
  goalLabel?: string;
}) {
  const { i, setI } = useHover();
  const svgRef = useRef<SVGSVGElement>(null);
  const W = 600;
  const vals = data.map((d) => d.value).filter((v): v is number => v !== null);
  const top = max ?? niceMax(Math.max(goal ?? 0, ...vals, 1));
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (k: number) => PAD.left + (data.length <= 1 ? iw / 2 : (k / (data.length - 1)) * iw);
  const y = (v: number) => PAD.top + ih - ((v - min) / (top - min)) * ih;
  const every = Math.ceil(data.length / 8);

  // Break the line at gaps: missing data is never drawn as zero.
  const paths = useMemo(() => {
    const segs: string[] = [];
    let cur = "";
    data.forEach((d, k) => {
      if (d.value === null) {
        if (cur) segs.push(cur);
        cur = "";
        return;
      }
      cur += `${cur ? "L" : "M"}${x(k).toFixed(1)},${y(d.value).toFixed(1)} `;
    });
    if (cur) segs.push(cur);
    return segs;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, top, min]);

  const onMove = (e: React.PointerEvent) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    const k = Math.round(((px - PAD.left) / iw) * (data.length - 1));
    setI(Math.max(0, Math.min(data.length - 1, k)));
  };
  const hovered = i !== null ? data[i] : null;
  const lone = data.map((d, k) => ({ d, k })).filter(({ d, k }) => d.value !== null && (data[k - 1]?.value ?? null) === null && (data[k + 1]?.value ?? null) === null);

  return (
    <figure className="relative">
      <figcaption className="sr-only">{title}</figcaption>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" role="img" aria-label={title} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setI(null)}>
        {[0, 0.5, 1].map((t) => {
          const v = min + (top - min) * t;
          return (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--line-soft)" strokeWidth={1} />
              <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill="var(--muted)" className="num">
                {format(v)}
              </text>
            </g>
          );
        })}
        {goal !== undefined && (
          <g>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(goal)} y2={y(goal)} stroke="var(--muted)" strokeDasharray="4 4" strokeWidth={1} />
            {goalLabel && (
              <text x={W - PAD.right} y={y(goal) - 5} textAnchor="end" fontSize={11} fill="var(--muted)">
                {goalLabel}
              </text>
            )}
          </g>
        )}
        {paths.map((p, k) => (
          <path key={k} d={p} fill="none" stroke={TONE[tone]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {lone.map(({ d, k }) => (
          <circle key={k} cx={x(k)} cy={y(d.value!)} r={4} fill={TONE[tone]} stroke="var(--surface)" strokeWidth={2} />
        ))}
        {data.map((d, k) =>
          k % every === 0 ? (
            <text key={k} x={x(k)} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--muted)">
              {d.label}
            </text>
          ) : null,
        )}
        {hovered && i !== null && (
          <g>
            <line x1={x(i)} x2={x(i)} y1={PAD.top} y2={PAD.top + ih} stroke="var(--line)" strokeWidth={1} />
            {hovered.value !== null && <circle cx={x(i)} cy={y(hovered.value)} r={5} fill={TONE[tone]} stroke="var(--surface)" strokeWidth={2} />}
          </g>
        )}
      </svg>
      {hovered && i !== null && <Tip left={x(i) / W} text={hovered.tip ?? hovered.label} value={hovered.value === null ? "No data" : format(hovered.value)} />}
      <Table title={title} data={data} format={format} />
    </figure>
  );
}

function Tip({ left, text, value }: { left: number; text: string; value: string }) {
  return (
    <div
      className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs shadow-xl"
      style={{ left: `clamp(60px, ${left * 100}%, calc(100% - 60px))` }}
    >
      <div className="text-muted">{text}</div>
      <div className="num font-semibold text-text">{value}</div>
    </div>
  );
}

/**
 * Calendar heatmap: one cell per day, weeks as columns (Mon at top).
 * value 0–1; null = no data (outlined, not filled), undefined-future days are hidden.
 */
export function Heatmap({
  title,
  days,
  tone = "lime",
  format = (v) => `${Math.round(v * 100)}%`,
}: {
  title: string;
  days: { date: string; value: number | null; future?: boolean }[];
  tone?: ChartTone;
  format?: (v: number) => string;
}) {
  const [hover, setHover] = useState<{ date: string; value: number | null } | null>(null);
  if (!days.length) return null;
  // Pad the start so the first column begins on Monday.
  const first = new Date(`${days[0]!.date}T12:00:00Z`).getUTCDay();
  const pad = (first + 6) % 7;
  const cells: ({ date: string; value: number | null; future?: boolean } | null)[] = [...Array(pad).fill(null), ...days];
  const weeks = Math.ceil(cells.length / 7);
  const size = 14;
  const gap = 3;
  return (
    <figure className="relative">
      <figcaption className="sr-only">{title}</figcaption>
      <div className="overflow-x-auto pb-1">
        <svg width={weeks * (size + gap)} height={7 * (size + gap)} role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
          {cells.map((c, k) => {
            if (!c) return null;
            const col = Math.floor(k / 7);
            const row = k % 7;
            if (c.future) return null;
            const filled = c.value !== null && c.value > 0;
            return (
              <rect
                key={c.date}
                x={col * (size + gap)}
                y={row * (size + gap)}
                width={size}
                height={size}
                rx={4}
                fill={filled ? TONE[tone] : "var(--raised)"}
                fillOpacity={filled ? 0.25 + 0.75 * Math.min(1, c.value!) : 1}
                stroke={c.value === null ? "var(--line)" : "none"}
                strokeDasharray={c.value === null ? "2 2" : undefined}
                onMouseEnter={() => setHover(c)}
                onClick={() => setHover(c)}
              >
                <title>{`${c.date}: ${c.value === null ? "No data" : format(c.value)}`}</title>
              </rect>
            );
          })}
        </svg>
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-muted">
        <span>{hover ? `${hover.date} · ${hover.value === null ? "No data" : format(hover.value)}` : "Tap a day for details"}</span>
        <span className="flex items-center gap-1.5">
          Less
          {[0.25, 0.5, 0.75, 1].map((o) => (
            <span key={o} className="inline-block size-3 rounded-[3px]" style={{ background: TONE[tone], opacity: 0.25 + 0.75 * o }} />
          ))}
          More
        </span>
      </div>
    </figure>
  );
}
