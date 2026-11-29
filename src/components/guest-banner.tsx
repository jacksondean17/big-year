"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, LogIn, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signInWithDiscord } from "@/lib/sign-in";

const DISMISS_KEY = "guest-banner-dismissed";

export function GuestBanner({ authError = false }: { authError?: boolean }) {
  // Start hidden so a dismissed banner never flashes in before storage is read.
  const [dismissed, setDismissed] = useState(true);
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  // A failed login always shows, even if the guest banner was dismissed.
  if (dismissed && !authError) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  };

  return (
    <div
      role={authError ? "alert" : "status"}
      className={
        authError
          ? "mb-6 flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 sm:flex-row sm:items-center"
          : "mb-6 flex flex-col gap-3 rounded-2xl border border-primary/25 bg-primary/5 px-4 py-3 sm:flex-row sm:items-center"
      }
    >
      <div className="flex flex-1 items-start gap-3">
        {authError ? (
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
        ) : (
          <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" />
        )}
        <p className="text-sm">
          {authError ? (
            <>
              <span className="font-semibold">Sign-in didn&apos;t finish.</span>{" "}
              Discord didn&apos;t hand us a session. Please try again.
            </>
          ) : (
            <>
              <span className="font-semibold">You&apos;re browsing as a guest.</span>{" "}
              Sign in with Discord to save challenges, vote, track your
              progress, and see the leaderboard.
            </>
          )}
        </p>
      </div>
      <div className="flex items-center gap-1 self-end sm:self-auto">
        <Button
          size="sm"
          disabled={redirecting}
          onClick={() => {
            setRedirecting(true);
            signInWithDiscord("/");
          }}
        >
          <LogIn className="size-4" />
          {redirecting ? "Redirecting…" : authError ? "Try again" : "Sign in"}
        </Button>
        {!authError && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={dismiss}
            aria-label="Dismiss"
            className="text-muted-foreground"
          >
            <X className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
