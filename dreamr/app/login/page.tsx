import { Suspense } from "react";
import { AuthShell, LocalModeNotice } from "@/components/auth/auth-shell";
import { config } from "@/lib/config";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" sub="Show up for yourself today.">
      {config.cloud ? (
        <Suspense>
          <LoginForm />
        </Suspense>
      ) : (
        <LocalModeNotice />
      )}
    </AuthShell>
  );
}
