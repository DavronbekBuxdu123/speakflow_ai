import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060d1f] disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-b from-sky-500 to-blue-600 text-white shadow-[0_8px_24px_-8px_rgba(37,99,235,0.7)] hover:from-sky-400 hover:to-blue-500",
        secondary:
          "bg-[#13254b] text-slate-100 border border-sky-400/25 hover:bg-[#1a3161] hover:border-sky-400/45",
        ghost:
          "text-slate-300 hover:bg-sky-500/12 hover:text-white",
        outline:
          "border border-sky-400/30 bg-transparent text-slate-100 hover:bg-sky-500/12 hover:border-sky-400/55",
        danger:
          "bg-rose-600/90 text-white border border-rose-400/40 hover:bg-rose-500",
        subtle:
          "bg-sky-500/12 text-sky-200 border border-sky-400/25 hover:bg-sky-500/20",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-xs rounded-lg",
        lg: "h-12 px-6 text-base rounded-2xl",
        icon: "h-10 w-10 rounded-xl",
        iconSm: "h-8 w-8 rounded-lg",
        iconLg: "h-14 w-14 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = "Button";
