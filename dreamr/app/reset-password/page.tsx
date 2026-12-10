"use client";
import Link from "next/link";
import { useState } from "react";
import { AuthShell, LocalModeNotice } from "@/components/auth/auth-shell";
import { Field } from "@/components/ui/primitives";
import { config } from "@/lib/config";
import { supabaseBrowser } from "@/lib/supabase";

export default function ResetPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <AuthShell title="Reset your password" sub="We'll email you a link to choose a new one." footer={<Link href="/login" className="text-purple">Back to sign in</Link>}>
      {!config.cloud ? (
        <LocalModeNotice />
      ) : sent ? (
        <div className="card p-5 text-sm">If an account exists for {email}, a reset link is on its way.</div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            const { error } = await supabaseBrowser().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password/update` });
            setBusy(false);
            if (error && !error.message.toLowerCase().includes("not found")) setError("Couldn't send the email. Try again in a minute.");
            else setSent(true);
          }}
        >
          <Field label="Email" htmlFor="email">
            <input id="email" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
