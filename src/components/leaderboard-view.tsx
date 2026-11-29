"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LeagueBadge } from "@/components/league-badge";
import type { LeaderboardContext, RankedUser } from "@/lib/types";
import { getDisplayName } from "@/lib/types";
import { cn } from "@/lib/utils";

const TROPHY_COLOR: Record<number, string> = {
  1: "text-[#d49a2a]",
  2: "text-slate-400",
  3: "text-amber-700",
};

function RankRow({
  user,
  isCurrentUser,
  showPoints = false,
}: {
  user: RankedUser;
  isCurrentUser: boolean;
  showPoints?: boolean;
}) {
  const name = getDisplayName(user);

  return (
    <Link
      href={`/users/${user.user_id}`}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors sm:px-4",
        isCurrentUser
          ? "bg-primary/10 ring-1 ring-primary/25"
          : "hover:bg-accent/60"
      )}
    >
      <span className="w-9 shrink-0 text-right font-mono text-sm text-muted-foreground nums">
        {user.rank <= 3 ? (
          <Trophy className={cn("ml-auto size-4", TROPHY_COLOR[user.rank])} aria-label={`Rank ${user.rank}`} />
        ) : (
          `#${user.rank}`
        )}
      </span>
      <Avatar className="size-9">
        {user.avatar_url && <AvatarImage src={user.avatar_url} alt={name} />}
        <AvatarFallback className="text-xs">
          {name.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <span className={cn("min-w-0 flex-1 truncate", isCurrentUser ? "font-bold" : "font-medium")}>
        {isCurrentUser ? "You" : name}
      </span>
      <LeagueBadge league={user.league} className="hidden sm:inline-flex" />
      <span className="w-20 shrink-0 text-right font-mono text-sm nums">
        {isCurrentUser || showPoints ? (
          `${user.total_points} pts`
        ) : (
          <span className="blur-[3px] select-none">{user.total_points} pts</span>
        )}
      </span>
    </Link>
  );
}

function BlurredRow() {
  return (
    <div
      className="flex items-center gap-3 rounded-xl px-3 py-2.5 blur-sm select-none pointer-events-none sm:px-4"
      aria-hidden="true"
    >
      <span className="w-9" />
      <Avatar className="size-9">
        <AvatarFallback className="text-xs">?</AvatarFallback>
      </Avatar>
      <span className="flex-1 font-medium truncate">?????</span>
      <span className="w-20 text-right text-sm font-mono">42 pts</span>
    </div>
  );
}

