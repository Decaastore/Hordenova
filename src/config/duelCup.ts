/**
 * COPA DO DUELO — a weekly Duel cup with an entry fee in FREE GEMS and a prize
 * pool that grows with every entry (owner's call, Dec 2026).
 *
 * The rules this file keeps, whatever gets tuned later:
 *  - Entry is paid in FREE Gems only — never Purchased Gems — and the prize is
 *    paid in Free Gems plus exclusive looks: money can't buy into the pool and
 *    the pool can't turn into money (no betting).
 *  - The winner is whoever plays best: the same cup rules for everyone, points
 *    from match results, no draw or luck in the payout.
 *  - The pool is real: the game's own seed plus what the real entrants paid,
 *    minus the house share (a Free Gem sink). Never invented entrants.
 *  - Pays the top 3, each with a numbered trophy that exists exactly once
 *    (edition + place), plus a cup look.
 *
 * OFF until the server exists (DUEL_CUP_ENABLED): a shared pool needs the
 * other real players' entries, and a prize worth having needs the matches
 * checked by the server — scores computed only in the browser could be faked.
 * Nothing here is shown in the game while it is off.
 */
import type { DuelShopItem } from "./duel";

export const DUEL_CUP_ENABLED = false;

/** One entry: about two days of an active free player's Free Gems (config/rankedRewards.ts ACTIVE_FREE_GEMS_PER_DAY ≈ 7.4) — a real choice, not a throwaway. */
export const CUP_ENTRY_FREE_GEMS = 15;
/** The game's own Free Gems put into every edition's pool, so an early cup is still worth playing. */
export const CUP_HOUSE_SEED = 60;
/** Share of the entries the game keeps (a Free Gem sink). */
export const CUP_HOUSE_SHARE = 0.2;
/** How the pool splits between 1st, 2nd and 3rd. */
export const CUP_SPLIT: readonly [number, number, number] = [0.5, 0.3, 0.2];
/** Below this many real entrants the cup doesn't run and every entry is refunded in full. */
export const CUP_MIN_ENTRANTS = 4;
/** Cup matches each entry plays during the week. */
export const CUP_MATCHES = 10;
/** Cup points per match result. */
export const CUP_POINTS = { WIN: 3, DRAW: 1, LOSS: 0 } as const;

export type CupPlace = 1 | 2 | 3;

/** The cup looks (exclusive, never sold). Registered in the Duel shop's look list only when the cup goes live. */
export const CUP_LOOKS: readonly DuelShopItem[] = [
  { id: "FRAME_CUP_CHAMPION", price: 0, earnedOnly: true, cosmetic: { kind: "FRAME", color: "#ffe08a", color2: "#6a1a8a" } },
  { id: "BANNER_CUP_SILVER", price: 0, earnedOnly: true, cosmetic: { kind: "BANNER", color: "#dfe6ee", color2: "#3a4a6a" } },
  { id: "BANNER_CUP_BRONZE", price: 0, earnedOnly: true, cosmetic: { kind: "BANNER", color: "#d08a4a", color2: "#3a1a0a" } },
];
export const CUP_LOOK_FOR_PLACE: Record<CupPlace, string> = { 1: "FRAME_CUP_CHAMPION", 2: "BANNER_CUP_SILVER", 3: "BANNER_CUP_BRONZE" };

/** The one-of-a-kind trophy for a place in an edition, e.g. "CUP_TROPHY_E12_P1" — no one else can ever hold it. */
export function cupTrophyId(edition: number, place: CupPlace): string {
  return `CUP_TROPHY_E${edition}_P${place}`;
}

/** The prize pool once `entrants` real players have paid in. */
export function cupPool(entrants: number): number {
  if (entrants < CUP_MIN_ENTRANTS) return 0;
  return CUP_HOUSE_SEED + Math.floor(entrants * CUP_ENTRY_FREE_GEMS * (1 - CUP_HOUSE_SHARE));
}

/** The Free Gems for 1st, 2nd and 3rd from a pool (rounded down; never more than the pool). */
export function cupPayouts(pool: number): [number, number, number] {
  return [Math.floor(pool * CUP_SPLIT[0]), Math.floor(pool * CUP_SPLIT[1]), Math.floor(pool * CUP_SPLIT[2])];
}

export interface CupEntry {
  playerId: string;
  wins: number;
  draws: number;
  losses: number;
  /** Your castle HP minus the foe's, summed over your cup matches (first tie-break). */
  castleDiff: number;
  /** When the entry played its last cup match (second tie-break: earlier wins). */
  finishedAtMs: number;
}

export function cupPoints(e: Pick<CupEntry, "wins" | "draws">): number {
  return e.wins * CUP_POINTS.WIN + e.draws * CUP_POINTS.DRAW;
}

/** Best first: points, then castle difference, then who finished first. */
export function rankCup(entries: readonly CupEntry[]): CupEntry[] {
  return [...entries].sort((a, b) => cupPoints(b) - cupPoints(a) || b.castleDiff - a.castleDiff || a.finishedAtMs - b.finishedAtMs);
}

export type CupSettlement =
  | { ran: false; refundEach: number; players: string[] }
  | { ran: true; pool: number; podium: { playerId: string; place: CupPlace; freeGems: number; trophyId: string; lookId: string }[] };

/** Closes an edition: refunds everyone if too few entered, otherwise pays the podium. Only entries that played every cup match can place. */
export function settleCup(edition: number, entries: readonly CupEntry[]): CupSettlement {
  if (entries.length < CUP_MIN_ENTRANTS) return { ran: false, refundEach: CUP_ENTRY_FREE_GEMS, players: entries.map((e) => e.playerId) };
  const pool = cupPool(entries.length);
  const pay = cupPayouts(pool);
  const finished = rankCup(entries.filter((e) => e.wins + e.draws + e.losses >= CUP_MATCHES));
  const podium = finished.slice(0, 3).map((e, i) => {
    const place = (i + 1) as CupPlace;
    return { playerId: e.playerId, place, freeGems: pay[i]!, trophyId: cupTrophyId(edition, place), lookId: CUP_LOOK_FOR_PLACE[place] };
  });
  return { ran: true, pool, podium };
}
