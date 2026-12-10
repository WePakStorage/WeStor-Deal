import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <Link href="/">
        <Logo />
      </Link>
      <h1 className="display mt-10 text-4xl font-semibold">{title}</h1>
      <p className="mt-2 rounded-xl bg-purple-soft px-3 py-2 text-sm">Draft. This page must be reviewed by the operator of this site and a qualified lawyer before launch.</p>
      <div className="mt-8 space-y-4 leading-relaxed text-muted [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-text">{children}</div>
    </div>
  );
}
