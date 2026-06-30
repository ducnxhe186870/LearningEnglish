"use client";

import { Flame, Trophy } from "lucide-react";
import { TopBar } from "@/components/nav/top-bar";
import { Card } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { useLeaderboard } from "@/lib/api";
import { cn } from "@/lib/utils";

const MEDAL = ["🥇", "🥈", "🥉"];

export default function LeaderboardPage() {
  const t = useT();
  const { data = [], isLoading } = useLeaderboard();

  return (
    <>
      <TopBar />
      <div className="mx-auto max-w-2xl space-y-5 px-5 pt-2 lg:px-8 lg:pt-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight lg:text-3xl">
            <Trophy className="size-6 text-accent" />
            {t("leaderboard.title")}
          </h1>
          <p className="mt-1 text-sm text-muted">{t("leaderboard.subtitle")}</p>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-[--radius-card] border border-card-border bg-[oklch(0_0_0_/_3%)]"
              />
            ))}
          </div>
        ) : data.length === 0 ? (
          <Card className="py-10 text-center text-sm text-muted">
            {t("leaderboard.empty")}
          </Card>
        ) : (
          <ul className="space-y-2">
            {data.map((row, i) => (
              <li key={row.id}>
                <Card
                  className={cn(
                    "flex items-center gap-4 py-3",
                    row.isMe && "border-primary/40 bg-primary/[0.06]",
                  )}
                >
                  <span className="grid w-8 shrink-0 place-items-center text-lg font-bold tabular-nums">
                    {MEDAL[i] ?? <span className="text-muted">{i + 1}</span>}
                  </span>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-gradient text-sm font-bold text-white">
                    {row.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {row.name}
                      {row.isMe ? (
                        <span className="ml-2 text-xs font-medium text-primary-light">
                          {t("leaderboard.you")}
                        </span>
                      ) : null}
                    </p>
                    <p className="flex items-center gap-1 text-xs text-muted">
                      <Flame className="size-3 text-danger" />
                      {t("leaderboard.streak", { count: row.currentStreak })}
                    </p>
                  </div>
                  <span className="shrink-0 text-right text-sm font-extrabold text-primary-light tabular-nums">
                    {row.xp}
                    <span className="ml-1 text-[11px] font-medium text-muted">XP</span>
                  </span>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
