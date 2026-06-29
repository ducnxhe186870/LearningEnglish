import { BrainCircuit } from "lucide-react";
import { cn } from "@/lib/utils";

interface LogoProps {
  /** Show the "LinguistAI" wordmark next to the mark. */
  withWordmark?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const MARK_SIZE = { sm: "size-8", md: "size-10", lg: "size-14" };
const ICON_SIZE = { sm: "size-4", md: "size-5", lg: "size-7" };
const TEXT_SIZE = { sm: "text-lg", md: "text-xl", lg: "text-2xl" };

export function Logo({
  withWordmark = true,
  className,
  size = "md",
}: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "grid place-items-center rounded-xl bg-brand-gradient shadow-lg shadow-primary/30",
          MARK_SIZE[size],
        )}
      >
        <BrainCircuit className={cn("text-white", ICON_SIZE[size])} />
      </div>
      {withWordmark ? (
        <span className={cn("font-bold tracking-tight", TEXT_SIZE[size])}>
          Linguist<span className="text-gradient">AI</span>
        </span>
      ) : null}
    </div>
  );
}
