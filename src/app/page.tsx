import { getChallenges, getSubmitterDisplayNames } from "@/lib/challenges";
import { getUserChallengeIds } from "@/lib/my-list";
import { getVoteCounts, getUserVotes } from "@/lib/votes";
import { getUserNoteChallengeIds } from "@/lib/notes";
import { getSaveCounts } from "@/lib/savers";
import { getCompletionCounts, getUserCompletedChallengeIds } from "@/lib/completions";
import { ChallengeList } from "@/components/challenge-list";
import { createClient } from "@/lib/supabase/server";
import { GuestBanner } from "@/components/guest-banner";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ auth_error?: string }>;
}) {
  const { auth_error } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isLoggedIn = !!user;

  const [challenges, savedIds, voteCounts, userVotes, noteIds, saveCounts, completionCounts, userCompletedIds] =
    await Promise.all([
      getChallenges(),
      getUserChallengeIds(),
      getVoteCounts(),
      getUserVotes(),
      getUserNoteChallengeIds(),
      getSaveCounts(),
      getCompletionCounts(),
      getUserCompletedChallengeIds(),
    ]);

  const submitterUsernames = [
    ...new Set(
      challenges.map((c) => c.submitted_by).filter((s): s is string => !!s)
    ),
  ];
  const submitterNames = await getSubmitterDisplayNames(submitterUsernames);

  const voteDataMap = Object.fromEntries(voteCounts);
  const userVoteMap = Object.fromEntries(userVotes);

  return (
    <div>
      {!isLoggedIn && <GuestBanner authError={!!auth_error} />}
      <div className="page-header">
        <h1>Challenges</h1>
        <p>
          {challenges.length} challenges to push your boundaries this year.
        </p>
      </div>
      <ChallengeList
        challenges={challenges}
        savedChallengeIds={[...savedIds]}
        voteData={voteDataMap}
        userVotes={userVoteMap}
        userNoteIds={[...noteIds]}
        saveCounts={Object.fromEntries(saveCounts)}
        completionCounts={Object.fromEntries(completionCounts)}
        userCompletedIds={[...userCompletedIds]}
        saversMap={{}}
        submitterNames={submitterNames}
        isLoggedIn={isLoggedIn}
      />
    </div>
  );
}
