"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface FancyButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: "default" | "sm" | "lg";
}

export const FancyButton = React.forwardRef<
  HTMLButtonElement,
  FancyButtonProps
>(({ className, size = "default", children, ...props }, ref) => {
  const sizeClasses =
    size === "lg"
      ? "h-12 px-6 text-sm"
      : size === "sm"
        ? "h-9 px-4 text-xs"
        : "h-10 px-5 text-sm";

  return (
    <button
      ref={ref}
      className={cn(
        "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary font-semibold text-primary-foreground shadow-[0_8px_20px_-6px_rgba(31,111,99,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-[0_12px_24px_-6px_rgba(31,111,99,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:translate-y-0 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-200 group-hover:[&_svg]:translate-x-0.5",
        sizeClasses,
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full"
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        {children}
      </span>
    </button>
  );
});
FancyButton.displayName = "FancyButton";
