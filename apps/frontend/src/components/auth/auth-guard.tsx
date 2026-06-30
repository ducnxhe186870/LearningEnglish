"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuthStore } from "@/store/auth-store";

/**
 * Client gate for authenticated areas. Waits for the persisted auth store to
 * rehydrate (so a logged-in user isn't bounced on first paint), then redirects
 * to /login when there's no access token.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const token = useAuthStore((s) => s.accessToken);
  // Start false on every render (server included). The persist API only exists
  // on the client — touching it during SSR throws, since the middleware skips
  // attaching `.persist` when no storage (window/localStorage) is available.
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const { persist } = useAuthStore;
    // Defensive: if persist somehow isn't attached, don't block the UI forever.
    if (!persist) {
      setHydrated(true);
      return;
    }
    if (persist.hasHydrated()) setHydrated(true);
    return persist.onFinishHydration(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (hydrated && !token) router.replace("/login");
  }, [hydrated, token, router]);

  if (!hydrated || !token) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
      </div>
    );
  }
  return <>{children}</>;
}
