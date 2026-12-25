import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-sky-400/20 bg-[#0b1630]/80 shadow-[0_12px_40px_-20px_rgba(2,6,23,0.9)] backdrop-blur-md",
        className
      )}
      {...props}
    />
  );
}
