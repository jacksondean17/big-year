"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { Lock, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { signInWithDiscord } from "@/lib/sign-in";

type PromptFn = (action: string) => void;

const SignInPromptContext = createContext<PromptFn | null>(null);

/**
 * Returns a function that opens the "sign in to …" dialog. Pass the action the
 * user tried, phrased to follow "Sign in to", e.g. "vote on challenges".
 */
export function useSignInPrompt(): PromptFn {
  const ctx = useContext(SignInPromptContext);
  // Fallback for components rendered outside the provider: go straight to OAuth.
  return ctx ?? (() => void signInWithDiscord());
}

export function SignInPromptProvider({ children }: { children: React.ReactNode }) {
  const [action, setAction] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);

  const prompt = useCallback<PromptFn>((a) => setAction(a), []);

  return (
    <SignInPromptContext.Provider value={prompt}>
      {children}
      <Dialog open={action !== null} onOpenChange={(o) => !o && setAction(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <div className="mx-auto mb-2 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Lock className="size-5" />
            </div>
            <DialogTitle className="text-center">
              Sign in to {action}
            </DialogTitle>
            <DialogDescription className="text-center">
              You&apos;re browsing as a guest. Sign in with Discord to save
              challenges, vote, track your progress, and see the leaderboard.
            </DialogDescription>
          </DialogHeader>
          <Button
            size="lg"
            className="w-full"
            disabled={redirecting}
            onClick={() => {
              setRedirecting(true);
              signInWithDiscord();
            }}
          >
            <LogIn className="size-4" />
            {redirecting ? "Redirecting to Discord…" : "Sign in with Discord"}
          </Button>
        </DialogContent>
      </Dialog>
    </SignInPromptContext.Provider>
  );
}

/** Full-card notice for pages that require an account. */
export function SignInRequired({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [redirecting, setRedirecting] = useState(false);

  return (
    <Card>
      <CardContent className="flex flex-col items-center px-6 py-10 text-center">
        <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Lock className="size-5" />
        </div>
        <h2 className="mb-2 text-xl font-semibold">{title}</h2>
        <p className="mb-6 max-w-sm text-muted-foreground">{children}</p>
        <Button
          size="lg"
          disabled={redirecting}
          onClick={() => {
            setRedirecting(true);
            signInWithDiscord();
          }}
        >
          <LogIn className="size-4" />
          {redirecting ? "Redirecting to Discord…" : "Sign in with Discord"}
        </Button>
      </CardContent>
    </Card>
  );
}
