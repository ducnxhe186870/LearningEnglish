import { cn } from "@/lib/utils";

interface ProgressProps {
  /** 0–100. */
  value: number;
  className?: string;
  /** Gradient fill — "accent" (mint) by default, "brand" (indigo) optional. */
  tone?: "accent" | "brand";
}

/** Slim mastery / progress bar. */
export function Progress({ value, className, tone = "accent" }: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-[oklch(1_0_0_/_8%)]",
        className,
      )}
    >
      <div
        className={cn(
          "relative h-full overflow-hidden rounded-full transition-[width] duration-700 ease-out",
          tone === "accent" ? "bg-accent-gradient" : "bg-brand-gradient",
        )}
        style={{ width: `${clamped}%` }}
      >
        {clamped > 0 && clamped < 100 ? <span className="shimmer" /> : null}
      </div>
    </div>
  );
}
