import Link from "next/link";
import { AuthShell, LocalModeNotice } from "@/components/auth/auth-shell";
import { config } from "@/lib/config";
import { SignupForm } from "./signup-form";

export const metadata = { title: "Start your journey" };

export default function SignupPage() {
  return (
    <AuthShell
      title="Start your journey"
      sub="Free to start. No card needed."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-purple">
            Sign in
          </Link>
        </>
      }
    >
      {config.cloud ? <SignupForm /> : <LocalModeNotice />}
    </AuthShell>
  );
}
