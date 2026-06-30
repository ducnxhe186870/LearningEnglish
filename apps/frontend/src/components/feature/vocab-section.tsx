"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Heart, Pencil, Trash2, Volume2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { WordCard } from "@/components/feature/word-card";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { CefrBadge, PosBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import {
  deleteVocabularyApi,
  queryKeys,
  toggleFavoriteApi,
  updateVocabularyApi,
} from "@/lib/api";
import type { VocabularyCard } from "@/lib/types";

/** Speak a word using the browser's speech synthesis (no-op if unavailable). */
function speak(word: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const utter = new SpeechSynthesisUtterance(word);
  utter.lang = "en-US";
  window.speechSynthesis.speak(utter);
}

/**
 * The vocabulary list for a topic. Renders a hover-able table on desktop and
 * stacked cards on mobile; both expose an edit/delete action menu per word.
 * Edits and deletes mutate local state (the Learning service would persist them).
 */
export function VocabSection({
  topicId,
  initialWords,
}: {
  topicId?: string;
  initialWords: VocabularyCard[];
}) {
  const t = useT();
  const qc = useQueryClient();
  const [words, setWords] = useState(initialWords);
  const [editing, setEditing] = useState<VocabularyCard | null>(null);

  function invalidate() {
    void qc.invalidateQueries({ queryKey: queryKeys.topics });
    void qc.invalidateQueries({ queryKey: queryKeys.stats });
    void qc.invalidateQueries({ queryKey: queryKeys.studyDeck });
    void qc.invalidateQueries({ queryKey: queryKeys.favorites });
    if (topicId) void qc.invalidateQueries({ queryKey: queryKeys.topic(topicId) });
  }

  function toggleFavorite(word: VocabularyCard) {
    const next = !word.isFavorite;
    setWords((w) =>
      w.map((x) => (x.id === word.id ? { ...x, isFavorite: next } : x)),
    ); // optimistic
    toggleFavoriteApi(word.id, next)
      .then(() => qc.invalidateQueries({ queryKey: queryKeys.favorites }))
      .catch(() =>
        setWords((w) =>
          w.map((x) =>
            x.id === word.id ? { ...x, isFavorite: word.isFavorite } : x,
          ),
        ),
      ); // revert on failure
  }

  function remove(word: VocabularyCard) {
    const prev = words;
    setWords((w) => w.filter((x) => x.id !== word.id)); // optimistic
    deleteVocabularyApi(word.id)
      .then(invalidate)
      .catch(() => setWords(prev)); // revert on failure
  }

  function save(updated: VocabularyCard) {
    const prev = words;
    setWords((w) => w.map((x) => (x.id === updated.id ? updated : x))); // optimistic
    setEditing(null);
    updateVocabularyApi(updated.id, {
      word: updated.word,
      ipa: updated.ipa,
      vietnameseMeaning: updated.vietnameseMeaning,
      exampleSentence: updated.exampleSentence,
    })
      .then(invalidate)
      .catch(() => setWords(prev));
  }

  if (words.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-card-border py-10 text-center text-sm text-muted">
        {t("topic.processing")}
      </p>
    );
  }

  return (
    <>
      {/* Mobile: cards */}
      <div className="reveal-stagger space-y-3 lg:hidden">
        {words.map((word) => (
          <WordCard
            key={word.id}
            word={word}
            onEdit={setEditing}
            onDelete={remove}
            onToggleFavorite={toggleFavorite}
          />
        ))}
      </div>

      {/* Desktop: table */}
      <div className="glass hidden overflow-hidden rounded-[--radius-card] lg:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-card-border text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-semibold">{t("topic.colWord")}</th>
                <th className="px-3 py-3 font-semibold">{t("topic.colType")}</th>
                <th className="px-3 py-3 font-semibold">{t("topic.colMeaning")}</th>
                <th className="px-3 py-3 font-semibold">{t("topic.colExample")}</th>
                <th className="px-3 py-3 font-semibold">{t("topic.colCefr")}</th>
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody>
              {words.map((word) => (
                <tr
                  key={word.id}
                  className="group border-b border-card-border/60 align-top transition-colors last:border-0 hover:bg-[oklch(0_0_0_/_4%)]"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{word.word}</span>
                      <button
                        type="button"
                        onClick={() => speak(word.word)}
                        aria-label={t("topic.pronounce", { word: word.word })}
                        className="grid size-7 place-items-center rounded-full text-muted opacity-0 transition-all hover:bg-[oklch(0_0_0_/_8%)] hover:text-foreground group-hover:opacity-100"
                      >
                        <Volume2 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(word)}
                        aria-pressed={word.isFavorite}
                        aria-label={t(
                          word.isFavorite
                            ? "topic.unfavorite"
                            : "topic.favorite",
                          { word: word.word },
                        )}
                        className={cn(
                          "grid size-7 place-items-center rounded-full transition-all hover:bg-[oklch(0_0_0_/_8%)]",
                          word.isFavorite
                            ? "text-danger opacity-100"
                            : "text-muted opacity-0 hover:text-foreground group-hover:opacity-100",
                        )}
                      >
                        <Heart
                          className={cn(
                            "size-3.5",
                            word.isFavorite && "fill-current",
                          )}
                        />
                      </button>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {word.ipa}
                    </span>
                  </td>
                  <td className="px-3 py-4">
                    <PosBadge pos={word.partOfSpeech} />
                  </td>
                  <td className="max-w-xs px-3 py-4 text-foreground/90">
                    {word.vietnameseMeaning}
                  </td>
                  <td className="max-w-xs px-3 py-4 text-sm italic text-muted">
                    {word.exampleSentence}
                  </td>
                  <td className="px-3 py-4">
                    <CefrBadge level={word.cefrLevel} />
                  </td>
                  <td className="px-3 py-4">
                    <ActionMenu
                      label={`Actions for ${word.word}`}
                      items={[
                        {
                          label: t("topic.edit"),
                          icon: Pencil,
                          onSelect: () => setEditing(word),
                        },
                        {
                          label: t("topic.delete"),
                          icon: Trash2,
                          destructive: true,
                          onSelect: () => remove(word),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <EditWordSheet
        word={editing}
        onClose={() => setEditing(null)}
        onSave={save}
      />
    </>
  );
}

function EditWordSheet({
  word,
  onClose,
  onSave,
}: {
  word: VocabularyCard | null;
  onClose: () => void;
  onSave: (word: VocabularyCard) => void;
}) {
  const t = useT();
  return (
    <Sheet
      open={word !== null}
      onClose={onClose}
      title={t("topic.editTitle")}
      description={t("topic.editSubtitle")}
    >
      {word ? (
        <EditForm key={word.id} word={word} onSave={onSave} onCancel={onClose} />
      ) : null}
    </Sheet>
  );
}

function EditForm({
  word,
  onSave,
  onCancel,
}: {
  word: VocabularyCard;
  onSave: (word: VocabularyCard) => void;
  onCancel: () => void;
}) {
  const t = useT();
  const [form, setForm] = useState(word);

  function submit(e: FormEvent) {
    e.preventDefault();
    onSave(form);
  }

  return (
    <form onSubmit={submit} className="space-y-4 p-5">
      <Field label={t("topic.fieldWord")}>
        <Input
          value={form.word}
          onChange={(e) => setForm({ ...form, word: e.target.value })}
        />
      </Field>
      <Field label={t("topic.fieldIpa")}>
        <Input
          value={form.ipa}
          onChange={(e) => setForm({ ...form, ipa: e.target.value })}
        />
      </Field>
      <Field label={t("topic.fieldMeaning")}>
        <textarea
          value={form.vietnameseMeaning}
          onChange={(e) =>
            setForm({ ...form, vietnameseMeaning: e.target.value })
          }
          rows={3}
          className="w-full rounded-[--radius-field] border border-card-border bg-[oklch(0_0_0_/_4%)] px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary/60 focus:bg-[oklch(0_0_0_/_6%)] focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </Field>
      <Field label={t("topic.fieldExample")}>
        <textarea
          value={form.exampleSentence}
          onChange={(e) =>
            setForm({ ...form, exampleSentence: e.target.value })
          }
          rows={3}
          className="w-full rounded-[--radius-field] border border-card-border bg-[oklch(0_0_0_/_4%)] px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary/60 focus:bg-[oklch(0_0_0_/_6%)] focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </Field>
      <div className="flex gap-2 pt-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
          {t("topic.cancel")}
        </Button>
        <Button type="submit" className="flex-1">
          {t("topic.saveChanges")}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}
