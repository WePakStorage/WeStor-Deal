import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { config } from "@/lib/config";
import { isProStatus } from "@/lib/plans";
import { supabaseServer } from "@/lib/supabase-server";

/**
 * Dreamr Coach. Only runs when ANTHROPIC_API_KEY is set, the user is signed in, and
 * (once billing is live) the user has Dreamr Pro. Never simulated: without a model it says so.
 */

const MODEL = process.env.DREAMR_COACH_MODEL || "claude-opus-5-5";

const Body = z.object({
  kind: z.enum(["daily", "weekly", "plan", "tomorrow", "question"]),
  question: z.string().max(500).optional(),
  facts: z.object({}).passthrough(),
});

const Reply = z.object({
  observations: z.array(z.string().max(400)).max(6),
  suggestions: z.array(z.string().max(400)).max(4),
  message: z.string().max(400),
});

const SYSTEM = `You are Dreamr Coach, a warm, concise accountability coach inside a wellness app for workouts, sleep and habits.

You receive JSON facts the user logged over the last 14 days. Rules:
- "observations" may contain only things directly supported by the facts (counts, averages, trends). Quote numbers. Never invent data. If something wasn't logged, say it wasn't logged, not that it didn't happen.
- "suggestions" are small, specific, manageable next steps (at most 3). Encourage appropriate rest and sustainable progress.
- Never diagnose medical conditions, mention medications or supplements, or recommend unsafe exercise or sleep practices (no extreme deficits, no training through pain, no sleeping less to do more). If the facts suggest a health concern, gently suggest talking with a qualified professional.
- No shame. If the user missed days, be supportive: yesterday is gone, today is theirs.
- "message" is one short motivational line.
- Dream Score measures adherence to the user's own plan, not health.
Respond with JSON only: {"observations": string[], "suggestions": string[], "message": string}.`;

const PROMPTS: Record<z.infer<typeof Body>["kind"], string> = {
  daily: "Summarize today's progress so far and what is left to do today.",
  weekly: "Review the last 7 days compared with the 7 days before.",
  plan: "Help me plan my next workout, considering my recent training, effort and sleep.",
  tomorrow: "Help me prepare for tomorrow: what to set up tonight.",
  question: "Answer my question using the facts.",
};

async function access(): Promise<{ ok: true; userId: string } | { ok: false; status: number; reason: string }> {
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, status: 503, reason: "Dreamr Coach isn't configured on this server yet (no AI model key)." };
  if (!config.cloud) return { ok: false, status: 403, reason: "Dreamr Coach needs a Dreamr account. It isn't available in local mode." };
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) return { ok: false, status: 401, reason: "Sign in to use Dreamr Coach." };
  if (config.billing) {
    const { data: sub } = await sb.from("subscriptions").select("status,plan").eq("user_id", data.user.id).maybeSingle();
    if (!(sub && sub.plan === "pro" && isProStatus(sub.status))) return { ok: false, status: 402, reason: "Dreamr Coach is part of Dreamr Pro." };
  }
  return { ok: true, userId: data.user.id };
}

// Simple per-instance throttle: 20 requests per user per hour.
const hits = new Map<string, number[]>();
function throttled(userId: string): boolean {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= 20) return true;
  recent.push(now);
  hits.set(userId, recent);
  return false;
}

export async function GET() {
  const a = await access();
  return NextResponse.json(a.ok ? { available: true } : { available: false, reason: a.reason });
}

export async function POST(req: Request) {
  const a = await access();
  if (!a.ok) return NextResponse.json({ error: a.reason }, { status: a.status });
  if (throttled(a.userId)) return NextResponse.json({ error: "You've asked the coach a lot this hour. Try again later." }, { status: 429 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const facts = JSON.stringify(parsed.data.facts);
  if (facts.length > 40_000) return NextResponse.json({ error: "Too much data in one request." }, { status: 413 });

  const ask = parsed.data.kind === "question" && parsed.data.question ? `${PROMPTS.question}\nQuestion: ${parsed.data.question}` : PROMPTS[parsed.data.kind];
  try {
    const client = new Anthropic({ timeout: 60_000, maxRetries: 1 });
    const msg = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: SYSTEM,
      messages: [{ role: "user", content: `Facts (JSON):\n${facts}\n\n${ask}` }],
    });
    if (msg.stop_reason === "refusal") return NextResponse.json({ error: "The coach couldn't answer that. Try a different request." }, { status: 422 });
    const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
    const reply = Reply.safeParse(JSON.parse(json));
    if (!reply.success) return NextResponse.json({ error: "The coach's answer couldn't be read. Try again." }, { status: 502 });
    return NextResponse.json(reply.data);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return NextResponse.json({ error: "The coach is busy. Try again in a minute." }, { status: 429 });
    if (e instanceof Anthropic.AuthenticationError) return NextResponse.json({ error: "The coach's AI key was rejected. The site owner needs to check it." }, { status: 503 });
    if (e instanceof Anthropic.APIError) return NextResponse.json({ error: "The coach is unavailable right now." }, { status: 502 });
    if (e instanceof SyntaxError) return NextResponse.json({ error: "The coach's answer couldn't be read. Try again." }, { status: 502 });
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
