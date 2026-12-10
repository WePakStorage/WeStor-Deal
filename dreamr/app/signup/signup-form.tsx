"use client";
import Link from "next/link";
import { useState } from "react";
import { OAuthButtons } from "@/components/auth/oauth";
import { Field } from "@/components/ui/primitives";
import { supabaseBrowser } from "@/lib/supabase";

export function SignupForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  if (sent)
    return (
      <div className="card p-5">
        <p className="font-semibold">Check your email</p>
        <p className="mt-1 text-sm text-muted">We sent a confirmation link to {email}. Open it on this device to continue.</p>
      </div>
    );
  return (
    <>
      <OAuthButtons next="/onboarding" />
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (password.length < 8) return setError("Use at least 8 characters.");
          setBusy(true);
          setError(null);
          const { data, error } = await supabaseBrowser().auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding` } });
          setBusy(false);
          if (error) return setError(error.message.toLowerCase().includes("registered") ? "An account with that email already exists. Sign in instead." : error.message);
          if (data.session) window.location.href = "/onboarding";
          else setSent(true);
        }}
      >
        <Field label="Email" htmlFor="email">
          <input id="email" type="email" autoComplete="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" hint="At least 8 characters." htmlFor="password">
          <input id="password" type="password" autoComplete="new-password" required minLength={8} className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <label className="flex items-start gap-2 text-sm text-muted">
          <input type="checkbox" className="mt-1 size-4 accent-[var(--purple)]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            I agree to the{" "}
            <Link href="/terms" className="text-purple">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-purple">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy || !agree}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
    </>
  );
}
