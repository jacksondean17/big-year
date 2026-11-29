import { pointTier } from "@/lib/tiers";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: { box: "size-11", value: "text-lg" },
  md: { box: "size-14", value: "text-2xl" },
  lg: { box: "size-24 rounded-[1.4rem]", value: "text-[2.6rem]" },
} as const;

export function PointsMedallion({
  points,
  size = "md",
  className,
}: {
  points: number | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const { tier, label } = pointTier(points);
  const s = SIZES[size];
  return (
    <span
      className={cn("medallion", s.box, className)}
      data-tier={tier}
      title={points != null ? `${points} points · ${label}` : "Points not set"}
    >
      <span className={cn("medallion-value", s.value)}>{points ?? "—"}</span>
      <span className="medallion-unit">pts</span>
    </span>
  );
}
