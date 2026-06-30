"use client";

import { Lock, Mail, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthDivider, GoogleButton } from "@/components/auth/google-button";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/client";
import { API_BASE } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";

export default function RegisterPage() {
  const router = useRouter();
  const t = useT();
  const login = useAuthStore((s) => s.login);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mismatch = confirm.length > 0 && confirm !== password;

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (mismatch) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, fullName: name || "New learner" }),
      });
      if (!res.ok) throw new Error("failed");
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
      setError(t("auth.register.failed"));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title={t("auth.register.title")}
      subtitle={t("auth.register.subtitle")}
    >
      <GoogleButton />
      <AuthDivider />
      <form className="space-y-4" onSubmit={submit}>
        <Input
          type="text"
          placeholder={t("auth.register.fullName")}
          autoComplete="name"
          icon={<User />}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <Input
          type="email"
          placeholder={t("auth.emailPlaceholder")}
          autoComplete="email"
          icon={<Mail />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          type="password"
          placeholder={t("auth.register.createPassword")}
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
            placeholder={t("auth.register.confirmPassword")}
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
          {submitting
            ? t("auth.register.creating")
            : t("auth.register.createAccount")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {t("auth.register.haveAccount")}{" "}
        <Link
          href="/login"
          className="font-semibold text-primary-light hover:underline"
        >
          {t("auth.register.signIn")}
        </Link>
      </p>
    </AuthShell>
  );
}
