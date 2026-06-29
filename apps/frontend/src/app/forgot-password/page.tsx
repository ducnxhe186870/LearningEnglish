"use client";

import { ArrowLeft, MailCheck, Mail } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/client";

export default function ForgotPasswordPage() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    setSubmitting(true);
    // Mock — POST to the Auth service to send a reset link later.
    setSent(true);
    setSubmitting(false);
  }

  if (sent) {
    return (
      <AuthShell
        title={t("auth.forgot.sentTitle")}
        subtitle={t("auth.forgot.sentSubtitle")}
      >
        <div className="space-y-6">
          <div className="flex flex-col items-center gap-4 rounded-[--radius-card] border border-accent/25 bg-accent/5 px-6 py-8 text-center">
            <div className="grid size-14 place-items-center rounded-full bg-accent-gradient text-accent-foreground">
              <MailCheck className="size-7" />
            </div>
            <p className="text-sm leading-relaxed text-muted">
              {t("auth.forgot.sentBody", { email: email || "—" })}
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => setSent(false)}
          >
            {t("auth.forgot.useDifferent")}
          </Button>

          <BackToLogin />
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t("auth.forgot.title")}
      subtitle={t("auth.forgot.subtitle")}
    >
      <form className="space-y-4" onSubmit={submit}>
        <Input
          type="email"
          placeholder={t("auth.emailPlaceholder")}
          autoComplete="email"
          icon={<Mail />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? t("auth.forgot.sending") : t("auth.forgot.send")}
        </Button>
      </form>

      <div className="mt-6">
        <BackToLogin />
      </div>
    </AuthShell>
  );
}

function BackToLogin() {
  const t = useT();
  return (
    <Link
      href="/login"
      className="flex items-center justify-center gap-1.5 text-sm font-semibold text-primary-light hover:underline"
    >
      <ArrowLeft className="size-4" />
      {t("auth.forgot.backToLogin")}
    </Link>
  );
}
