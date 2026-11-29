import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getUserById, getUserChallengesByUserId } from "@/lib/users";
import { getSubmitterDisplayNames } from "@/lib/challenges";
import { getDisplayName } from "@/lib/types";
import { getVoteCounts, getUserVotes } from "@/lib/votes";
import { getSaveCounts } from "@/lib/savers";
import { getUserChallengeIds } from "@/lib/my-list";
import { getUserNoteChallengeIds } from "@/lib/notes";
import { getCompletionsForUser } from "@/lib/completions";
import type { Challenge } from "@/lib/types";
import { getUserLeagueInfo } from "@/lib/leaderboard";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChallengeCard } from "@/components/challenge-card";
import { LeagueBadge } from "@/components/league-badge";
import { ProfileTabs, type ProfileTab } from "@/components/profile-tabs";
import { ArrowLeft } from "lucide-react";

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userProfile = await getUserById(id);

  if (!userProfile) {
    notFound();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isOwnProfile = user?.id === id;
  const isLoggedIn = !!user;

  const [savedChallenges, voteCounts, userVotes, saveCounts, myListIds, noteIds, allCompletions, leagueInfo] =
    await Promise.all([
      getUserChallengesByUserId(id),
      getVoteCounts(),
      getUserVotes(),
      getSaveCounts(),
      getUserChallengeIds(),
      getUserNoteChallengeIds(),
      getCompletionsForUser(id, {
        completedOnly: !isOwnProfile,
        limit: isOwnProfile ? 1000 : 3,
      }),
      getUserLeagueInfo(id),
    ]);

  const completed = allCompletions.filter((c) => c.status === "completed");
  const inProgress = allCompletions.filter((c) => c.status === "in_progress");
  const planned = allCompletions.filter((c) => c.status === "planned");

  const voteDataMap = Object.fromEntries(voteCounts);
  const userVoteMap = Object.fromEntries(userVotes);
  const saveCountMap = Object.fromEntries(saveCounts);

  const submitterUsernames = [
    ...new Set([
      ...savedChallenges
        .map(({ challenges: c }) => c.submitted_by)
        .filter((s): s is string => !!s),
      ...allCompletions
        .map(({ challenge: c }) => c.submitted_by)
        .filter((s): s is string => !!s),
    ]),
  ];
  const submitterNames = await getSubmitterDisplayNames(submitterUsernames);

  const renderGrid = (list: Challenge[], empty: string) =>
    list.length > 0 ? (
      <div className="challenge-grid grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((challenge) => (
          <ChallengeCard
            key={challenge.id}
            challenge={challenge}
            isSaved={myListIds.has(challenge.id)}
            upvotes={voteDataMap[challenge.id]?.upvotes ?? 0}
            downvotes={voteDataMap[challenge.id]?.downvotes ?? 0}
            userVote={(userVoteMap[challenge.id] as 1 | -1) ?? null}
            hasNote={noteIds.has(challenge.id)}
            saveCount={saveCountMap[challenge.id] ?? 0}
            submitterDisplayName={challenge.submitted_by ? submitterNames[challenge.submitted_by] : undefined}
            isLoggedIn={isLoggedIn}
          />
        ))}
      </div>
    ) : (
      <div className="panel px-6 py-14 text-center text-muted-foreground">{empty}</div>
    );

  const saved = savedChallenges.map(({ challenges: c }) => c);
  const tabs: ProfileTab[] = isOwnProfile
    ? [
        {
          id: "saved",
          label: "Saved",
          count: saved.length,
          content: renderGrid(saved, "You haven't saved any challenges yet."),
        },
        ...(inProgress.length > 0
          ? [{
              id: "in-progress",
              label: "In progress",
              count: inProgress.length,
              content: renderGrid(inProgress.map((c) => c.challenge), ""),
            }]
          : []),
        ...(planned.length > 0
          ? [{
              id: "planned",
              label: "Planned",
              count: planned.length,
              content: renderGrid(planned.map((c) => c.challenge), ""),
            }]
          : []),
        {
          id: "completed",
          label: "Completed",
          count: completed.length,
          content: renderGrid(
            completed.map((c) => c.challenge),
            "You haven't completed any challenges yet."
          ),
        },
      ]
    : [
        {
          id: "saved",
          label: "Saved",
          count: saved.length,
          content: renderGrid(saved, "This user hasn't saved any challenges yet."),
        },
        {
          id: "completed",
          label: "Recent completions",
          content: renderGrid(
            completed.map((c) => c.challenge),
            "This user hasn't completed any challenges yet."
          ),
        },
      ];

  const name = getDisplayName(userProfile);
  const stats: { label: string; value: string | number }[] = isOwnProfile
    ? [
        { label: "Points", value: leagueInfo?.total_points ?? 0 },
        { label: "Rank", value: leagueInfo ? `#${leagueInfo.rank}` : "—" },
        { label: "Completed", value: completed.length },
        { label: "In progress", value: inProgress.length },
        { label: "Saved", value: saved.length },
      ]
    : [
        { label: "Completed", value: leagueInfo?.completed_count ?? completed.length },
        { label: "Saved", value: saved.length },
      ];

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/users"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        All users
      </Link>

      <section className="panel-deco mb-8 px-6 py-6 sm:px-8 sm:py-8">
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-5">
            <Avatar className="size-20 border-4 border-card shadow-[var(--shadow-md)] sm:size-24">
              {userProfile.avatar_url && (
                <AvatarImage src={userProfile.avatar_url} alt={name} />
              )}
              <AvatarFallback className="text-3xl">
                {name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {isOwnProfile && <span className="eyebrow">This is you</span>}
                {leagueInfo && <LeagueBadge league={leagueInfo.league} />}
              </div>
              <h1 className="mt-1 text-3xl font-bold leading-tight [overflow-wrap:anywhere] sm:text-4xl">
                {name}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-4">
            {stats.map((s) => (
              <div key={s.label} className="stat">
                <span className="stat-value">{s.value}</span>
                <span className="stat-label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ProfileTabs tabs={tabs} />
    </div>
  );
}
