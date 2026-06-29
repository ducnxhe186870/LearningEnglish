"use client";

import { MoreVertical } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type LucideIcon,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export interface ActionMenuItem {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  /** Render in the danger tone (e.g. Delete). */
  destructive?: boolean;
}

interface ActionMenuProps {
  items: ActionMenuItem[];
  /** Accessible label for the trigger. */
  label?: string;
  /** Override the trigger content (defaults to a three-dot button). */
  trigger?: ReactNode;
  align?: "start" | "end";
  className?: string;
}

/**
 * Lightweight popover menu (three-dot actions). Closes on outside click and
 * Escape; listeners are only attached while open and removed on cleanup.
 */
export function ActionMenu({
  items,
  label = "More actions",
  trigger,
  align = "end",
  className,
}: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-[oklch(1_0_0_/_8%)] hover:text-foreground"
      >
        {trigger ?? <MoreVertical className="size-4" />}
      </button>

      {open ? (
        <div
          role="menu"
          className={cn(
            "glass absolute top-full z-30 mt-1 min-w-44 overflow-hidden rounded-xl p-1 shadow-2xl shadow-black/40",
            align === "end" ? "right-0" : "left-0",
          )}
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setOpen(false);
                  item.onSelect();
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors",
                  item.destructive
                    ? "text-danger hover:bg-danger/10"
                    : "text-foreground hover:bg-[oklch(1_0_0_/_8%)]",
                )}
              >
                {Icon ? <Icon className="size-4 shrink-0" /> : null}
                {item.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
