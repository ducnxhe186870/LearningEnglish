"use client";

import { ArrowRight, Check, Clock, Lightbulb, Trophy, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useT } from "@/i18n/client";
import { recordQuizApi, useQuiz } from "@/lib/api";
import { cn } from "@/lib/utils";

const SECONDS_PER_QUESTION = 45;

export default function QuizPage() {
  const t = useT();
  const { data: questions = [], isLoading } = useQuiz();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(SECONDS_PER_QUESTION);

  const question = questions[index];
  const answered = selected !== null;
  const total = questions.length;

  const advance = useCallback(() => {
    if (index + 1 >= total) {
      setDone(true);
      // Persist the final result (the latest correct count includes this question).
      setScore((s) => {
        void recordQuizApi(s, total).catch(() => undefined);
        return s;
      });
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setSecondsLeft(SECONDS_PER_QUESTION);
  }, [index, total]);

  useEffect(() => {
    if (answered || done || total === 0) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [answered, done, index, total]);

  function choose(optionId: string) {
    if (answered || !question) return;
    setSelected(optionId);
    if (optionId === question.correctOptionId) setScore((s) => s + 1);
  }

  const exit = (
    <Link
      href="/dashboard"
      aria-label={t("quiz.exit")}
      className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-[oklch(0_0_0_/_8%)] hover:text-foreground"
    >
      <X className="size-5" />
    </Link>
  );

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
      </div>
    );
  }

  if (total === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="max-w-xs text-sm text-muted">{t("dashboard.emptyTopics")}</p>
        <Button asChild>
          <Link href="/upload">{t("dashboard.uploadFile")}</Link>
        </Button>
      </div>
    );
  }

  if (done || !question) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="grid size-20 place-items-center rounded-full bg-accent-gradient text-accent-foreground">
          <Trophy className="size-10" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{t("quiz.complete")}</h1>
          <p className="text-sm text-muted">{t("quiz.scored", { score, total })}</p>
        </div>
        <Button asChild className="w-full max-w-xs">
          <Link href="/dashboard">{t("quiz.backToDashboard")}</Link>
        </Button>
      </div>
    );
  }

  const mm = Math.floor(secondsLeft / 60).toString().padStart(2, "0");
  const ss = (secondsLeft % 60).toString().padStart(2, "0");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <header className="flex h-16 items-center justify-between px-5">
        <Logo size="sm" />
        {exit}
      </header>

      <div className="space-y-2 px-5 pb-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold">{t("quiz.name")}</span>
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full bg-[oklch(0_0_0_/_8%)] px-3 py-1 text-sm font-semibold tabular-nums",
              secondsLeft <= 10 && !answered ? "text-danger" : "text-foreground",
            )}
          >
            <Clock className="size-3.5" />
            {mm}:{ss}
          </span>
        </div>
        <Progress value={((index + 1) / total) * 100} />
        <p className="text-right text-xs text-muted-foreground">
          {t("quiz.questionOf", { n: index + 1, total })}
        </p>
      </div>

      <div className="flex-1 space-y-4 px-5 pt-3">
        <Card>
          <Badge className="mb-3 bg-primary/15 text-primary-light">
            {t("quiz.fillBlank")}
          </Badge>
          <p className="text-xl font-bold leading-snug">{question.prompt}</p>
        </Card>

        <div className="space-y-3">
          {question.options.map((opt) => {
            const isCorrect = opt.id === question.correctOptionId;
            const isChosen = opt.id === selected;
            const showCorrect = answered && isCorrect;
            const showWrong = answered && isChosen && !isCorrect;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={answered}
                onClick={() => choose(opt.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[--radius-field] border px-4 py-3.5 text-left text-sm font-medium transition-all",
                  !answered &&
                    "border-card-border bg-[oklch(0_0_0_/_4%)] hover:border-primary/40 hover:bg-[oklch(0_0_0_/_7%)]",
                  showCorrect && "border-accent/50 bg-accent/10 text-accent",
                  showWrong && "border-danger/50 bg-danger/10 text-danger",
                  answered && !showCorrect && !showWrong && "border-card-border opacity-60",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                    showCorrect
                      ? "bg-accent text-accent-foreground"
                      : showWrong
                        ? "bg-danger text-white"
                        : "bg-[oklch(0_0_0_/_10%)] text-muted",
                  )}
                >
                  {showCorrect ? (
                    <Check className="size-3.5" />
                  ) : showWrong ? (
                    <X className="size-3.5" />
                  ) : (
                    opt.id.toUpperCase()
                  )}
                </span>
                {opt.label}
              </button>
            );
          })}
        </div>

        {answered ? (
          <Card className="animate-fade-up border-l-2 border-accent/60">
            <div className="mb-1.5 flex items-center gap-2 text-accent">
              <Lightbulb className="size-4" />
              <span className="font-bold">
                {selected === question.correctOptionId
                  ? t("quiz.spotOn")
                  : t("quiz.notQuite")}
              </span>
            </div>
            <p className="mb-4 text-sm leading-relaxed text-muted">
              {question.explanation}
            </p>
            <Button
              variant="primary"
              className="w-full bg-primary-light/90"
              onClick={advance}
            >
              {index + 1 >= total ? t("quiz.seeResults") : t("quiz.next")}
              <ArrowRight className="size-4" />
            </Button>
          </Card>
        ) : null}
      </div>
      <div className="h-[max(1rem,env(safe-area-inset-bottom))]" />
    </div>
  );
}
