import Image from "next/image";
import Link from "next/link";

import { BRAND_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  /** `mark`: symbol + wordmark in text. `full`: the full logo artwork (symbol and name). */
  variant?: "mark" | "full";
  /** Only for `mark`: show the «FACTUM» text next to the symbol (default true). */
  withName?: boolean;
  size?: "sm" | "md" | "lg";
  href?: string;
  className?: string;
};

const MARK_SIZE = { sm: 28, md: 36, lg: 48 } as const;
const FULL_WIDTH = { sm: 120, md: 168, lg: 240 } as const;
const TEXT_SIZE = { sm: "text-lg", md: "text-xl", lg: "text-3xl" } as const;

export function BrandLogo({
  variant = "mark",
  withName = true,
  size = "md",
  href,
  className,
}: BrandLogoProps) {
  const content =
    variant === "full" ? (
      <Image
        unoptimized
        src="/brand/factum-logo.webp"
        alt={BRAND_NAME}
        width={FULL_WIDTH[size]}
        height={Math.round((FULL_WIDTH[size] * 583) / 699)}
        priority
      />
    ) : (
      <span className="inline-flex items-center gap-2.5">
        <Image
          unoptimized
          src="/brand/factum-mark.webp"
          alt={withName ? "" : BRAND_NAME}
          aria-hidden={withName || undefined}
          width={MARK_SIZE[size]}
          height={Math.round((MARK_SIZE[size] * 256) / 250)}
        />
        {withName ? (
          <span
            className={cn(
              "font-black tracking-[0.06em] text-foreground",
              TEXT_SIZE[size],
            )}
          >
            {BRAND_NAME}
          </span>
        ) : null}
      </span>
    );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={`${BRAND_NAME}, ir al inicio`}
        className={cn("inline-flex rounded-lg", className)}
      >
        {content}
      </Link>
    );
  }
  return <span className={cn("inline-flex", className)}>{content}</span>;
}
