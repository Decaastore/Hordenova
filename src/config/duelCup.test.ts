import { describe, expect, it } from "vitest";
import {
  CUP_ENTRY_FREE_GEMS,
  CUP_HOUSE_SEED,
  CUP_HOUSE_SHARE,
  CUP_LOOKS,
  CUP_MATCHES,
  CUP_MIN_ENTRANTS,
  cupPayouts,
  cupPool,
  cupTrophyId,
  DUEL_CUP_ENABLED,
  rankCup,
  settleCup,
  type CupEntry,
} from "./duelCup";
import { ACTIVE_FREE_GEMS_PER_DAY } from "./rankedRewards";

const entry = (playerId: string, wins: number, draws = 0, castleDiff = 0, finishedAtMs = 0): CupEntry => ({
  playerId,
  wins,
  draws,
  losses: CUP_MATCHES - wins - draws,
  castleDiff,
  finishedAtMs,
});

describe("Copa do Duelo", () => {
  it("stays off until the server can hold the real pool and check the matches", () => {
    expect(DUEL_CUP_ENABLED).toBe(false);
  });

  it("the entry costs about two days of an active free player's Free Gems", () => {
    const days = CUP_ENTRY_FREE_GEMS / ACTIVE_FREE_GEMS_PER_DAY;
    expect(days).toBeGreaterThan(1.5);
    expect(days).toBeLessThan(3);
  });

  it("the pool grows with every real entry, minus the house share, on top of the game's seed", () => {
    expect(cupPool(CUP_MIN_ENTRANTS - 1)).toBe(0);
    const p10 = cupPool(10);
    const p100 = cupPool(100);
    expect(p10).toBe(CUP_HOUSE_SEED + Math.floor(10 * CUP_ENTRY_FREE_GEMS * (1 - CUP_HOUSE_SHARE)));
    expect(p100).toBeGreaterThan(p10);
    expect(cupPool(101) - cupPool(100)).toBeGreaterThanOrEqual(Math.floor(CUP_ENTRY_FREE_GEMS * (1 - CUP_HOUSE_SHARE)));
  });

  it("pays 1st > 2nd > 3rd and never more than the pool", () => {
    for (const pool of [0, 71, 300, 12_345]) {
      const [a, b, c] = cupPayouts(pool);
      expect(a + b + c).toBeLessThanOrEqual(pool);
      if (pool > 0) {
        expect(a).toBeGreaterThan(b);
        expect(b).toBeGreaterThan(c);
      }
    }
  });

  it("ranks by points, then castle difference, then who finished first", () => {
    // top 24 pts; fast and slow 21 pts with the same castle difference (fast finished first); wide 21 pts but a better castle difference; draws 20 pts
    const r = rankCup([entry("slow", 7, 0, 5, 200), entry("fast", 7, 0, 5, 100), entry("draws", 6, 2), entry("top", 8), entry("wide", 7, 0, 40, 300)]);
    expect(r.map((e) => e.playerId)).toEqual(["top", "wide", "fast", "slow", "draws"]);
  });

  it("too few entrants: the cup doesn't run and everyone gets the full entry back", () => {
    const s = settleCup(3, [entry("a", 5), entry("b", 4)]);
    expect(s).toEqual({ ran: false, refundEach: CUP_ENTRY_FREE_GEMS, players: ["a", "b"] });
  });

  it("pays the top 3 who played every match, each with a one-of-a-kind numbered trophy and a cup look", () => {
    const entries = [entry("a", 9), entry("b", 8), entry("c", 7), entry("d", 6), { ...entry("quit", 1), losses: 0 }];
    const s = settleCup(12, entries);
    expect(s.ran).toBe(true);
    if (!s.ran) return;
    expect(s.podium.map((p) => p.playerId)).toEqual(["a", "b", "c"]);
    expect(s.podium.map((p) => p.trophyId)).toEqual([cupTrophyId(12, 1), cupTrophyId(12, 2), cupTrophyId(12, 3)]);
    expect(new Set(s.podium.map((p) => p.lookId)).size).toBe(3);
    expect(s.podium.map((p) => p.freeGems)).toEqual(cupPayouts(cupPool(entries.length)));
  });

  it("the cup looks are earned only, never sold", () => {
    for (const look of CUP_LOOKS) {
      expect(look.earnedOnly).toBe(true);
      expect(look.price).toBe(0);
    }
  });
});
