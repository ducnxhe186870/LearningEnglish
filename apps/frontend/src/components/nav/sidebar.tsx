"use client";

import {
  LayoutDashboard,
  Library,
  Layers,
  ListChecks,
  Headphones,
  Mic,
  Heart,
  Trophy,
  Settings,
  Upload,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Route } from "next";
import { Logo } from "@/components/brand/logo";
import { useT } from "@/i18n/client";
import { useAuthStore } from "@/store/auth-store";
import { cn } from "@/lib/utils";

interface NavItem {
  href: Route;
  labelKey: string;
  icon: LucideIcon;
  /** Extra path prefixes that should also light this item up. */
  match?: string[];
}

const NAV: NavItem[] = [
  { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { href: "/vocab", labelKey: "nav.myTopics", icon: Library, match: ["/vocab"] },
  { href: "/study", labelKey: "nav.studyQueue", icon: Layers },
  { href: "/quiz", labelKey: "nav.quizzes", icon: ListChecks },
  { href: "/listen", labelKey: "nav.listen", icon: Headphones },
  { href: "/speak", labelKey: "nav.speak", icon: Mic },
  { href: "/favorites", labelKey: "nav.favorites", icon: Heart },
  { href: "/leaderboard", labelKey: "nav.leaderboard", icon: Trophy },
  { href: "/profile", labelKey: "nav.settings", icon: Settings },
];

/** Persistent desktop navigation rail. Hidden below the `lg` breakpoint. */
export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const t = useT();
  const { user, logout } = useAuthStore();
  const name = user?.name ?? "";
  const email = user?.email ?? "";

  function signOut() {
    logout();
    router.push("/login");
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-card-border bg-surface/60 backdrop-blur-xl lg:flex">
      <div className="px-6 py-6">
        <Link href="/dashboard" aria-label="LinguistAI home">
          <Logo size="sm" />
        </Link>
      </div>

      <nav className="flex-1 px-3">
        <ul className="space-y-1">
          {NAV.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : (item.match ?? [item.href]).some((p) =>
                    pathname.startsWith(p),
                  );
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-3 overflow-hidden rounded-[--radius-field] px-3 py-2.5 text-sm font-semibold transition-all duration-300",
                    active
                      ? "bg-gradient-to-r from-primary/25 to-primary/5 text-foreground ring-1 ring-inset ring-primary/20"
                      : "text-muted hover:translate-x-0.5 hover:bg-[oklch(0_0_0_/_5%)] hover:text-foreground",
                  )}
                >
                  {active ? (
                    <span className="absolute inset-y-1.5 left-0 w-1 rounded-full bg-brand-gradient" />
                  ) : null}
                  <Icon
                    className={cn(
                      "size-[18px]",
                      active ? "text-primary-light" : "text-muted-foreground",
                    )}
                  />
                  {t(item.labelKey)}
                  {active ? (
                    <span className="ml-auto size-1.5 rounded-full bg-primary-light" />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-3 px-3 pb-5">
        <Link
          href="/upload"
          className="shine flex items-center justify-center gap-2 rounded-[--radius-field] bg-brand-gradient px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/50 hover:brightness-110"
        >
          <Upload className="size-4" />
          {t("nav.uploadDocument")}
        </Link>

        <div className="flex items-center gap-3 rounded-[--radius-field] border border-card-border px-3 py-2.5">
          <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-gradient text-sm font-bold text-white">
            {user?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              name.charAt(0)
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="truncate text-xs text-muted">{email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            aria-label={t("nav.signOut")}
            className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-danger/10 hover:text-danger"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
