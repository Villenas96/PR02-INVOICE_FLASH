import Link from "next/link";

import type { TypeUsageData } from "@/components/plan/types";
import { documentTypePlural } from "@/lib/documents/labels";
import { cn } from "@/lib/utils";

export interface PlanIndicatorProps {
  planLabel: string;
  usage: TypeUsageData[];
  /** Hide the «Mejorar» link (e.g. for read-only advisors). */
  canUpgrade?: boolean;
  /** `compact`: invoice counter only, for the mobile top bar. */
  variant?: "card" | "compact";
  className?: string;
}

function UsageBar({
  usage,
  compact = false,
}: {
  usage: TypeUsageData;
  compact?: boolean;
}) {
  const label = documentTypePlural(usage.document_type);
  const percentage =
    usage.limit > 0 ? Math.min((usage.used / usage.limit) * 100, 100) : 0;
  const barColor = usage.reached
    ? "bg-destructive"
    : usage.warning
      ? "bg-[#B97A00]"
      : "bg-primary";

  return (
    <div className="space-y-1">
      <p className={cn("font-bold", compact ? "text-xs" : "text-sm")}>
        <span className="tabular-nums">
          {usage.used} de {usage.limit}
        </span>{" "}
        <span className="text-muted-foreground">
          {compact ? label : `${label} este mes`}
        </span>
      </p>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={`${label} emitidas este mes`}
        aria-valuemin={0}
        aria-valuemax={usage.limit}
        aria-valuenow={usage.used}
      >
        <div
          className={cn("h-full transition-[width]", barColor)}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Monthly per-type quota (FR-008, FR-009). Invoices are always visible; the
 * other types fold away unless one of them needs attention. The 80 % warning
 * never blocks: it only invites to upgrade.
 */
export function PlanIndicator({
  planLabel,
  usage,
  canUpgrade = true,
  variant = "card",
  className,
}: PlanIndicatorProps) {
  const invoices = usage.find((entry) => entry.document_type === "invoice");
  if (variant === "compact") {
    return invoices ? (
      <Link
        href="/billing"
        aria-label={`Plan ${planLabel}: ${invoices.used} de ${invoices.limit} facturas este mes`}
        className={cn("block w-28 space-y-1 rounded-lg px-2 py-1", className)}
      >
        <UsageBar usage={invoices} compact />
      </Link>
    ) : null;
  }
  const others = usage.filter((entry) => entry.document_type !== "invoice");
  const attention = usage.filter((entry) => entry.warning);
  const reached = attention.filter((entry) => entry.reached);
  const othersNeedAttention = others.some((entry) => entry.warning);

  return (
    <div
      className={cn(
        "space-y-2.5 rounded-2xl border border-border bg-background p-4",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-extrabold tracking-[0.12em] text-brand-ink uppercase">
          Plan {planLabel}
        </span>
        {canUpgrade && attention.length > 0 ? (
          <Link
            href="/billing"
            className="text-sm font-extrabold text-brand-ink underline underline-offset-4 hover:no-underline"
          >
            Mejorar
          </Link>
        ) : null}
      </div>
      {invoices ? <UsageBar usage={invoices} /> : null}
      {others.length > 0 ? (
        <details className="group text-xs" open={othersNeedAttention}>
          <summary className="cursor-pointer font-bold text-muted-foreground hover:text-foreground">
            Otros documentos
          </summary>
          <div className="mt-1.5 space-y-1.5">
            {others.map((entry) => (
              <UsageBar key={entry.document_type} usage={entry} />
            ))}
          </div>
        </details>
      ) : null}
      {attention.length > 0 ? (
        <p
          aria-live="polite"
          className={cn(
            "text-xs font-bold",
            reached.length > 0 ? "text-destructive" : "text-[#7A4F00]",
          )}
        >
          {reached.length > 0
            ? `Límite mensual alcanzado: ${reached
                .map((entry) => documentTypePlural(entry.document_type))
                .join(", ")}.`
            : `Te quedan ${attention
                .map(
                  (entry) =>
                    `${entry.limit - entry.used} ${documentTypePlural(entry.document_type)}`,
                )
                .join(", ")} este mes.`}
        </p>
      ) : null}
    </div>
  );
}
