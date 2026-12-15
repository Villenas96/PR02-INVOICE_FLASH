import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * FACTUM mascot. Brand rule (FR-020): only for welcomes, first steps, initial
 * empty states and positive messages — never next to amounts, VAT, overdue
 * items or fiscal data. `tests/unit/mascot-usage.test.ts` enforces an allow-list.
 */
type MascotProps = {
  size?: "sm" | "md" | "lg";
  /** Optional speech bubble text (rendered as real text, the image stays decorative). */
  speech?: string;
  className?: string;
};

const WIDTH = { sm: 96, md: 160, lg: 240 } as const;

export function Mascot({ size = "md", speech, className }: MascotProps) {
  const width = WIDTH[size];
  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      {speech ? (
        <p className="relative max-w-60 rounded-2xl border border-border bg-card px-4 py-3 text-center text-sm font-bold text-foreground shadow-sm after:absolute after:-bottom-2 after:left-1/2 after:size-4 after:-translate-x-1/2 after:rotate-45 after:border-r after:border-b after:border-border after:bg-card">
          {speech}
        </p>
      ) : null}
      <Image
        unoptimized
        src="/brand/factum-mascot.webp"
        alt=""
        aria-hidden
        width={width}
        height={Math.round((width * 585) / 640)}
      />
    </div>
  );
}
