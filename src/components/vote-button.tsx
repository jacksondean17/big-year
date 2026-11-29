"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { ThumbsUp, ThumbsDown } from "lucide-react";
import { useSignInPrompt } from "@/components/sign-in-prompt";
import type { UserVoteType } from "@/lib/types";

interface VoteButtonProps {
  challengeId: number;
  initialUpvotes: number;
  initialDownvotes: number;
  initialUserVote: UserVoteType;
  size?: "sm" | "default";
  isLoggedIn?: boolean;
}

export function VoteButton({
  challengeId,
  initialUpvotes,
  initialDownvotes,
  initialUserVote,
  size = "sm",
  isLoggedIn = false,
}: VoteButtonProps) {
  const [upvotes, setUpvotes] = useState(initialUpvotes);
  const [downvotes, setDownvotes] = useState(initialDownvotes);
  const [userVote, setUserVote] = useState<UserVoteType>(initialUserVote);
  const [loading, setLoading] = useState(false);
  const promptSignIn = useSignInPrompt();
  const supabase = createClient();

  const handleVote = async (voteType: 1 | -1, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggedIn) {
      promptSignIn("vote on challenges");
      return;
    }
    if (loading) return;

    const prev = { upvotes, downvotes, userVote };
    const next: UserVoteType = userVote === voteType ? null : voteType;

    // Optimistic update: back out the old vote, apply the new one.
    let up = upvotes;
    let down = downvotes;
    if (userVote === 1) up--;
    if (userVote === -1) down--;
    if (next === 1) up++;
    if (next === -1) down++;
    setUpvotes(up);
    setDownvotes(down);
    setUserVote(next);

    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let failed = !user;
    if (user) {
      const { error } =
        next === null
          ? await supabase
              .from("challenge_votes")
              .delete()
              .eq("user_id", user.id)
              .eq("challenge_id", challengeId)
          : await supabase.from("challenge_votes").upsert(
              { user_id: user.id, challenge_id: challengeId, vote_type: next },
              { onConflict: "user_id,challenge_id" }
            );
      failed = !!error;
      if (error) console.error("Vote failed:", error);
    }

    if (failed) {
      setUpvotes(prev.upvotes);
      setDownvotes(prev.downvotes);
      setUserVote(prev.userVote);
    }
    setLoading(false);
  };

  const iconSize = size === "sm" ? "size-3.5" : "size-4";
  const half = size === "sm" ? "h-7 px-2 text-xs" : "h-9 px-3 text-sm";
  const title = isLoggedIn ? undefined : "Sign in to vote";

  return (
    <div
      className="inline-flex items-center rounded-full border bg-card shadow-xs"
      onClick={(e) => e.preventDefault()}
    >
      <button
        type="button"
        onClick={(e) => handleVote(1, e)}
        aria-label="Upvote"
        aria-pressed={userVote === 1}
        title={title}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-l-full font-medium nums transition-colors focus-visible:outline-2 focus-visible:outline-ring",
          half,
          userVote === 1
            ? "bg-primary/12 text-primary"
            : "text-muted-foreground hover:bg-accent hover:text-foreground"
        )}
      >
        <ThumbsUp className={cn(iconSize, userVote === 1 && "fill-current")} />
        {upvotes}
      </button>
      <span className="h-4 w-px bg-border" aria-hidden="true" />
      <button
        type="button"
        onClick={(e) => handleVote(-1, e)}
        aria-label="Downvote"
        aria-pressed={userVote === -1}
        title={title}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-r-full font-medium nums transition-colors focus-visible:outline-2 focus-visible:outline-ring",
          half,
          userVote === -1
            ? "bg-destructive/10 text-destructive"
            : "text-muted-foreground hover:bg-accent hover:text-foreground"
        )}
      >
        <ThumbsDown className={cn(iconSize, userVote === -1 && "fill-current")} />
        {downvotes}
      </button>
    </div>
  );
}
