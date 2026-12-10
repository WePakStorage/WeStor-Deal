"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { useDreamr } from "@/components/app/provider";
import { PageHeader, Segmented } from "@/components/ui/primitives";
import { config } from "@/lib/config";
import { FREE_FEATURES, PRICING, PRO_FEATURES } from "@/lib/plans";

export default function MembershipPage() {
  const { isPro, snap, mode } = useDreamr();
  const [interval, setInterval] = useState<"month" | "year">("year");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const go = async (path: string, body?: object) => {
    setBusy(true);
    setError(null);
    const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) window.location.href = data.url;
    else {
      setError(data.error ?? "Something went wrong.");
      setBusy(false);
    }
  };
  const canBuy = config.billing && mode === "cloud";
  return (
    <div className="animate-rise">
      <PageHeader title="Membership" subtitle={isPro ? "You're on Dreamr Pro. Thank you." : "You're on Dreamr Free."} />
      {!canBuy && (
        <p className="card-soft mb-5 p-4 text-sm text-muted">
          Dreamr Pro isn&apos;t on sale yet. Payments open once billing is set up and tested. Until then, everything in Dreamr Free works fully, with no time limit.
        </p>
      )}
      <div className="mb-5">
        <Segmented
          label="Billing period"
          value={interval}
          onChange={setInterval}
          options={[
            { value: "month", label: `Monthly · $${PRICING.monthly}` },
            { value: "year", label: `Yearly · $${PRICING.yearly}` },
          ]}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-6">
          <p className="display text-xl font-semibold">Dreamr Free</p>
          <p className="display num mt-2 text-4xl font-semibold">$0</p>
          <ul className="mt-5 space-y-2 text-sm">
            {FREE_FEATURES.map((f) => (
              <li key={f} className="flex gap-2">
                <Check size={16} className="mt-0.5 shrink-0 text-lime" /> {f}
              </li>
            ))}
          </ul>
        </div>
        <div className="card border-purple/50 p-6">
          <p className="display text-xl font-semibold">Dreamr Pro</p>
          <p className="display num mt-2 text-4xl font-semibold">
            ${interval === "month" ? PRICING.monthly : PRICING.yearly}
            <span className="text-base font-normal text-muted">/{interval}</span>
          </p>
          <p className="text-sm text-muted">Everything in Free, plus:</p>
          <ul className="mt-4 space-y-2 text-sm">
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex gap-2">
                <Check size={16} className="mt-0.5 shrink-0 text-purple" /> {f}
              </li>
            ))}
          </ul>
          {isPro ? (
            <button className="btn btn-ghost mt-6 w-full" disabled={busy} onClick={() => void go("/api/billing/portal")}>
              Manage subscription
            </button>
          ) : (
            <button className="btn btn-primary mt-6 w-full" disabled={!canBuy || busy} onClick={() => void go("/api/billing/checkout", { interval })}>
              {canBuy ? (busy ? "Opening checkout…" : "Upgrade to Pro") : "Coming soon"}
            </button>
          )}
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
          {snap.subscription?.status === "past_due" && <p className="mt-2 text-sm text-danger">Your last payment failed. Update your card to keep Pro.</p>}
        </div>
      </div>
    </div>
  );
}
