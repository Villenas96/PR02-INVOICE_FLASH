"use client";

import {
  BanknoteIcon,
  BookUserIcon,
  ChevronDownIcon,
  FileTextIcon,
  HomeIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  PackageIcon,
  PlusIcon,
  RefreshCwIcon,
  SettingsIcon,
  SparklesIcon,
  UploadIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { documentTypeLabel } from "@/lib/documents/labels";
import {
  isNavItemActive,
  type NavItem,
  type Navigation,
} from "@/lib/navigation";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboardIcon,
  invoices: HomeIcon,
  documents: FileTextIcon,
  proforma: FileTextIcon,
  quote: FileTextIcon,
  delivery_note: FileTextIcon,
  clients: BookUserIcon,
  catalog: PackageIcon,
  recurring: RefreshCwIcon,
  reconciliation: BanknoteIcon,
  exports: UploadIcon,
  settings: SettingsIcon,
  dashboard_full: LayoutDashboardIcon,
};

function NavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = ICONS[item.key] ?? FileTextIcon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-bold transition-colors",
        active
          ? "bg-accent text-accent-foreground"
          : "text-foreground hover:bg-muted",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "size-[18px]",
          active ? "text-brand-ink" : "text-muted-foreground",
        )}
      />
      {item.label}
    </Link>
  );
}

/**
 * Sidebar body shared by the desktop sidebar and the mobile menu: logo,
 * «Nueva factura» (+ other document types), navigation and plan card.
 */
export function AppSidebarContent({
  navigation,
  readOnly = false,
  planCard,
  onNavigate,
}: {
  navigation: Navigation;
  /** Advisors only read: no create actions and no upgrade entry. */
  readOnly?: boolean;
  planCard?: React.ReactNode;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const type = useSearchParams().get("type");
  const otherTypes = navigation.newDocumentTypes.filter((t) => t !== "invoice");
  const canCreateInvoice = navigation.newDocumentTypes.includes("invoice");

  return (
    <div className="flex h-full flex-col gap-5">
      <BrandLogo href="/dashboard" className="px-2 pt-1" />

      {readOnly ? null : (
        <div className="flex gap-2">
          {canCreateInvoice ? (
            <Button asChild size="default" className="flex-1">
              <Link href="/documents/new?type=invoice" onClick={onNavigate}>
                <PlusIcon aria-hidden="true" />
                Nueva factura
              </Link>
            </Button>
          ) : null}
          {otherTypes.length > 0 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Otros documentos"
                  className={canCreateInvoice ? undefined : "flex-1"}
                >
                  <ChevronDownIcon aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {otherTypes.map((documentType) => (
                  <DropdownMenuItem key={documentType} asChild>
                    <Link
                      href={`/documents/new?type=${documentType}`}
                      onClick={onNavigate}
                    >
                      {documentTypeLabel(documentType)}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      )}

      <nav aria-label="Principal" className="flex flex-col gap-1">
        {navigation.primary.map((item) => (
          <NavLink
            key={item.key}
            item={item}
            active={isNavItemActive(item, pathname, type)}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      {navigation.more.length > 0 ? (
        <nav aria-label="Más opciones" className="flex flex-col gap-1">
          <p className="px-3 text-xs font-extrabold tracking-[0.12em] text-muted-foreground uppercase">
            Más
          </p>
          {navigation.more.map((item) => (
            <NavLink
              key={item.key}
              item={item}
              active={false}
              onNavigate={onNavigate}
            />
          ))}
        </nav>
      ) : null}

      <div className="mt-auto flex flex-col gap-3">
        {planCard}
        {navigation.upgrade && !readOnly ? (
          <Link
            href={navigation.upgrade.href}
            onClick={onNavigate}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-extrabold text-brand-ink hover:bg-accent"
          >
            <SparklesIcon aria-hidden="true" className="size-4" />
            {navigation.upgrade.label}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/** Desktop sidebar (≥ 1024 px). */
export function AppSidebar(
  props: React.ComponentProps<typeof AppSidebarContent>,
) {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 overflow-y-auto border-r border-border bg-sidebar px-4 py-5 lg:block print:hidden">
      <AppSidebarContent {...props} />
    </aside>
  );
}
