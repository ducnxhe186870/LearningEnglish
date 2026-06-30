import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";
import { RealtimeListener } from "@/components/feature/realtime-listener";
import { VerifyEmailBanner } from "@/components/feature/verify-email-banner";
import { AmbientBackground } from "@/components/layout/ambient-bg";
import { BottomNav } from "@/components/nav/bottom-nav";
import { Sidebar } from "@/components/nav/sidebar";

/**
 * Responsive app shell. On desktop a persistent sidebar rail sits on the left
 * and content fills a wide centered column. On mobile it collapses to the
 * phone-width column with the bottom tab bar. Pages render their own TopBar so
 * detail screens can swap in a back button.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <RealtimeListener />
      <div className="relative min-h-dvh bg-background lg:pl-64">
        <AmbientBackground />
        <Sidebar />
        <div className="mx-auto flex min-h-dvh max-w-md flex-col lg:max-w-5xl">
          <VerifyEmailBanner />
          <main className="flex-1 pb-4">{children}</main>
          <BottomNav />
        </div>
      </div>
    </AuthGuard>
  );
}
