"use client";

import { ArrowLeft, Lightbulb, Loader2, Volume2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/nav/top-bar";
import { CefrBadge, PosBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { fetchUploadImageUrl, useFileVocab, useUploads } from "@/lib/api";
import type { VocabularyCard } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function UploadDetailPage() {
  const t = useT();
  const params = useParams<{ id: string }>();
  const fileId = params.id;

  const uploads = useUploads();
  const record = uploads.data?.find((u) => u.id === fileId);
  const { data: words = [], isLoading } = useFileVocab(fileId);

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);

  // Fetch the image as an auth-protected blob, and revoke the URL on cleanup.
  useEffect(() => {
    if (record?.fileType !== "image") return;
    let url: string | null = null;
    let active = true;
    fetchUploadImageUrl(fileId)
      .then((u) => {
        url = u;
        if (active) setImageUrl(u);
        else URL.revokeObjectURL(u);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [fileId, record?.fileType]);

  // Default the detail panel to the first word once words arrive.
  useEffect(() => {
    if (!selectedId && words.length > 0) setSelectedId(words[0]!.id);
  }, [words, selectedId]);

  const selected = words.find((w) => w.id === selectedId) ?? null;
  const failed = record?.status === "failed";
  const pending = !failed && words.length === 0;

  // If extraction is still empty after a while, surface a hint (the pipeline is
  // async; a perpetual spinner usually means a backend service isn't running).
  useEffect(() => {
    if (!pending) {
      setSlow(false);
      return;
    }
    const id = setTimeout(() => setSlow(true), 40_000);
    return () => clearTimeout(id);
  }, [pending]);

  const back = (
    <Link
      href="/upload"
      aria-label={t("fileView.back")}
      className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-[oklch(0_0_0_/_8%)] hover:text-foreground"
    >
      <ArrowLeft className="size-5" />
    </Link>
  );

  return (
    <>
      <TopBar leading={back} showSearch={false} />
      <div className="space-y-6 px-5 pt-2 lg:px-8 lg:pt-4">
        <div className="space-y-1">
          <h1 className="truncate text-2xl font-extrabold tracking-tight lg:text-3xl">
            {record?.fileName ?? t("fileView.title")}
          </h1>
          <p className="text-sm text-muted">
            {failed
              ? t("fileView.failed")
              : pending
                ? t("fileView.processing")
                : t("fileView.wordsFound", { count: words.length })}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* Left: image + word chips */}
          <div className="space-y-5">
            {imageUrl ? (
              <Card className="overflow-hidden p-0">
                {/* A single geometry layer handles clicks/hover and selects the
                    SMALLEST box under the pointer — so nested/overlapping boxes
                    are all reachable regardless of paint order. The boxes
                    themselves are visual only (pointer-events-none). */}
                <div
                  className="relative cursor-pointer"
                  onClick={(e) => {
                    const hit = boxAt(words, pointFromEvent(e));
                    if (hit) setSelectedId(hit.id);
                  }}
                  onMouseMove={(e) => setHoveredId(boxAt(words, pointFromEvent(e))?.id ?? null)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={record?.fileName ?? ""}
                    className="block w-full select-none bg-[oklch(0_0_0_/_4%)]"
                  />
                  {words
                    .filter((w) => w.box)
                    .slice()
                    .sort((a, b) => b.box!.w * b.box!.h - a.box!.w * a.box!.h)
                    .map((w) => {
                      const b = w.box!;
                      const active = w.id === selectedId;
                      const lit = active || w.id === hoveredId;
                      return (
                        <div
                          key={w.id}
                          style={{
                            left: `${b.x * 100}%`,
                            top: `${b.y * 100}%`,
                            width: `${b.w * 100}%`,
                            height: `${b.h * 100}%`,
                          }}
                          className={cn(
                            "pointer-events-none absolute rounded-md border-2 transition-all",
                            active
                              ? "z-20 border-accent bg-accent/25 ring-2 ring-accent/40"
                              : lit
                                ? "z-10 border-primary/80 bg-primary/15"
                                : "border-primary/30 bg-primary/0",
                          )}
                        >
                          <span
                            className={cn(
                              "absolute left-0.5 top-0.5 max-w-[calc(100%-4px)] truncate rounded px-1.5 py-0.5 text-[10px] font-bold shadow",
                              lit ? "block" : "hidden",
                              active
                                ? "bg-accent text-accent-foreground"
                                : "bg-primary text-primary-foreground",
                            )}
                          >
                            {w.word}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </Card>
            ) : null}

            {failed ? (
              <Card className="text-center text-sm text-danger">
                {t("fileView.failed")}
              </Card>
            ) : pending ? (
              <Card className="flex flex-col items-center gap-3 py-10 text-center text-sm text-muted">
                <Loader2 className="size-5 animate-spin text-primary" />
                <span>{t("fileView.processing")}</span>
                {slow ? (
                  <span className="max-w-sm text-xs text-danger">
                    {t("fileView.slow")}
                  </span>
                ) : null}
              </Card>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-muted">{t("fileView.tapWord")}</p>
                <div className="flex flex-wrap gap-2">
                  {words.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedId(w.id)}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-all",
                        w.id === selectedId
                          ? "border-primary/50 bg-primary/15 text-primary-light"
                          : "border-card-border bg-[oklch(0_0_0_/_4%)] text-foreground hover:border-primary/40 hover:bg-[oklch(0_0_0_/_7%)]",
                      )}
                    >
                      {w.word}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: selected word detail */}
          <div className="lg:sticky lg:top-20 lg:self-start">
            {selected ? (
              <WordDetail key={selected.id} word={selected} />
            ) : isLoading ? (
              <Card className="h-48 animate-pulse" />
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}

/** Pronunciation / stress / meaning / example panel for one selected word. */
function WordDetail({ word }: { word: VocabularyCard }) {
  const t = useT();

  function speak() {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const utter = new SpeechSynthesisUtterance(word.word);
    utter.lang = "en-US";
    window.speechSynthesis.speak(utter);
  }

  return (
    <Card className="animate-fade-up space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-2xl font-extrabold tracking-tight">{word.word}</h2>
          <PosBadge pos={word.partOfSpeech} />
          <CefrBadge level={word.cefrLevel} />
        </div>
        <button
          type="button"
          onClick={speak}
          aria-label={t("topic.pronounce", { word: word.word })}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary transition-colors hover:bg-primary/20"
        >
          <Volume2 className="size-4" />
        </button>
      </div>

      <dl className="space-y-3 text-sm">
        <Field label={t("fileView.pronunciation")}>
          <span className="font-mono text-muted">{word.ipa || "—"}</span>
        </Field>
        <Field label={t("fileView.stress")}>
          <span className="text-muted">{word.stress || "—"}</span>
        </Field>
        <Field label={t("fileView.meaning")}>
          <span className="font-medium text-foreground/90">
            {word.vietnameseMeaning}
          </span>
        </Field>
      </dl>

      <p className="rounded-xl border-l-2 border-primary/50 bg-[oklch(0_0_0_/_4%)] px-3 py-2 text-sm italic text-muted">
        {word.exampleSentence}
      </p>

      {word.grammarTip ? (
        <div className="flex gap-2 rounded-xl border border-accent/25 bg-accent/5 px-3 py-2">
          <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-accent" />
          <p className="text-xs leading-relaxed text-foreground/80">
            {word.grammarTip}
          </p>
        </div>
      ) : null}
    </Card>
  );
}

/** Pointer position as a fraction (0–1) of the image box it occurred in. */
function pointFromEvent(e: React.MouseEvent<HTMLDivElement>): { x: number; y: number } {
  const rect = e.currentTarget.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) / rect.width,
    y: (e.clientY - rect.top) / rect.height,
  };
}

/** The smallest-area word box containing the point (nested boxes resolve to the tightest). */
function boxAt(
  words: VocabularyCard[],
  p: { x: number; y: number },
): VocabularyCard | null {
  let best: VocabularyCard | null = null;
  let bestArea = Infinity;
  for (const w of words) {
    const b = w.box;
    if (!b) continue;
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      const area = b.w * b.h;
      if (area < bestArea) {
        bestArea = area;
        best = w;
      }
    }
  }
  return best;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-3">
      <dt className="w-24 shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}
