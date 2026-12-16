import { Suspense } from "react";

import { CompanySwitcher } from "@/components/navigation/company-switcher";
import { MobileNav } from "@/components/navigation/mobile-nav";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Badge } from "@/components/ui/badge";
import { BRAND_NAME } from "@/lib/brand";

/** Top bar: breadcrumb «FACTUM / empresa», company switcher, notifications. */
export function AppTopbar({
  companyName,
  activeCompanyId,
  readOnly,
  mobileNav,
  planCounter,
}: {
  companyName: string | null;
  activeCompanyId: string | null;
  readOnly: boolean;
  mobileNav: React.ComponentProps<typeof MobileNav>;
  /** Compact plan usage shown below 1024 px (the sidebar card is hidden). */
  planCounter?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur print:hidden">
      <div className="flex min-h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Suspense>
          <MobileNav {...mobileNav} />
        </Suspense>
        <p className="min-w-0 flex-1 truncate text-sm font-bold text-muted-foreground">
          <span className="font-black tracking-[0.06em] text-foreground">
            {BRAND_NAME}
          </span>
          {companyName ? (
            <>
              <span aria-hidden="true" className="mx-2">
                /
              </span>
              {companyName}
            </>
          ) : null}
        </p>
        <div className="flex items-center gap-2">
          {readOnly ? (
            <Badge variant="neutral">Gestoría · solo lectura</Badge>
          ) : null}
          {planCounter ? <div className="lg:hidden">{planCounter}</div> : null}
          <CompanySwitcher activeCompanyId={activeCompanyId} />
          <NotificationBell />
        </div>
      </div>
    </header>
  );
}
