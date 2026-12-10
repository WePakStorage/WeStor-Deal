"use client";
import { config } from "@/lib/config";
import { supabaseBrowser } from "@/lib/supabase";

export function OAuthButtons({ next = "/app" }: { next?: string }) {
  if (!config.googleAuth && !config.appleAuth) return null;
  const go = (provider: "google" | "apple") =>
    void supabaseBrowser().auth.signInWithOAuth({ provider, options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
  return (
    <div className="space-y-2">
      {config.appleAuth && (
        <button type="button" className="btn btn-ghost w-full" onClick={() => go("apple")}>
          Continue with Apple
        </button>
      )}
      {config.googleAuth && (
        <button type="button" className="btn btn-ghost w-full" onClick={() => go("google")}>
          Continue with Google
        </button>
      )}
      <div className="flex items-center gap-3 py-2 text-xs text-muted">
        <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
}
