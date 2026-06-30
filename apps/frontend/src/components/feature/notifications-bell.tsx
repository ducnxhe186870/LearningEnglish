"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  BookOpenCheck,
  CheckCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { useT } from "@/i18n/client";
import {
  markAllNotificationsReadApi,
  markNotificationReadApi,
  queryKeys,
  useNotifications,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  review_reminder: BookOpenCheck,
  vocab_ready: Sparkles,
  info: Bell,
};

/** Notification bell that opens a slide-out Sheet listing real alerts. */
export function NotificationsBell({ className }: { className?: string }) {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data: notifications = [] } = useNotifications();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  function invalidate() {
    void qc.invalidateQueries({ queryKey: queryKeys.notifications });
  }

  function markOne(id: string) {
    markNotificationReadApi(id).then(invalidate).catch(() => undefined);
  }

  function markAllRead() {
    markAllNotificationsReadApi().then(invalidate).catch(() => undefined);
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

        {notifications.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">
            {t("notifications.empty")}
          </p>
        ) : (
          <ul className="divide-y divide-card-border">
            {notifications.map((item) => {
              const Icon = ICONS[item.type] ?? Bell;
              const unread = !item.isRead;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => unread && markOne(item.id)}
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
                        {item.content}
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
        )}
      </Sheet>
    </>
  );
}
