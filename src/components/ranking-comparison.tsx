"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Challenge } from "@/lib/types";
import { ExternalLink, HelpCircle, Undo2 } from "lucide-react";
import { submitComparison, skipComparison, undoComparison } from "@/app/actions/comparisons";

interface HistoryEntry {
  pair: [Challenge, Challenge];
  type: "pick" | "skip";
}

type PairKey = `${number}-${number}`;

function makePairKey(a: number, b: number): PairKey {
  return `${Math.min(a, b)}-${Math.max(a, b)}`;
}

interface Props {
  challenges: Challenge[];
  judgedPairs: [number, number][];
  skippedPairs: [number, number][];
  btScores: Record<number, number>;
  comparisonCounts: Record<number, number>;
  temperature: number;
}

export function RankingComparison({
  challenges,
  judgedPairs,
  skippedPairs,
  btScores,
  comparisonCounts,
  temperature,
}: Props) {
  const [usedPairs, setUsedPairs] = useState<Set<PairKey>>(() => {
    const set = new Set<PairKey>();
    for (const [a, b] of judgedPairs) set.add(makePairKey(a, b));
    for (const [a, b] of skippedPairs) set.add(makePairKey(a, b));
    return set;
  });
  const [comparisonCount, setComparisonCount] = useState(judgedPairs.length);
  const [currentPair, setCurrentPair] = useState<[Challenge, Challenge] | null>(null);
  const [flashSide, setFlashSide] = useState<"left" | "right" | null>(null);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [autoRunning, setAutoRunning] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [showAfkPrompt, setShowAfkPrompt] = useState(false);
  const afkPromptShownAt = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const pairShownAt = useRef<number>(0);
  const afkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDev = process.env.NODE_ENV === "development";

  const challengeIds = useMemo(
    () => challenges.map((c) => c.id),
    [challenges]
  );
  const challengeMap = useMemo(() => {
    const map = new Map<number, Challenge>();
    for (const c of challenges) map.set(c.id, c);
    return map;
  }, [challenges]);

  // Total possible pairs
  const totalPairs = (challengeIds.length * (challengeIds.length - 1)) / 2;
  const remainingPairs = totalPairs - usedPairs.size;

  const pickRandomPair = useCallback((): [Challenge, Challenge] | null => {
    if (challengeIds.length < 2) return null;

    // Check if we have any BT scores (cold start detection)
    const hasBtScores = Object.keys(btScores).length > 0;

    if (!hasBtScores || !isFinite(temperature) || temperature <= 0) {
      // Cold start or invalid temperature: uniform random (original behavior)
      for (let attempt = 0; attempt < 100; attempt++) {
        const i = Math.floor(Math.random() * challengeIds.length);
        let j = Math.floor(Math.random() * (challengeIds.length - 1));
        if (j >= i) j++;
        const key = makePairKey(challengeIds[i], challengeIds[j]);
        if (!usedPairs.has(key)) {
          return [challengeMap.get(challengeIds[i])!, challengeMap.get(challengeIds[j])!];
        }
      }
      // Fallback: exhaustive
      for (let i = 0; i < challengeIds.length; i++) {
        for (let j = i + 1; j < challengeIds.length; j++) {
          const key = makePairKey(challengeIds[i], challengeIds[j]);
          if (!usedPairs.has(key)) {
            return Math.random() < 0.5
              ? [challengeMap.get(challengeIds[i])!, challengeMap.get(challengeIds[j])!]
              : [challengeMap.get(challengeIds[j])!, challengeMap.get(challengeIds[i])!];
          }
        }
      }
      return null;
    }

    // Adaptive pair selection: combine two signals.
    //   closeness:   exp(-|Δ ln(θ)| / temperature)       — info at decision boundary
    //   exploration: 1 / sqrt(min(n_i, n_j) + 1)         — favor under-sampled items
    // Multiplying them means under-sampled items beat the exponential distance
    // penalty, so newly added or stranded items still get matched against the rest
    // of the pool instead of clustering.
    const candidates: { i: number; j: number; weight: number }[] = [];
    let totalWeight = 0;

    for (let ii = 0; ii < challengeIds.length; ii++) {
      for (let jj = ii + 1; jj < challengeIds.length; jj++) {
        const key = makePairKey(challengeIds[ii], challengeIds[jj]);
        if (usedPairs.has(key)) continue;

        const scoreI = btScores[challengeIds[ii]] ?? 1;
        const scoreJ = btScores[challengeIds[jj]] ?? 1;
        const diff = Math.abs(Math.log(scoreI) - Math.log(scoreJ));
        const closeness = Math.exp(-diff / temperature);

        const countI = comparisonCounts[challengeIds[ii]] ?? 0;
        const countJ = comparisonCounts[challengeIds[jj]] ?? 0;
        const exploration = 1 / Math.sqrt(Math.min(countI, countJ) + 1);

        const weight = closeness * exploration;

        candidates.push({ i: ii, j: jj, weight });
        totalWeight += weight;
      }
    }

    if (candidates.length === 0) return null;

    // Weighted random sampling
    let r = Math.random() * totalWeight;
    for (const c of candidates) {
      r -= c.weight;
      if (r <= 0) {
        // Randomize left/right
        return Math.random() < 0.5
          ? [challengeMap.get(challengeIds[c.i])!, challengeMap.get(challengeIds[c.j])!]
          : [challengeMap.get(challengeIds[c.j])!, challengeMap.get(challengeIds[c.i])!];
      }
    }

    // Floating point fallback: pick last candidate
    const last = candidates[candidates.length - 1];
    return Math.random() < 0.5
      ? [challengeMap.get(challengeIds[last.i])!, challengeMap.get(challengeIds[last.j])!]
      : [challengeMap.get(challengeIds[last.j])!, challengeMap.get(challengeIds[last.i])!];
  }, [challengeIds, challengeMap, usedPairs, btScores, comparisonCounts, temperature]);

  const startAfkTimer = useCallback(() => {
    if (afkTimerRef.current) clearTimeout(afkTimerRef.current);
    setShowAfkPrompt(false);
    afkTimerRef.current = setTimeout(() => {
      afkPromptShownAt.current = Date.now();
      setShowAfkPrompt(true);
    }, 60 * 1000); // 60s
  }, []);

  // Clean up AFK timer on unmount
  useEffect(() => {
    return () => {
      if (afkTimerRef.current) clearTimeout(afkTimerRef.current);
    };
  }, []);

  // Pick initial pair and reset timer when pair changes
  useEffect(() => {
    if (!currentPair) {
      setCurrentPair(pickRandomPair());
    }
    // Only start timer if guide is closed
    if (!showGuide) {
      pairShownAt.current = Date.now();
      startAfkTimer();
    }
  }, [currentPair, pickRandomPair, showGuide, startAfkTimer]);

  const handlePick = useCallback(
    (side: "left" | "right") => {
      if (!currentPair || busy) return;
      const [left, right] = currentPair;
      const winner = side === "left" ? left : right;
      const loser = side === "left" ? right : left;

      // Optimistic: update state immediately
      const key = makePairKey(left.id, right.id);
      setUsedPairs((prev) => new Set(prev).add(key));
      setComparisonCount((c) => c + 1);
      setHistory((prev) => [...prev, { pair: [left, right], type: "pick" }]);

      // Animate winner grow + fade, loser shrink + fade, then advance
      setFlashSide(side);
      setBusy(true);
      setTimeout(() => {
        setFlashSide(null);
        setBusy(false);
        setCurrentPair(null);
      }, 350);

      // Fire-and-forget server action
      const responseTimeMs = Date.now() - pairShownAt.current;
      submitComparison(winner.id, loser.id, responseTimeMs).catch((err) =>
        console.error("Failed to submit comparison:", err)
      );
    },
    [currentPair, busy]
  );

  const handleSkip = useCallback(() => {
    if (!currentPair || busy) return;
    const [left, right] = currentPair;

    // Optimistic: update state immediately
    const key = makePairKey(left.id, right.id);
    setUsedPairs((prev) => new Set(prev).add(key));
    setHistory((prev) => [...prev, { pair: [left, right], type: "skip" }]);
    setCurrentPair(null);

    // Fire-and-forget server action
    const responseTimeMs = Date.now() - pairShownAt.current;
    skipComparison(left.id, right.id, responseTimeMs).catch((err) =>
      console.error("Failed to skip comparison:", err)
    );
  }, [currentPair, busy]);

  const handleUndo = useCallback(() => {
    if (history.length === 0 || busy) return;
    const last = history[history.length - 1];
    const [a, b] = last.pair;
    const key = makePairKey(a.id, b.id);

    // Restore state
    setHistory((prev) => prev.slice(0, -1));
    setUsedPairs((prev) => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
    if (last.type === "pick") {
      setComparisonCount((c) => Math.max(0, c - 1));
    }
    setCurrentPair([a, b]);

    // Fire-and-forget server deletion
    undoComparison(a.id, b.id).catch((err) =>
      console.error("Failed to undo comparison:", err)
    );
  }, [history, busy]);

  // Global keyboard listener so arrow keys work without clicking first
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "z" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleUndo();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePick("left");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handlePick("right");
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handlePick, handleSkip, handleUndo]);

  // Dev: auto-pick higher ID
  useEffect(() => {
    if (!autoRunning || !currentPair || busy) return;
    const timer = setTimeout(() => {
      const [left, right] = currentPair;
      handlePick(left.id > right.id ? "left" : "right");
    }, 50);
    return () => clearTimeout(timer);
  }, [autoRunning, currentPair, busy, handlePick]);

  if (!currentPair) {
    if (remainingPairs <= 0) {
      return (
        <div className="text-center py-12">
          <h2 className="font-display text-2xl font-bold mb-2">All done!</h2>
          <p className="text-muted-foreground">
            You&apos;ve compared every possible pair. Thank you for ranking{" "}
            {comparisonCount} matchups!
          </p>
        </div>
      );
    }
    return null;
  }

  const [left, right] = currentPair;

  return (
    <div ref={containerRef}>
      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-[1fr_auto_1fr] md:gap-5">
        <ComparisonCard
          challenge={left}
          side="left"
          isWinner={flashSide === "left"}
          isLoser={flashSide === "right"}
          disabled={busy}
          onPick={() => handlePick("left")}
        />

        <div className="flex items-center justify-center">
          <span className="flex size-12 select-none items-center justify-center rounded-full border bg-card font-display text-lg font-bold italic text-muted-foreground shadow-[var(--shadow-md)] md:size-14">
            vs
          </span>
        </div>

        <ComparisonCard
          challenge={right}
          side="right"
          isWinner={flashSide === "right"}
          isLoser={flashSide === "left"}
          disabled={busy}
          onPick={() => handlePick("right")}
        />
      </div>

      <div className="mt-8 flex flex-col items-center gap-4">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleUndo}
            disabled={busy || history.length === 0}
            className="text-muted-foreground"
          >
            <Undo2 className="size-3.5" />
            Undo <span className="kbd ml-1 hidden sm:inline-flex">Ctrl Z</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSkip}
            disabled={busy}
            className="text-muted-foreground"
          >
            Skip <span className="kbd ml-1 hidden sm:inline-flex">S</span>
          </Button>
          {isDev && (
            <Button
              variant={autoRunning ? "destructive" : "outline"}
              size="sm"
              onClick={() => setAutoRunning((r) => !r)}
            >
              {autoRunning ? "Stop Auto" : "Auto (higher ID wins)"}
            </Button>
          )}
        </div>
        <p className="rounded-full bg-muted px-3 py-1 font-mono text-xs text-muted-foreground nums">
          Comparison #{comparisonCount + 1} &middot; {remainingPairs.toLocaleString()} pairs
          remaining
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowGuide(true)}
          className="text-muted-foreground"
        >
          <HelpCircle className="size-3.5 mr-1" />
          How this works
        </Button>
      </div>

      <RankingGuideDialog open={showGuide} onClose={() => {
        setShowGuide(false);
        pairShownAt.current = Date.now();
        startAfkTimer();
      }} />

      <AfkPromptDialog open={showAfkPrompt} onConfirm={() => {
        setShowAfkPrompt(false);
        // If they took more than 5s to respond, they were truly AFK — reset the timer
        if (Date.now() - afkPromptShownAt.current > 5000) {
          pairShownAt.current = Date.now();
        }
        startAfkTimer();
      }} />
    </div>
  );
}

