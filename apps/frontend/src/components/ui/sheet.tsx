"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** Edge the panel slides in from. */
  side?: "right" | "left";
  className?: string;
}

/**
 * Accessible slide-out panel (drawer). Closes on Escape, overlay click, and the
 * header button. Body scroll is locked while open; every listener and the lock
 * are torn down in the effect cleanup so nothing leaks across mounts.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  side = "right",
  className,
}: SheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  return (
    <div
      className={cn(
        "fixed inset-0 z-50",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
      aria-hidden={!open}
    >
      {/* Overlay */}
      <div
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-background/70 backdrop-blur-sm transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        )}
      />

      {/* Panel */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "absolute inset-y-0 flex w-full max-w-sm flex-col bg-surface shadow-2xl shadow-[oklch(0.3_0.06_270_/_22%)] transition-transform duration-300 [transition-timing-function:var(--ease-spring)]",
          side === "right"
            ? "right-0 border-l border-card-border"
            : "left-0 border-r border-card-border",
          open
            ? "translate-x-0"
            : side === "right"
              ? "translate-x-full"
              : "-translate-x-full",
          className,
        )}
      >
        {(title || description) && (
          <header className="flex items-start justify-between gap-3 border-b border-card-border px-5 py-4">
            <div className="space-y-0.5">
              {title ? (
                <h2 className="text-lg font-bold leading-tight">{title}</h2>
              ) : null}
              {description ? (
                <p className="text-xs text-muted">{description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="-mr-1 grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-[oklch(0_0_0_/_8%)] hover:text-foreground"
            >
              <X className="size-5" />
            </button>
          </header>
        )}
        <div className="no-scrollbar flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
