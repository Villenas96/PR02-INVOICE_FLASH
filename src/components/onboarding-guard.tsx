import Link from "next/link";

import { OnboardingBanner } from "@/components/onboarding-banner";
import { Button } from "@/components/ui/button";
import type { OnboardingProgress } from "@/lib/onboarding";

type FiscalField = "address" | "legal_name" | "tax_id";

const fieldLabels: Record<FiscalField, string> = {
  legal_name: "nombre o razón social",
  tax_id: "NIF, NIE o CIF",
  address: "dirección fiscal",
};

interface OnboardingGuardProps {
  children: React.ReactNode;
  missingFields: FiscalField[];
  onboarding?: OnboardingProgress | null;
}

export function OnboardingGuard({
  children,
  missingFields,
  onboarding = null,
}: OnboardingGuardProps) {
  const missingLabels = missingFields.map((field) => fieldLabels[field]);

  // Keep the same tree shape with or without the banner: switching between
  // `children` and `<>{banner}{children}</>` would remount the page (and
  // lose its state) when the banner disappears after saving fiscal data.
  return (
    <>
      {missingFields.length > 0 ? (
        <aside
          className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#F1D9A6] print:hidden bg-[#FCEFD6] p-4 text-[#5C3B00] sm:flex-row sm:items-center sm:justify-between"
          aria-labelledby="onboarding-title"
        >
          <div className="space-y-1">
            <h2 id="onboarding-title" className="text-lg font-black">
              Completa tus datos fiscales para emitir
            </h2>
            <p className="text-sm leading-6">
              Te {missingFields.length === 1 ? "falta" : "faltan"}{" "}
              {new Intl.ListFormat("es", {
                style: "long",
                type: "conjunction",
              }).format(missingLabels)}
              . Puedes preparar borradores mientras tanto.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button asChild>
              <Link href="/settings#company-profile-title">
                Completar configuración
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/onboarding">Abrir el asistente</Link>
            </Button>
          </div>
        </aside>
      ) : onboarding ? (
        <OnboardingBanner progress={onboarding} />
      ) : null}
      {children}
    </>
  );
}
