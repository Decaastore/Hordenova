import type { BossDefinition } from "@/config/bossConfig";
import { MINI_BOSS_HP_SCALE, mainBossHp } from "@/config/bossAssault";
import { generateWaveSpawns } from "@/config/waveConfig";
import { waveHpFactor } from "@/config/waveBudget";
import { getScaledEnemyStats } from "@/config/enemyStats";
import { getEndgameBossHpMultiplierBonus } from "@/config/phaseConfig";
import { getPointAtDistance, distance } from "@/utils/geometry";
import { getActiveMapLayout } from "@/data/mapLayouts";
import { createEnemyInstance, REGEN_SUPPRESSION_MS, type EnemyInstance } from "@/entities/Enemy";
import { tryDisableNearestTower } from "./CombatSystem";
import type { TowerInstance } from "@/entities/Tower";
import {
  MINI_SIEGE_DAMAGE_FRACTION,
  MINI_SIEGE_INTERVAL_MS,
  MINI_SIEGE_TELEGRAPH_MS,
  siegeStyleForBoss,
  THROWER_DAMAGE_FRACTION,
  THROWER_INTERVAL_MS,
  THROWER_RADIUS,
  THROWER_TELEGRAPH_MS,
  type SiegeStyle,
} from "@/config/towerAssault";
import type { Vector2 } from "@/utils/geometry";
import { BARRIER, MINI_HARDEN, ROAR, ROAR_ENRAGED_STUN_MULT, ROAR_IMMUNITY_MS } from "@/config/bossFury";
import {
  SIEGE_INTERVAL_MS,
  SIEGE_RADIUS,
  SIEGE_TELEGRAPH_MS,
  SIEGE_DAMAGE_FRACTION_OF_MAX_HP,
} from "@/config/bossSiege";

let nextBossInstanceId = 1;

/** Below this HP fraction, a boss enrages once — see tickBossAbilities. */
export const ENRAGE_HP_THRESHOLD = 0.3;
const ENRAGE_SPEED_MULTIPLIER = 1.4;
const ENRAGE_ABILITY_INTERVAL_MULTIPLIER = 0.5;
const DISABLE_RADIUS = 300;
const DISABLE_DURATION_MS = 2000;

/**
 * Builds a boss (or mini-boss) as an EnemyInstance so it flows through the
 * exact same movement/damage/status pipeline as every other enemy — only
 * the extra `boss` field marks it as special. HP baselines off a same-wave
 * Brute (the tankiest regular enemy) rather than a hardcoded number, so
 * bosses automatically scale with the same wave-difficulty curve.
 */
/** Total HP of the regular enemies of the wave before `waveNumber` — what a main boss's HP is measured against. */
export function previousWaveTotalHp(waveNumber: number): number {
  const w = Math.max(1, waveNumber - 1);
  return generateWaveSpawns(w).reduce((sum, type) => sum + getScaledEnemyStats(type, w).hp, 0) * waveHpFactor(w);
}

