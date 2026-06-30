"use client";

import { MailWarning, X } from "lucide-react";
import { useState } from "react";
import { useT } from "@/i18n/client";
import { resendVerificationApi, useMe } from "@/lib/api";

/**
 * Soft email-verification nudge shown inside the app shell when the signed-in
 * user hasn't verified their email. Non-blocking — it can be dismissed for the
 * session and offers a one-tap resend.
 */
export function VerifyEmailBanner() {
  const t = useT();
  const me = useMe();
  const [dismissed, setDismissed] = useState(false);
  const [sent, setSent] = useState(false);

  // Only show once we know, for sure, the email is unverified.
  if (dismissed || me.data?.emailVerified !== false) return null;

  function resend() {
    setSent(true);
    void resendVerificationApi().catch(() => undefined);
  }

  return (
    <div className="mx-5 mt-3 flex items-center gap-3 rounded-[--radius-field] border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-sm lg:mx-8">
      <MailWarning className="size-4 shrink-0 text-amber-500" />
      <p className="min-w-0 flex-1 text-amber-700 dark:text-amber-300">
        {sent ? t("verifyBanner.sent") : t("verifyBanner.message")}
      </p>
      {!sent ? (
        <button
          type="button"
          onClick={resend}
          className="shrink-0 text-sm font-semibold text-amber-700 underline-offset-2 hover:underline dark:text-amber-300"
        >
          {t("verifyBanner.resend")}
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label={t("verifyBanner.dismiss")}
        className="grid size-7 shrink-0 place-items-center rounded-full text-amber-700/70 transition-colors hover:bg-amber-400/20 dark:text-amber-300/70"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
