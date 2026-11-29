"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { ChevronDown, LogIn, LogOut, UserRound } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import type { User } from "@supabase/supabase-js";
import { syncDiscordNickname } from "@/app/actions/discord";
import { signOut } from "@/app/actions/auth";
import { signInWithDiscord } from "@/lib/sign-in";

// Dev-only test users for quick login
const DEV_USERS = [
  { email: "alice@example.com", name: "Alice" },
  { email: "bob@example.com", name: "Bob" },
  { email: "charlie@example.com", name: "Charlie" },
];

export function AuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDevLogin, setShowDevLogin] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const supabase = createClient();
  const router = useRouter();

  // Check if running locally
  const isDev =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  // Track if we've already synced to avoid duplicate calls
  const hasSyncedRef = useRef(false);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);

      // Mark as synced on initial load so we don't trigger on token refresh.
      // SIGNED_IN fires on both fresh login AND token refresh — we only want
      // to sync on a fresh login (when coming back from the OAuth callback).
      if (event === "INITIAL_SESSION") {
        hasSyncedRef.current = !!session?.user;
      } else if (event === "SIGNED_IN" && session?.user && !hasSyncedRef.current) {
        hasSyncedRef.current = true;
        console.log("[AuthButton] User signed in, syncing Discord nickname...");
        syncDiscordNickname()
          .then((result) => {
            console.log("[AuthButton] Discord sync result:", result);
            if (result.success && result.nickname) {
              router.refresh();
            }
          })
          .catch((err) => {
            console.error("[AuthButton] Discord sync error:", err);
          });
      } else if (event === "SIGNED_OUT") {
        hasSyncedRef.current = false;
      }
    });
    return () => subscription.unsubscribe();
  }, [supabase]);

  const handleSignIn = () => {
    // Coming back from a failed login, don't return to the error URL.
    const params = new URLSearchParams(window.location.search);
    signInWithDiscord(params.has("auth_error") ? "/" : undefined);
  };

  const [devLoading, setDevLoading] = useState(false);

  const handleDevSignIn = async (email: string) => {
    console.log("handleDevSignIn called with:", email);
    setLoginError(null);
    setDevLoading(true);
    try {
      console.log("Calling signInWithPassword...");
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: "password123",
      });
      console.log("signInWithPassword result:", { data, error });
      if (error) {
        setLoginError(error.message);
      } else {
        setShowDevLogin(false);
        window.location.reload();
      }
    } catch (e) {
      console.error("signInWithPassword exception:", e);
      setLoginError(String(e));
    } finally {
      setDevLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    window.location.reload();
  };

  // Reserve roughly the button's footprint so the header doesn't jump on load.
  if (loading) {
    return <div className="size-9 rounded-full bg-muted animate-pulse" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <div className="relative">
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={handleSignIn}>
            <LogIn className="size-4" />
            Sign in
          </Button>
          {isDev && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDevLogin(!showDevLogin)}
              className="text-xs text-muted-foreground"
            >
              Dev
            </Button>
          )}
        </div>
        {showDevLogin && (
          <div
            className="fixed top-16 right-4 z-[9999] bg-popover border rounded-md shadow-lg p-3 min-w-48"
            style={{ pointerEvents: 'auto' }}
          >
            <p className="text-xs text-muted-foreground mb-2">
              Quick dev login:
            </p>
            <div className="flex flex-col gap-1">
              {DEV_USERS.map((u) => (
                <button
                  key={u.email}
                  type="button"
                  className="text-left px-2 py-1 text-sm hover:bg-accent rounded disabled:opacity-50"
                  onClick={() => {
                    console.log("Button clicked for:", u.email);
                    handleDevSignIn(u.email);
                  }}
                  disabled={devLoading}
                >
                  {u.name}
                </button>
              ))}
            </div>
            {devLoading && (
              <p className="text-xs text-muted-foreground mt-2">Signing in...</p>
            )}
            {loginError && (
              <p className="text-xs text-destructive mt-2">{loginError}</p>
            )}
          </div>
        )}
      </div>
    );
  }

  const avatarUrl = user.user_metadata?.avatar_url;
  const name = user.user_metadata?.full_name || user.email;
  const profileUrl = `/users/${user.id}`;

  const item =
    "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent";

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="group flex items-center gap-1 rounded-full p-0.5 pr-1.5 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
          aria-label="Account menu"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              className="size-8 rounded-full border border-border"
            />
          ) : (
            <span className="flex size-8 items-center justify-center rounded-full bg-muted text-sm font-semibold">
              {String(name ?? "?").charAt(0).toUpperCase()}
            </span>
          )}
          <ChevronDown className="size-3.5 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-52 rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-[var(--shadow-lg)] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <DropdownMenu.Label className="px-2.5 pt-1.5 pb-2">
            <span className="eyebrow block">Signed in as</span>
            <span className="block truncate font-medium">{name}</span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item asChild className={item}>
            <Link href={profileUrl}>
              <UserRound className="size-4 text-muted-foreground" />
              My profile
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item className={item} onSelect={handleSignOut}>
            <LogOut className="size-4 text-muted-foreground" />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
