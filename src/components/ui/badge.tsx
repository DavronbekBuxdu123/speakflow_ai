import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide",
  {
    variants: {
      variant: {
        default: "border-sky-400/35 bg-sky-500/15 text-sky-200",
        muted: "border-slate-600/60 bg-slate-800/70 text-slate-300",
        success: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
        warning: "border-amber-400/40 bg-amber-500/15 text-amber-200",
        danger: "border-rose-400/40 bg-rose-500/15 text-rose-200",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
