import type { ItemInstance } from "@/entities/Item";
import { getItemDefinition, type ItemDefinition, type ItemEffect } from "./itemDefinitions";
import type { Rarity } from "./rarity";

/**
 * ATRIBUTOS SORTEADOS — every dropped copy of an item rolls its own value
 * for each effect inside a range that is shown to the player (60% to 140% of
 * the definition's listed value). Two copies of the same item can differ,
 * which is what makes a drop worth looking at and a re-roll worth paying
 * for. The range is the whole truth: no hidden weighting, a roll is uniform
 * inside it.
 *
 * Copies created before rolls existed carry no `rolls` and simply use the
 * definition's listed value — the middle of the range — so nobody's item
 * changes on update.
 */
export const ROLL_MIN_FACTOR = 0.6;
export const ROLL_MAX_FACTOR = 1.4;

/**
 * Legendary and Mythic roll in a tighter band (owner's call, Dec 2026): a top
 * item must never come out so weak that a lucky lower-rarity copy beats it.
 * With the catalog's values the worst Mythic still beats the best Legendary,
 * and the worst Legendary the best Epic (itemRolls test).
 */
export const ROLL_FACTORS: Record<Rarity, { min: number; max: number }> = {
  COMMON: { min: ROLL_MIN_FACTOR, max: ROLL_MAX_FACTOR },
  UNCOMMON: { min: ROLL_MIN_FACTOR, max: ROLL_MAX_FACTOR },
  RARE: { min: ROLL_MIN_FACTOR, max: ROLL_MAX_FACTOR },
  EPIC: { min: ROLL_MIN_FACTOR, max: ROLL_MAX_FACTOR },
  LEGENDARY: { min: 0.85, max: 1.25 },
  MYTHIC: { min: 0.85, max: 1.25 },
};

export interface EffectRange {
  min: number;
  max: number;
}

const round1 = (v: number) => Math.round(v * 10) / 10;

export function effectRange(effect: ItemEffect, rarity?: Rarity): EffectRange {
  const f = rarity ? ROLL_FACTORS[rarity] : { min: ROLL_MIN_FACTOR, max: ROLL_MAX_FACTOR };
  return { min: round1(effect.value * f.min), max: round1(effect.value * f.max) };
}

/** One rolled value per effect of the definition (uniform inside each shown range, one decimal). */
export function rollItemEffects(def: ItemDefinition, rng: () => number = Math.random): number[] {
  return def.effects.map((effect) => {
    const { min, max } = effectRange(effect, def.rarity);
    return round1(min + (max - min) * rng());
  });
}

/** The effects of this exact copy, with its own rolled values. */
export function itemEffectsOf(item: Pick<ItemInstance, "itemDefinitionId" | "rolls">): ItemEffect[] {
  const def = getItemDefinition(item.itemDefinitionId);
  if (!def) return [];
  return def.effects.map((effect, i) => ({ kind: effect.kind, value: item.rolls?.[i] ?? effect.value }));
}

/** Where this copy's roll sits inside its range, 0..1 (average over its effects) — shown as the item's "quality". */
export function itemRollQuality(item: Pick<ItemInstance, "itemDefinitionId" | "rolls">): number | null {
  const def = getItemDefinition(item.itemDefinitionId);
  if (!def || def.effects.length === 0) return null;
  const parts = def.effects.map((effect, i) => {
    const { min, max } = effectRange(effect, def.rarity);
    const v = item.rolls?.[i] ?? effect.value;
    return max > min ? (v - min) / (max - min) : 1;
  });
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}

/** Re-roll price in Gem Shards, by rarity. Items without effects can't be re-rolled. */
export const REROLL_SHARD_COST: Record<Rarity, number> = {
  COMMON: 0,
  UNCOMMON: 4,
  RARE: 8,
  EPIC: 15,
  LEGENDARY: 30,
  MYTHIC: 60,
};

export function rerollCost(item: Pick<ItemInstance, "itemDefinitionId">): number | null {
  const def = getItemDefinition(item.itemDefinitionId);
  if (!def || def.effects.length === 0) return null;
  return REROLL_SHARD_COST[def.rarity];
}

/** The combined bonus a tower gets from the items equipped in its slots (percentage points). */
export interface ItemBonus {
  damagePct: number;
  attackSpeedPct: number;
  bossDamagePct: number;
  critChancePct: number;
  /** Range bonus (talents only — no item has range today). */
  rangePct: number;
  /** LENDÁRIO — this tower marks its target every MARK_EVERY_HITS hits; the mark makes it take +markPct% from every tower. 0 = no mark. */
  markPct?: number;
  /** MÍTICO — the aura this tower GIVES to the towers around it (already folded into their damagePct by the engine). 0 = none. */
  auraDamagePct?: number;
  /** The aura this tower RECEIVES from a Mythic nearby (already inside damagePct; kept apart only to show it). */
  auraReceivedPct?: number;
}

export const NO_ITEM_BONUS: ItemBonus = { damagePct: 0, attackSpeedPct: 0, bossDamagePct: 0, critChancePct: 0, rangePct: 0 };

/** LENDÁRIO — how many hits from a marking tower between two marks. */
export const MARK_EVERY_HITS = 5;
/** LENDÁRIO — how long a mark lasts (simulated ms, scales with game speed). */
export const MARK_DURATION_MS = 3000;
/** MÍTICO — towers whose centre is within this distance (world units) of the crowned tower get its aura. */
export const AURA_RADIUS = 220;

export function itemBonusFrom(items: readonly Pick<ItemInstance, "itemDefinitionId" | "rolls">[]): ItemBonus {
  const bonus = { ...NO_ITEM_BONUS };
  for (const item of items) {
    for (const effect of itemEffectsOf(item)) {
      if (effect.kind === "TOWER_DAMAGE_PERCENT") bonus.damagePct += effect.value;
      else if (effect.kind === "TOWER_ATTACK_SPEED_PERCENT") bonus.attackSpeedPct += effect.value;
      else if (effect.kind === "BOSS_DAMAGE_PERCENT") bonus.bossDamagePct += effect.value;
      else if (effect.kind === "CRIT_CHANCE_PERCENT") bonus.critChancePct += effect.value;
      else if (effect.kind === "MARK_PERCENT") bonus.markPct = Math.max(bonus.markPct ?? 0, effect.value);
      else if (effect.kind === "AURA_DAMAGE_PERCENT") bonus.auraDamagePct = Math.max(bonus.auraDamagePct ?? 0, effect.value);
    }
  }
  return bonus;
}

/** Damage multiplier of an item-granted critical hit (towers without their own crit). */
export const ITEM_CRIT_MULTIPLIER = 1.5;
