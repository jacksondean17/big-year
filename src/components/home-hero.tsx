import Link from "next/link";
import { AlertTriangle, ArrowRight, ExternalLink, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LeagueBadge } from "@/components/league-badge";
import { SignInButton } from "@/components/sign-in-prompt";
import { GUIDE_URL } from "@/components/site-nav";
import type { LeagueTier } from "@/lib/types";

const TIER_LEGEND = [
  { tier: 1, label: "Spark", min: 1, range: "1–19" },
  { tier: 2, label: "Venture", min: 20, range: "20–39" },
  { tier: 3, label: "Quest", min: 40, range: "40–79" },
  { tier: 4, label: "Odyssey", min: 80, range: "80–149" },
  { tier: 5, label: "Legend", min: 150, range: "150+" },
] as const;

export function GuestHero({
  challengeCount,
  authError,
}: {
  challengeCount: number;
  authError: boolean;
}) {
  return (
    <section className="panel-deco mb-8 px-5 py-7 sm:px-10 sm:py-12">
      <div className="relative grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div>
          {authError && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
              <p>
                <span className="font-semibold">Sign-in didn&apos;t finish.</span>{" "}
                Discord didn&apos;t hand us a session. Please try again.
              </p>
            </div>
          )}
          <p className="eyebrow">The Big Year</p>
          <h1 className="mt-3 max-w-xl text-[2rem] font-bold leading-[1.05] sm:text-5xl">
            Make this the year you have stories to tell.
          </h1>
          <p className="mt-4 max-w-lg text-muted-foreground sm:text-lg">
            {challengeCount} challenges: social, physical, creative and
            gloriously absurd. Save the ones that call to you, go do them, earn
            points, and see how you stack up.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <SignInButton label={authError ? "Try again" : "Sign in with Discord"} returnTo="/" />
            <Button variant="ghost" size="lg" asChild>
              <a href={GUIDE_URL} target="_blank" rel="noopener noreferrer">
                Read the guide
                <ExternalLink className="size-4 opacity-60" />
              </a>
            </Button>
          </div>
        </div>

        <div className="hidden rounded-2xl border bg-card/70 p-5 sm:block lg:w-64">
          <p className="eyebrow mb-3">Point tiers</p>
          <ul className="space-y-2">
            {TIER_LEGEND.map((t) => (
              <li key={t.tier} className="flex items-center gap-3">
                <span className="medallion h-7 w-9 rounded-lg" data-tier={t.tier} aria-hidden="true">
                  <span className="medallion-value text-xs">{t.min}</span>
                </span>
                <span className="font-display font-semibold">{t.label}</span>
                <span className="ml-auto font-mono text-xs text-muted-foreground">{t.range}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function MemberHero({
  name,
  avatarUrl,
  userId,
  totalPoints,
  rank,
  totalRanked,
  league,
  completed,
  inProgress,
  saved,
}: {
  name: string;
  avatarUrl: string | null;
  userId: string;
  totalPoints: number;
  rank: number | null;
  totalRanked: number;
  league: LeagueTier | null;
  completed: number;
  inProgress: number;
  saved: number;
}) {
  const first = name.split(/\s+/)[0];
  const blurb =
    completed === 0
      ? inProgress > 0
        ? `You've got ${inProgress} in motion. Finish one to get on the board.`
        : "Pick a challenge, mark it planned, and make it happen."
      : `${completed} down. What's the next story?`;

  const stats: { label: string; value: string | number; href?: string }[] = [
    { label: "Points", value: totalPoints, href: "/leaderboard" },
    { label: "Rank", value: rank ? `#${rank}` : "—", href: "/leaderboard" },
    { label: "Completed", value: completed, href: `/users/${userId}` },
    { label: "In progress", value: inProgress, href: `/users/${userId}` },
    { label: "Saved", value: saved, href: `/users/${userId}` },
  ];

  return (
    <section className="panel-deco mb-8 px-6 py-6 sm:px-8 sm:py-7">
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="size-14 border-2 border-card shadow-[var(--shadow-md)]">
            {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
            <AvatarFallback className="text-lg">{first.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold leading-tight sm:text-3xl">
                Welcome back, {first}
              </h1>
              {league && <LeagueBadge league={league} />}
            </div>
            <p className="mt-1 text-muted-foreground">{blurb}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-x-6 gap-y-4 sm:grid-cols-5 lg:gap-x-8">
          {stats.map((s) => (
            <Link key={s.label} href={s.href ?? "#"} className="stat group">
              <span className="stat-label order-2">{s.label}</span>
              <span className="stat-value order-1 transition-colors group-hover:text-primary">
                {s.value}
                {s.label === "Rank" && rank && (
                  <span className="ml-0.5 text-sm font-normal text-muted-foreground">/{totalRanked}</span>
                )}
              </span>
            </Link>
          ))}
        </div>
      </div>

      <div className="relative mt-6 flex flex-wrap gap-2 border-t border-dashed pt-5">
        <Button size="sm" asChild>
          <Link href={`/users/${userId}`}>
            My challenges
            <ArrowRight className="size-4" />
          </Link>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link href="/point-judge">
            <Scale className="size-4" />
            Judge points
          </Link>
        </Button>
      </div>
    </section>
  );
}
