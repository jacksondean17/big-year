import { createClient } from "@/lib/supabase/server";
import { getLeaderboardContext } from "@/lib/leaderboard";
import { LeaderboardView } from "@/components/leaderboard-view";
import { SignInRequired } from "@/components/sign-in-prompt";

export default async function LeaderboardPage() {
  const supabase = await createClient();
  // Use getSession() for the redirect guard — the middleware has already
  // validated the token via getUser(). Calling getUser() again here can
  // fail during token refresh because the middleware updates response
  // cookies that aren't visible to this server component's request cookies.
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="page-header">
          <h1>Leaderboard</h1>
        </div>
        <SignInRequired title="Sign in to see the leaderboard">
          The leaderboard shows where you rank against everyone else taking
          on the Big Year. Sign in with Discord to see your spot and league.
        </SignInRequired>
      </div>
    );
  }

  const context = await getLeaderboardContext(session.user.id);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="page-header">
        <h1>Leaderboard</h1>
      </div>
      <LeaderboardView context={context} />
    </div>
  );
}
