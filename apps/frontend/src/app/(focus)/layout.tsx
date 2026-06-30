import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";
import { AmbientBackground } from "@/components/layout/ambient-bg";

/**
 * Distraction-free shell for Study and Quiz modes — phone-width column, no
 * bottom navigation, so the learner stays focused on the card / question.
 */
export default function FocusLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background lg:max-w-3xl">
        <AmbientBackground />
        {children}
      </div>
    </AuthGuard>
  );
}
