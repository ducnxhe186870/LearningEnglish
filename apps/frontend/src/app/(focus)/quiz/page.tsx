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
import { quizQuestions } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const SECONDS_PER_QUESTION = 45;

export default function QuizPage() {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(SECONDS_PER_QUESTION);

  const question = quizQuestions[index];
  const answered = selected !== null;

  const advance = useCallback(() => {
    if (index + 1 >= quizQuestions.length) {
      setDone(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setSecondsLeft(SECONDS_PER_QUESTION);
  }, [index]);

  // Per-question countdown. Pauses once answered; resets on each question.
  // Cleanup clears the interval so it never leaks across renders/unmounts.
  useEffect(() => {
    if (answered || done) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [answered, done, index]);

  function choose(optionId: string) {
    if (answered || !question) return;
    setSelected(optionId);
    if (optionId === question.correctOptionId) setScore((s) => s + 1);
  }

  if (done || !question) {
    const total = quizQuestions.length;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="grid size-20 place-items-center rounded-full bg-accent-gradient text-accent-foreground">
          <Trophy className="size-10" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{t("quiz.complete")}</h1>
          <p className="text-sm text-muted">
            {t("quiz.scored", { score, total })}
          </p>
        </div>
        <Button asChild className="w-full max-w-xs">
          <Link href="/">{t("quiz.backToDashboard")}</Link>
        </Button>
      </div>
    );
  }

  const mm = Math.floor(secondsLeft / 60)
    .toString()
    .padStart(2, "0");
  const ss = (secondsLeft % 60).toString().padStart(2, "0");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <header className="flex h-16 items-center justify-between px-5">
        <Logo size="sm" />
        <Link
          href="/"
          aria-label={t("quiz.exit")}
          className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-[oklch(1_0_0_/_8%)] hover:text-foreground"
        >
          <X className="size-5" />
        </Link>
      </header>

      <div className="space-y-2 px-5 pb-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold">{t("quiz.name")}</span>
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full bg-[oklch(1_0_0_/_8%)] px-3 py-1 text-sm font-semibold tabular-nums",
              secondsLeft <= 10 && !answered ? "text-danger" : "text-foreground",
            )}
          >
            <Clock className="size-3.5" />
            {mm}:{ss}
          </span>
        </div>
        <Progress value={((index + 1) / quizQuestions.length) * 100} />
        <p className="text-right text-xs text-muted-foreground">
          {t("quiz.questionOf", { n: index + 1, total: quizQuestions.length })}
        </p>
      </div>

      <div className="flex-1 space-y-4 px-5 pt-3">
        {/* Question */}
        <Card>
          <Badge className="mb-3 bg-primary/15 text-primary-light">
            {t("quiz.fillBlank")}
          </Badge>
          <p className="text-xl font-bold leading-snug">{question.prompt}</p>
        </Card>

        {/* Options */}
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
                    "border-card-border bg-[oklch(1_0_0_/_4%)] hover:border-primary/40 hover:bg-[oklch(1_0_0_/_7%)]",
                  showCorrect &&
                    "border-accent/50 bg-accent/10 text-accent",
                  showWrong && "border-danger/50 bg-danger/10 text-danger",
                  answered &&
                    !showCorrect &&
                    !showWrong &&
                    "border-card-border opacity-60",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                    showCorrect
                      ? "bg-accent text-accent-foreground"
                      : showWrong
                        ? "bg-danger text-white"
                        : "bg-[oklch(1_0_0_/_10%)] text-muted",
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

        {/* Explanation */}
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
              {highlight(question.explanation, question.blankAnswer)}
            </p>
            <Button
              variant="primary"
              className="w-full bg-primary-light/90"
              onClick={advance}
            >
              {index + 1 >= quizQuestions.length
                ? t("quiz.seeResults")
                : t("quiz.next")}
              <ArrowRight className="size-4" />
            </Button>
          </Card>
        ) : null}
      </div>
      <div className="h-[max(1rem,env(safe-area-inset-bottom))]" />
    </div>
  );
}

/** Emphasise the answer word wherever it appears in the explanation. */
function highlight(text: string, word: string) {
  const parts = text.split(new RegExp(`(${word})`, "gi"));
  return parts.map((part, i) =>
    part.toLowerCase() === word.toLowerCase() ? (
      <span key={i} className="font-semibold text-accent">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}
