"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { OAuthButtons } from "@/components/auth/oauth";
import { Field } from "@/components/ui/primitives";
import { supabaseBrowser } from "@/lib/supabase";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("next") ?? "/app";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/app";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(params.get("error"));
  return (
    <>
      <OAuthButtons next={next} />
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          const { error } = await supabaseBrowser().auth.signInWithPassword({ email: email.trim(), password });
          if (error) {
            setError(error.message.includes("Email not confirmed") ? "Confirm your email first. Check your inbox for the link." : "That email and password don't match.");
            setBusy(false);
            return;
          }
          router.replace(next);
          router.refresh();
        }}
      >
        <Field label="Email" htmlFor="email">
          <input id="email" type="email" autoComplete="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" htmlFor="password">
          <input id="password" type="password" autoComplete="current-password" required className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <div className="flex justify-between text-sm">
          <Link href="/reset-password" className="text-purple">
            Forgot password?
          </Link>
          <Link href="/signup" className="text-purple">
            Create an account
          </Link>
        </div>
      </form>
    </>
  );
}
