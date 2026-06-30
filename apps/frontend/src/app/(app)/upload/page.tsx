"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  CloudUpload,
  FileText,
  FolderOpen,
  History,
  Image as ImageIcon,
  Presentation,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { useRef, useState, type DragEvent } from "react";
import { TopBar } from "@/components/nav/top-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useT } from "@/i18n/client";
import { apiFetch, queryKeys, uploadFile, useUploads } from "@/lib/api";
import type { UploadRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

const FILE_ICONS = {
  pdf: FileText,
  docx: FileText,
  pptx: Presentation,
  image: ImageIcon,
} as const;

type Phase = "idle" | "uploading" | "extracting" | "done" | "error";

interface RawTopic {
  id: string;
  wordCount: number;
}

export default function UploadPage() {
  const t = useT();
  const router = useRouter();
  const qc = useQueryClient();
  const uploads = useUploads();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [fileName, setFileName] = useState<string | null>(null);
  const [foundWords, setFoundWords] = useState(0);
  const [uploadedFileId, setUploadedFileId] = useState<string | null>(null);

  function reset() {
    setPhase("idle");
    setFileName(null);
    setFoundWords(0);
    setUploadedFileId(null);
  }

  async function start(file: File) {
    setFileName(file.name);
    setPhase("uploading");
    try {
      // Snapshot topic word-counts so we can detect what the upload produced.
      const before = await apiFetch<RawTopic[]>("/topics").catch(() => []);
      const beforeMap = new Map(before.map((x) => [x.id, x.wordCount]));

      const result = await uploadFile(file); // streams Client → Gateway → Upload → R2
      setUploadedFileId(result.fileId);
      setPhase("extracting");

      // Poll for the AI → Learning pipeline to land (event-driven, async).
      const target = await pollForImport(beforeMap, 30_000);
      void qc.invalidateQueries({ queryKey: queryKeys.topics });
      void qc.invalidateQueries({ queryKey: queryKeys.stats });
      void qc.invalidateQueries({ queryKey: queryKeys.uploads });
      void qc.invalidateQueries({ queryKey: queryKeys.studyDeck });
      void uploads.refetch();

      if (target) {
        setFoundWords(target.added);
      }
      setPhase("done");
    } catch {
      setPhase("error");
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void start(file);
  }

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
          <div className="lg:col-span-2">
            {phase === "idle" || phase === "error" ? (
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
                    : "border-card-border bg-[oklch(0_0_0_/_3%)]",
                )}
              >
                <div className="grid size-16 place-items-center rounded-full bg-primary/10 text-primary">
                  <CloudUpload className="size-8" />
                </div>
                <div>
                  <p className="text-lg font-bold">{t("upload.dropHere")}</p>
                  <p className="mt-1 text-xs text-muted">{t("upload.supported")}</p>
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
                  accept=".pdf,.docx,.pptx,image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void start(file);
                  }}
                />
                <Button onClick={() => inputRef.current?.click()}>
                  <FolderOpen className="size-4" />
                  {t("upload.browse")}
                </Button>
                {phase === "error" ? (
                  <p className="text-sm font-medium text-danger">
                    {t("upload.uploadError")}
                  </p>
                ) : null}
              </div>
            ) : (
              <Card className="overflow-hidden">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <FileText className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{fileName}</p>
                    <p className="text-xs text-muted">
                      {phase === "uploading"
                        ? t("upload.processing")
                        : phase === "extracting"
                          ? t("upload.aiExtracting")
                          : t("upload.complete")}
                    </p>
                  </div>
                  {busy ? <Sparkles className="size-4 animate-pulse text-primary" /> : null}
                </div>

                {phase === "uploading" ? (
                  <div className="mt-5">
                    <Progress value={40} tone="brand" />
                  </div>
                ) : null}

                {phase === "extracting" ? (
                  <div className="mt-5 space-y-2.5">
                    {[0, 1, 2, 3].map((i) => (
                      <SkeletonRow key={i} delay={i * 0.15} />
                    ))}
                  </div>
                ) : null}

                {phase === "done" ? (
                  <div className="mt-5 flex flex-col items-center gap-4 rounded-2xl border border-accent/25 bg-accent/5 px-6 py-8 text-center">
                    <div className="grid size-14 place-items-center rounded-full bg-accent-gradient text-accent-foreground">
                      <CheckCircle2 className="size-7" />
                    </div>
                    <div>
                      <p className="font-bold">{t("upload.extractionComplete")}</p>
                      <p className="mt-1 text-sm text-muted">
                        {t("upload.found", { count: foundWords })}
                      </p>
                    </div>
                    <div className="flex w-full max-w-xs flex-col gap-2 sm:flex-row">
                      {uploadedFileId ? (
                        <Button
                          variant="accent"
                          className="flex-1"
                          onClick={() =>
                            router.push(`/uploads/${uploadedFileId}` as Route)
                          }
                        >
                          {t("upload.viewVocabulary")}
                        </Button>
                      ) : (
                        <Button asChild variant="accent" className="flex-1">
                          <Link href="/vocab">{t("upload.viewVocabulary")}</Link>
                        </Button>
                      )}
                      <Button variant="outline" className="flex-1" onClick={reset}>
                        {t("upload.uploadAnother")}
                      </Button>
                    </div>
                  </div>
                ) : null}
              </Card>
            )}
          </div>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <History className="size-4 text-muted" />
              <h2 className="text-lg font-bold">{t("upload.recent")}</h2>
            </div>
            <div className="space-y-2.5">
              {uploads.isLoading ? (
                [0, 1].map((i) => (
                  <div
                    key={i}
                    className="h-16 animate-pulse rounded-[--radius-card] border border-card-border bg-[oklch(0_0_0_/_3%)]"
                  />
                ))
              ) : (uploads.data?.length ?? 0) === 0 ? (
                <p className="rounded-[--radius-card] border border-dashed border-card-border py-6 text-center text-xs text-muted">
                  {t("upload.emptyRecent")}
                </p>
              ) : (
                uploads.data!.map((u) => <UploadRow key={u.id} record={u} />)
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

/** Poll /topics until a new topic appears or an existing topic gains words. */
async function pollForImport(
  before: Map<string, number>,
  timeoutMs: number,
): Promise<{ id: string; added: number } | null> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 1500));
    const topics = await apiFetch<RawTopic[]>("/topics").catch(() => []);
    for (const tpc of topics) {
      const prev = before.get(tpc.id);
      if (prev === undefined && tpc.wordCount > 0) {
        return { id: tpc.id, added: tpc.wordCount };
      }
      if (prev !== undefined && tpc.wordCount > prev) {
        return { id: tpc.id, added: tpc.wordCount - prev };
      }
    }
  }
  return null;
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
      className="flex animate-pulse items-center gap-3 rounded-xl border border-primary/20 bg-[oklch(0_0_0_/_3%)] p-3"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="size-9 shrink-0 rounded-lg bg-primary/20" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-1/3 rounded-full bg-[oklch(0_0_0_/_12%)]" />
        <div className="h-2.5 w-2/3 rounded-full bg-[oklch(0_0_0_/_8%)]" />
      </div>
    </div>
  );
}

function UploadRow({ record }: { record: UploadRecord }) {
  const t = useT();
  const Icon = FILE_ICONS[record.fileType];
  const failed = record.status === "failed";
  return (
    <Link href={`/uploads/${record.id}` as Route} className="block">
      <Card className="flex items-center gap-3 p-3.5 transition-colors hover:border-primary/30 hover:bg-[oklch(0_0_0_/_3%)]">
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
    </Link>
  );
}
