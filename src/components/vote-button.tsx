"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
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

  const iconSize = size === "sm" ? "size-3" : "size-4";
  const buttonSize = size === "sm" ? "size-6" : "size-8";

  return (
    <div
      className="flex items-center gap-1.5"
      onClick={(e) => e.preventDefault()}
    >
      <div className="flex items-center gap-0.5 rounded-md border px-1 py-0.5">
        <Button
          variant={userVote === 1 ? "default" : "ghost"}
          size="icon"
          className={buttonSize}
          onClick={(e) => handleVote(1, e)}
          aria-label="Upvote"
          aria-pressed={userVote === 1}
          title={isLoggedIn ? undefined : "Sign in to vote"}
        >
          <ThumbsUp
            className={`${iconSize} ${userVote === 1 ? "fill-current" : ""}`}
          />
        </Button>
        <span className="min-w-[2ch] text-center text-sm font-medium tabular-nums">
          {upvotes}
        </span>
      </div>
      <div className="flex items-center gap-0.5 rounded-md border px-1 py-0.5">
        <Button
          variant={userVote === -1 ? "default" : "ghost"}
          size="icon"
          className={buttonSize}
          onClick={(e) => handleVote(-1, e)}
          aria-label="Downvote"
          aria-pressed={userVote === -1}
          title={isLoggedIn ? undefined : "Sign in to vote"}
        >
          <ThumbsDown
            className={`${iconSize} ${userVote === -1 ? "fill-current" : ""}`}
          />
        </Button>
        <span className="min-w-[2ch] text-center text-sm font-medium tabular-nums">
          {downvotes}
        </span>
      </div>
    </div>
  );
}
