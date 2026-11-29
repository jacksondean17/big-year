"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export const GUIDE_URL =
  "https://docs.google.com/document/d/143Nhx7JKWc2l0QVy8OtCkHPzdZ82VM8NJQ61VgzJtJ4/edit?tab=t.0";

export const NAV_LINKS: { href: string; label: string; requiresAuth?: boolean }[] = [
  { href: "/schedule", label: "Schedule" },
  { href: "/users", label: "Users" },
  { href: "/leaderboard", label: "Leaderboard", requiresAuth: true },
  { href: "/point-judge", label: "Point Judge", requiresAuth: true },
];

function useIsActive() {
  const pathname = usePathname();
  return (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNavLinks({ isLoggedIn }: { isLoggedIn: boolean }) {
  const isActive = useIsActive();

  return (
    <>
      <a
        href={GUIDE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="nav-link"
      >
        Guide
        <ExternalLink className="size-3 opacity-60" aria-hidden="true" />
      </a>
      {NAV_LINKS.map(({ href, label, requiresAuth }) => {
        const locked = requiresAuth && !isLoggedIn;
        return (
          <Link
            key={href}
            href={href}
            className="nav-link"
            data-active={isActive(href) || undefined}
            title={locked ? `Sign in to use ${label}` : undefined}
          >
            {label}
            {locked && (
              <Lock className="size-3 opacity-60" aria-label="Sign in required" />
            )}
          </Link>
        );
      })}
    </>
  );
}

export function MobileNavLinks({
  isLoggedIn,
  onNavigate,
}: {
  isLoggedIn: boolean;
  onNavigate: () => void;
}) {
  const isActive = useIsActive();
  const base =
    "flex items-center gap-2 rounded-lg px-3 py-2 text-base font-medium transition-colors";

  return (
    <>
      <Link
        href="/"
        onClick={onNavigate}
        className={cn(
          base,
          isActive("/")
            ? "bg-primary/10 text-foreground"
            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        )}
      >
        Challenges
      </Link>
      <a
        href={GUIDE_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onNavigate}
        className={cn(base, "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}
      >
        Guide
        <ExternalLink className="size-3.5 opacity-60" aria-hidden="true" />
      </a>
      {NAV_LINKS.map(({ href, label, requiresAuth }) => {
        const locked = requiresAuth && !isLoggedIn;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn(
              base,
              isActive(href)
                ? "bg-primary/10 text-foreground"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
            )}
          >
            {label}
            {locked && (
              <span className="ml-auto inline-flex items-center gap-1 text-xs font-normal text-muted-foreground">
                <Lock className="size-3" aria-hidden="true" />
                Sign in required
              </span>
            )}
          </Link>
        );
      })}
    </>
  );
}
