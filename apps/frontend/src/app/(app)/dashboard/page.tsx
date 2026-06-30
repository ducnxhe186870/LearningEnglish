"use client";

import { Clock, FileText, Flame, Sparkles, Star, Target } from "lucide-react";
import Link from "next/link";
import { TopBar } from "@/components/nav/top-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TopicCard } from "@/components/feature/topic-card";
import { useT } from "@/i18n/client";
import { useMe, useStats, useTopics } from "@/lib/api";

export default function DashboardPage() {
  const t = useT();
  const me = useMe();
  const stats = useStats();
  const topics = useTopics();
  const firstName = me.data?.name?.split(" ")[0] ?? "";

  const recent = (topics.data ?? []).slice(0, 6);

  return (
    <>
      <TopBar />
      <div className="space-y-6 px-5 pt-2 lg:px-8 lg:pt-4">
        <header className="animate-fade-up space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight lg:text-3xl">
            {t("dashboard.welcome")}{" "}
            <span className="text-gradient-animated">{firstName}</span>
            <Sparkles className="size-5 animate-pulse text-primary-light" />
          </h1>
          <p className="text-sm text-muted">{t("dashboard.snapshot")}</p>
        </header>

        {/* Gamification strip: streak, XP, and today's review goal */}
        <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-danger/10 text-danger">
              <Flame className="size-5" />
            </span>
            <div>
              <p className="text-2xl font-extrabold leading-none">
                {stats.data?.currentStreak ?? 0}
              </p>
              <p className="text-xs text-muted">{t("dashboard.streakDays")}</p>
            </div>
          </div>
          <div className="hidden h-10 w-px bg-card-border sm:block" />
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary-light">
              <Star className="size-5" />
            </span>
            <div>
              <p className="text-2xl font-extrabold leading-none">
                {stats.data?.xp ?? 0}
              </p>
              <p className="text-xs text-muted">{t("dashboard.totalXp")}</p>
            </div>
          </div>
          <div className="hidden h-10 w-px bg-card-border sm:block" />
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-muted">
              <span className="flex items-center gap-1.5">
                <Target className="size-3.5" />
                {t("dashboard.dailyGoal")}
              </span>
              <span className="tabular-nums">
                {stats.data?.reviewedToday ?? 0}/{stats.data?.dailyGoal ?? 20}
              </span>
            </div>
            <Progress
              tone="accent"
              value={Math.min(
                100,
                ((stats.data?.reviewedToday ?? 0) /
                  Math.max(1, stats.data?.dailyGoal ?? 20)) *
                  100,
              )}
            />
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Learning journey stats — real numbers from /stats */}
            <Card className="relative overflow-hidden border-primary/20">
              <div className="absolute -right-8 -top-8 size-32 rounded-full bg-primary/20 blur-3xl" />
              <h2 className="mb-4 text-sm font-semibold text-muted">
                {t("dashboard.journey")}
              </h2>
              <div className="flex items-stretch gap-4">
                <Stat
                  label={t("dashboard.wordsTotal")}
                  value={stats.data?.wordsTotal ?? "—"}
                  loading={stats.isLoading}
                />
                <div className="w-px bg-card-border" />
                <Stat
                  label={t("dashboard.wordsMastered")}
                  value={
                    <span className="text-accent">
                      {stats.data?.wordsMastered ?? "—"}
                    </span>
                  }
                  loading={stats.isLoading}
                />
                <div className="hidden w-px bg-card-border sm:block" />
                <Stat
                  className="hidden sm:block"
                  label={t("dashboard.reviewsDueShort")}
                  value={stats.data?.reviewsDue ?? "—"}
                  loading={stats.isLoading}
                />
              </div>
            </Card>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">{t("dashboard.recentTopics")}</h2>
                <Link
                  href="/vocab"
                  className="text-xs font-semibold text-primary-light hover:underline"
                >
                  {t("dashboard.viewAll")}
                </Link>
              </div>

              {topics.isLoading ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[0, 1].map((i) => (
                    <div
                      key={i}
                      className="h-36 animate-pulse rounded-[--radius-card] border border-card-border bg-[oklch(0_0_0_/_3%)]"
                    />
                  ))}
                </div>
              ) : recent.length === 0 ? (
                <Card className="flex flex-col items-center gap-3 py-8 text-center">
                  <p className="max-w-xs text-sm text-muted">
                    {t("dashboard.emptyTopics")}
                  </p>
                  <Button asChild size="sm">
                    <Link href="/upload">{t("dashboard.uploadFile")}</Link>
                  </Button>
                </Card>
              ) : (
                <div className="reveal-stagger grid gap-3 sm:grid-cols-2">
                  {recent.map((topic) => (
                    <TopicCard key={topic.id} topic={topic} />
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="space-y-6">
            <Card className="flex flex-col items-center gap-3 text-center">
              <div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                <FileText className="size-6" />
              </div>
              <div>
                <h3 className="font-bold">{t("dashboard.uploadNew")}</h3>
                <p className="text-xs text-muted">
                  {t("dashboard.extractInstantly")}
                </p>
              </div>
              <Button asChild className="mt-1 w-full">
                <Link href="/upload">{t("dashboard.uploadFile")}</Link>
              </Button>
            </Card>

            <Card className="border-accent/25 bg-accent/5">
              <div className="mb-1 flex items-center gap-2 text-accent">
                <Clock className="size-4" />
                <h3 className="font-bold">{t("dashboard.reviewDue")}</h3>
              </div>
              <p className="mb-4 text-sm text-muted">
                {t("dashboard.reviewBody", {
                  count: stats.data?.reviewsDue ?? 0,
                })}
              </p>
              <Button asChild variant="accent" className="w-full">
                <Link href="/study">{t("dashboard.startReview")}</Link>
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}

function Stat({
  label,
  value,
  className,
  loading,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
  loading?: boolean;
}) {
  return (
    <div className={`flex-1 ${className ?? ""}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-3xl font-extrabold">
        {loading ? <span className="text-muted-foreground">…</span> : value}
      </p>
    </div>
  );
}
