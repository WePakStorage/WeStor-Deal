"use client";
import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

export function PageHeader({ title, subtitle, action, tone }: { title: string; subtitle?: ReactNode; action?: ReactNode; tone?: "blue" }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className={cx("display text-3xl font-semibold sm:text-4xl", tone === "blue" && "text-text")}>{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function Section({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("mb-8", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "lime" | "purple" | "blue" }) {
  return (
    <div className="card-soft p-4">
      <p className="eyebrow">{label}</p>
      <p className={cx("display num mt-1 text-2xl font-semibold", tone === "lime" && "text-lime", tone === "purple" && "text-purple", tone === "blue" && "text-blue")}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-purple-soft text-purple">{icon}</div>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Segmented<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; disabled?: boolean }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-surface p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={o.value === value}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={cx("min-h-9 rounded-full px-3.5 text-sm font-medium transition disabled:opacity-40", o.value === value ? "bg-purple text-white" : "text-muted hover:text-text")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function Stepper({ value, onChange, min = 0, max = 9999, step = 1, label, suffix }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label: string; suffix?: string }) {
  const clamp = (v: number) => Math.max(min, Math.min(max, Math.round(v * 100) / 100));
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" className="btn btn-quiet btn-icon" onClick={() => onChange(clamp(value - step))} aria-label={`Decrease ${label}`}>
        <Minus size={18} />
      </button>
      <div className="display num min-w-16 text-center text-2xl font-semibold">
        {value}
        {suffix && <span className="ml-1 text-sm font-normal text-muted">{suffix}</span>}
      </div>
      <button type="button" className="btn btn-quiet btn-icon" onClick={() => onChange(clamp(value + step))} aria-label={`Increase ${label}`}>
        <Plus size={18} />
      </button>
    </div>
  );
}

/** 1–5 scale with labels at the ends. */
export function Scale({ value, onChange, label, low, high, tone = "purple" }: { value: number | null; onChange: (v: number) => void; label: string; low: string; high: string; tone?: "purple" | "blue" }) {
  return (
    <div>
      <p className="label">{label}</p>
      <div role="radiogroup" aria-label={label} className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            role="radio"
            aria-checked={value === n}
            onClick={() => onChange(n)}
            className={cx(
              "num min-h-12 rounded-2xl border text-lg font-semibold transition",
              value === n ? (tone === "blue" ? "border-blue bg-blue-soft text-text" : "border-purple bg-purple-soft text-text") : "border-line bg-surface text-muted hover:text-text",
            )}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-muted">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}

export function ProGate({ feature, children }: { feature: string; children?: ReactNode }) {
  return (
    <div className="card-soft flex flex-col items-start gap-2 p-4">
      <span className="rounded-full bg-purple-soft px-2.5 py-0.5 text-xs font-semibold text-purple">Dreamr Pro</span>
      <p className="text-sm">{feature} is part of Dreamr Pro.</p>
      {children}
      <Link href="/app/membership" className="btn btn-ghost btn-sm">
        See membership
      </Link>
    </div>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-4 py-2 text-left">
      <span>
        <span className="block font-medium">{label}</span>
        {description && <span className="block text-sm text-muted">{description}</span>}
      </span>
      <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition", checked ? "bg-purple" : "bg-raised border border-line")}>
        <span className={cx("absolute top-1 size-5 rounded-full bg-white shadow transition-all", checked ? "left-6" : "left-1")} />
      </span>
    </button>
  );
}
