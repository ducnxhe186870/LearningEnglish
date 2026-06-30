"use client";

import { Card } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { useStats } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Badge {
  id: string;
  emoji: string;
  /** Returns true once this badge is earned, given the user's stats. */
  earned: (s: {
    wordsTotal: number;
    wordsMastered: number;
    streak: number;
    xp: number;
    reviewedToday: number;
    dailyGoal: number;
  }) => boolean;
}

const BADGES: Badge[] = [
  { id: "firstWord", emoji: "🌱", earned: (s) => s.wordsTotal >= 1 },
  { id: "words50", emoji: "📚", earned: (s) => s.wordsTotal >= 50 },
  { id: "mastered10", emoji: "🎓", earned: (s) => s.wordsMastered >= 10 },
  { id: "streak7", emoji: "🔥", earned: (s) => s.streak >= 7 },
  { id: "streak30", emoji: "⚡", earned: (s) => s.streak >= 30 },
  { id: "xp500", emoji: "⭐", earned: (s) => s.xp >= 500 },
  { id: "xp1000", emoji: "👑", earned: (s) => s.xp >= 1000 },
  {
    id: "dailyGoal",
    emoji: "🎯",
    earned: (s) => s.dailyGoal > 0 && s.reviewedToday >= s.dailyGoal,
  },
];

/** Badge grid earned from real stats. Locked badges are greyed out. */
export function AchievementsCard() {
  const t = useT();
  const { data } = useStats();
  const s = {
    wordsTotal: data?.wordsTotal ?? 0,
    wordsMastered: data?.wordsMastered ?? 0,
    streak: Math.max(data?.currentStreak ?? 0, data?.longestStreak ?? 0),
    xp: data?.xp ?? 0,
    reviewedToday: data?.reviewedToday ?? 0,
    dailyGoal: data?.dailyGoal ?? 0,
  };
  const earnedCount = BADGES.filter((b) => b.earned(s)).length;

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {t("ach.title")}
        </h2>
        <span className="text-xs font-semibold text-muted">
          {earnedCount}/{BADGES.length}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-4">
        {BADGES.map((b) => {
          const earned = b.earned(s);
          return (
            <div
              key={b.id}
              title={t(`ach.${b.id}`)}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition-all",
                earned
                  ? "border-primary/30 bg-primary/[0.06]"
                  : "border-card-border opacity-45 grayscale",
              )}
            >
              <span className="text-2xl leading-none">{b.emoji}</span>
              <span className="text-[10px] font-semibold leading-tight text-muted">
                {t(`ach.${b.id}`)}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