function ComparisonCard({
  challenge,
  side,
  isWinner,
  isLoser,
  disabled,
  onPick,
}: {
  challenge: Challenge;
  side: "left" | "right";
  isWinner: boolean;
  isLoser: boolean;
  disabled: boolean;
  onPick: () => void;
}) {
  return (
    <button
      onClick={onPick}
      disabled={disabled}
      className={`group rounded-[1.25rem] text-left transition-all duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring ${
        isWinner
          ? "scale-110 opacity-0"
          : isLoser
          ? "scale-90 opacity-0"
          : "hover:-translate-y-1"
      } ${disabled && !isWinner && !isLoser ? "pointer-events-none" : ""}`}
    >
      <div className="panel flex h-full flex-col p-5 transition-[border-color,box-shadow] duration-200 group-hover:border-primary/50 group-hover:shadow-[var(--shadow-lg)] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="eyebrow truncate">{challenge.category.join(" · ")}</span>
          <span className="kbd hidden shrink-0 md:inline-flex" aria-hidden="true">
            {side === "left" ? "←" : "→"}
          </span>
        </div>
        <h3 className="mt-2 text-xl font-bold leading-snug [overflow-wrap:anywhere] sm:text-2xl">
          {challenge.title}
        </h3>
        <p className="mt-3 whitespace-normal leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
          {challenge.description}
        </p>
        <div className="mt-auto flex items-center justify-between pt-4 text-xs text-muted-foreground">
          <span>{challenge.estimated_time}</span>
          <a
            href={`/challenges/${challenge.id}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1 transition-colors hover:text-foreground"
          >
            <span className="font-mono text-[10px] opacity-60">#{challenge.id}</span>
            <ExternalLink className="size-3" />
          </a>
        </div>
      </div>
    </button>
  );
}

function RankingGuideDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-md max-h-[90dvh] flex flex-col [&>button[class*='absolute']]:hidden" onPointerDownOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>How Challenge Ranking Works</DialogTitle>
          <DialogDescription>
            Help us figure out how many points each challenge should be worth.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 text-sm overflow-y-auto">
          <p>
            You&apos;ll see two challenges side by side. Pick the one you think
            should be <strong>worth more points</strong>.
          </p>
          <div>
            <p className="font-semibold mb-2">What makes a challenge worth more points?</p>
            <p className="text-muted-foreground mb-2">
              Consider these four dimensions when comparing:
            </p>
            <ul className="space-y-2">
              <li>
                <strong>Commitment</strong> — How much sustained time, effort,
                or consistency does this require?
              </li>
              <li>
                <strong>Story Power</strong> — How likely is this to become a
                story you tell for years? How vivid or shareable is the experience?
              </li>
              <li>
                <strong>Depth</strong> — How much does this meaningfully change
                you, your relationships, or someone else&apos;s life? Includes
                emotional impact, personal growth, and relational significance.
              </li>
              <li>
                <strong>Courage</strong> — How far outside your comfort zone is
                this? Includes physical discomfort, social risk, emotional
                vulnerability, and fear.
              </li>
            </ul>
          </div>
          <div>
            <p className="font-semibold mb-1">Controls</p>
            <ul className="text-muted-foreground space-y-1">
              <li><strong>Arrow keys</strong> or click a card to pick a winner</li>
              <li><strong>S</strong> to skip if you genuinely can&apos;t decide</li>
              <li><strong>Ctrl+Z</strong> to undo your last choice</li>
            </ul>
          </div>
          <p className="text-xs text-muted-foreground">
            There are no wrong answers — go with your gut. Every comparison helps
            build the ranking.
          </p>
          <Button onClick={onClose} className="w-full" size="lg">
            Start Ranking
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AfkPromptDialog({ open, onConfirm }: { open: boolean; onConfirm: () => void }) {
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-sm [&>button[class*='absolute']]:hidden" onPointerDownOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Are you still there?</DialogTitle>
          <DialogDescription>
            Click below to continue ranking.
          </DialogDescription>
        </DialogHeader>
        <Button onClick={onConfirm} className="w-full" size="lg">
          I&apos;m here!
        </Button>
      </DialogContent>
    </Dialog>
  );
}
