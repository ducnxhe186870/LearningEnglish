"use client";

import {
  Award,
  Bell,
  CheckCheck,
  FileText,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { useT } from "@/i18n/client";
import { useActivity } from "@/lib/api";
import type { ActivityItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<ActivityItem["kind"], LucideIcon> = {
  achievement: Award,
  "review-due": Bell,
  streak: Sparkles,
  upload: FileText,
};

/** Notification bell that opens a slide-out Sheet listing recent alerts. */
export function NotificationsBell({ className }: { className?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const { data: activityFeed = [] } = useActivity();
  // Local read-state — server would own this; everything starts unread.
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const unreadCount = activityFeed.filter((a) => !readIds.has(a.id)).length;

  function markAllRead() {
    setReadIds(new Set(activityFeed.map((a) => a.id)));
  }

  return (
    <>
      <button
        type="button"
        aria-label={t("notifications.title")}
        onClick={() => setOpen(true)}
        className={cn(
          "relative grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-[oklch(0_0_0_/_6%)] hover:text-foreground",
          className,
        )}
      >
        <Bell className="size-5" />
        {unreadCount > 0 ? (
          <span className="absolute right-2 top-2 grid min-w-[16px] place-items-center rounded-full bg-danger px-1 text-[9px] font-bold leading-none text-white ring-2 ring-background">
            {unreadCount}
          </span>
        ) : null}
      </button>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t("notifications.title")}
        description={
          unreadCount
            ? t("notifications.unread", { count: unreadCount })
            : t("notifications.caughtUp")
        }
      >
        <div className="flex items-center justify-end border-b border-card-border px-5 py-2.5">
          <button
            type="button"
            onClick={markAllRead}
            disabled={unreadCount === 0}
            className="flex items-center gap-1.5 text-xs font-semibold text-primary-light transition-opacity hover:underline disabled:opacity-40"
          >
            <CheckCheck className="size-3.5" />
            {t("notifications.markAllRead")}
          </button>
        </div>

        <ul className="divide-y divide-card-border">
          {activityFeed.map((item) => {
            const Icon = ICONS[item.kind];
            const unread = !readIds.has(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() =>
                    setReadIds((prev) => new Set(prev).add(item.id))
                  }
                  className={cn(
                    "flex w-full gap-3 px-5 py-4 text-left transition-colors hover:bg-[oklch(0_0_0_/_4%)]",
                    unread && "bg-primary/[0.06]",
                  )}
                >
                  <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[oklch(0_0_0_/_8%)] text-primary-light">
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold">
                        {item.title}
                      </p>
                      {unread ? (
                        <span className="size-2 shrink-0 rounded-full bg-primary-light" />
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">
                      {item.detail}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {item.timeAgo}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </>
  );
}
