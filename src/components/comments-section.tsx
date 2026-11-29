"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ThumbsUp, ThumbsDown, Trash2, MessageSquare, Lock } from "lucide-react";
import { useSignInPrompt } from "@/components/sign-in-prompt";
import type { ChallengeComment, CommentVoteData, UserVoteType } from "@/lib/types";
import { getDisplayName } from "@/lib/types";
import Link from "next/link";

interface CommentsSectionProps {
  challengeId: number;
  initialComments: ChallengeComment[];
  initialUserVotes: CommentVoteData[];
  currentUserId: string | null;
  isLoggedIn: boolean;
}

interface CommentItemProps {
  comment: ChallengeComment;
  userVote: UserVoteType;
  currentUserId: string | null;
  isLoggedIn: boolean;
  onDelete: (commentId: string) => void;
}

function CommentItem({ comment, userVote: initialVote, currentUserId, isLoggedIn, onDelete }: CommentItemProps) {
  const [upvotes, setUpvotes] = useState(comment.upvotes);
  const [downvotes, setDownvotes] = useState(comment.downvotes);
  const [userVote, setUserVote] = useState<UserVoteType>(initialVote);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const supabase = createClient();

  const isOwner = currentUserId === comment.user_id;
  const promptSignIn = useSignInPrompt();

  const handleVote = async (voteType: 1 | -1) => {
    if (!isLoggedIn) {
      promptSignIn("vote on comments");
      return;
    }
    if (loading) return;
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    if (userVote === voteType) {
      await supabase.from("challenge_comment_votes").delete()
        .eq("user_id", user.id).eq("comment_id", comment.id);
      if (voteType === 1) setUpvotes((p) => p - 1);
      else setDownvotes((p) => p - 1);
      setUserVote(null);
    } else if (userVote === null) {
      await supabase.from("challenge_comment_votes").insert({
        user_id: user.id, comment_id: comment.id, vote_type: voteType,
      });
      if (voteType === 1) setUpvotes((p) => p + 1);
      else setDownvotes((p) => p + 1);
      setUserVote(voteType);
    } else {
      await supabase.from("challenge_comment_votes").upsert({
        user_id: user.id, comment_id: comment.id, vote_type: voteType,
      }, { onConflict: "user_id,comment_id" });
      if (voteType === 1) { setUpvotes((p) => p + 1); setDownvotes((p) => p - 1); }
      else { setUpvotes((p) => p - 1); setDownvotes((p) => p + 1); }
      setUserVote(voteType);
    }

    setLoading(false);
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    const { error } = await supabase.from("challenge_comments").delete().eq("id", comment.id);
    if (!error) onDelete(comment.id);
    else setDeleting(false);
  };

  const timeAgo = formatTimeAgo(comment.created_at);

  return (
    <div className="flex gap-3 py-4 border-b border-dashed first:pt-1 last:border-b-0 last:pb-1">
      <Link href={`/users/${comment.user_id}`} className="shrink-0">
        {comment.profiles.avatar_url ? (
          <img src={comment.profiles.avatar_url} alt="" className="size-9 rounded-full" />
        ) : (
          <div className="size-9 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
            {getDisplayName(comment.profiles).charAt(0).toUpperCase()}
          </div>
        )}
      </Link>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 text-sm">
          <Link href={`/users/${comment.user_id}`} className="font-medium hover:underline">
            {getDisplayName(comment.profiles)}
          </Link>
          <span className="text-muted-foreground">{timeAgo}</span>
        </div>
        <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed">{comment.comment_text}</p>
        <div className="flex items-center gap-2 mt-2">
          <div className="inline-flex items-center rounded-full border bg-card">
            <button
              type="button"
              onClick={() => handleVote(1)}
              disabled={loading}
              aria-label="Upvote comment"
              aria-pressed={userVote === 1}
              className={`inline-flex h-6 items-center gap-1 rounded-l-full px-2 text-xs font-medium nums transition-colors ${
                userVote === 1 ? "bg-primary/12 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <ThumbsUp className={`size-3 ${userVote === 1 ? "fill-current" : ""}`} />
              {upvotes}
            </button>
            <span className="h-3 w-px bg-border" aria-hidden="true" />
            <button
              type="button"
              onClick={() => handleVote(-1)}
              disabled={loading}
              aria-label="Downvote comment"
              aria-pressed={userVote === -1}
              className={`inline-flex h-6 items-center gap-1 rounded-r-full px-2 text-xs font-medium nums transition-colors ${
                userVote === -1 ? "bg-destructive/10 text-destructive" : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <ThumbsDown className={`size-3 ${userVote === -1 ? "fill-current" : ""}`} />
              {downvotes}
            </button>
          </div>
          {isOwner && (
            <Button
              variant="ghost"
              size="icon"
              className="size-6 text-muted-foreground hover:text-destructive"
              onClick={handleDelete}
              disabled={deleting}
              aria-label="Delete comment"
            >
              <Trash2 className="size-3" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function formatTimeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function CommentsSection({
  challengeId,
  initialComments,
  initialUserVotes,
  currentUserId,
  isLoggedIn,
}: CommentsSectionProps) {
  const [comments, setComments] = useState(initialComments);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const promptSignIn = useSignInPrompt();
  const supabase = createClient();

  const userVoteMap = new Map(
    initialUserVotes.map((v) => [v.comment_id, v.vote_type as UserVoteType])
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text || submitting) return;

    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSubmitting(false); return; }

    const { data, error } = await supabase
      .from("challenge_comments")
      .insert({ user_id: user.id, challenge_id: challengeId, comment_text: text })
      .select("*, profiles(id, display_name, avatar_url, guild_nickname)")
      .single();

    if (!error && data) {
      const newComment: ChallengeComment = {
        id: data.id,
        user_id: data.user_id,
        challenge_id: data.challenge_id,
        comment_text: data.comment_text,
        created_at: data.created_at,
        updated_at: data.updated_at,
        profiles: data.profiles as ChallengeComment["profiles"],
        upvotes: 0,
        downvotes: 0,
        score: 0,
      };
      setComments((prev) => [newComment, ...prev]);
      setCommentText("");
    }

    setSubmitting(false);
  };

  const handleDelete = (commentId: string) => {
    setComments((prev) => prev.filter((c) => c.id !== commentId));
  };

  // Sort by score descending, then by date descending
  const sortedComments = [...comments].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return (
    <section>
      <h2 className="mb-3 flex items-baseline gap-2 text-xl font-bold">
        <MessageSquare className="size-5 self-center text-muted-foreground" />
        Discussion
        <span className="font-mono text-sm font-normal text-muted-foreground">
          {comments.length}
        </span>
      </h2>
      <div className="panel p-4 sm:p-5">
        {isLoggedIn ? (
          <form onSubmit={handleSubmit} className="mb-4">
            <Textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Add a comment..."
              className="min-h-[80px] resize-y"
              maxLength={2000}
              aria-label="Add a comment"
            />
            <div className="flex justify-end mt-2">
              <Button type="submit" size="sm" disabled={!commentText.trim() || submitting}>
                {submitting ? "Posting..." : "Post Comment"}
              </Button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => promptSignIn("join the conversation")}
            className="mb-4 flex w-full items-center gap-2 rounded-xl border border-dashed px-4 py-3.5 text-left text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <Lock className="size-3.5 shrink-0" />
            Sign in to leave a comment.
          </button>
        )}
        {sortedComments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No comments yet. Be the first to comment!
          </p>
        ) : (
          <div>
            {sortedComments.map((comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                userVote={userVoteMap.get(comment.id) ?? null}
                currentUserId={currentUserId}
                isLoggedIn={isLoggedIn}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
