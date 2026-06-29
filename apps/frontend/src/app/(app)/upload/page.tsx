"use client";

import {
  CheckCircle2,
  CloudUpload,
  FileText,
  FolderOpen,
  History,
  Image as ImageIcon,
  Presentation,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { TopBar } from "@/components/nav/top-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useT } from "@/i18n/client";
import { recentUploads } from "@/lib/mock-data";
import type { UploadRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

const FILE_ICONS = {
  pdf: FileText,
  docx: FileText,
  pptx: Presentation,
  image: ImageIcon,
} as const;

type Phase = "idle" | "uploading" | "extracting" | "done";

const EXTRACTED_WORDS = 24;

export default function UploadPage() {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [fileName, setFileName] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  function start(name: string) {
    setFileName(name);
    setProgress(0);
    setPhase("uploading");
    // Real impl streams Client → Gateway → Upload Service → R2 (never buffered).
  }

  function reset() {
    setPhase("idle");
    setFileName(null);
    setProgress(0);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) start(file.name);
  }

  // Simulated upload progress. Cleared on cleanup so no timer survives a phase
  // change or unmount.
  useEffect(() => {
    if (phase !== "uploading") return;
    const id = setInterval(() => {
      setProgress((p) => Math.min(100, p + Math.random() * 16 + 7));
    }, 240);
    return () => clearInterval(id);
  }, [phase]);

  // Upload complete → hand off to the AI extraction phase.
  useEffect(() => {
    if (phase !== "uploading" || progress < 100) return;
    const t = setTimeout(() => setPhase("extracting"), 450);
    return () => clearTimeout(t);
  }, [phase, progress]);

  // AI extraction (the AI Service consuming the FileUploaded event).
  useEffect(() => {
    if (phase !== "extracting") return;
    const t = setTimeout(() => setPhase("done"), 2800);
    return () => clearTimeout(t);
  }, [phase]);

  const busy = phase === "uploading" || phase === "extracting";

  return (
    <>
      <TopBar />
      <div className="space-y-6 px-5 pt-2 lg:px-8 lg:pt-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight lg:text-3xl">
            {t("upload.title")}
          </h1>
          <p className="max-w-prose text-sm leading-relaxed text-muted">
            {t("upload.subtitle")}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main panel — dropzone / progress / done */}
          <div className="lg:col-span-2">
            {phase === "idle" ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={cn(
                  "flex flex-col items-center gap-4 rounded-[--radius-card] border-2 border-dashed px-6 py-12 text-center transition-colors lg:py-20",
                  dragging
                    ? "border-primary/70 bg-primary/10"
                    : "border-card-border bg-[oklch(1_0_0_/_3%)]",
                )}
              >
                <div className="grid size-16 place-items-center rounded-full bg-[oklch(1_0_0_/_8%)] text-primary-light">
                  <CloudUpload className="size-8" />
                </div>
                <div>
                  <p className="text-lg font-bold">{t("upload.dropHere")}</p>
                  <p className="mt-1 text-xs text-muted">
                    {t("upload.supported")}
                  </p>
                  <p className="text-xs text-muted">{t("upload.maxSize")}</p>
                </div>
                <div className="flex items-center gap-4 text-muted-foreground">
                  <FormatIcon icon={FileText} label={t("upload.fmtDoc")} />
                  <FormatIcon icon={Presentation} label={t("upload.fmtSlides")} />
                  <FormatIcon icon={ImageIcon} label={t("upload.fmtImage")} />
                </div>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".pdf,.docx,.pptx,.txt,image/*"
                  className="hidden"
                  onChange={(e) => {
                    const name = e.target.files?.[0]?.name;
                    if (name) start(name);
                  }}
                />
                <Button onClick={() => inputRef.current?.click()}>
                  <FolderOpen className="size-4" />
                  {t("upload.browse")}
                </Button>
              </div>
            ) : (
              <Card className="overflow-hidden">
                {/* File header */}
                <div className="flex items-center gap-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[oklch(1_0_0_/_8%)] text-primary-light">
                    <FileText className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{fileName}</p>
                    <p className="text-xs text-muted">
                      {phase === "uploading"
                        ? t("upload.uploading", { pct: Math.round(progress) })
                        : phase === "extracting"
                          ? t("upload.processing")
                          : t("upload.complete")}
                    </p>
                  </div>
                  {busy ? (
                    <button
                      type="button"
                      onClick={reset}
                      aria-label={t("upload.cancel")}
                      className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-[oklch(1_0_0_/_8%)] hover:text-foreground"
                    >
                      <X className="size-4" />
                    </button>
                  ) : null}
                </div>

                {/* Uploading */}
                {phase === "uploading" ? (
                  <div className="mt-5">
                    <Progress value={progress} tone="brand" />
                  </div>
                ) : null}

                {/* AI extracting */}
                {phase === "extracting" ? (
                  <div className="mt-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-primary-light">
                      <Sparkles className="size-4 animate-pulse" />
                      {t("upload.aiExtracting")}
                    </div>
                    <div className="space-y-2.5">
                      {[0, 1, 2, 3].map((i) => (
                        <SkeletonRow key={i} delay={i * 0.15} />
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Done */}
                {phase === "done" ? (
                  <div className="mt-5 flex flex-col items-center gap-4 rounded-2xl border border-accent/25 bg-accent/5 px-6 py-8 text-center">
                    <div className="grid size-14 place-items-center rounded-full bg-accent-gradient text-accent-foreground">
                      <CheckCircle2 className="size-7" />
                    </div>
                    <div>
                      <p className="font-bold">
                        {t("upload.extractionComplete")}
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        {t("upload.found", { count: EXTRACTED_WORDS })}
                      </p>
                    </div>
                    <div className="flex w-full max-w-xs flex-col gap-2 sm:flex-row">
                      <Button asChild variant="accent" className="flex-1">
                        <Link href="/vocab/ai-basics">
                          {t("upload.viewVocabulary")}
                        </Link>
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={reset}
                      >
                        {t("upload.uploadAnother")}
                      </Button>
                    </div>

                  </div>
                ) : null}
              </Card>
            )}
          </div>

          {/* Recent uploads */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <History className="size-4 text-muted" />
              <h2 className="text-lg font-bold">{t("upload.recent")}</h2>
            </div>
            <div className="space-y-2.5">
              {recentUploads.map((u) => (
                <UploadRow key={u.id} record={u} />
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function FormatIcon({
  icon: Icon,
  label,
}: {
  icon: typeof FileText;
  label: string;
}) {
  return (
    <span className="flex flex-col items-center gap-1 text-[10px] font-medium">
      <Icon className="size-5" />
      {label}
    </span>
  );
}

function SkeletonRow({ delay }: { delay: number }) {
  return (
    <div
      className="flex animate-pulse items-center gap-3 rounded-xl border border-primary/20 bg-[oklch(1_0_0_/_3%)] p-3"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="size-9 shrink-0 rounded-lg bg-primary/20" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-1/3 rounded-full bg-[oklch(1_0_0_/_12%)]" />
        <div className="h-2.5 w-2/3 rounded-full bg-[oklch(1_0_0_/_8%)]" />
      </div>
    </div>
  );
}

function UploadRow({ record }: { record: UploadRecord }) {
  const t = useT();
  const Icon = FILE_ICONS[record.fileType];
  const failed = record.status === "failed";
  return (
    <Card className="flex items-center gap-3 p-3.5">
      <div
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl",
          failed ? "bg-danger/10 text-danger" : "bg-accent/10 text-accent",
        )}
      >
        <Icon className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{record.fileName}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs">
          <span
            className={cn(
              "size-1.5 rounded-full",
              failed ? "bg-danger" : "bg-accent",
            )}
          />
          <span className={failed ? "text-danger" : "text-muted"}>
            {failed
              ? t("upload.failedReason", { error: record.error ?? "" })
              : t("upload.processedWords", { count: record.wordCount ?? 0 })}
          </span>
        </p>
      </div>
    </Card>
  );
}
