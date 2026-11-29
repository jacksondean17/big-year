import { Badge } from "@/components/ui/badge";
import type { LeagueTier } from "@/lib/types";

const tierStyles: Record<LeagueTier, string> = {
  Bronze: "bg-amber-700/15 text-amber-800 border-amber-700/30 dark:bg-amber-600/20 dark:text-amber-300 dark:border-amber-500/30",
  Silver: "bg-slate-300/30 text-slate-700 border-slate-400/40 dark:bg-slate-400/15 dark:text-slate-200 dark:border-slate-400/30",
  Gold: "bg-yellow-300/40 text-yellow-900 border-yellow-500/50 dark:bg-yellow-400/15 dark:text-yellow-200 dark:border-yellow-400/30",
};

const tierLabels: Record<LeagueTier, string> = {
  Bronze: "Bronze League",
  Silver: "Silver League",
  Gold: "Gold League",
};

export function LeagueBadge({
  league,
  className,
}: {
  league: LeagueTier;
  className?: string;
}) {
  return (
    <Badge variant="outline" className={`${tierStyles[league]} ${className ?? ""}`}>
      {tierLabels[league]}
    </Badge>
  );
}
