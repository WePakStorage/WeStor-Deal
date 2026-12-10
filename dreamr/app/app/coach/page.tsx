"use client";

import { Bot, CalendarCheck, Dumbbell, Eye, Lightbulb, MoonStar, Send, Sunrise } from "lucide-react";
import { useEffect, useState } from "react";
import { useDreamr } from "@/components/app/provider";
import { PageHeader } from "@/components/ui/primitives";
import { coachFacts } from "@/lib/domain/coach-facts";

interface Reply {
  observations: string[];
  suggestions: string[];
  message: string;
}

const ACTIONS = [
  { kind: "daily", label: "Summarize today", icon: Sunrise },
  { kind: "weekly", label: "Review my week", icon: CalendarCheck },
  { kind: "plan", label: "Plan my next workout", icon: Dumbbell },
  { kind: "tomorrow", label: "Prepare for tomorrow", icon: MoonStar },
] as const;

export default function CoachPage() {
  const { snap, ix, profile } = useDreamr();
  const [status, setStatus] = useState<{ available: boolean; reason?: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [reply, setReply] = useState<Reply | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch("/api/coach")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus({ available: false, reason: "Couldn't reach Dreamr Coach." }));
  }, []);

  const ask = async (kind: string, question?: string) => {
    setBusy(kind);
    setError(null);
    try {
      const res = await fetch("/api/coach", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, question, facts: coachFacts(snap, ix, profile.display_name) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The coach is unavailable.");
      setReply(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The coach is unavailable.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="animate-rise">
      <PageHeader title="Dreamr Coach" subtitle="Your accountability partner, grounded in what you've logged." />

      {status === null ? (
        <div className="card h-32 animate-pulse" />
      ) : !status.available ? (
        <div className="card p-6">
          <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-purple-soft text-purple">
            <Bot />
          </div>
          <p className="font-semibold">Dreamr Coach isn&apos;t available yet</p>
          <p className="mt-1 text-sm text-muted">{status.reason}</p>
          <p className="mt-4 text-sm text-muted">When it&apos;s on, the coach reads your recent workouts, sleep, habits and check-in scores (never your written reflections) to summarize your progress, spot consistency patterns, help plan workouts and remind you to rest. It never diagnoses or gives medical advice.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ACTIONS.map((a) => (
              <button key={a.kind} className="card flex flex-col items-start gap-3 p-4 text-left transition hover:border-purple/50 disabled:opacity-50" onClick={() => void ask(a.kind)} disabled={!!busy}>
                <a.icon size={20} className="text-purple" />
                <span className="font-semibold">{busy === a.kind ? "Thinking…" : a.label}</span>
              </button>
            ))}
          </div>
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (q.trim()) void ask("question", q.trim());
            }}
          >
            <input className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about your progress…" maxLength={500} aria-label="Ask the coach" />
            <button className="btn btn-primary btn-icon shrink-0" disabled={!q.trim() || !!busy} aria-label="Send">
              <Send size={18} />
            </button>
          </form>
          {error && <p className="mt-4 text-sm text-danger">{error}</p>}
          {reply && (
            <div className="mt-6 space-y-4">
              <div className="card p-5">
                <p className="eyebrow flex items-center gap-2">
                  <Eye size={14} /> What your logs show
                </p>
                <ul className="mt-3 list-disc space-y-1.5 pl-5">
                  {reply.observations.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
              <div className="card border-purple/40 p-5">
                <p className="eyebrow flex items-center gap-2 !text-purple">
                  <Lightbulb size={14} /> Suggestions
                </p>
                <ul className="mt-3 list-disc space-y-1.5 pl-5">
                  {reply.suggestions.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
              <p className="display text-center text-lg">{reply.message}</p>
              <p className="text-center text-xs text-muted">AI-generated from your logs. Not medical advice.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
