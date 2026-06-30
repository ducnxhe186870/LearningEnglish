"use client";

import {
  Award,
  Bell,
  Camera,
  FileText,
  LogOut,
  Minus,
  Plus,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AchievementsCard } from "@/components/feature/achievements-card";
import { LanguageSwitcher } from "@/components/feature/language-switcher";
import { TopBar } from "@/components/nav/top-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useQueryClient } from "@tanstack/react-query";
import { useT } from "@/i18n/client";
import {
  queryKeys,
  updatePreferencesApi,
  updateProfileApi,
  useActivity,
  useStats,
} from "@/lib/api";
import type { ActivityItem } from "@/lib/types";
import { useAuthStore } from "@/store/auth-store";

const ACTIVITY_ICONS: Record<ActivityItem["kind"], LucideIcon> = {
  achievement: Award,
  "review-due": Bell,
  streak: Sparkles,
  upload: FileText,
};

/**
 * Read an image file and return a square, downscaled JPEG data URL (max `size`
 * px). Keeps the persisted avatar tiny. Resolves to the original on any failure.
 */
function downscaleImage(file: File, size: number): Promise<string> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(objectUrl);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      } catch {
        resolve(objectUrl);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(objectUrl);
    };
    img.src = objectUrl;
  });
}

export default function ProfilePage() {
  const router = useRouter();
  const t = useT();
  const { user, updateUser, logout } = useAuthStore();
  const activity = useActivity();
  const stats = useStats();
  const qc = useQueryClient();

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [dailyGoal, setDailyGoal] = useState(20);
  const [aiAdaptive, setAiAdaptive] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    user?.avatarUrl ?? null,
  );
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Zustand's persisted state rehydrates from localStorage AFTER the first
  // client render, so seed the form once it arrives (otherwise the avatar/email
  // would be stuck on their pre-hydration defaults after a reload).
  const seeded = useRef(false);
  useEffect(() => {
    if (user && !seeded.current) {
      seeded.current = true;
      setName(user.name);
      setEmail(user.email);
      setAvatarUrl(user.avatarUrl ?? null);
    }
  }, [user]);

  // Seed the daily goal from the server once stats arrive.
  const goalSeeded = useRef(false);
  useEffect(() => {
    if (stats.data && !goalSeeded.current) {
      goalSeeded.current = true;
      setDailyGoal(stats.data.dailyGoal);
    }
  }, [stats.data]);

  function signOut() {
    logout();
    router.push("/login");
  }

  async function saveProfile() {
    // Persist display name + avatar to the Auth service (DB), then mirror into
    // the local store — only on a real success. Email is read-only (it's the
    // login identity), so it's never sent.
    setSaving(true);
    setSaveError(false);
    try {
      const [me] = await Promise.all([
        updateProfileApi({ fullName: name, avatarUrl }),
        updatePreferencesApi(dailyGoal),
      ]);
      updateUser({ name: me.fullName, avatarUrl: me.avatarUrl });
      void qc.invalidateQueries({ queryKey: queryKeys.stats });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  async function pickAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    // Downscale to a small data URL. Stored locally for instant preview; it's
    // persisted to the server when the user presses Save.
    const dataUrl = await downscaleImage(file, 256);
    setAvatarUrl(dataUrl);
    updateUser({ avatarUrl: dataUrl });
  }

  return (
    <>
      <TopBar />
      <div className="mx-auto max-w-2xl space-y-6 px-5 pt-2 lg:px-8 lg:pt-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight lg:text-3xl">
            {t("settings.title")}
          </h1>
          <p className="mt-1 text-sm text-muted">{t("settings.subtitle")}</p>
        </div>

        {/* User profile */}
        <Card className="space-y-4">
          <SectionHeading>{t("settings.userProfile")}</SectionHeading>

          <div className="flex items-center gap-4">
            <div className="relative">
              <span className="grid size-16 place-items-center overflow-hidden rounded-full bg-brand-gradient text-xl font-bold text-white">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt="Your avatar"
                    className="size-full object-cover"
                  />
                ) : (
                  name.charAt(0)
                )}
              </span>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label={t("settings.changePhoto")}
                className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full bg-surface-raised text-foreground shadow-md ring-1 ring-card-border transition-colors hover:bg-[oklch(0_0_0_/_12%)]"
              >
                <Camera className="size-3.5" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={pickAvatar}
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{name}</p>
              <p className="truncate text-xs text-muted">{email}</p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="mt-1 text-xs font-semibold text-primary-light hover:underline"
              >
                {t("settings.changePhoto")}
              </button>
            </div>
          </div>

          <Field label={t("settings.displayName")}>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label={t("settings.email")}>
            <Input
              type="email"
              value={email}
              readOnly
              disabled
              className="cursor-not-allowed opacity-70"
            />
          </Field>
          <Button className="w-full" onClick={saveProfile} disabled={saving}>
            {saving
              ? t("settings.saving")
              : saved
                ? t("settings.saved")
                : t("settings.save")}
          </Button>
          {saveError ? (
            <p className="rounded-[--radius-field] border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
              {t("settings.saveError")}
            </p>
          ) : null}
        </Card>

        {/* Learning preferences */}
        <Card className="space-y-5">
          <SectionHeading>{t("settings.prefs")}</SectionHeading>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{t("settings.dailyGoal")}</span>
            <div className="flex items-center gap-3">
              <Stepper
                onClick={() => setDailyGoal((g) => Math.max(5, g - 5))}
                icon={Minus}
                label={t("settings.decrease")}
              />
              <span className="w-20 text-center text-sm font-semibold">
                {t("settings.cards", { count: dailyGoal })}
              </span>
              <Stepper
                onClick={() => setDailyGoal((g) => Math.min(100, g + 5))}
                icon={Plus}
                label={t("settings.increase")}
              />
            </div>
          </div>

          <Divider />

          <ToggleRow
            label={t("settings.aiAdaptation")}
            description={t("settings.aiAdaptationDesc")}
            checked={aiAdaptive}
            onChange={setAiAdaptive}
          />

          <Divider />

          {/* Language */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">{t("settings.language")}</p>
              <p className="text-xs text-muted">{t("settings.languageDesc")}</p>
            </div>
            <LanguageSwitcher showLabels />
          </div>
        </Card>

        {/* Achievements */}
        <AchievementsCard />

        {/* Activity */}
        <Card className="space-y-1">
          <div className="mb-3">
            <SectionHeading>{t("settings.activity")}</SectionHeading>
          </div>
          <ul className="space-y-1">
            {(activity.data ?? []).map((item) => {
              const Icon = ACTIVITY_ICONS[item.kind];
              return (
                <li
                  key={item.id}
                  className="flex gap-3 rounded-xl px-1 py-2.5"
                >
                  <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[oklch(0_0_0_/_8%)] text-primary-light">
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{item.title}</p>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {item.timeAgo}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted">
                      {item.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <Button variant="danger" className="w-full" onClick={signOut}>
          <LogOut className="size-4" />
          {t("settings.signOut")}
        </Button>
      </div>
    </>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
      {children}
    </h2>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

function Divider() {
  return <div className="h-px bg-card-border" />;
}

function Stepper({
  onClick,
  icon: Icon,
  label,
}: {
  onClick: () => void;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-8 place-items-center rounded-lg bg-[oklch(0_0_0_/_8%)] text-foreground transition-colors hover:bg-[oklch(0_0_0_/_14%)]"
    >
      <Icon className="size-4" />
    </button>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} label={label} />
    </div>
  );
}
