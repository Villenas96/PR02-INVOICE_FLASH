import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Suspense } from "react";

import { ReadOnlyProvider } from "@/components/access/read-only";
import { AppSidebar } from "@/components/navigation/app-sidebar";
import { AppTopbar } from "@/components/navigation/app-topbar";
import { OnboardingGuard } from "@/components/onboarding-guard";
import { PlanIndicator } from "@/components/plan/plan-indicator";
import { Card } from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { CREATABLE_DOCUMENT_TYPES } from "@/lib/documents/creatable";
import { buildNavigation } from "@/lib/navigation";
import { planLabel } from "@/lib/plan";
import { usageResponse } from "@/services/company-summary";
import { getLayoutData } from "@/services/layout-data";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login");
  }

  const summary = await getLayoutData(session.user.id, session.session.id);
  // A brand-new account has no company row until its first API call; it is
  // treated as an incomplete Basic company.
  const missingFields = summary?.missingFields ?? [
    "legal_name",
    "tax_id",
    "address",
  ];
  const plan = summary?.plan ?? "basic";
  const readOnly = summary?.role === "advisor";
  const usage = summary?.usage.map(usageResponse) ?? [];
  const navigation = buildNavigation({
    plan,
    uiMode: summary?.uiMode ?? null,
    usedDocumentTypes: summary?.usedDocumentTypes ?? [],
    creatableTypes: CREATABLE_DOCUMENT_TYPES,
  });
  const planCard = readOnly ? null : (
    <PlanIndicator planLabel={planLabel(plan)} usage={usage} />
  );
  const sidebarProps = { navigation, readOnly, planCard };

  return (
    <div className="flex min-h-screen bg-background">
      <Suspense>
        <AppSidebar {...sidebarProps} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopbar
          companyName={summary?.company.legalName ?? null}
          activeCompanyId={summary?.company.id ?? null}
          readOnly={readOnly}
          mobileNav={sidebarProps}
          planCounter={
            readOnly ? null : (
              <PlanIndicator
                planLabel={planLabel(plan)}
                usage={usage}
                variant="compact"
              />
            )
          }
        />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <ReadOnlyProvider readOnly={readOnly}>
            {summary?.suspended ? (
              <Card padding="lg" className="mx-auto max-w-xl text-center">
                <h1 className="text-2xl font-black">Acceso en pausa</h1>
                <p className="mt-2 text-muted-foreground">
                  Esta empresa ya no tiene el plan Pro, así que el acceso de la
                  gestoría está en pausa. Se reactivará solo cuando vuelva a
                  Pro. Puedes cambiar a otra empresa desde el selector.
                </p>
              </Card>
            ) : (
              <OnboardingGuard
                missingFields={readOnly ? [] : missingFields}
                onboarding={readOnly ? null : (summary?.onboarding ?? null)}
              >
                {children}
              </OnboardingGuard>
            )}
          </ReadOnlyProvider>
        </main>
      </div>
    </div>
  );
}
