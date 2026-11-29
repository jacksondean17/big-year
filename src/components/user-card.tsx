import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bookmark, ChevronRight } from "lucide-react";
import { getDisplayName, type UserWithSaveCount } from "@/lib/types";

interface UserCardProps {
  user: UserWithSaveCount;
  isCurrentUser?: boolean;
}

export function UserCard({ user, isCurrentUser }: UserCardProps) {
  const name = getDisplayName(user);
  return (
    <Link
      href={`/users/${user.id}`}
      className="challenge-card group flex-row items-center gap-4 !p-4"
    >
      <Avatar className="size-12 ring-2 ring-card shadow-[var(--shadow-sm)]">
        {user.avatar_url && <AvatarImage src={user.avatar_url} alt={name} />}
        <AvatarFallback className="text-lg">{name.charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-display text-[1.05rem] font-semibold transition-colors group-hover:text-primary">
            {name}
          </span>
          {isCurrentUser && (
            <span className="shrink-0 rounded-full bg-primary/12 px-2 py-0.5 font-mono text-[0.65rem] font-semibold uppercase tracking-wider text-primary">
              You
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
          <Bookmark className="size-3.5" />
          <span className="nums">
            {user.save_count} {user.save_count === 1 ? "challenge" : "challenges"} saved
          </span>
        </div>
      </div>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
