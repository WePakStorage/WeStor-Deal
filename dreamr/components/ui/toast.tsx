"use client";
import { CheckCircle2, Info, Sparkles, X } from "lucide-react";

export interface Toast {
  id: string;
  tone: "success" | "error" | "info" | "celebrate";
  title: string;
  body?: string;
}

export function ToastHost({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-3" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`animate-pop pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur ${
            t.tone === "celebrate" ? "border-lime/40 bg-surface/95" : t.tone === "error" ? "border-danger/40 bg-surface/95" : "border-line bg-surface/95"
          }`}
        >
          {t.tone === "celebrate" ? (
            <Sparkles className="mt-0.5 shrink-0 text-lime" size={18} />
          ) : t.tone === "error" ? (
            <X className="mt-0.5 shrink-0 text-danger" size={18} />
          ) : t.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 shrink-0 text-lime" size={18} />
          ) : (
            <Info className="mt-0.5 shrink-0 text-blue" size={18} />
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold">{t.title}</p>
            {t.body && <p className="mt-0.5 text-sm text-muted">{t.body}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
