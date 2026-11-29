import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getChallengeById, getSubmitterProfile } from "@/lib/challenges";
import { getUserChallengeIds } from "@/lib/my-list";
import {
  getVoteCountForChallenge,
  getUserVoteForChallenge,
} from "@/lib/votes";
import { getUserNoteForChallenge } from "@/lib/notes";
import {
  getAllChallengeSavers,
  getSaveCountForChallenge,
} from "@/lib/savers";
import {
  getUserCompletionForChallenge,
  getCompletionCountForChallenge,
  getAllCompletionsForChallenge,
} from "@/lib/completions";
import { getCompletionMedia } from "@/lib/media";
import { getCommentsForChallenge, getUserCommentVotes } from "@/lib/comments";
import { effectivePoints, getDisplayName } from "@/lib/types";
import { PointsMedallion } from "@/components/points-medallion";
import { pointTier } from "@/lib/tiers";
import { MyListButton } from "@/components/my-list-button";
import { VoteButton } from "@/components/vote-button";
import { ChallengeNote } from "@/components/challenge-note";
import { SaversList } from "@/components/savers-list";
import { CompletionButton } from "@/components/completion-button";
import { CompletersList } from "@/components/completers-list";
import { CommentsSection } from "@/components/comments-section";
import { ArrowLeft, Check, Clock, Flag, UserPen } from "lucide-react";
import { cn } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const challenge = await getChallengeById(Number(id));

  if (!challenge) {
    return { title: "Challenge not found" };
  }

  const title = `${challenge.title} — The Big Year`;
  const description = challenge.description;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function ChallengePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const challenge = await getChallengeById(Number(id));

  if (!challenge) {
    notFound();
  }

  const points = effectivePoints(challenge);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isLoggedIn = !!user;

  const [savedIds, voteData, userVote, userNote, savers, saveCount, submitterProfile, userCompletion, completionCount, completers, comments] =
    await Promise.all([
      getUserChallengeIds(),
      getVoteCountForChallenge(challenge.id),
      getUserVoteForChallenge(challenge.id),
      getUserNoteForChallenge(challenge.id),
      getAllChallengeSavers(challenge.id),
      getSaveCountForChallenge(challenge.id),
      challenge.submitted_by
        ? getSubmitterProfile(challenge.submitted_by)
        : Promise.resolve(null),
      getUserCompletionForChallenge(challenge.id),
      getCompletionCountForChallenge(challenge.id),
      getAllCompletionsForChallenge(challenge.id),
      getCommentsForChallenge(challenge.id),
    ]);
  const isSaved = savedIds.has(challenge.id);
  const isCompletedByUser = userCompletion?.status === "completed";
  const [completionMedia, userCommentVotes] = await Promise.all([
    userCompletion ? getCompletionMedia(userCompletion.id) : Promise.resolve([]),
    getUserCommentVotes(comments.map((c) => c.id)),
  ]);

  const tier = pointTier(points);

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        All challenges
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-12">
        {/* Title block */}
        <header className="min-w-0 lg:col-start-1" style={{ animation: "fade-up 0.4s ease both" }}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="eyebrow">{challenge.category.join(" · ")}</span>
            <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="size-3.5" />
              {challenge.estimated_time}
            </span>
            {isCompletedByUser && (
              <span className="done-stamp static rounded-full py-0.5">
                <Check className="size-3" strokeWidth={3} />
                You did this
              </span>
            )}
          </div>
          <h1 className="mt-3 text-[2.2rem] font-bold leading-[1.05] [overflow-wrap:anywhere] sm:text-5xl">
            {challenge.title}
          </h1>
          {challenge.submitted_by && (
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              {submitterProfile?.avatar_url ? (
                <img src={submitterProfile.avatar_url} alt="" className="size-6 rounded-full" />
              ) : (
                <UserPen className="size-4" />
              )}
              <span>
                Submitted by{" "}
                <span className="font-medium text-foreground">
                  {submitterProfile ? getDisplayName(submitterProfile) : challenge.submitted_by}
                </span>
              </span>
            </div>
          )}
        </header>

        {/* Action panel: after the title on mobile, sticky sidebar on desktop */}
        <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="space-y-4 lg:sticky lg:top-[calc(var(--header-h)+24px)]">
            <div
              className={cn(
                "panel-deco p-5",
                isCompletedByUser && "ring-2 ring-gold/60"
              )}
            >
              <div className="relative flex items-center gap-4">
                <PointsMedallion points={points} size="lg" />
                <div className="min-w-0">
                  <p className="eyebrow">{tier.label} tier</p>
                  <p className="font-display text-2xl font-bold leading-tight">
                    {points != null ? `${points} points` : "Unscored"}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground nums">
                    {completionCount} completed · {saveCount} saved
                  </p>
                </div>
              </div>
              <div className="relative mt-5 grid gap-2">
                <CompletionButton
                  challengeId={challenge.id}
                  initialCompletion={userCompletion}
                  initialMedia={completionMedia}
                  isLoggedIn={isLoggedIn}
                  size="lg"
                  className="w-full"
                />
                <MyListButton
                  challengeId={challenge.id}
                  initialSaved={isSaved}
                  isLoggedIn={isLoggedIn}
                  size="default"
                  className="w-full"
                />
              </div>
              <div className="relative mt-4 flex items-center justify-between gap-3 border-t border-dashed pt-4">
                <span className="text-sm text-muted-foreground">Good challenge?</span>
                <VoteButton
                  challengeId={challenge.id}
                  initialUpvotes={voteData.upvotes}
                  initialDownvotes={voteData.downvotes}
                  initialUserVote={userVote}
                  size="default"
                  isLoggedIn={isLoggedIn}
                />
              </div>
            </div>
            <div className="hidden lg:block">
              <SaversList savers={savers} count={saveCount} />
            </div>
          </div>
        </aside>

        {/* Body */}
        <div className="min-w-0 space-y-8 lg:col-start-1">
          <section>
            <h2 className="eyebrow mb-2">The challenge</h2>
            <p className="whitespace-pre-line text-lg leading-relaxed [overflow-wrap:anywhere]">
              {challenge.description}
            </p>
          </section>

          <section className="rounded-2xl border border-gold/30 bg-gold-soft/45 p-5">
            <h2 className="eyebrow mb-2 flex items-center gap-1.5 text-gold-foreground">
              <Flag className="size-3.5" />
              How it counts
            </h2>
            <p className="whitespace-pre-line [overflow-wrap:anywhere]">
              {challenge.completion_criteria}
            </p>
          </section>

          <ChallengeNote challengeId={challenge.id} initialNote={userNote} />

          <CompletersList completers={completers} completionCount={completionCount} />

          <div className="lg:hidden">
            <SaversList savers={savers} count={saveCount} />
          </div>

          <CommentsSection
            challengeId={challenge.id}
            initialComments={comments}
            initialUserVotes={userCommentVotes}
            currentUserId={user?.id ?? null}
            isLoggedIn={isLoggedIn}
          />
        </div>
      </div>
    </div>
  );
}
