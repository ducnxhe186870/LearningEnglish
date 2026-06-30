"use client";

import {
  Sparkles,
  Library,
  Layers,
  Heart,
  User,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

interface Tab {
  href: Route;
  labelKey: string;
  icon: LucideIcon;
  /** Extra path prefixes that should also light this tab up. */
  match?: string[];
}

const TABS: Tab[] = [
  { href: "/dashboard", labelKey: "nav.learn", icon: Sparkles },
  { href: "/vocab", labelKey: "nav.vocab", icon: Library, match: ["/vocab", "/upload"] },
  { href: "/study", labelKey: "nav.flash", icon: Layers },
  { href: "/favorites", labelKey: "nav.favorites", icon: Heart },
  { href: "/profile", labelKey: "nav.profile", icon: User },
];

export function BottomNav() {
  const pathname = usePathname();
  const t = useT();

  return (
    <nav className="sticky bottom-0 z-30 border-t border-card-border bg-surface/80 backdrop-blur-xl lg:hidden">
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        {TABS.map((tab) => {
          const active =
            tab.href === "/dashboard"
              ? pathname === "/dashboard"
              : (tab.match ?? [tab.href]).some((p) => pathname.startsWith(p));
          const Icon = tab.icon;
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium transition-colors",
                  active
                    ? "text-accent"
                    : "text-muted-foreground hover:text-muted",
                )}
              >
                <Icon className={cn("size-5", active && "drop-shadow-[0_0_8px_var(--color-accent)]")} />
                {t(tab.labelKey)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
