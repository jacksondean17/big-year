import { getChallenges, getSubmitterDisplayNames } from "@/lib/challenges";
import { getUserChallengeIds } from "@/lib/my-list";
import { getVoteCounts, getUserVotes } from "@/lib/votes";
import { getUserNoteChallengeIds } from "@/lib/notes";
import { getSaveCounts } from "@/lib/savers";
import {
  getCompletionCounts,
  getCompletionsForUser,
  getUserCompletedChallengeIds,
} from "@/lib/completions";
import { getAllRankedUsers } from "@/lib/leaderboard";
import { getUserById } from "@/lib/users";
import { getDisplayName } from "@/lib/types";
import { ChallengeList } from "@/components/challenge-list";
import { GuestHero, MemberHero } from "@/components/home-hero";
import { createClient } from "@/lib/supabase/server";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ auth_error?: string }>;
}) {
  const { auth_error } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isLoggedIn = !!user;

  const [
    challenges,
    savedIds,
    voteCounts,
    userVotes,
    noteIds,
    saveCounts,
    completionCounts,
    userCompletedIds,
    rankedUsers,
    profile,
    myCompletions,
  ] = await Promise.all([
    getChallenges(),
    getUserChallengeIds(),
    getVoteCounts(),
    getUserVotes(),
    getUserNoteChallengeIds(),
    getSaveCounts(),
    getCompletionCounts(),
    getUserCompletedChallengeIds(),
    user ? getAllRankedUsers() : Promise.resolve([]),
    user ? getUserById(user.id) : Promise.resolve(null),
    user
      ? getCompletionsForUser(user.id, { completedOnly: false, limit: 1000 })
      : Promise.resolve([]),
  ]);

  const submitterUsernames = [
    ...new Set(
      challenges.map((c) => c.submitted_by).filter((s): s is string => !!s)
    ),
  ];
  const submitterNames = await getSubmitterDisplayNames(submitterUsernames);

  const voteDataMap = Object.fromEntries(voteCounts);
  const userVoteMap = Object.fromEntries(userVotes);
  const me = user ? rankedUsers.find((u) => u.user_id === user.id) : undefined;

  return (
    <div>
      {user ? (
        <MemberHero
          name={profile ? getDisplayName(profile) : user.user_metadata?.full_name ?? "friend"}
          avatarUrl={profile?.avatar_url ?? user.user_metadata?.avatar_url ?? null}
          userId={user.id}
          totalPoints={me?.total_points ?? 0}
          rank={me?.rank ?? null}
          totalRanked={rankedUsers.length}
          league={me?.league ?? null}
          completed={userCompletedIds.size}
          inProgress={myCompletions.filter((c) => c.status === "in_progress").length}
          saved={savedIds.size}
        />
      ) : (
        <GuestHero challengeCount={challenges.length} authError={!!auth_error} />
      )}

      <div className="mb-1 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-bold sm:text-3xl">All challenges</h2>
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
