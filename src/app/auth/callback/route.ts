import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { syncDiscordNickname } from "@/app/actions/discord";
import { RETURN_TO_COOKIE } from "@/lib/auth-constants";

function safePath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  return raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\")
    ? raw
    : null;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const cookieNext = request.cookies.get(RETURN_TO_COOKIE)?.value;
  const next =
    safePath(searchParams.get("next")) ??
    safePath(cookieNext ? decodeURIComponent(cookieNext) : null) ??
    "/";

  let response: NextResponse;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Sync Discord nickname after successful login
      // Must await to ensure it completes before serverless function terminates
      try {
        const result = await syncDiscordNickname();
        console.log("[auth/callback] Discord sync result:", result);
      } catch (e) {
        console.error("[auth/callback] Discord sync failed:", e);
      }

      response = NextResponse.redirect(`${origin}${next}`);
      response.cookies.delete(RETURN_TO_COOKIE);
      return response;
    }
  }

  response = NextResponse.redirect(`${origin}/?auth_error=true`);
  response.cookies.delete(RETURN_TO_COOKIE);
  return response;
}
