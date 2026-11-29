import { createClient } from "@/lib/supabase/server";
import { getChallenges } from "@/lib/challenges";
import {
  getUserComparisonPairs,
  getUserSkippedPairs,
  getAllComparisonPairs,
} from "@/lib/comparisons";
import { getAppSetting } from "@/lib/settings";
import { computeBradleyTerry } from "@/lib/bradley-terry";
import { RankingComparison } from "@/components/ranking-comparison";
import { SignInRequired } from "@/components/sign-in-prompt";

export default async function RankingPage() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-3xl">
        <div className="page-header">
          <h1>Rank Challenges</h1>
        </div>
        <SignInRequired title="Sign in to judge points">
          Point Judge lets you compare challenges head-to-head to decide how
          many points each one is worth. Sign in with Discord so your picks
          count.
        </SignInRequired>
      </div>
    );
  }

  const [challenges, judgedPairs, skippedPairs, allComparisons, tempSetting] =
    await Promise.all([
      getChallenges(),
      getUserComparisonPairs(session.user.id),
      getUserSkippedPairs(session.user.id),
      getAllComparisonPairs(),
      getAppSetting("ranking_temperature"),
    ]);

  // Compute BT scores from all comparisons
  const btResult = computeBradleyTerry(allComparisons);
  const btScores: Record<number, number> = {};
  for (const [id, score] of btResult.scores) {
    btScores[id] = score;
  }

  // Per-challenge comparison counts — used for the exploration bonus so
  // under-sampled items get prioritized by the matcher.
  const comparisonCounts: Record<number, number> = {};
  for (const c of allComparisons) {
    comparisonCounts[c.winner_id] = (comparisonCounts[c.winner_id] ?? 0) + 1;
    comparisonCounts[c.loser_id] = (comparisonCounts[c.loser_id] ?? 0) + 1;
  }

  const temperature = tempSetting ? parseFloat(tempSetting) : 1.5;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="page-header">
        <h1>Rank Challenges</h1>
        <p>Which challenge should be worth more points? Use arrow keys or click to pick one.</p>
      </div>
      <RankingComparison
        challenges={challenges}
        judgedPairs={judgedPairs}
        skippedPairs={skippedPairs}
        btScores={btScores}
        comparisonCounts={comparisonCounts}
        temperature={temperature}
      />
    </div>
  );
}
