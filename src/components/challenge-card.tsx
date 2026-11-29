import Link from "next/link";
import { Challenge, effectivePoints } from "@/lib/types";
import type { UserVoteType, ChallengeSaver } from "@/lib/types";
import { MyListButton } from "@/components/my-list-button";
import { VoteButton } from "@/components/vote-button";
import { SaversCount } from "@/components/savers-count";
import { CompletersCount } from "@/components/completers-count";
import { PointsMedallion } from "@/components/points-medallion";
import { Check, Clock, StickyNote } from "lucide-react";
import { SubmittedByIcon } from "@/components/submitted-by";

export function ChallengeCard({
  challenge,
  isSaved,
  upvotes = 0,
  downvotes = 0,
  userVote = null,
  hasNote = false,
  saveCount = 0,
  completionCount = 0,
  savers = [],
  submitterDisplayName,
  isCompletedByUser = false,
  isLoggedIn = false,
}: {
  challenge: Challenge;
  isSaved?: boolean;
  upvotes?: number;
  downvotes?: number;
  userVote?: UserVoteType;
  hasNote?: boolean;
  saveCount?: number;
  completionCount?: number;
  savers?: ChallengeSaver[];
  submitterDisplayName?: string;
  isCompletedByUser?: boolean;
  isLoggedIn?: boolean;
}) {
  const points = effectivePoints(challenge);

  return (
    <Link
      href={`/challenges/${challenge.id}`}
      className="challenge-card group"
      data-done={isCompletedByUser || undefined}
    >
      {isCompletedByUser && (
        <span className="done-stamp">
          <Check className="size-3" strokeWidth={3} />
          Done
        </span>
      )}

      <div className="flex items-start gap-3.5">
        <PointsMedallion points={points} />
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="eyebrow truncate">{challenge.category.join(" · ")}</p>
          <h3 className="mt-1 line-clamp-2 text-[1.08rem] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
            {challenge.title}
          </h3>
        </div>
        <MyListButton
          challengeId={challenge.id}
          initialSaved={isSaved}
          isLoggedIn={isLoggedIn}
          iconOnly
        />
      </div>

      <p className="mt-3 mb-4 line-clamp-3 text-[0.92rem] leading-relaxed text-muted-foreground">
        {challenge.description}
      </p>

      <div className="challenge-card-footer">
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3.5" />
          {challenge.estimated_time}
        </span>
        {hasNote && (
          <StickyNote
            className="size-3.5 text-gold"
            aria-label="Has private note"
          />
        )}
        {challenge.submitted_by && (
          <SubmittedByIcon
            username={challenge.submitted_by}
            displayName={submitterDisplayName}
            size="sm"
          />
        )}
        <span className="ml-auto flex items-center gap-2.5">
          <SaversCount count={saveCount} challengeId={challenge.id} savers={savers} size="sm" />
          <CompletersCount count={completionCount} challengeId={challenge.id} size="sm" />
          <VoteButton
            challengeId={challenge.id}
            initialUpvotes={upvotes}
            initialDownvotes={downvotes}
            initialUserVote={userVote}
            size="sm"
            isLoggedIn={isLoggedIn}
          />
        </span>
      </div>
    </Link>
  );
}
