"use client";

import { Lock, Mail, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleIcon } from "@/components/brand/google-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/client";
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

  const mismatch = confirm.length > 0 && confirm !== password;

  function submit(e?: FormEvent) {
    e?.preventDefault();
    if (mismatch) return;
    setSubmitting(true);
    // Mock sign-up — wire to the Auth service via the gateway later.
    login({ name: name || "New learner", email });
    router.push("/");
  }

  function signUpWithGoogle() {
    setSubmitting(true);
    login({ name: name || "New learner", email: email || "you@example.com" });
    router.push("/");
  }

  return (
    <AuthShell
      title={t("auth.register.title")}
      subtitle={t("auth.register.subtitle")}
    >
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={signUpWithGoogle}
      >
        <GoogleIcon className="size-5" />
        {t("auth.continueWithGoogle")}
      </Button>

      <div className="my-6 flex items-center gap-4 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
        <span className="h-px flex-1 bg-card-border" />
        {t("auth.orEmail")}
        <span className="h-px flex-1 bg-card-border" />
      </div>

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
