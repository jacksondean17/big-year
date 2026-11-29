import { createClient } from "@/lib/supabase/client";
import { RETURN_TO_COOKIE } from "@/lib/auth-constants";

/**
 * Start Discord OAuth. The return path is stashed in a short-lived cookie
 * rather than a `?next=` param on redirectTo, because Supabase matches
 * redirect URLs against an exact allowlist and extra query params can fail it.
 */
export function signInWithDiscord(returnTo?: string) {
  const path =
    returnTo ?? `${window.location.pathname}${window.location.search}`;
  document.cookie = `${RETURN_TO_COOKIE}=${encodeURIComponent(path)}; path=/; max-age=600; samesite=lax`;

  return createClient().auth.signInWithOAuth({
    provider: "discord",
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });
}
