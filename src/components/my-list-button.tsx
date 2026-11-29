"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSignInPrompt } from "@/components/sign-in-prompt";

interface MyListButtonProps {
  challengeId: number;
  initialSaved?: boolean;
  size?: "sm" | "default";
  isLoggedIn?: boolean;
  /** Compact round bookmark, for dense layouts like cards. */
  iconOnly?: boolean;
  className?: string;
}

export function MyListButton({
  challengeId,
  initialSaved = false,
  size = "sm",
  isLoggedIn = false,
  iconOnly = false,
  className,
}: MyListButtonProps) {
  const [saved, setSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);
  const promptSignIn = useSignInPrompt();
  const supabase = createClient();

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggedIn) {
      promptSignIn("save challenges to your list");
      return;
    }
    if (loading) return;

    const wasSaved = saved;
    setSaved(!wasSaved); // optimistic
    setLoading(true);

    let failed = false;
    if (wasSaved) {
      const { error } = await supabase
        .from("user_challenges")
        .delete()
        .eq("challenge_id", challengeId);
      failed = !!error;
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        // Ensure profile exists (fallback for users created before profiles table)
        await supabase.from("profiles").upsert(
          {
            id: user.id,
            display_name:
              user.user_metadata?.full_name || user.email || "Anonymous",
            avatar_url: user.user_metadata?.avatar_url || null,
          },
          { onConflict: "id" }
        );
        const { error } = await supabase
          .from("user_challenges")
          .insert({ user_id: user.id, challenge_id: challengeId });
        failed = !!error;
      } else {
        failed = true;
      }
    }

    if (failed) setSaved(wasSaved);
    setLoading(false);
  };

  const label = saved ? "Remove from My List" : "Add to My List";

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-pressed={saved}
        title={isLoggedIn ? label : "Sign in to save"}
        className={cn(
          "inline-flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-ring",
          saved
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-primary",
          className
        )}
      >
        <Bookmark className={cn("size-4", saved && "fill-current")} />
      </button>
    );
  }

  return (
    <Button
      variant={saved ? "default" : "outline"}
      size={size}
      onClick={toggle}
      aria-label={label}
      aria-pressed={saved}
      title={isLoggedIn ? undefined : "Sign in to save"}
      className={className}
    >
      <Bookmark className={`size-4 ${saved ? "fill-current" : ""}`} />
      {saved ? "Saved" : "Save"}
    </Button>
  );
}
