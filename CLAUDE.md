# Big Year - Project Context for Claude

> **Keep this file updated!** Before every `git push`, review if any changes affect this documentation (new tables, renamed files, changed patterns, new env vars, etc.) and update accordingly.

## What Is This?

A personal challenge tracker web app for "The Big Year" - a collection of meaningful life challenges (social, physical, achievement-oriented) that users can browse, save to their list, vote on, and add notes to.

## Tech Stack

- **Framework**: Next.js 16 with App Router (React 19)
- **Database**: Supabase (PostgreSQL with RLS)
- **Auth**: Supabase Auth via Discord OAuth
- **Styling**: Tailwind CSS v4, Radix UI primitives, warm "editorial deco" theme with automatic dark mode (see Design System below)
- **Fonts**: Fraunces (display), Spectral (body), JetBrains Mono

## Database Schema

Eight main tables with Row Level Security:

| Table | Purpose |
|-------|---------|
| `challenges` | The ~100 challenge definitions (title, description, category, scoring dimensions, etc.) |
| `user_challenges` | Junction table: which users saved which challenges |
| `challenge_votes` | Upvote/downvote per user per challenge (vote_type: 1 or -1) |
| `challenge_notes` | User notes on challenges |
| `profiles` | User display info (display_name, avatar_url, guild_nickname) |
| `challenge_completions` | Tracks user completion status (planned/in_progress/completed) per challenge |
| `completion_media` | Proof uploads (images/videos) linked to completions, stored in R2 |
| `challenge_comments` | User comments on challenges (flat, public) |
| `challenge_comment_votes` | Upvote/downvote per user per comment (vote_type: 1 or -1) |

**Key Views:**
- `challenge_vote_counts` - Aggregated scores per challenge
- `challenge_save_counts` - How many users saved each challenge
- `challenge_completion_counts` - How many users completed each challenge
- `challenge_comment_vote_counts` - Aggregated scores per comment

**Triggers:**
- `on_auth_user_created` -> auto-creates profile from Discord user metadata
- `trg_compute_challenge_points` -> auto-computes `points` from scoring dimensions (depth, courage, story_power, commitment) using formula: `round(((max + avg) / 2) ^ 1.6)`

**Ranking / benchmark fields on `challenges`:** Bradley-Terry ranking is computed app-side from `challenge_comparisons` (no stored Elo column). Benchmarks anchor a ln(θ) → points mapping that's experimented with in `/admin/rankings`:
- `is_benchmark` (bool) + `benchmark_points` (int) — flagged anchors with a human-assigned target point value. CHECK constraint makes the two fields all-or-nothing.
- `ln_theta_override` (double precision, nullable) — manual override for the BT-computed ln(θ) used at point-mapping time. The challenge still participates in comparisons; only the mapping input is substituted.
- `mapped_points` (int, nullable) — curve-interpolated points from the most recent mapping commit. Refreshed on every judge submission via `recomputeAndCommitMapping()`. **This is the canonical user-facing point value.** All display and the leaderboard view (`user_point_totals`, migration 021) read `COALESCE(mapped_points, points)` — the fallback to the trigger-computed `points` exists so unmapped challenges still contribute their old value during the cutover. The fallback (and the underlying `points` column + `trg_compute_challenge_points` trigger) will be dropped in a later migration. App code uses the `effectivePoints(challenge)` helper from `lib/types.ts` to apply the same fallback consistently.

## Key Files

