/**
 * ATAQUES CONTRA AS TORRES (Dec 2026, owner's call): common enemies never
 * hit towers — only the Elite Thrower, Mini-Bosses and Bosses do, each hit
 * telegraphed on the target tower first, and a tower is NEVER destroyed: at
 * 0 HP it only goes dark for a few seconds (config/bossSiege.ts's
 * SIEGE_DISABLE_ON_DEPLETION_MS). Repairing costs run Gold, never Gems.
 *
 * Every attacker hits with a STYLE that gives the fight its own identity:
 *  CRUSH  — one heavy blow (the classic siege hit).
 *  FREEZE — a lighter blow that also freezes the tower solid for a moment.
 *  BURN   — a lighter blow that sets the tower burning for a few seconds.
 *  CURSE  — a lighter blow that slows the tower's attacks for a while.
 * The style only changes HOW the damage arrives; each style's total is
 * close to a CRUSH hit's so no boss is secretly harder than its tuning.
 */
import type { TowerInstance } from "@/entities/Tower";
import { getTowerLevelStats, TOWER_DEFINITIONS } from "./towerStats";

export type SiegeStyle = "CRUSH" | "FREEZE" | "BURN" | "CURSE";

/** Share of the raw hit (maxHp × fraction) that lands on impact, per style. */
export const STYLE_HIT_SHARE: Record<SiegeStyle, number> = { CRUSH: 1, FREEZE: 0.4, BURN: 0.35, CURSE: 0.5 };
/** FREEZE: how long the tower is frozen (can't attack). */
export const FREEZE_MS = 2500;
/** BURN: share of the raw hit dealt over BURN_MS while the tower burns. */
export const BURN_SHARE = 0.75;
export const BURN_MS = 5000;
/** CURSE: how long, and how much the tower's attack speed is multiplied by meanwhile. */
export const CURSE_MS = 6000;
export const CURSE_ATTACK_SPEED_MULT = 0.7;

/** Mini-bosses siege too, but less often and lighter than a main boss (config/bossSiege.ts has the main-boss numbers). */
export const MINI_SIEGE_INTERVAL_MS = 20_000;
export const MINI_SIEGE_TELEGRAPH_MS = 1100;
export const MINI_SIEGE_DAMAGE_FRACTION = 0.25;

/** ELITE THROWER — an Elite that hurls boulders at the nearest tower near the road. */
export const THROWER_FIRST_THROW_MS = 3500;
export const THROWER_INTERVAL_MS = 8000;
export const THROWER_TELEGRAPH_MS = 1300;
export const THROWER_RADIUS = 240;
export const THROWER_DAMAGE_FRACTION = 0.3;

/** Elite waves alternate: even waves bring the Thrower, odd waves the classic regenerating Elite. */
export function isThrowerEliteWave(waveNumber: number): boolean {
  return waveNumber % 2 === 0;
}

/** Each boss's signature way of hitting a tower (unlisted ids: CRUSH). */
const BOSS_SIEGE_STYLE: Record<string, SiegeStyle> = {
  // main bosses
  "molten-colossus": "BURN",
  "glacial-sovereign": "FREEZE",
  "grave-tyrant": "CURSE",
  "abyssal-maw": "CURSE",
  "aether-drake-elder": "BURN",
  "crystal-behemoth-prime": "FREEZE",
  "abyssal-warden-eternal": "CURSE",
  "ashen-colossus-forsaken": "BURN",
  "moonroot-matriarch-elder": "CURSE",
  "cathedral-abomination-apex": "CURSE",
  "leviathan-elder": "FREEZE",
  // mini-bosses
  "ashfen-warlord": "BURN",
  "gloom-jammer": "CURSE",
  "aether-drake": "BURN",
  "crystal-behemoth": "FREEZE",
  "abyssal-warden": "CURSE",
  "ashen-colossus": "BURN",
  "moonroot-matriarch": "CURSE",
  "cathedral-abomination": "CURSE",
  "leviathan-spawn": "FREEZE",
};

export function siegeStyleForBoss(bossId: string): SiegeStyle {
  return BOSS_SIEGE_STYLE[bossId] ?? "CRUSH";
}

/** Gold to fully repair a tower: scales with how hurt it is and how far it was built up; lingering fire/curse/ice adds a small flat fee. 0 = nothing to repair. */
export function getRepairCost(tower: TowerInstance): number {
  const missing = Math.max(0, tower.maxHp - tower.hp) / Math.max(1, tower.maxHp);
  const ailing = (tower.siegeBurn?.remainingMs ?? 0) > 0 || (tower.cursedRemainingMs ?? 0) > 0 || tower.disabledRemainingMs > 0;
  if (missing < 0.01 && !ailing) return 0;
  const worth = TOWER_DEFINITIONS[tower.type].buildCost + getTowerLevelStats(tower.type, tower.level).damage * 2;
  return Math.max(5, Math.ceil(missing * worth * 0.6 + (ailing ? 10 : 0)));
}