export function createBossInstance(def: BossDefinition, waveNumber: number, nowMs: number): EnemyInstance {
  const bruteBaseline = getScaledEnemyStats("BRUTE", waveNumber);
  const start = getPointAtDistance(getActiveMapLayout().path, 0);
  // CORREÇÃO DE REQUISITOS (BOSS STALL FIX) — a small, bounded, ever-so-
  // slowly-growing multiplier on top of the boss's normal HP baseline once
  // the post-130 endgame rotation is underway (1 = no change everywhere
  // else) — see phaseConfig.ts's own doc comment for the full rationale.
  // Main bosses follow the regular waves (config/bossAssault.ts); mini-bosses keep the Brute-based formula.
  const hp = def.isMainBoss
    ? mainBossHp(def.id, previousWaveTotalHp(waveNumber))
    : Math.round(bruteBaseline.hp * def.hpMultiplierVsBrute * getEndgameBossHpMultiplierBonus(waveNumber) * MINI_BOSS_HP_SCALE);

  return {
    id: `boss-${nextBossInstanceId++}`,
    type: def.isMainBoss ? "BRUTE" : "SHIELDBEARER",
    hp,
    maxHp: hp,
    baseSpeed: def.speed,
    goldReward: def.goldReward,
    damageReduction: def.resistance,
    regenPerSecond: hp * def.regenPercentPerSecond,
    distanceTraveled: 0,
    position: start.position,
    direction: start.direction,
    slow: null,
    burn: null,
    ccResistanceStacks: 0,
    ccResistanceDecayRemainingMs: 0,
    msSinceLastDamage: REGEN_SUPPRESSION_MS,
    boss: {
      bossId: def.id,
      nameKey: def.i18nKey,
      isMainBoss: def.isMainBoss,
      ability: def.ability,
      abilityIntervalMs: def.abilityIntervalMs,
      baseDamageReduction: def.resistance,
      shieldUntilMs: null,
      nextAbilityAtMs: nowMs + def.abilityIntervalMs,
      enraged: false,
      // Master Implementation Pass spec section 13, widened by ATAQUES
      // CONTRA AS TORRES: mini-bosses siege too, less often and lighter
      // (config/towerAssault.ts), each boss with its own style.
      nextSiegeAtMs: nowMs + (def.isMainBoss ? SIEGE_INTERVAL_MS : MINI_SIEGE_INTERVAL_MS),
      siegeStyle: siegeStyleForBoss(def.id),
      siegeTelegraphRemainingMs: 0,
      siegeTargetTowerId: null,
      nextRoarAtMs: nowMs + ROAR[def.isMainBoss ? "main" : "mini"].firstMs,
      roarTelegraphRemainingMs: 0,
      roarTelegraphTotalMs: 0,
      roarRadius: ROAR[def.isMainBoss ? "main" : "mini"].radius,
      roarSinceMs: 99_999,
      barrierUntilMs: null,
      barrierUsed: false,
    },
  };
}

/** What a boss's fury did this tick, for the caller's audio/VFX (null fields = nothing happened). */
export interface BossFuryEvent {
  /** Towers a roar stunned this tick. */
  roarStunned: string[] | null;
  /** True on the tick the roar wind-up starts. */
  roarWindup: boolean;
  /** True on the tick a barrier / harden goes up. */
  barrierUp: boolean;
  /** Guards the barrier called. */
  summons: EnemyInstance[];
}

/**
 * BOSS FURY (config/bossFury.ts) — the stun roar and the phase barrier /
 * mini-boss harden. Independent of the ability and siege cadences.
 */
