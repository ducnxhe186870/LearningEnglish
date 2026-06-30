"use client";

import { ArrowLeft, Layers, ListChecks } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { TopBar } from "@/components/nav/top-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VocabSection } from "@/components/feature/vocab-section";
import { useT } from "@/i18n/client";
import { useTopic } from "@/lib/api";

export default function TopicDetailPage() {
  const params = useParams<{ topicId: string }>();
  const topicId = params.topicId;
  const t = useT();
  const { data: topic, isLoading } = useTopic(topicId);

  const back = (
    <Link
      href="/vocab"
      aria-label="Back to library"
      className="grid size-10 place-items-center rounded-full text-foreground transition-colors hover:bg-[oklch(0_0_0_/_8%)] lg:hidden"
    >
      <ArrowLeft className="size-5" />
    </Link>
  );

  if (isLoading) {
    return (
      <>
        <TopBar leading={back} />
        <div className="space-y-4 px-5 pt-2 lg:px-8 lg:pt-4">
          <div className="h-24 animate-pulse rounded-[--radius-card] border border-card-border bg-[oklch(0_0_0_/_3%)]" />
          <div className="h-64 animate-pulse rounded-[--radius-card] border border-card-border bg-[oklch(0_0_0_/_3%)]" />
        </div>
      </>
    );
  }

  if (!topic) {
    return (
      <>
        <TopBar leading={back} />
        <div className="px-5 pt-10 text-center text-sm text-muted lg:px-8">
          {t("vocab.noMatch", { query: topicId })}
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar leading={back} />

      <div className="space-y-6 px-5 pt-2 lg:px-8 lg:pt-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              {topic.category ? (
                <Badge className="bg-primary/15 text-primary-light">
                  {topic.category}
                </Badge>
              ) : null}
              <span className="flex items-center gap-1 text-xs text-muted">
                <ListChecks className="size-3.5" />
                {t("topic.words", { count: topic.wordCount })}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight lg:text-3xl">
              {topic.title}
            </h1>
            <p className="max-w-prose text-sm leading-relaxed text-muted">
              {topic.description}
            </p>
          </div>
          <Button asChild className="w-full shrink-0 lg:w-auto">
            <Link href="/study">
              <Layers />
              {t("topic.studyFlashcards")}
            </Link>
          </Button>
        </div>

        <VocabSection topicId={topic.id} initialWords={topic.words} />
      </div>
    </>
  );
}
