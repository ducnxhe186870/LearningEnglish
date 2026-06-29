import { ArrowLeft, Layers, ListChecks } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TopBar } from "@/components/nav/top-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VocabSection } from "@/components/feature/vocab-section";
import { getServerTranslator } from "@/i18n/server";
import { getTopic } from "@/lib/mock-data";

export default async function TopicDetailPage({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  const { topicId } = await params;
  const topic = getTopic(topicId);
  if (!topic) notFound();
  const { t } = await getServerTranslator();

  return (
    <>
      <TopBar
        leading={
          <Link
            href="/vocab"
            aria-label="Back to library"
            className="grid size-10 place-items-center rounded-full text-foreground transition-colors hover:bg-[oklch(1_0_0_/_8%)] lg:hidden"
          >
            <ArrowLeft className="size-5" />
          </Link>
        }
      />

      <div className="space-y-6 px-5 pt-2 lg:px-8 lg:pt-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge className="bg-primary/15 text-primary-light">
                {topic.category}
              </Badge>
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

        <VocabSection initialWords={topic.words} />
      </div>
    </>
  );
}