```
src/
├── app/
│   ├── page.tsx              # Home: challenge list
│   ├── loading.tsx / error.tsx / not-found.tsx  # Route-level skeleton, error and 404 screens
│   ├── my-list/page.tsx      # User's saved challenges
│   ├── schedule/page.tsx     # Embedded Google Calendar + subscribe links
│   ├── users/page.tsx        # All users list
│   ├── users/[id]/page.tsx   # User profile page
│   ├── challenges/[id]/      # Challenge detail
│   ├── api/upload/route.ts    # Media upload/delete API (R2)
│   ├── auth/callback/route.ts # OAuth callback + Discord sync
│   └── actions/              # Server actions (auth.ts, discord.ts, savers.ts, completions.ts)
├── components/
│   ├── challenge-*.tsx       # Challenge list, card, filters, notes
│   ├── vote-button.tsx       # Upvote/downvote
│   ├── my-list-button.tsx    # Save/unsave
│   ├── completion-button.tsx # Mark progress (planned/in-progress/completed)
│   ├── completion-dialog.tsx # Completion form with status, note, media upload
│   ├── completers-list.tsx   # Who completed a challenge
│   ├── auth-button.tsx       # Login/logout
│   ├── site-nav.tsx          # Desktop nav links + mobile bottom tab bar ("More" sheet), lock hints for guests
│   ├── sign-in-prompt.tsx    # SignInPromptProvider + useSignInPrompt() dialog, SignInRequired card, SignInButton
│   ├── home-hero.tsx         # Home top panel: GuestHero (intro + tier key + ?auth_error) / MemberHero (personal stats)
│   ├── points-medallion.tsx  # Tier-colored points badge used on cards, detail page
│   ├── profile-tabs.tsx      # Client tab switcher for profile sections
│   ├── theme-toggle.tsx      # Header Light/Dark/System menu
│   ├── calendar-subscribe-buttons.tsx  # Google/iCal/Outlook subscribe buttons
│   ├── ranking-comparison.tsx # Pairwise point-judge UI with adaptive matcher
│   ├── admin/benchmark-lab.tsx # DB-backed benchmark → points mapping editor in /admin/rankings
│   └── user-*.tsx            # User list and cards
├── app/admin/                # Admin-only routes (dev-mode bypasses auth guard)
│   ├── layout.tsx            # Admin shell + auth gate (skipped when NODE_ENV=development)
│   └── rankings/
│       ├── page.tsx          # BT ranking + Benchmark Lab + diagnostic charts
│       └── charts.tsx        # "use client" SVG charts (BtChart, DecisionTimeChart, CompCountHistogram)
├── app/actions/
│   └── admin-benchmark.ts    # setBenchmark / setRankOverride / commitBenchmarkMapping server actions
├── lib/
│   ├── supabase/{client,server}.ts  # Supabase client setup
│   ├── challenges.ts         # Challenge queries
│   ├── votes.ts              # Vote operations
│   ├── my-list.ts            # Save/unsave operations
│   ├── notes.ts              # Note operations
│   ├── completions.ts        # Completion queries
│   ├── media.ts              # Completion media queries
│   ├── r2.ts                 # Cloudflare R2 client (S3-compatible)
│   ├── users.ts              # User queries
│   ├── savers.ts             # Who saved what
│   ├── discord.ts            # Discord API (get guild nickname)
│   ├── bradley-terry.ts      # MM-iteration BT ranking (pure TS, runs server-side)
│   ├── benchmark-mapping.ts  # Pure interpolate / effectiveLnTheta / projectPoints helpers (shared client+server)
│   ├── theme.ts              # Theme pref type, storage key, pre-paint THEME_SCRIPT
│   ├── tiers.ts              # pointTier(points) → visual tier 1–5 (Spark/Venture/Quest/Odyssey/Legend)
│   ├── sign-in.ts            # signInWithDiscord(returnTo?): client-side OAuth start
│   ├── auth-constants.ts     # RETURN_TO_COOKIE (shared by sign-in.ts and /auth/callback)
│   └── types.ts              # TypeScript interfaces
supabase/
├── migrations/               # Numbered SQL migrations (schema evolution)
└── config.toml               # Supabase local config
data/
└── *.csv                     # Challenge seed data
scripts/
├── seed-challenges.ts        # Seed script (npm run seed)
├── sync-challenges.ts        # Sync challenges from CSV (npm run sync:challenges)
└── import-scoring.ts         # Import scoring dimensions from CSV (npm run import:scoring)
```

## Running Locally

```bash
npm run db:start          # Start local Supabase (Docker)
npm run db:reset          # Apply migrations + seed
npm run seed:local        # Seed challenges from CSV
npm run dev:local         # Run with local Supabase
```

## Environment Variables

