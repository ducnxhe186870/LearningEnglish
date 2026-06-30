"use client";

import { Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AuthDivider, GoogleButton } from "@/components/auth/google-button";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/client";
import { API_BASE } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";

export default function LoginPage() {
  const router = useRouter();
  const t = useT();
  const login = useAuthStore((s) => s.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Surface a failed Google round-trip (Auth service redirects to ?error=google).
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "google") {
      setError(t("auth.login.googleError"));
    }
  }, [t]);

  async function signIn(e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error("invalid");
      const data = (await res.json()) as {
        user: {
          fullName: string;
          email: string;
          avatarUrl: string | null;
          emailVerified: boolean;
        };
        accessToken: string;
        refreshToken: string;
      };
      login(
        {
          name: data.user.fullName,
          email: data.user.email,
          avatarUrl: data.user.avatarUrl,
          emailVerified: data.user.emailVerified,
        },
        { accessToken: data.accessToken, refreshToken: data.refreshToken },
      );
      router.push("/dashboard");
    } catch {
      setError(t("auth.login.invalid"));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell title={t("auth.login.title")} subtitle={t("auth.login.subtitle")}>
      <GoogleButton />
      <AuthDivider />
      <form className="space-y-4" onSubmit={signIn}>
        <Input
          type="email"
          placeholder={t("auth.emailPlaceholder")}
          autoComplete="email"
          icon={<Mail />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <div className="space-y-1.5">
          <Input
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            icon={<Lock />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-primary-light hover:underline"
            >
              {t("auth.login.forgotPassword")}
            </Link>
          </div>
        </div>

        {error ? (
          <p className="rounded-[--radius-field] border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? t("auth.login.signingIn") : t("auth.login.signIn")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {t("auth.login.noAccount")}{" "}
        <Link
          href="/register"
          className="font-semibold text-primary-light hover:underline"
        >
          {t("auth.login.signUp")}
        </Link>
      </p>
    </AuthShell>
  );
}
