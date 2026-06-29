"use client";

import { Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleIcon } from "@/components/brand/google-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/client";
import { currentUser } from "@/lib/mock-data";
import { useAuthStore } from "@/store/auth-store";

export default function LoginPage() {
  const router = useRouter();
  const t = useT();
  const login = useAuthStore((s) => s.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function signIn(e?: FormEvent) {
    e?.preventDefault();
    setSubmitting(true);
    // Mock auth — wire to the Auth service via the gateway later.
    login({ name: currentUser.name, email: email || currentUser.email });
    router.push("/");
  }

  return (
    <AuthShell title={t("auth.login.title")} subtitle={t("auth.login.subtitle")}>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={signIn}
      >
        <GoogleIcon className="size-5" />
        {t("auth.continueWithGoogle")}
      </Button>

      <div className="my-6 flex items-center gap-4 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
        <span className="h-px flex-1 bg-card-border" />
        {t("auth.orEmail")}
        <span className="h-px flex-1 bg-card-border" />
      </div>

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
