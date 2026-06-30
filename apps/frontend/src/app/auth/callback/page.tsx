"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuthStore } from "@/store/auth-store";

/**
 * Landing point for the Google OAuth flow. The Auth service redirects here with
 * the JWT pair + identity in the URL fragment (kept out of server logs). We read
 * it once, hydrate the auth store, then bounce to the dashboard. On anything
 * missing we send the user back to /login with an error flag.
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);

  useEffect(() => {
    const hash = window.location.hash.startsWith("#")
      ? window.location.hash.slice(1)
      : "";
    const params = new URLSearchParams(hash);
    const accessToken = params.get("accessToken");
    const refreshToken = params.get("refreshToken");
    const email = params.get("email");

    if (!accessToken || !refreshToken || !email) {
      router.replace("/login?error=google");
      return;
    }

    login(
      {
        name: params.get("name") ?? email,
        email,
        avatarUrl: params.get("avatarUrl"),
        emailVerified: params.get("emailVerified") === "true",
      },
      { accessToken, refreshToken },
    );
    // Drop the tokens from the address bar before navigating away.
    router.replace("/dashboard");
  }, [login, router]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3 text-muted">
        <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
        <p className="text-sm font-medium">Đang đăng nhập…</p>
      </div>
    </div>
  );
}
