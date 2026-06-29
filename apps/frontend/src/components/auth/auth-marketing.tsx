"use client";

import { ScanText, Sparkles, Layers, TrendingUp } from "lucide-react";
import { useT } from "@/i18n/client";

/** Right-hand brand panel for the auth screens — desktop only. */
export function AuthMarketing() {
  const t = useT();
  const features = [
    { icon: ScanText, title: t("auth.marketing.f1Title"), body: t("auth.marketing.f1Body") },
    { icon: Layers, title: t("auth.marketing.f2Title"), body: t("auth.marketing.f2Body") },
    { icon: TrendingUp, title: t("auth.marketing.f3Title"), body: t("auth.marketing.f3Body") },
  ];

  return (
    <aside className="relative hidden overflow-hidden bg-surface lg:flex lg:flex-col lg:justify-between">
      {/* Vibrant gradient field */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary-strong/40 via-primary/15 to-accent/20" />
      <div className="animate-float absolute -right-20 top-10 size-72 rounded-full bg-primary/30 blur-[100px]" />
      <div className="animate-float absolute bottom-0 left-0 size-72 rounded-full bg-accent/25 blur-[100px] [animation-delay:-6s]" />

      <div className="flex items-center gap-2 px-12 pt-12 text-sm font-semibold text-primary-light">
        <Sparkles className="size-4" />
        {t("auth.marketing.badge")}
      </div>

      <div className="px-12">
        <h2 className="max-w-md text-balance text-4xl font-extrabold leading-[1.1] tracking-tight xl:text-5xl">
          {t("auth.marketing.headlinePre")}{" "}
          <span className="text-gradient-animated">
            {t("auth.marketing.headlineEm")}
          </span>
        </h2>
        <p className="mt-5 max-w-md text-base leading-relaxed text-muted">
          {t("auth.marketing.body")}
        </p>

        <ul className="mt-10 space-y-5">
          {features.map((f) => (
            <li key={f.title} className="flex gap-4">
              <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[oklch(1_0_0_/_8%)] text-primary-light backdrop-blur-sm">
                <f.icon className="size-5" />
              </div>
              <div>
                <p className="font-semibold">{f.title}</p>
                <p className="mt-0.5 max-w-sm text-sm leading-relaxed text-muted">
                  {f.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center gap-3 px-12 pb-12 text-sm text-muted">
        <div className="flex -space-x-2">
          {["A", "M", "K", "T"].map((c) => (
            <span
              key={c}
              className="grid size-8 place-items-center rounded-full border-2 border-surface bg-brand-gradient text-xs font-bold text-white"
            >
              {c}
            </span>
          ))}
        </div>
        {t("auth.marketing.join")}
      </div>
    </aside>
  );
}
