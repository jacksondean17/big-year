"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Compass,
  ExternalLink,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Scale,
  Trophy,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { signOut } from "@/app/actions/auth";
import { signInWithDiscord } from "@/lib/sign-in";
import { cn } from "@/lib/utils";

export const GUIDE_URL =
  "https://docs.google.com/document/d/143Nhx7JKWc2l0QVy8OtCkHPzdZ82VM8NJQ61VgzJtJ4/edit?tab=t.0";

type NavItem = {
  href: string;
  label: string;
  short?: string;
  icon: LucideIcon;
  requiresAuth?: boolean;
};

const PRIMARY: NavItem[] = [
  { href: "/", label: "Challenges", icon: Compass },
  { href: "/leaderboard", label: "Leaderboard", short: "Ranks", icon: Trophy, requiresAuth: true },
  { href: "/point-judge", label: "Point Judge", short: "Judge", icon: Scale, requiresAuth: true },
  { href: "/users", label: "Users", icon: Users },
];

const SECONDARY: NavItem[] = [
  { href: "/schedule", label: "Schedule", icon: CalendarDays },
];

function useIsActive() {
  const pathname = usePathname();
  return (href: string) =>
    href === "/"
      ? pathname === "/" || pathname.startsWith("/challenges/")
      : pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNavLinks({ isLoggedIn }: { isLoggedIn: boolean }) {
  const isActive = useIsActive();

  return (
    <>
      {[...PRIMARY, ...SECONDARY].map(({ href, label, requiresAuth }) => {
        const locked = requiresAuth && !isLoggedIn;
        return (
          <Link
            key={href}
            href={href}
            className="nav-link"
            data-active={isActive(href) || undefined}
            aria-current={isActive(href) ? "page" : undefined}
            title={locked ? `Sign in to use ${label}` : undefined}
          >
            {label}
            {locked && (
              <Lock className="size-3 opacity-60" aria-label="Sign in required" />
            )}
          </Link>
        );
      })}
      <a href={GUIDE_URL} target="_blank" rel="noopener noreferrer" className="nav-link">
        Guide
        <ExternalLink className="size-3 opacity-60" aria-hidden="true" />
      </a>
    </>
  );
}

/** Fixed bottom navigation for phones; "More" opens a sheet with the rest. */
export function MobileTabBar({
  isLoggedIn,
  userId,
}: {
  isLoggedIn: boolean;
  userId: string | null;
}) {
  const isActive = useIsActive();
  const [open, setOpen] = useState(false);
  const moreActive =
    SECONDARY.some((i) => isActive(i.href)) ||
    (!!userId && isActive(`/users/${userId}`));

  const sheetLink =
    "flex items-center gap-3 rounded-xl px-3 py-3 text-base font-medium transition-colors";

  return (
    <>
      <nav className="tab-bar md:hidden" aria-label="Main">
        {PRIMARY.map(({ href, label, short, icon: Icon, requiresAuth }) => {
          const active =
            href === "/users"
              ? isActive(href) && !(userId && isActive(`/users/${userId}`))
              : isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className="tab-bar-item"
              data-active={active || undefined}
              aria-current={active ? "page" : undefined}
            >
              <span className="relative">
                <Icon className="size-5" />
                {requiresAuth && !isLoggedIn && (
                  <Lock className="absolute -right-2 -top-1 size-2.5" aria-label="Sign in required" />
                )}
              </span>
              {short ?? label}
            </Link>
          );
        })}
        <button
          type="button"
          className="tab-bar-item"
          data-active={moreActive || undefined}
          onClick={() => setOpen(true)}
        >
          <Menu className="size-5" />
          More
        </button>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="inset-x-0 top-auto bottom-0 h-auto w-full max-w-none rounded-t-3xl border-t border-l-0 pb-[calc(1.5rem+env(safe-area-inset-bottom))] data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom">
          <SheetTitle className="eyebrow mb-3 px-3 !text-[0.68rem] !font-semibold">More</SheetTitle>
          <nav className="flex flex-col gap-1">
            {isLoggedIn && userId && (
              <Link
                href={`/users/${userId}`}
                onClick={() => setOpen(false)}
                className={cn(sheetLink, isActive(`/users/${userId}`) ? "bg-primary/10" : "hover:bg-accent")}
              >
                <UserRound className="size-5 text-muted-foreground" />
                My profile
              </Link>
            )}
            {SECONDARY.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={cn(sheetLink, isActive(href) ? "bg-primary/10" : "hover:bg-accent")}
              >
                <Icon className="size-5 text-muted-foreground" />
                {label}
              </Link>
            ))}
            <a
              href={GUIDE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={cn(sheetLink, "hover:bg-accent")}
            >
              <ExternalLink className="size-5 text-muted-foreground" />
              Guide
            </a>
            <div className="my-2 h-px bg-border" />
            {isLoggedIn ? (
              <button
                type="button"
                className={cn(sheetLink, "text-left hover:bg-accent")}
                onClick={async () => {
                  await signOut();
                  window.location.reload();
                }}
              >
                <LogOut className="size-5 text-muted-foreground" />
                Sign out
              </button>
            ) : (
              <button
                type="button"
                className={cn(sheetLink, "text-left text-primary hover:bg-accent")}
                onClick={() => signInWithDiscord()}
              >
                <LogIn className="size-5" />
                Sign in with Discord
              </button>
            )}
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
