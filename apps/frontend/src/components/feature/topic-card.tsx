"use client";

import Link from "next/link";
import type { Route } from "next";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TopicIcon } from "@/components/feature/topic-icon";
import { useT } from "@/i18n/client";
import type { Topic } from "@/lib/types";

/** Topic summary card with a mastery bar — shared by Dashboard and Vocab list. */
export function TopicCard({ topic }: { topic: Topic }) {
  const t = useT();
  return (
    <Link href={`/vocab/${topic.id}` as Route} className="group block">
      <Card className="hover-lift gradient-ring p-4">
        <div className="mb-3 flex items-start justify-between gap-3">
          <TopicIcon
            icon={topic.icon}
            className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
          />
          <span className="rounded-full bg-[oklch(1_0_0_/_8%)] px-2.5 py-1 text-[11px] font-semibold text-muted">
            {t("topic.words", { count: topic.wordCount })}
          </span>
        </div>
        <h3 className="font-bold leading-tight transition-colors group-hover:text-primary-light">
          {topic.title}
        </h3>
        <p className="mt-1 line-clamp-1 text-xs text-muted">
          {topic.description}
        </p>
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted">
            <span>{t("topic.mastery")}</span>
            <span className="text-accent">{topic.mastery}%</span>
          </div>
          <Progress value={topic.mastery} />
        </div>
      </Card>
    </Link>
  );
}
