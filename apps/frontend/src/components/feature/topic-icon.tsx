import {
  Atom,
  Briefcase,
  Cpu,
  Plane,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { TopicIcon as TopicIconKey } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<TopicIconKey, LucideIcon> = {
  biology: Atom,
  tech: Cpu,
  travel: Plane,
  ai: Sparkles,
  business: Briefcase,
};

/** Rounded gradient tile holding a topic's category glyph. */
export function TopicIcon({
  icon,
  className,
}: {
  icon: TopicIconKey;
  className?: string;
}) {
  const Icon = ICONS[icon];
  return (
    <div
      className={cn(
        "grid size-10 place-items-center rounded-xl bg-[oklch(1_0_0_/_8%)] text-primary-light",
        className,
      )}
    >
      <Icon className="size-5" />
    </div>
  );
}
