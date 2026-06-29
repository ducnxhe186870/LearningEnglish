import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Frosted glass surface used for nearly every panel in the app. */
export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "glass rounded-[--radius-card] p-5 shadow-xl shadow-black/20",
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = "Card";
