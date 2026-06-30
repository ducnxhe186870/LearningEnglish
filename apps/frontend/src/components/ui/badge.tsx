import type { HTMLAttributes } from "react";
import type { CefrLevel, PartOfSpeech } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Generic pill. */
export function Badge({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        className,
      )}
      {...props}
    />
  );
}

/** CEFR level badge — colour-coded A (blue) / B (green) / C (amber). */
export function CefrBadge({ level }: { level: CefrLevel }) {
  const band = level.charAt(0);
  const styles =
    band === "A"
      ? "bg-cefr-a/15 text-cefr-a"
      : band === "B"
        ? "bg-cefr-b/15 text-cefr-b"
        : "bg-cefr-c/15 text-cefr-c";
  return <Badge className={cn("rounded-md", styles)}>{level}</Badge>;
}

const POS_ABBR: Record<PartOfSpeech, string> = {
  noun: "Noun",
  verb: "Verb",
  adjective: "Adj",
  adverb: "Adv",
  pronoun: "Pron",
  preposition: "Prep",
  conjunction: "Conj",
  interjection: "Interj",
  determiner: "Det",
};

/** Part-of-speech badge. */
export function PosBadge({ pos }: { pos: PartOfSpeech }) {
  return (
    <Badge className="bg-[oklch(0_0_0_/_8%)] text-muted">{POS_ABBR[pos]}</Badge>
  );
}
