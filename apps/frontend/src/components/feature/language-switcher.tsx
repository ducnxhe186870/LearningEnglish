"use client";

import { useI18n } from "@/i18n/client";
import { LOCALES, LOCALE_LABELS } from "@/i18n/config";
import { cn } from "@/lib/utils";

/** Segmented EN/VI toggle. `showLabels` renders full names (for Settings). */
export function LanguageSwitcher({
  className,
  showLabels = false,
}: {
  className?: string;
  showLabels?: boolean;
}) {
  const { locale, setLocale } = useI18n();

  return (
    <div
      role="group"
      aria-label="Language"
      className={cn(
        "inline-flex items-center rounded-full border border-card-border bg-[oklch(1_0_0_/_4%)] p-0.5",
        className,
      )}
    >
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-200",
            locale === l
              ? "bg-brand-gradient text-white shadow shadow-primary/30"
              : "text-muted hover:text-foreground",
          )}
        >
          {showLabels ? LOCALE_LABELS[l] : l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
