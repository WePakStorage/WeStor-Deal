"use client";

import { Award, Camera } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useDreamr } from "@/components/app/provider";
import { Field, PageHeader, Section, Segmented } from "@/components/ui/primitives";
import { formatDay } from "@/lib/dates";
import { ACHIEVEMENTS } from "@/lib/domain/engage";
import { EXPERIENCE, FOCUS_GOALS } from "@/lib/goals-copy";
import type { Experience } from "@/lib/types";

/** Shrink a chosen photo to a 160px square JPEG so it can live on the profile row. */
async function toAvatar(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const s = Math.min(img.width, img.height);
    const c = document.createElement("canvas");
    c.width = c.height = 160;
    c.getContext("2d")!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
    return c.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ProfilePage() {
  const { profile, saveProfile, snap, email, isPro, mode, toast } = useDreamr();
  const [name, setName] = useState(profile.display_name);
  const fileRef = useRef<HTMLInputElement>(null);
  const unlocked = snap.user_achievements.length;

  return (
    <div className="animate-rise">
      <PageHeader title="Profile" />
      <div className="card flex flex-col items-center gap-4 p-6 sm:flex-row">
        <button className="group relative size-24 shrink-0 overflow-hidden rounded-full bg-purple text-3xl font-semibold text-white" onClick={() => fileRef.current?.click()} aria-label="Change profile photo">
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt="" className="size-full object-cover" />
          ) : (
            (profile.display_name || "?").slice(0, 1).toUpperCase()
          )}
          <span className="absolute inset-0 grid place-items-center bg-black/50 opacity-0 transition group-hover:opacity-100">
            <Camera size={22} />
          </span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > 15_000_000) return toast({ tone: "error", title: "That photo is too large" });
            try {
              await saveProfile({ avatar_url: await toAvatar(f) });
            } catch {
              toast({ tone: "error", title: "Couldn't read that image" });
            }
          }}
        />
        <div className="text-center sm:text-left">
          <p className="display text-2xl font-semibold">{profile.display_name || "You"}</p>
          <p className="text-sm text-muted">{email ?? "Local mode (no account)"}</p>
          <p className="mt-1 text-sm text-muted">Member since {formatDay(profile.created_at.slice(0, 10), { month: "long", year: "numeric" })}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Link href="/app/membership" className="rounded-full bg-purple-soft px-3 py-1 text-xs font-semibold text-purple">
              {isPro ? "Dreamr Pro" : "Dreamr Free"}
            </Link>
            <Link href="/app/achievements" className="flex items-center gap-1 rounded-full bg-lime-soft px-3 py-1 text-xs font-semibold text-lime">
              <Award size={12} /> {unlocked}/{ACHIEVEMENTS.length} achievements
            </Link>
          </div>
        </div>
        {profile.avatar_url && (
          <button className="btn btn-ghost btn-sm sm:ml-auto" onClick={() => void saveProfile({ avatar_url: null })}>
            Remove photo
          </button>
        )}
      </div>

      <Section className="mt-8" title="About you">
        <div className="card space-y-5 p-4">
          <Field label="Display name" htmlFor="p-name">
            <input id="p-name" className="field" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && name !== profile.display_name && void saveProfile({ display_name: name.trim() })} />
          </Field>
          <div>
            <p className="label">What you&apos;re working toward</p>
            <div className="flex flex-wrap gap-2">
              {FOCUS_GOALS.map((g) => (
                <button key={g} className="chip" aria-pressed={profile.focus_goals.includes(g)} onClick={() => void saveProfile({ focus_goals: profile.focus_goals.includes(g) ? profile.focus_goals.filter((x) => x !== g) : [...profile.focus_goals, g] })}>
                  {g}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label">Fitness experience</p>
            <div className="flex flex-wrap gap-2">
              {EXPERIENCE.map((x) => (
                <button key={x.key} className="chip" aria-pressed={profile.experience === x.key} onClick={() => void saveProfile({ experience: x.key as Experience })}>
                  {x.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="label !mb-0">Badge title for 30 days in a row</span>
            <Segmented
              label="Consistency badge title"
              value={profile.crown_title}
              onChange={(v) => void saveProfile({ crown_title: v })}
              options={[
                { value: "King", label: "King" },
                { value: "Queen", label: "Queen" },
                { value: "Champion", label: "Champion" },
              ]}
            />
          </div>
        </div>
      </Section>
      {mode === "local" && (
        <p className="card-soft p-4 text-sm text-muted">You&apos;re in local mode. Your data is saved only in this browser. When Dreamr accounts are enabled on this site, you can sign up to keep it everywhere.</p>
      )}
    </div>
  );
}
