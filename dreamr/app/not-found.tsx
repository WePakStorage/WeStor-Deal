import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-5 text-center">
      <div>
        <Logo />
        <h1 className="display mt-8 text-3xl font-semibold">This page took a rest day.</h1>
        <p className="mt-2 text-muted">It doesn&apos;t exist, or it moved.</p>
        <Link href="/" className="btn btn-primary mt-6">
          Back to Dreamr
        </Link>
      </div>
    </div>
  );
}
