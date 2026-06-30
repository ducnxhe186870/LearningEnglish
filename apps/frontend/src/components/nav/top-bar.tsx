"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/feature/language-switcher";
import { NotificationsBell } from "@/components/feature/notifications-bell";
import { useT } from "@/i18n/client";
import { useAuthStore } from "@/store/auth-store";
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
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [query, setQuery] = useState("");

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push((q ? `/search?q=${encodeURIComponent(q)}` : "/search") as Route);
  }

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
            <form
              onSubmit={submitSearch}
              role="search"
              className="relative hidden max-w-sm flex-1 items-center lg:flex"
            >
              <Search className="pointer-events-none absolute left-3.5 size-[18px] text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("topbar.search")}
                aria-label={t("topbar.search")}
                className="h-10 w-full rounded-[--radius-field] border border-card-border bg-[oklch(0_0_0_/_4%)] pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary/60 focus:bg-[oklch(0_0_0_/_6%)] focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </form>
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
            className="grid size-10 place-items-center overflow-hidden rounded-full bg-brand-gradient text-sm font-bold text-white shadow-lg shadow-primary/30"
          >
            {user?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              (user?.name ?? "?").charAt(0).toUpperCase()
            )}
          </Link>
        </div>
      ) : null}
    </header>
  );
}
