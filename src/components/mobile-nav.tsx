"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTrigger, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { AuthButton } from "@/components/auth-button";
import { MobileNavLinks } from "@/components/site-nav";

export function MobileNav({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="md:hidden">
          <Menu className="size-5" />
          <span className="sr-only">Open menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <nav className="flex flex-col gap-1 mt-8 px-2">
          <MobileNavLinks isLoggedIn={isLoggedIn} onNavigate={() => setOpen(false)} />
          <div className="border-t border-border pt-4 mt-3 px-3">
            <AuthButton />
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
