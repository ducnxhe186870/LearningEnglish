import type { VocabularyCard } from "./types";

function csvField(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function triggerDownload(content: string, filename: string, mime: string): void {
  if (typeof document === "undefined") return;
  // Prepend a BOM so Excel reads UTF-8 (Vietnamese diacritics) correctly.
  const blob = new Blob(["﻿" + content], { type: `${mime};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Download vocabulary as a CSV (opens in Excel/Sheets; importable into Anki). */
export function exportVocabCsv(
  words: VocabularyCard[],
  filename = "vocabulary.csv",
): void {
  const header = ["word", "ipa", "part_of_speech", "meaning", "example", "cefr"];
  const rows = words.map((w) =>
    [
      w.word,
      w.ipa,
      w.partOfSpeech,
      w.vietnameseMeaning,
      w.exampleSentence,
      w.cefrLevel,
    ]
      .map(csvField)
      .join(","),
  );
  triggerDownload([header.join(","), ...rows].join("\n"), filename, "text/csv");
}

/**
 * Download vocabulary as an Anki-friendly TSV: `front<TAB>back`, one card per
 * line. Front = word; back = IPA + Vietnamese meaning + example (HTML <br>).
 */
export function exportVocabAnki(
  words: VocabularyCard[],
  filename = "vocabulary-anki.txt",
): void {
  const lines = words.map((w) => {
    const back = [w.ipa, w.vietnameseMeaning, w.exampleSentence]
      .filter(Boolean)
      .join("<br>")
      .replace(/\t/g, " ");
    return `${w.word.replace(/\t/g, " ")}\t${back}`;
  });
  triggerDownload(lines.join("\n"), filename, "text/tab-separated-values");
}
