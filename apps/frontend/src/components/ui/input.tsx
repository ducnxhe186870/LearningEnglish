import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Optional leading icon rendered inside the field. */
  icon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, icon, ...props }, ref) => (
    <div className="relative flex items-center">
      {icon ? (
        <span className="pointer-events-none absolute left-3.5 text-muted-foreground [&_svg]:size-[18px]">
          {icon}
        </span>
      ) : null}
      <input
        ref={ref}
        className={cn(
          "h-12 w-full rounded-[--radius-field] border border-card-border bg-[oklch(1_0_0_/_4%)] px-4 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary/60 focus:bg-[oklch(1_0_0_/_6%)] focus:outline-none focus:ring-2 focus:ring-primary/30",
          icon && "pl-11",
          className,
        )}
        {...props}
      />
    </div>
  ),
);
Input.displayName = "Input";