/** Horizontal gold / silver / bronze track with an optional "you are here" marker. */
function LeagueTrack({
  goldBreak,
  silverBreak,
  totalUsers,
  currentRank,
}: {
  goldBreak: number;
  silverBreak: number;
  totalUsers: number;
  currentRank?: number;
}) {
  const total = Math.max(totalUsers, 1);
  const gold = (goldBreak / total) * 100;
  const silver = ((silverBreak - goldBreak) / total) * 100;
  const bronze = Math.max(0, 100 - gold - silver);
  const marker =
    currentRank != null ? ((currentRank - 0.5) / total) * 100 : null;

  return (
    <div>
      <div className="relative">
        <div className="flex h-3 overflow-hidden rounded-full">
          <div style={{ width: `${gold}%` }} className="bg-gradient-to-r from-[#f3cf6d] to-[#d49a2a]" />
          <div style={{ width: `${silver}%` }} className="bg-gradient-to-r from-slate-300 to-slate-400" />
          <div style={{ width: `${bronze}%` }} className="bg-gradient-to-r from-amber-600/70 to-amber-800/70" />
        </div>
        {marker != null && (
          <div
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${marker}%` }}
          >
            <div className="size-5 rounded-full border-[3px] border-card bg-foreground shadow-[var(--shadow-md)]" />
          </div>
        )}
      </div>
      <div className="mt-2 flex text-xs text-muted-foreground">
        <span style={{ width: `${gold}%` }} className="truncate">
          <span className="font-semibold text-foreground">Gold</span> · 1–{goldBreak}
        </span>
        <span style={{ width: `${silver}%` }} className="truncate">
          <span className="font-semibold text-foreground">Silver</span> · {goldBreak + 1}–{silverBreak}
        </span>
        <span style={{ width: `${bronze}%` }} className="truncate">
          <span className="font-semibold text-foreground">Bronze</span> · {silverBreak + 1}+
        </span>
      </div>
    </div>
  );
}

function positionNoteFor(
  rank: number,
  league: string,
  goldBreak: number,
  silverBreak: number
): string {
  if (league === "Bronze") {
    const toSilver = rank - silverBreak;
    if (toSilver > 0) return `Move up ${toSilver} spot${toSilver === 1 ? "" : "s"} to reach Silver League.`;
  } else if (league === "Silver") {
    const toGold = rank - goldBreak;
    if (toGold > 0) return `Move up ${toGold} spot${toGold === 1 ? "" : "s"} to reach Gold League.`;
  } else {
    return "You're in the top tier!";
  }
  return "";
}

export function LeaderboardView({ context }: { context: LeaderboardContext }) {
  const { currentUser, above, below, totalUsers, leagueBreakpoints, motivationMessage } =
    context;

  if (!currentUser) {
    return (
      <div className="space-y-6">
        <section className="panel-deco px-6 py-10 text-center">
          <Trophy className="relative mx-auto mb-4 size-10 text-gold" />
          <p className="relative font-display text-2xl font-bold">{motivationMessage}</p>
          <p className="relative mt-2 text-muted-foreground">
            {totalUsers > 0
              ? `${totalUsers} user${totalUsers === 1 ? " has" : "s have"} already started earning points.`
              : "Be the first to complete a challenge and claim the top spot!"}
          </p>
        </section>
        {totalUsers > 0 && (
          <section className="panel p-5 sm:p-6">
            <h2 className="eyebrow mb-4">League tiers</h2>
            <LeagueTrack
              goldBreak={leagueBreakpoints.gold}
              silverBreak={leagueBreakpoints.silver}
              totalUsers={totalUsers}
            />
          </section>
        )}
      </div>
    );
  }

  const showBlurAbove = above.length > 0 && above[0].rank > 1;
  const showBlurBelow =
    below.length > 0 && below[below.length - 1].rank < totalUsers;
  const note = positionNoteFor(
    currentUser.rank,
    currentUser.league,
    leagueBreakpoints.gold,
    leagueBreakpoints.silver
  );

  return (
    <div className="space-y-6">
      <section className="panel-deco p-6 sm:p-8">
        <div className="relative flex flex-wrap items-end gap-x-10 gap-y-5">
          <div>
            <p className="eyebrow">Your rank</p>
            <p className="font-display font-bold leading-none nums">
              <span className="text-7xl sm:text-8xl">#{currentUser.rank}</span>
              <span className="ml-2 text-xl text-muted-foreground">of {totalUsers}</span>
            </p>
          </div>
          <div className="space-y-2 pb-1">
            <LeagueBadge league={currentUser.league} />
            <p className="font-display text-3xl font-bold nums">
              {currentUser.total_points}
              <span className="ml-1 text-base font-normal text-muted-foreground">pts</span>
            </p>
          </div>
        </div>
        <p className="relative mt-5 text-lg">{motivationMessage}</p>
        <div className="relative mt-6">
          <LeagueTrack
            goldBreak={leagueBreakpoints.gold}
            silverBreak={leagueBreakpoints.silver}
            totalUsers={totalUsers}
            currentRank={currentUser.rank}
          />
          {note && <p className="mt-3 text-sm text-muted-foreground">{note}</p>}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Your neighborhood</h2>
        <div className="panel space-y-1 p-2">
          {showBlurAbove && <BlurredRow />}

          {above.map((user, i) => (
            <RankRow
              key={user.user_id}
              user={user}
              isCurrentUser={false}
              showPoints={i >= above.length - 2}
            />
          ))}

          <RankRow user={currentUser} isCurrentUser={true} />

          {below.map((user) => (
            <RankRow key={user.user_id} user={user} isCurrentUser={false} />
          ))}

          {showBlurBelow && <BlurredRow />}
        </div>
      </section>
    </div>
  );
}
