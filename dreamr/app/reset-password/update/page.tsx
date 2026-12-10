"use client";
import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field } from "@/components/ui/primitives";
import { supabaseBrowser } from "@/lib/supabase";

export default function UpdatePassword() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <AuthShell title="Choose a new password">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (password.length < 8) return setError("Use at least 8 characters.");
          setBusy(true);
          const { error } = await supabaseBrowser().auth.updateUser({ password });
          setBusy(false);
          if (error) return setError("This reset link has expired. Request a new one.");
          window.location.href = "/app";
        }}
      >
        <Field label="New password" hint="At least 8 characters." htmlFor="pw">
          <input id="pw" type="password" autoComplete="new-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <p className="text-sm text-danger">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>
          Save password
        </button>
      </form>
    </AuthShell>
  );
}