export function tickBossFury(boss: EnemyInstance, nowMs: number, dtMs: number, waveNumber: number, towers: readonly TowerInstance[]): BossFuryEvent {
  const ev: BossFuryEvent = { roarStunned: null, roarWindup: false, barrierUp: false, summons: [] };
  const state = boss.boss;
  if (!state || state.nextRoarAtMs === undefined) return ev;
  const cfg = ROAR[state.isMainBoss ? "main" : "mini"];
  state.roarSinceMs = Math.min(99_999, (state.roarSinceMs ?? 99_999) + dtMs);

  // ---- the barrier / harden: once, when the HP threshold is crossed
  const hpFrac = boss.maxHp > 0 ? boss.hp / boss.maxHp : 1;
  const b = state.isMainBoss ? BARRIER : MINI_HARDEN;
  if (!state.barrierUsed && !state.exhausted && hpFrac > 0 && hpFrac <= b.hpFraction) {
    state.barrierUsed = true;
    state.barrierUntilMs = nowMs + b.durationMs;
    boss.damageReduction = Math.max(boss.damageReduction, b.damageReduction);
    ev.barrierUp = true;
    if (state.isMainBoss) {
      for (let i = 0; i < BARRIER.guards; i++) ev.summons.push(createEnemyInstance("SHIELDBEARER", waveNumber));
      // the barrier goes up with a roar: start the wind-up now
      if (!state.roarTelegraphRemainingMs) state.nextRoarAtMs = nowMs;
    }
  }
  if (state.barrierUntilMs != null && nowMs >= state.barrierUntilMs) {
    state.barrierUntilMs = null;
    boss.damageReduction = state.shieldUntilMs !== null ? Math.max(state.baseDamageReduction, 0.85) : state.baseDamageReduction;
  }

  // ---- the roar: wind-up, then the stun
  if ((state.roarTelegraphRemainingMs ?? 0) > 0) {
    state.roarTelegraphRemainingMs = Math.max(0, state.roarTelegraphRemainingMs! - dtMs);
    if (state.roarTelegraphRemainingMs > 0) return ev;
    const stunMs = Math.round(cfg.stunMs * (state.enraged ? ROAR_ENRAGED_STUN_MULT : 1));
    const inRange = towers
      .filter((t) => !(t.roarImmuneMs && t.roarImmuneMs > 0) && distance(boss.position, t.position) <= cfg.radius)
      .sort((a, c) => distance(boss.position, a.position) - distance(boss.position, c.position))
      .slice(0, cfg.maxTowers);
    for (const t of inRange) {
      t.disabledRemainingMs = Math.max(t.disabledRemainingMs, stunMs);
      t.roarStunMs = stunMs;
      t.roarImmuneMs = stunMs + ROAR_IMMUNITY_MS;
    }
    state.roarSinceMs = 0;
    state.nextRoarAtMs = nowMs + cfg.intervalMs;
    ev.roarStunned = inRange.map((t) => t.id);
    return ev;
  }
  if (nowMs >= state.nextRoarAtMs) {
    state.roarTelegraphRemainingMs = cfg.telegraphMs;
    state.roarTelegraphTotalMs = cfg.telegraphMs;
    state.roarRadius = cfg.radius;
    ev.roarWindup = true;
  }
  return ev;
}

export interface SiegeHitEvent {
  targetTowerId: string;
  rawDamage: number;
  /** ATAQUES CONTRA AS TORRES — how the hit lands (config/towerAssault.ts) and where it came from. */
  style: SiegeStyle;
  from: Vector2;
}

/** The telegraph length for a boss's siege — main bosses use config/bossSiege.ts, mini-bosses config/towerAssault.ts. */
export function siegeTelegraphTotalMs(isMainBoss: boolean): number {
  return isMainBoss ? SIEGE_TELEGRAPH_MS : MINI_SIEGE_TELEGRAPH_MS;
}

/**
 * Advances a boss's Siege Attack cadence — fully independent of
 * tickBossAbilities' own cadence above. Two-phase: first picks the nearest
 * in-range tower and starts a telegraph (spec: "com telegraph" — never an
 * instant, unreadable hit), then resolves the actual hit once the
 * telegraph expires. Returns a SiegeHitEvent only on the tick the hit
 * actually lands (so the caller can apply damage/VFX/SFX exactly once),
 * null every other tick.
 */
