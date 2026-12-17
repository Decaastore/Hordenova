import type { EnemyType } from "./enemyStats";
import type { RewardBundle } from "./rewardBundle";
import { weekIndex } from "./eternal";

/**
 * INCENTIVOS DO BESTIÁRIO (Dec 2026, "colocar um incentivo para a pessoa
 * fazer o bestiário") — the Bestiary used to pay only at the very end (an
 * album's castle skin). Now it pays along the way:
 *
 *  - every star a creature or boss earns pays a small reward on the spot,
 *    announced in the battle (STAR_REWARDS);
 *  - each star reveals more of the creature's page (see BestiaryPanel);
 *  - three bounties a week, the same for everyone (bountiesForWeek), count
 *    defeats in any mode and pay when claimed, with a bonus for all three.
 *
 * Rewards are Gold, Gem Shards and forge materials only — never Gems — and
 * small next to the albums, so the castle skins stay the big prize.
 */

/** Paid when a creature earns its bronze, silver and gold star (25 / 250 / 1,000 defeats). */
export const CREATURE_STAR_REWARDS: readonly RewardBundle[] = [
  { gold: 150, shards: 2 },
  { gold: 500, shards: 5, splinters: 20 },
  { shards: 15, rare: 1 },
];

/** Paid when a boss earns its bronze, silver and gold star (1 / 3 / 10 defeats). */
export const BOSS_STAR_REWARDS: readonly RewardBundle[] = [{ shards: 3 }, { shards: 6, splinters: 30 }, { shards: 15, rare: 1 }];

export function starReward(kind: "creature" | "boss", stars: number): RewardBundle | null {
  const table = kind === "creature" ? CREATURE_STAR_REWARDS : BOSS_STAR_REWARDS;
  return table[stars - 1] ?? null;
}

// ── weekly bounties ──────────────────────────────────────────────────────
export type BountyKind = "KILL_TYPE" | "ELITES" | "MINI_BOSSES" | "MAIN_BOSSES";

export interface BountyDef {
  id: string;
  kind: BountyKind;
  target: number;
  /** KILL_TYPE only: which creature. */
  enemy?: EnemyType;
  reward: RewardBundle;
}

/** Paid once all three of the week's bounties have been claimed. */
export const BOUNTY_ALL_BONUS: RewardBundle = { shards: 10, rare: 1 };

/** Creatures every region sends, so the first bounty is always doable from the start. */
const COMMON: EnemyType[] = ["CRAWLER", "RUNNER", "SWARMLING", "BRUTE"];
/** The horde's core eight, met from the first regions on — the second bounty is one of these, never a late region's creature. */
const CORE: EnemyType[] = ["CRAWLER", "RUNNER", "BRUTE", "SHIELDBEARER", "SWARMLING", "REGENERATOR", "IRONCLAD", "DISABLER"];

function rng(seed: number): () => number {
  let s = (seed * 2654435761 + 97) >>> 0 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** The week's three bounties — the same for everyone that week, new every Monday. */
export function bountiesForWeek(week: number): BountyDef[] {
  const r = rng(week + 31);
  const a = COMMON[Math.floor(r() * COMMON.length)]!;
  const rest = CORE.filter((e) => e !== a);
  const b = rest[Math.floor(r() * rest.length)]!;
  const third: BountyDef[] = [
    { id: `b${week}-elites`, kind: "ELITES", target: 30, reward: { rare: 1, shards: 6 } },
    { id: `b${week}-minis`, kind: "MINI_BOSSES", target: 6, reward: { rare: 1, shards: 8 } },
    { id: `b${week}-bosses`, kind: "MAIN_BOSSES", target: 2, reward: { rare: 2, shards: 10 } },
  ];
  return [
    { id: `b${week}-a`, kind: "KILL_TYPE", enemy: a, target: 300, reward: { gold: 600, shards: 4 } },
    { id: `b${week}-b`, kind: "KILL_TYPE", enemy: b, target: 200, reward: { splinters: 40, shards: 6 } },
    third[Math.floor(r() * third.length)]!,
  ];
}

export interface BountyState {
  /** Week the progress below belongs to. */
  week: number;
  progress: Record<string, number>;
  claimed: string[];
  /** Whether the all-three bonus was paid this week. */
  bonusClaimed: boolean;
}

export function createBountyState(nowMs = Date.now()): BountyState {
  return { week: weekIndex(nowMs), progress: {}, claimed: [], bonusClaimed: false };
}

/** A new week starts the bounties over. */
export function rollBountyWeek(state: BountyState, nowMs = Date.now()): BountyState {
  const week = weekIndex(nowMs);
  return week === state.week ? state : { week, progress: {}, claimed: [], bonusClaimed: false };
}

export function sanitizeBountyState(raw: unknown, nowMs = Date.now()): BountyState {
  if (!raw || typeof raw !== "object") return createBountyState(nowMs);
  const r = raw as Record<string, unknown>;
  const progress: Record<string, number> = {};
  if (r.progress && typeof r.progress === "object") {
    for (const [k, v] of Object.entries(r.progress as Record<string, unknown>)) if (typeof v === "number" && Number.isFinite(v) && v > 0) progress[k] = Math.floor(v);
  }
  const state: BountyState = {
    week: typeof r.week === "number" && Number.isFinite(r.week) ? Math.floor(r.week) : weekIndex(nowMs),
    progress,
    claimed: Array.isArray(r.claimed) ? r.claimed.filter((x): x is string => typeof x === "string") : [],
    bonusClaimed: r.bonusClaimed === true,
  };
  return rollBountyWeek(state, nowMs);
}

/** What one defeat adds to the week's bounties. */
export function bumpBounties(state: BountyState, defeated: { type: EnemyType; elite: boolean; boss: "main" | "mini" | null }, nowMs = Date.now()): BountyState {
  const s = rollBountyWeek(state, nowMs);
  let progress: Record<string, number> | null = null;
  for (const b of bountiesForWeek(s.week)) {
    const hit =
      (b.kind === "KILL_TYPE" && !defeated.boss && defeated.type === b.enemy) ||
      (b.kind === "ELITES" && defeated.elite && !defeated.boss) ||
      (b.kind === "MINI_BOSSES" && defeated.boss === "mini") ||
      (b.kind === "MAIN_BOSSES" && defeated.boss === "main");
    if (!hit) continue;
    const cur = s.progress[b.id] ?? 0;
    if (cur >= b.target) continue;
    progress ??= { ...s.progress };
    progress[b.id] = cur + 1;
  }
  return progress ? { ...s, progress } : s;
}

export interface BountyView extends BountyDef {
  progress: number;
  done: boolean;
  claimed: boolean;
}

export function bountyView(state: BountyState, nowMs = Date.now()): { week: number; list: BountyView[]; bonusReady: boolean; bonusClaimed: boolean; endsAtMs: number } {
  const s = rollBountyWeek(state, nowMs);
  const list = bountiesForWeek(s.week).map((b) => {
    const progress = s.progress[b.id] ?? 0;
    return { ...b, progress, done: progress >= b.target, claimed: s.claimed.includes(b.id) };
  });
  const monday = Date.UTC(1970, 0, 5) + (s.week + 1) * 7 * 24 * 3600 * 1000;
  return { week: s.week, list, bonusReady: list.every((b) => b.claimed) && !s.bonusClaimed, bonusClaimed: s.bonusClaimed, endsAtMs: monday };
}
