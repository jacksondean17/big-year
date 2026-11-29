/**
 * Visual point tiers. Purely presentational — thresholds were picked from the
 * live distribution (median ≈ 29, p90 ≈ 111, max ≈ 207) so each tier is
 * meaningfully rarer than the one below it.
 */
export type PointTier = 1 | 2 | 3 | 4 | 5;

const TIERS: { min: number; tier: PointTier; label: string }[] = [
  { min: 150, tier: 5, label: "Legend" },
  { min: 80, tier: 4, label: "Odyssey" },
  { min: 40, tier: 3, label: "Quest" },
  { min: 20, tier: 2, label: "Venture" },
  { min: -Infinity, tier: 1, label: "Spark" },
];

export function pointTier(points: number | null | undefined): {
  tier: PointTier;
  label: string;
} {
  const p = points ?? 0;
  const t = TIERS.find((t) => p >= t.min)!;
  return { tier: t.tier, label: t.label };
}