export function tickBossSiege(
  boss: EnemyInstance,
  nowMs: number,
  dtMs: number,
  towers: readonly TowerInstance[],
  /** DIRETOR DA HORDA — damage each tower dealt to bosses; the siege goes for the worst offender in range (nearest when none has hurt it yet). */
  damageByTower?: ReadonlyMap<string, number>,
): SiegeHitEvent | null {
  const state = boss.boss;
  if (!state || state.nextSiegeAtMs === null) return null;

  // Phase 2: a telegraph is already running — count it down, resolve on expiry.
  if (state.siegeTelegraphRemainingMs > 0) {
    state.siegeTelegraphRemainingMs = Math.max(0, state.siegeTelegraphRemainingMs - dtMs);
    if (state.siegeTelegraphRemainingMs > 0) return null;

    const targetTowerId = state.siegeTargetTowerId;
    state.siegeTargetTowerId = null;
    if (!targetTowerId) return null;
    const target = towers.find((t) => t.id === targetTowerId);
    if (!target) return null; // the tower could have been sold/removed mid-telegraph in a future build — never crash on a stale id
    const fraction = state.isMainBoss ? SIEGE_DAMAGE_FRACTION_OF_MAX_HP : MINI_SIEGE_DAMAGE_FRACTION;
    return { targetTowerId, rawDamage: target.maxHp * fraction, style: state.siegeStyle ?? "CRUSH", from: { ...boss.position } };
  }

  // Phase 1: due for a new siege — find the nearest tower in range and start telegraphing.
  if (nowMs < state.nextSiegeAtMs) return null;
  state.nextSiegeAtMs = nowMs + (state.isMainBoss ? SIEGE_INTERVAL_MS : MINI_SIEGE_INTERVAL_MS);

  let nearest: TowerInstance | null = null;
  let nearestDistance = Infinity;
  let worst: TowerInstance | null = null;
  let worstDamage = 0;
  for (const tower of towers) {
    const d = distance(boss.position, tower.position);
    if (d > SIEGE_RADIUS) continue;
    const dealt = damageByTower?.get(tower.id) ?? 0;
    if (dealt > worstDamage) {
      worst = tower;
      worstDamage = dealt;
    }
    if (d >= nearestDistance) continue;
    nearest = tower;
    nearestDistance = d;
  }
  if (worst) nearest = worst;
  if (nearest) {
    state.siegeTargetTowerId = nearest.id;
    state.siegeTelegraphRemainingMs = siegeTelegraphTotalMs(state.isMainBoss);
  }
  return null;
}

/**
 * ATAQUES CONTRA AS TORRES — the Elite Thrower's boulder: same two-phase
 * shape as tickBossSiege (pick the nearest tower in reach and telegraph,
 * then land the hit), on its own shorter cadence. A thrower with no tower
 * in reach just keeps walking and tries again a moment later.
 */
export function tickEliteThrower(enemy: EnemyInstance, nowMs: number, dtMs: number, towers: readonly TowerInstance[]): SiegeHitEvent | null {
  const state = enemy.thrower;
  if (!state) return null;
  if (state.telegraphRemainingMs > 0) {
    state.telegraphRemainingMs = Math.max(0, state.telegraphRemainingMs - dtMs);
    if (state.telegraphRemainingMs > 0) return null;
    const targetTowerId = state.targetTowerId;
    state.targetTowerId = null;
    const target = targetTowerId ? towers.find((t) => t.id === targetTowerId) : undefined;
    if (!target || !targetTowerId) return null;
    return { targetTowerId, rawDamage: target.maxHp * THROWER_DAMAGE_FRACTION, style: "CRUSH", from: { ...enemy.position } };
  }
  if (nowMs < state.nextThrowAtMs) return null;
  let nearest: TowerInstance | null = null;
  let nearestDistance = Infinity;
  for (const tower of towers) {
    const d = distance(enemy.position, tower.position);
    if (d > THROWER_RADIUS || d >= nearestDistance) continue;
    nearest = tower;
    nearestDistance = d;
  }
  if (!nearest) {
    state.nextThrowAtMs = nowMs + 600;
    return null;
  }
  state.nextThrowAtMs = nowMs + THROWER_INTERVAL_MS;
  state.targetTowerId = nearest.id;
  state.telegraphRemainingMs = THROWER_TELEGRAPH_MS;
  return null;
}

/** A tower about to be hit — what the renderers draw the warning from. `progress` runs 0 → 1 as the hit gets closer. */
export interface SiegeWarning {
  towerId: string;
  from: Vector2;
  progress: number;
  style: SiegeStyle;
}

