import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";

export function AuthShell({ title, sub, children, footer }: { title: string; sub?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center px-5 py-8">
      <Link href="/" aria-label="Dreamr home">
        <Logo />
      </Link>
      <div className="flex w-full max-w-sm flex-1 flex-col justify-center py-10">
        <h1 className="display text-3xl font-semibold">{title}</h1>
        {sub && <p className="mt-2 text-muted">{sub}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
      </div>
    </div>
  );
}

export function LocalModeNotice() {
  return (
    <div className="card p-5 text-sm">
      <p className="font-semibold">Accounts aren&apos;t enabled on this site yet</p>
      <p className="mt-1 text-muted">You can still use Dreamr fully in local mode. Your data is saved in this browser only.</p>
      <Link href="/onboarding" className="btn btn-primary mt-4 w-full">
        Start in local mode
      </Link>
    </div>
  );
}
