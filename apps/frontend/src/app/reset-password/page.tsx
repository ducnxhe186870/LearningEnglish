"use client";

import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/client";
import { API_BASE } from "@/lib/api";

export default function ResetPasswordPage() {
  const t = useT();
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Read the reset token from the URL (avoids useSearchParams' Suspense need).
  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token"));
  }, []);

  const mismatch = confirm.length > 0 && confirm !== password;

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (mismatch) return;
    if (!token) {
      setError(t("auth.reset.missing"));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      if (!res.ok) throw new Error("invalid");
      setDone(true);
    } catch {
      setError(t("auth.reset.invalid"));
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <AuthShell title={t("auth.reset.title")} subtitle={t("auth.reset.subtitle")}>
        <div className="space-y-6">
          <div className="flex flex-col items-center gap-4 rounded-[--radius-card] border border-accent/25 bg-accent/5 px-6 py-8 text-center">
            <div className="grid size-14 place-items-center rounded-full bg-accent-gradient text-accent-foreground">
              <CheckCircle2 className="size-7" />
            </div>
            <p className="text-sm leading-relaxed text-muted">
              {t("auth.reset.success")}
            </p>
          </div>
          <Button asChild size="lg" className="w-full">
            <Link href="/login">{t("auth.reset.goToLogin")}</Link>
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t("auth.reset.title")} subtitle={t("auth.reset.subtitle")}>
      <form className="space-y-4" onSubmit={submit}>
        <Input
          type="password"
          placeholder={t("auth.reset.newPassword")}
          autoComplete="new-password"
          icon={<Lock />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          required
        />
        <div className="space-y-1.5">
          <Input
            type="password"
            placeholder={t("auth.reset.confirmPassword")}
            autoComplete="new-password"
            icon={<Lock />}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={mismatch}
            className={mismatch ? "border-danger/60 focus:ring-danger/30" : ""}
            required
          />
          {mismatch ? (
            <p className="text-xs font-medium text-danger">
              {t("auth.register.mismatch")}
            </p>
          ) : null}
        </div>

        {error ? (
          <p className="rounded-[--radius-field] border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={submitting || mismatch}
        >
          {submitting ? t("auth.reset.submitting") : t("auth.reset.submit")}
        </Button>
      </form>

      <div className="mt-6">
        <Link
          href="/login"
          className="flex items-center justify-center gap-1.5 text-sm font-semibold text-primary-light hover:underline"
        >
          <ArrowLeft className="size-4" />
          {t("auth.reset.backToLogin")}
        </Link>
      </div>
    </AuthShell>
  );
}
