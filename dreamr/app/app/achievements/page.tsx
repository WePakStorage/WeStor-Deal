"use client";

import { Lock } from "lucide-react";
import { useDreamr } from "@/components/app/provider";
import { NamedIcon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/primitives";
import { shortDay } from "@/lib/dates";
import { ACHIEVEMENTS, achievementName } from "@/lib/domain/engage";
import { cx } from "@/lib/cx";

export default function AchievementsPage() {
  const { snap, profile } = useDreamr();
  const unlocked = new Map(snap.user_achievements.map((a) => [a.achievement_key, a]));
  return (
    <div className="animate-rise">
      <PageHeader title="Achievements" subtitle={`${unlocked.size} of ${ACHIEVEMENTS.length} unlocked. Rewards for consistency, recovery and coming back, never for overdoing it.`} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {ACHIEVEMENTS.map((a) => {
          const u = unlocked.get(a.key);
          return (
            <li key={a.key} className={cx("card flex flex-col items-center p-5 text-center", u ? "border-lime/30" : "opacity-70")}>
              <span className={cx("grid size-16 place-items-center rounded-full", u ? "animate-pop bg-lime text-on-lime" : "bg-raised text-muted")}>{u ? <NamedIcon name={a.icon} size={28} /> : <Lock size={22} />}</span>
              <p className="mt-3 font-semibold">{achievementName(a, profile.crown_title)}</p>
              <p className="mt-1 text-xs text-muted">{a.description}</p>
              <p className={cx("mt-2 text-xs", u ? "text-lime" : "text-muted")}>{u ? `Unlocked ${shortDay(u.unlocked_at.slice(0, 10))}` : "Locked"}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