/** Every telegraphed hit currently aimed at a tower (bosses, mini-bosses and Elite Throwers). */
export function collectSiegeWarnings(enemies: readonly EnemyInstance[]): SiegeWarning[] {
  const out: SiegeWarning[] = [];
  for (const e of enemies) {
    const b = e.boss;
    if (b && b.siegeTargetTowerId && b.siegeTelegraphRemainingMs > 0) {
      const total = siegeTelegraphTotalMs(b.isMainBoss);
      out.push({ towerId: b.siegeTargetTowerId, from: e.position, progress: Math.min(1, Math.max(0, 1 - b.siegeTelegraphRemainingMs / total)), style: b.siegeStyle ?? "CRUSH" });
    }
    const t = e.thrower;
    if (t && t.targetTowerId && t.telegraphRemainingMs > 0) {
      out.push({ towerId: t.targetTowerId, from: e.position, progress: Math.min(1, Math.max(0, 1 - t.telegraphRemainingMs / THROWER_TELEGRAPH_MS)), style: "CRUSH" });
    }
  }
  return out;
}

/**
 * Advances a boss's ability cadence. Returns any enemies the ability
 * summons this tick (empty otherwise) — the caller is responsible for
 * pushing them into the live enemies array, same as any other spawn.
 *
 * Enrage (spec section 8/9 — "múltiplas fases" / a fight has to escalate,
 * not just be a bigger HP bar): triggers below ENRAGE_HP_THRESHOLD for
 * EVERY boss AND every mini-boss alike — `state` only ever exists on a
 * boss/mini-boss EnemyInstance (see the `if (!state) return []` guard
 * above; a normal enemy has no `.boss` field at all and can never reach
 * this code), so every category that CAN enrage already shares this one
 * real trigger — no per-ability allowlist, no second Rage system. This is
 * also what SHIELD DURANTE O MODO ENFURECIDO (config/enrageShield.ts)
 * keys off: entities/Enemy.ts's applyDamageToEnemy reads this exact
 * `state.enraged` flag, so every Enraged mini-boss — whatever its own
 * ability — gets its Shield the instant it enrages here, not just the
 * BERSERKER archetype.
 */
export function tickBossAbilities(
  boss: EnemyInstance,
  nowMs: number,
  waveNumber: number,
  towers: readonly TowerInstance[],
): EnemyInstance[] {
  const state = boss.boss;
  if (!state) return [];

  if (state.shieldUntilMs !== null && nowMs >= state.shieldUntilMs) {
    // a phase barrier still up keeps its own (higher) reduction
    boss.damageReduction = state.barrierUntilMs != null ? Math.max(state.baseDamageReduction, BARRIER.damageReduction) : state.baseDamageReduction;
    state.shieldUntilMs = null;
  }

  if (!state.enraged && !state.exhausted && boss.maxHp > 0 && boss.hp / boss.maxHp <= ENRAGE_HP_THRESHOLD) {
    state.enraged = true;
    boss.baseSpeed *= ENRAGE_SPEED_MULTIPLIER;
    state.abilityIntervalMs = Math.round(state.abilityIntervalMs * ENRAGE_ABILITY_INTERVAL_MULTIPLIER);
    state.nextAbilityAtMs = Math.min(state.nextAbilityAtMs, nowMs + state.abilityIntervalMs);
  }

  if (nowMs < state.nextAbilityAtMs) return [];
  state.nextAbilityAtMs = nowMs + state.abilityIntervalMs;

  switch (state.ability) {
    case "SHIELD": {
      boss.damageReduction = Math.max(boss.damageReduction, 0.85);
      state.shieldUntilMs = nowMs + 2500;
      return [];
    }
    case "SUMMON": {
      return [createEnemyInstance("CRAWLER", waveNumber), createEnemyInstance("CRAWLER", waveNumber)];
    }
    case "DISABLE": {
      tryDisableNearestTower(boss.position, DISABLE_RADIUS, DISABLE_DURATION_MS, towers);
      return [];
    }
    case "REGEN":
    case "BERSERKER":
    case "NONE":
    default:
      return [];
  }
}
