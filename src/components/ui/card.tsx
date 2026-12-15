import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const cardVariants = cva("rounded-2xl", {
  variants: {
    tone: {
      surface: "border border-border bg-card text-card-foreground",
      graphite:
        "bg-secondary text-secondary-foreground [&_a:not([data-slot=button])]:text-brand-ink-on-dark",
      soft: "border border-[#BFE9E1] bg-accent text-foreground",
    },
    padding: {
      none: "",
      md: "p-5",
      lg: "p-6 sm:p-7",
    },
  },
  defaultVariants: { tone: "surface", padding: "md" },
});

function Card({
  className,
  tone,
  padding,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof cardVariants>) {
  return (
    <div
      data-slot="card"
      data-tone={tone ?? "surface"}
      className={cn(cardVariants({ tone, padding }), className)}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      data-slot="card-title"
      className={cn("text-lg font-black tracking-tight", className)}
      {...props}
    />
  );
}

function CardEyebrow({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="card-eyebrow"
      className={cn(
        "text-xs font-extrabold tracking-[0.12em] text-brand-ink uppercase in-data-[tone=graphite]:text-brand-ink-on-dark",
        className,
      )}
      {...props}
    />
  );
}

export { Card, CardEyebrow, CardTitle, cardVariants };