See `.env.local.example`:
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SECRET_KEY` (for seed script)
- `DISCORD_BOT_TOKEN` / `DISCORD_GUILD_ID` (for guild nickname sync)
- `NEXT_PUBLIC_GOOGLE_CALENDAR_ID` (for embedded schedule calendar)
- `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME` / `R2_PUBLIC_URL` (for completion proof uploads)

## Git Workflow

- **Default (solo work):** Work directly on `main`. Push to `main` to deploy to production via Vercel. For anything non-trivial, create a short-lived feature branch, use the Vercel preview deployment to test, then merge to `main`.
- **Coordinated / multi-feature launches:** Use the `staging` branch to batch multiple features before merging to `main`. Push feature branches to `staging` when work needs to be tested together before going live.
- **Feature branches:** Use `feature/description-of-change` naming. Keep them short-lived.

## Patterns to Note

1. **Server Components by default** - Data fetching in page components, client components only for interactivity
2. **Server Actions** - Mutations via `"use server"` functions in `src/app/actions/`
3. **RLS everywhere** - All tables use Supabase Row Level Security
4. **Discord integration** - On login, fetches user's Discord guild nickname and stores in `profiles.guild_nickname`
5. **Optimistic UI** - Vote and save buttons update immediately, server action runs in background
6. **Guest prompts** - Logged-out users still see action buttons (vote, save, mark progress, comment, notes). Clicking calls `useSignInPrompt()("vote on challenges")`, which opens a sign-in dialog instead of silently doing nothing. Account-only pages (`/leaderboard`, `/point-judge`) render `<SignInRequired>` rather than redirecting. Start OAuth with `signInWithDiscord()` from `lib/sign-in.ts` — it stores the current path in the `auth_return_to` cookie (not a `?next=` param, because Supabase's redirect allowlist is exact-match) so `/auth/callback` returns the user to where they were.
7. **Admin auth pattern** - Both `src/app/admin/layout.tsx` and the admin server actions check `ADMIN_USER_IDS` against the logged-in user, but bypass the guard entirely when `NODE_ENV === "development"` so local testing works without auth.

## Benchmark Lab workflow (`/admin/rankings`)

The Benchmark Lab is a DB-backed editor — no localStorage. Three buttons in the header drive the two-stage write flow:

- **Discard edits** — drops local edits, reverts to last-known DB state.
- **Commit to Database (N)** — fires `setBenchmark` / `setRankOverride` for every dirty row in `Promise.all`. Successful rows absorb into the saved baseline; failed rows stay dirty. Dirty inputs render with amber (bench) or sky (rank override) borders so pending edits are visible at a glance.
- **Commit mapping (N)** — calls `commitBenchmarkMapping()`, which paginates `challenge_comparisons`, runs Bradley-Terry, builds anchors from `is_benchmark` rows, and `upsert`s `mapped_points` for every challenge in one statement (single SQL = implicit PG transaction = atomic). Challenges with no comparisons get `mapped_points = NULL`.

The "Projected" column is a live preview from in-memory state. The "Mapped" column shows the last-committed `mapped_points`. Drift between them = uncommitted mapping.

User-facing point totals still read `challenges.points` (trigger-computed from dimensions). `mapped_points` is populated but no view reads it yet — that cutover is a future migration.

## Design System

All styling lives in `src/app/globals.css` plus Tailwind classes. Key rules:

- **Use tokens, not raw colors.** `bg-card`, `text-muted-foreground`, `border-border`, `text-primary`, `bg-gold-soft`, `text-gold`, etc. Hard-coded Tailwind palette colors (`bg-amber-100`) break in dark mode.
- **Dark mode**: `THEME_SCRIPT` (`lib/theme.ts`, inlined in `layout.tsx` `<head>`) toggles `.dark` on `<html>` before first paint. It follows the OS unless the user picked Light/Dark in the header `ThemeToggle` (`components/theme-toggle.tsx`), stored in `localStorage["theme"]`; the toggle re-runs the script's logic via `window.__applyTheme`. `/admin` always stays light (its charts/tables use hard-coded light palettes). Dark tokens live in the `.dark {}` block.
- **Brainrot mode** sets `.brainrot` on `<html>`; its token block is unlayered and placed after `.dark` so it always wins.
- **Surfaces:** `.panel` (plain card surface), `.panel-deco` (hero panels only: gradient wash + inner gold frame), `.challenge-card` (challenge grid items; `data-done` adds the gold completed treatment).
- **Point tiers:** `pointTier()` in `lib/tiers.ts` maps points → tier 1–5; `.medallion[data-tier]` colors it. Thresholds come from the live distribution (median ≈ 29, p90 ≈ 111).
- **Small type:** `.eyebrow` (mono uppercase label), `.stat` / `.stat-value` / `.stat-label`, `.kbd`, `.chip`, `.segmented`, `.field` (pill input/select wrapper).
- **Layout shell:** sticky `.site-header` (height `--header-h`), sticky `.filter-bar` on md+, `.tab-bar` bottom nav on mobile (so `<main>` has extra bottom padding below md).
- Horizontal-overflow guard is `overflow-x: clip` on `<body>` only. `hidden` on html+body breaks every `position: sticky`; any overflow value on `<html>` makes Radix/floating-ui popovers (menus, hover cards) open off-screen once the page is scrolled.
- **Performance:** `.challenge-card` and `.challenge-table-row` use `content-visibility: auto` (the home page renders ~370 cards / ~15k elements), so nothing inside a card may overflow its box (paint containment clips it). Theme flips suppress transitions for a frame (see `THEME_SCRIPT`); without that, swapping themes started 15k transitions at once.

## Challenge Data Structure

```typescript
interface Challenge {
  id: number;
  title: string;
  description: string;
  estimated_time: string;
  completion_criteria: string;
  category: string[];  // e.g. ["Achievement"], ["Social", "Physical"]
  points: number | null;  // Auto-computed by DB trigger from scoring dimensions
  depth: number | null;       // 1-10
  courage: number | null;     // 1-10
  story_power: number | null; // 1-10
  commitment: number | null;  // 1-10
}
```

## Common Tasks

- **Add new challenge fields**: Update migration, types.ts, seed script, and relevant components
- **Modify auth flow**: Check `src/app/auth/callback/route.ts` and `src/components/auth-button.tsx`
- **Change styling**: Tokens + component classes in `src/app/globals.css` (see Design System), Tailwind in component classes
- **Add new page**: Create in `src/app/`, use server components for data, extract client components as needed

---

## Maintaining This Document

**Update this file when:**
- Adding/removing/renaming database tables or columns
- Adding new migrations
- Creating new top-level routes or major components
- Adding new environment variables
- Changing auth flow or external integrations
- Introducing new architectural patterns

**Check before every push** - if the changes would confuse future-you reading this doc, update it.
