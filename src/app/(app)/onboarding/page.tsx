import { OwnerOnly } from "@/components/access/owner-only";
import { Mascot } from "@/components/brand/mascot";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { BRAND_TAGLINE } from "@/lib/brand";

export default function OnboardingPage() {
  return (
    <OwnerOnly>
      <div className="space-y-8">
        <section className="flex flex-col items-center gap-6 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:justify-between sm:p-8">
          <div className="max-w-xl">
            <p className="eyebrow">Bienvenida</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-5xl">
              {BRAND_TAGLINE}
            </h1>
            <p className="mt-3 text-muted-foreground">
              Cinco pasos cortos para emitir tu primera factura. Puedes omitir
              los que quieras y volver cuando te venga bien.
            </p>
          </div>
          <Mascot
            size="md"
            speech="¡Hola! Te acompaño en tus primeros pasos."
            className="shrink-0"
          />
        </section>
        <OnboardingWizard />
      </div>
    </OwnerOnly>
  );
}
