"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/feature/language-switcher";
import { NotificationsBell } from "@/components/feature/notifications-bell";
import { useT } from "@/i18n/client";
import { currentUser } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

interface TopBarProps {
  /** Override the left slot (e.g. a back button on detail screens). */
  leading?: ReactNode;
  /** Hide the notification bell + avatar cluster. */
  showActions?: boolean;
  /** Hide the global search field. */
  showSearch?: boolean;
  className?: string;
}

/**
 * App header. On mobile it shows the brand on the left; on desktop the brand
 * lives in the sidebar, so this surfaces a global search instead. Notifications
 * + avatar sit on the right at every size.
 */
export function TopBar({
  leading,
  showActions = true,
  showSearch = true,
  className,
}: TopBarProps) {
  const t = useT();
  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-16 items-center justify-between gap-3 bg-background/70 px-5 backdrop-blur-xl lg:px-8",
        className,
      )}
    >
      {/* Left: custom leading, else brand (mobile) / search (desktop) */}
      {leading ?? (
        <>
          <div className="lg:hidden">
            <Logo size="sm" />
          </div>
          {showSearch ? (
            <div className="relative hidden max-w-sm flex-1 items-center lg:flex">
              <Search className="pointer-events-none absolute left-3.5 size-[18px] text-muted-foreground" />
              <input
                type="search"
                placeholder={t("topbar.search")}
                aria-label={t("topbar.search")}
                className="h-10 w-full rounded-[--radius-field] border border-card-border bg-[oklch(1_0_0_/_4%)] pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary/60 focus:bg-[oklch(1_0_0_/_6%)] focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          ) : (
            <div className="hidden lg:block" />
          )}
        </>
      )}

      {showActions ? (
        <div className="flex items-center gap-2 lg:gap-3">
          <LanguageSwitcher className="hidden sm:inline-flex" />
          <NotificationsBell />
          <Link
            href="/profile"
            aria-label={t("topbar.profile")}
            className="grid size-10 place-items-center rounded-full bg-brand-gradient text-sm font-bold text-white shadow-lg shadow-primary/30"
          >
            {currentUser.name.charAt(0)}
          </Link>
        </div>
      ) : null}
    </header>
  );
}
