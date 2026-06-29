import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { AmbientBackground } from "@/components/layout/ambient-bg";
import { AuthMarketing } from "@/components/auth/auth-marketing";

interface AuthShellProps {
  /** Heading shown above the form. */
  title: string;
  /** Supporting line under the heading. */
  subtitle: string;
  children: ReactNode;
}

/**
 * Split-screen auth layout: the form column is centered on the left, the brand
 * marketing panel fills the right on desktop. On mobile it collapses to a clean
 * single column with a soft brand glow up top.
 */
export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="relative min-h-dvh w-full bg-background lg:grid lg:grid-cols-[1fr_1.05fr]">
      <AmbientBackground />

      {/* Form column */}
      <div className="relative flex min-h-dvh flex-col px-6 py-8 sm:px-10 lg:px-14">
        {/* Mobile-only brand glow */}
        <div className="absolute inset-x-0 top-0 -z-10 h-48 bg-gradient-to-b from-primary-strong/25 to-transparent lg:hidden" />

        <Logo size="sm" />

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">
            <div className="mb-7 space-y-1.5">
              <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
              <p className="text-sm text-muted">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>

      <AuthMarketing />
    </div>
  );
}
