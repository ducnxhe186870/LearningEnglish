import { Clock, Flame, FileText, Sparkles } from "lucide-react";
import Link from "next/link";
import { TopBar } from "@/components/nav/top-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TopicCard } from "@/components/feature/topic-card";
import { getServerTranslator } from "@/i18n/server";
import { currentUser, topics } from "@/lib/mock-data";

export default async function DashboardPage() {
  const { t } = await getServerTranslator();

  return (
    <>
      <TopBar />
      <div className="space-y-6 px-5 pt-2 lg:px-8 lg:pt-4">
        <header className="animate-fade-up space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight lg:text-3xl">
            {t("dashboard.welcome")}{" "}
            <span className="text-gradient-animated">
              {currentUser.name.split(" ")[0]}
            </span>
            <Sparkles className="size-5 animate-pulse text-primary-light" />
          </h1>
          <p className="text-sm text-muted">{t("dashboard.snapshot")}</p>
        </header>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main column */}
          <div className="space-y-6 lg:col-span-2">
            {/* Learning journey stats */}
            <Card className="relative overflow-hidden border-primary/20">
              <div className="absolute -right-8 -top-8 size-32 rounded-full bg-primary/20 blur-3xl" />
              <h2 className="mb-4 text-sm font-semibold text-muted">
                {t("dashboard.journey")}
              </h2>
              <div className="flex items-stretch gap-4">
                <Stat
                  label={t("dashboard.currentStreak")}
                  value={
                    <span className="flex items-center gap-1.5 text-accent drop-shadow-[0_0_12px_oklch(0.75_0.16_162_/_55%)]">
                      {currentUser.streakDays} {t("dashboard.days")}
                      <Flame className="size-6 animate-pulse text-warning" />
                    </span>
                  }
                />
                <div className="w-px bg-card-border" />
                <Stat
                  label={t("dashboard.wordsMastered")}
                  value={currentUser.wordsMastered.toLocaleString()}
                />
                <div className="hidden w-px bg-card-border sm:block" />
                <Stat
                  className="hidden sm:block"
                  label={t("dashboard.dailyGoal")}
                  value={`${currentUser.dailyGoal} ${t("dashboard.cards")}`}
                />
              </div>
            </Card>

            {/* Recent topics */}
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
              <div className="reveal-stagger grid gap-3 sm:grid-cols-2">
                {topics.map((topic) => (
                  <TopicCard key={topic.id} topic={topic} />
                ))}
              </div>
            </section>
          </div>

          {/* Side rail */}
          <div className="space-y-6">
            {/* Upload prompt */}
            <Card className="flex flex-col items-center gap-3 text-center">
              <div className="grid size-12 place-items-center rounded-2xl bg-[oklch(1_0_0_/_8%)] text-primary-light">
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

            {/* Review due */}
            <Card className="border-accent/25 bg-accent/5">
              <div className="mb-1 flex items-center gap-2 text-accent">
                <Clock className="size-4" />
                <h3 className="font-bold">{t("dashboard.reviewDue")}</h3>
              </div>
              <p className="mb-4 text-sm text-muted">
                {t("dashboard.reviewBody", { count: currentUser.reviewsDue })}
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
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex-1 ${className ?? ""}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-3xl font-extrabold">{value}</p>
    </div>
  );
}
