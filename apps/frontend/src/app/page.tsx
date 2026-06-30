import {
  ArrowRight,
  Check,
  Layers,
  ListChecks,
  ScanText,
  Sparkles,
  TrendingUp,
  Upload,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/feature/language-switcher";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getServerTranslator } from "@/i18n/server";

/**
 * Public marketing landing page (logged-out home at `/`). The authenticated app
 * lives under `/dashboard`. Light, premium aesthetic shared with the app shell.
 */
export default async function LandingPage() {
  const { t } = await getServerTranslator();

  const steps = [
    { icon: Upload, title: t("landing.step1Title"), body: t("landing.step1Body") },
    { icon: ScanText, title: t("landing.step2Title"), body: t("landing.step2Body") },
    { icon: Layers, title: t("landing.step3Title"), body: t("landing.step3Body") },
  ];

  const features = [
    { icon: ScanText, title: t("landing.f1Title"), body: t("landing.f1Body") },
    { icon: TrendingUp, title: t("landing.f2Title"), body: t("landing.f2Body") },
    { icon: Sparkles, title: t("landing.f3Title"), body: t("landing.f3Body") },
    { icon: ListChecks, title: t("landing.f4Title"), body: t("landing.f4Body") },
  ];

  const stats = [
    { value: "50K+", label: t("landing.statWords") },
    { value: "12,000+", label: t("landing.statLearners") },
    { value: "95%", label: t("landing.statRetention") },
  ];

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-background">
      {/* ---------------------------------------------------------------- */}
      {/* Header                                                            */}
      {/* ---------------------------------------------------------------- */}
      <header className="frost sticky top-0 z-40 border-x-0 border-t-0">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:px-8">
          <Link href="/" aria-label="LinguistAI home">
            <Logo size="sm" />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher className="hidden sm:inline-flex" />
            <Link
              href="/login"
              className="hidden rounded-[--radius-field] px-4 py-2 text-sm font-semibold text-muted transition-colors hover:text-foreground sm:inline-flex"
            >
              {t("landing.navSignIn")}
            </Link>
            <Button asChild size="sm">
              <Link href="/register">{t("landing.navGetStarted")}</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* ---------------------------------------------------------------- */}
      {/* Hero                                                              */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative">
        {/* Decorative tinted orbs */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="animate-aurora absolute -left-32 -top-24 size-[30rem] rounded-full bg-primary/15 blur-[120px]" />
          <div className="animate-aurora absolute -right-32 top-10 size-[26rem] rounded-full bg-accent/12 blur-[120px] [animation-delay:-10s]" />
        </div>

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:py-24">
          {/* Copy */}
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-semibold text-primary">
              <Sparkles className="size-3.5" />
              {t("landing.badge")}
            </span>
            <h1 className="mt-5 text-balance text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              {t("landing.heroPre")}{" "}
              <span className="text-gradient">{t("landing.heroEm")}</span>
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-muted sm:text-lg">
              {t("landing.heroSub")}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="group">
                <Link href="/register">
                  {t("landing.ctaPrimary")}
                  <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/login">{t("landing.ctaSecondary")}</Link>
              </Button>
            </div>
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Check className="size-4 text-accent" />
              {t("landing.ctaNote")}
            </p>
          </div>

          {/* Flashcard preview */}
          <div className="animate-scale-in flex justify-center lg:justify-end">
            <div className="relative w-full max-w-sm">
              <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-primary/20 to-accent/20 blur-2xl" />
              <Card className="hover-lift gradient-ring rotate-1 space-y-5 p-7">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-widest text-primary">
                    {t("landing.previewPos")}
                  </span>
                  <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-primary">
                    <Volume2 className="size-4" />
                  </span>
                </div>
                <div>
                  <h3 className="text-4xl font-extrabold tracking-tight">
                    {t("landing.previewWord")}
                  </h3>
                  <p className="mt-1 font-mono text-sm text-muted">/ɪˈfem(ə)rəl/</p>
                </div>
                <p className="text-sm leading-relaxed text-foreground/90">
                  {t("landing.previewMeaning")}
                </p>
                <p className="rounded-xl border-l-2 border-primary/50 bg-[oklch(0_0_0_/_4%)] px-3 py-2 text-sm italic text-muted">
                  {t("landing.previewExample")}
                </p>
                <div className="flex gap-2 pt-1">
                  <span className="rounded-md bg-cefr-c/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-cefr-c">
                    C1
                  </span>
                  <span className="rounded-full bg-[oklch(0_0_0_/_5%)] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-muted">
                    Adj
                  </span>
                </div>
              </Card>
            </div>
          </div>
        </div>

        {/* Stats strip */}
        <div className="mx-auto max-w-6xl px-5 pb-8 lg:px-8">
          <div className="reveal-stagger grid grid-cols-3 gap-4 border-t border-card-border pt-8">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-3xl font-extrabold tracking-tight text-gradient sm:text-4xl">
                  {s.value}
                </p>
                <p className="mt-1 text-xs font-medium text-muted sm:text-sm">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* How it works                                                      */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t("landing.howTitle")}
          </h2>
          <p className="mt-3 text-muted">{t("landing.howSub")}</p>
        </div>

        <div className="reveal-stagger mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step, i) => (
            <Card key={step.title} className="hover-lift relative space-y-3 p-6">
              <span className="absolute right-5 top-5 text-5xl font-extrabold leading-none text-primary/10">
                {i + 1}
              </span>
              <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-primary/15 to-accent/15 text-primary ring-1 ring-primary/10">
                <step.icon className="size-6" />
              </span>
              <h3 className="text-lg font-bold">{step.title}</h3>
              <p className="text-sm leading-relaxed text-muted">{step.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Features                                                          */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t("landing.featuresTitle")}
          </h2>
          <p className="mt-3 text-muted">{t("landing.featuresSub")}</p>
        </div>

        <div className="reveal-stagger mt-12 grid gap-5 sm:grid-cols-2">
          {features.map((f) => (
            <Card key={f.title} className="hover-lift gradient-ring flex gap-4 p-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary/15 to-accent/15 text-primary ring-1 ring-primary/10">
                <f.icon className="size-5" />
              </span>
              <div>
                <h3 className="font-bold">{f.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{f.body}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Final CTA                                                         */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8 lg:py-20">
        <div className="bg-brand-gradient relative overflow-hidden rounded-[--radius-card] px-6 py-14 text-center shadow-xl shadow-primary/30 sm:px-12">
          <div className="absolute -right-16 -top-16 size-56 rounded-full bg-white/15 blur-3xl" />
          <div className="absolute -bottom-20 -left-10 size-56 rounded-full bg-white/10 blur-3xl" />
          <h2 className="relative text-balance text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {t("landing.finalTitle")}
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-pretty text-white/85">
            {t("landing.finalSub")}
          </p>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="relative mt-8 border-0 bg-white text-primary-strong hover:bg-white hover:brightness-95"
          >
            <Link href="/register">
              {t("landing.finalCta")}
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Footer                                                            */}
      {/* ---------------------------------------------------------------- */}
      <footer className="border-t border-card-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-muted sm:flex-row lg:px-8">
          <div className="flex items-center gap-3">
            <Logo size="sm" />
          </div>
          <p>{t("landing.footerTagline")}</p>
          <p className="text-muted-foreground">
            © 2026 LinguistAI. {t("landing.footerRights")}
          </p>
        </div>
      </footer>
    </div>
  );
}
