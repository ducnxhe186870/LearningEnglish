"use client";

import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import { API_BASE } from "@/lib/api";

type Status = "loading" | "success" | "error";

export default function VerifyEmailPage() {
  const t = useT();
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setStatus("error");
      return;
    }
    fetch(`${API_BASE}/auth/verify-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((res) => setStatus(res.ok ? "success" : "error"))
      .catch(() => setStatus("error"));
  }, []);

  return (
    <AuthShell
      title={t("auth.verify.title")}
      subtitle={t("auth.verify.subtitle")}
    >
      <div className="space-y-6">
        {status === "loading" ? (
          <div className="flex flex-col items-center gap-4 py-8 text-center">
            <Loader2 className="size-8 animate-spin text-primary-light" />
            <p className="text-sm text-muted">{t("auth.verify.checking")}</p>
          </div>
        ) : status === "success" ? (
          <div className="flex flex-col items-center gap-4 rounded-[--radius-card] border border-accent/25 bg-accent/5 px-6 py-8 text-center">
            <div className="grid size-14 place-items-center rounded-full bg-accent-gradient text-accent-foreground">
              <CheckCircle2 className="size-7" />
            </div>
            <p className="text-sm leading-relaxed text-muted">
              {t("auth.verify.success")}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-[--radius-card] border border-danger/25 bg-danger/5 px-6 py-8 text-center">
            <div className="grid size-14 place-items-center rounded-full bg-danger/15 text-danger">
              <AlertCircle className="size-7" />
            </div>
            <p className="text-sm leading-relaxed text-muted">
              {t("auth.verify.error")}
            </p>
          </div>
        )}
        <Button asChild size="lg" className="w-full">
          <Link href="/dashboard">{t("auth.verify.continue")}</Link>
        </Button>
      </div>
    </AuthShell>
  );
}
