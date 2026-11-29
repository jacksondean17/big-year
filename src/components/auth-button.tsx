"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { LogIn, LogOut } from "lucide-react";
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
    return <div className="h-8 w-24 rounded-full bg-muted/60 animate-pulse" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <div className="relative">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleSignIn}>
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

  return (
    <div className="flex items-center gap-2">
      <Link href={profileUrl} className="nav-link">
        My Profile
      </Link>
      {avatarUrl && (
        <Link href={profileUrl} className="rounded-full">
          <img
            src={avatarUrl}
            alt={name ?? "User"}
            className="size-7 rounded-full border border-border hover:ring-2 hover:ring-primary/50 transition-shadow"
          />
        </Link>
      )}
      <Button variant="ghost" size="sm" onClick={handleSignOut}>
        <LogOut className="size-4" />
        Sign out
      </Button>
    </div>
  );
}
