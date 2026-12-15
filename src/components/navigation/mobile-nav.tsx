"use client";

import { MenuIcon } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useEffect, useState } from "react";

import { AppSidebarContent } from "@/components/navigation/app-sidebar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/**
 * Menu for screens under 1024 px: a side panel with the sidebar content.
 * Radix traps focus and closes on Escape; it also closes on navigation.
 */
export function MobileNav(
  props: Omit<React.ComponentProps<typeof AppSidebarContent>, "onNavigate">,
) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const search = useSearchParams().toString();

  // biome-ignore lint/correctness/useExhaustiveDependencies: close on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname, search]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="lg:hidden"
          aria-label="Abrir menú"
          aria-expanded={open}
        >
          <MenuIcon aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent className="top-0 left-0 h-dvh w-[min(20rem,85vw)] max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none rounded-r-2xl px-4 py-5 data-open:slide-in-from-left sm:max-w-none">
        <DialogTitle className="sr-only">Menú</DialogTitle>
        <DialogPrimitive.Description className="sr-only">
          Navegación principal de FACTUM
        </DialogPrimitive.Description>
        <AppSidebarContent {...props} onNavigate={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
