import { Badge } from "@/components/ui/badge";
import type { PaymentStatusKey } from "@/lib/brand";

const STYLE: Record<
  PaymentStatusKey,
  {
    label: string;
    variant: "success" | "warning" | "info" | "danger" | "neutral";
  }
> = {
  paid: { label: "Pagada", variant: "success" },
  pending: { label: "Pendiente", variant: "warning" },
  partial: { label: "Parcial", variant: "info" },
  overdue: { label: "Vencida", variant: "danger" },
  draft: { label: "Borrador", variant: "neutral" },
};

export function paymentStatusLabel(status: PaymentStatusKey): string {
  return STYLE[status].label;
}

/** Visual chip for a derived payment status (the status itself is never stored). */
export function PaymentStatusBadge({
  status,
  label,
  className,
}: {
  status: PaymentStatusKey;
  /** Override the default label (e.g. plural or a document-specific wording). */
  label?: string;
  className?: string;
}) {
  const style = STYLE[status];
  return (
    <Badge variant={style.variant} className={className} data-status={status}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label ?? style.label}
    </Badge>
  );
}
