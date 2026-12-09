import type { TargetMode } from "@/config/targetMode";
import { ITEM_CRIT_MULTIPLIER, MARK_DURATION_MS, MARK_EVERY_HITS } from "@/config/itemRolls";
import {
  disableTower,
  getEquippedSkinGameplayEffect,
  getTowerMuzzleOffset,
  getTowerStats,
  isTowerReadyForSpecial,
  gainTowerMana,
  isTowerReadyToAttack,
  resetTowerCooldown,
  spendTowerMana,
  tickTowerCooldown,
  tickTowerSurvivalRegen,
  type TowerInstance,
} from "@/entities/Tower";
import { bossWeakness, WEAKNESS_DAMAGE_MULTIPLIER } from "@/config/bossAssault";
import {
  applyBurn,
  applyDamageToEnemy,
  applySlow,
  isEnemyDead,
  type EnemyInstance,
} from "@/entities/Enemy";
import { createProjectile, type ProjectileInstance } from "@/entities/Projectile";
import { getTowerSpecialAtLevel, type TowerSpecial, type TowerType } from "@/config/towerStats";
import { applySpecializationToSpecial } from "@/config/specializations";
import { applyMasteryToSpecial } from "@/config/towerMastery";
import { ENEMY_DEFINITIONS } from "@/config/enemyStats";
import { FROSTBORN_SPECIAL, INFERNO_SPECIAL, IRONWOOD_SPECIAL, STORMCALLER_SPECIAL } from "@/config/towerSpecials";
import { MANA_PER_KILL, manaForAttack } from "@/config/towerMana";
import { FUSION_BURN_SHARE, FUSION_CHAIN_FALLOFF, FUSION_CHAIN_TARGETS, FUSION_CRIT_SHARE, FUSION_SLOW_SHARE } from "@/config/towerFusion";
import { distance, type Vector2 } from "@/utils/geometry";

/**
 * Damage/status resolution only. Does NOT decide who died or award gold —
 * that is a bookkeeping concern the engine handles once per tick after
 * combat AND enemy movement (burn ticks also kill enemies) have both run,
 * so a kill is never attributed twice.
 */

/** One instance of a tower dealing damage — feeds BattleDiagnostics' failure-report recommendations. */
export interface DamageEvent {
  towerId: string;
  towerType: TowerType;
  enemyId: string;
  amount: number;
  /** The target's damageReduction at the moment of the hit — flags "high resistance" fights for diagnostics. */
  targetDamageReduction: number;
  /** True only for the hit that just froze the target (100% slow, not a partial one) — purely descriptive, read by GameEngine's audio layer to fire the "real freeze" SFX exactly once per freeze (Audio spec section 3), never derived from damage math. */
  isFreeze?: boolean;
  /** True only when this exact hit rolled a REAL critical (Ironwood's `Math.random() < critChance`) — read by the floating-damage-number system for crit styling. Never inferred from the resulting damage amount; every other tower type simply omits this (defaults false). */
  isCrit?: boolean;
}

export interface CombatTickResult {
  projectiles: ProjectileInstance[];
  damageEvents: DamageEvent[];
}

/**
 * Who a tower shoots, by the player's target choice (config/targetMode.ts):
 *  - BOSS_FIRST (default): the main boss, then a mini-boss, so neither goes
 *    unhurt while weaker creatures walk ahead; otherwise the creature furthest
 *    along the road.
 *  - MINIBOSS_FIRST: a mini-boss, then the main boss, then the furthest along.
 *  - PROTECT_CASTLE: whoever is furthest along the road (closest to the
 *    castle), bosses included, no preference.
 *  - TOUGHEST: the enemy with the most HP left; ties go to the furthest along.
 * Splash, chains and specials still hit everything around the target.
 */
export function findPrimaryTarget(
  origin: Vector2,
  range: number,
  enemies: readonly EnemyInstance[],
  mode: TargetMode = "BOSS_FIRST",
): EnemyInstance | null {
  let best: EnemyInstance | null = null;
  let bestRank = -1;
  for (const enemy of enemies) {
    if (isEnemyDead(enemy)) continue;
    if (distance(origin, enemy.position) > range) continue;
    const rank = targetRank(enemy, mode);
    if (!best || rank > bestRank || (rank === bestRank && enemy.distanceTraveled > best.distanceTraveled)) {
      best = enemy;
      bestRank = rank;
    }
  }
  return best;
}

function targetRank(enemy: EnemyInstance, mode: TargetMode): number {
  switch (mode) {
    case "MINIBOSS_FIRST":
      return enemy.boss ? (enemy.boss.isMainBoss ? 1 : 2) : 0;
    case "PROTECT_CASTLE":
      return 0;
    case "TOUGHEST":
      return enemy.hp;
    default:
      return enemy.boss ? (enemy.boss.isMainBoss ? 2 : 1) : 0;
  }
}

function findNearestUnhit(
  origin: Vector2,
  range: number,
  enemies: readonly EnemyInstance[],
  exclude: ReadonlySet<string>,
): EnemyInstance | null {
  let best: EnemyInstance | null = null;
  let bestDistance = Infinity;
  for (const enemy of enemies) {
    if (isEnemyDead(enemy) || exclude.has(enemy.id)) continue;
    const d = distance(origin, enemy.position);
    if (d > range) continue;
    if (d < bestDistance) {
      best = enemy;
      bestDistance = d;
    }
  }
  return best;
}

/**
 * DISABLER-archetype enemies (regular type or a mini-boss with the DISABLE
 * ability) periodically jam the nearest tower — spec section 3's "the
 * enemy interferes with the build itself, not just its own stats". Shared
 * by both call sites (GameEngine, per regular DISABLER enemy) and
 * BossManager's DISABLE ability case) so there's one implementation of
 * "find and jam the nearest tower", not two.
 */
export function tryDisableNearestTower(
  origin: Vector2,
  radius: number,
  durationMs: number,
  towers: readonly TowerInstance[],
): void {
  let nearest: TowerInstance | null = null;
  let nearestDistance = Infinity;
  for (const tower of towers) {
    const d = distance(origin, tower.position);
    if (d > radius || d >= nearestDistance) continue;
    nearest = tower;
    nearestDistance = d;
  }
  if (nearest) disableTower(nearest, durationMs);
}

/** Ticks every regular DISABLER-type enemy's jam cooldown, triggering `tryDisableNearestTower` when due. Mini-boss DISABLE is handled separately by BossManager (it already has its own ability-cadence ticking). */
export function tickEnemyDisableAbilities(
  enemies: readonly EnemyInstance[],
  towers: readonly TowerInstance[],
  nowMs: number,
): void {
  for (const enemy of enemies) {
    if (enemy.type !== "DISABLER" || !enemy.disablerState || isEnemyDead(enemy)) continue;
    if (nowMs < enemy.disablerState.nextTriggerAtMs) continue;

    const def = ENEMY_DEFINITIONS.DISABLER;
    enemy.disablerState.nextTriggerAtMs = nowMs + (def.disablerIntervalMs ?? 4000);
    tryDisableNearestTower(enemy.position, def.disablerRadius ?? 260, def.disablerDurationMs ?? 1500, towers);
  }
}

export function tickCombat(
  towers: readonly TowerInstance[],
  enemies: readonly EnemyInstance[],
  dtMs: number,
  // U1 (v1.0 infinite-progression freeze): the current wave, used ONLY to
  // look up the windowed Main-Boss damage bump below. Defaults to a value
  // outside the [300,800] window so every existing/omitted call site keeps
  // its exact prior behavior (bump === 1, unconditionally).
  waveNumber = 0,
  /** TOWER MANA — while true no special fires and mana keeps charging past full (config/towerMana.ts). */
  specialsHeld = false,
  /** A HORDA QUE APRENDE — damage-taken multiplier per tower element (config/hordeAdaptation.ts); omitted = no adaptation. */
  damageTakenMultiplier?: Readonly<Record<TowerType, number>>,
  /** ALVO DAS TORRES — who every tower aims at (config/targetMode.ts); omitted = the default, boss first. */
  targetMode: TargetMode = "BOSS_FIRST",
): CombatTickResult {
  const projectiles: ProjectileInstance[] = [];
  const damageEvents: DamageEvent[] = [];
  // LENDÁRIO — marks fade with the (speed-scaled) combat clock
  for (const enemy of enemies) {
    if (enemy.markRemainingMs && enemy.markRemainingMs > 0) {
      enemy.markRemainingMs = Math.max(0, enemy.markRemainingMs - dtMs);
      if (enemy.markRemainingMs === 0) enemy.markPct = 0;
    }
  }

  const dealDamage = (
    tower: TowerInstance,
    enemy: EnemyInstance,
    rawDamage: number,
    armorPenetration = 0,
    isCrit = false,
  ): DamageEvent => {
    const targetDamageReduction = enemy.damageReduction;
    // U1: a direct multiplier on the player's effective damage against the
    // Main Boss only — never applied to Boss HP, never to a mini-boss or
    // any normal enemy. See config/bossPowerBudget.ts.
    // (the old windowed main-boss damage bump is no longer applied: under the
    // BOSS SIEGE rules a boss's wounds stay, see config/bossAssault.ts)
    void waveNumber;
    let effectiveDamage = rawDamage * (damageTakenMultiplier?.[tower.type] ?? 1);
    // BOSS SIEGE — the boss's weakness tower hits harder and goes through
    // its ability shield (config/bossAssault.ts).
    if (enemy.boss?.isMainBoss && bossWeakness(enemy.boss.bossId) === tower.type) {
      effectiveDamage *= WEAKNESS_DAMAGE_MULTIPLIER;
      if (enemy.boss.shieldUntilMs !== null && enemy.damageReduction > enemy.boss.baseDamageReduction) {
        armorPenetration = Math.max(armorPenetration, 1 - enemy.boss.baseDamageReduction / enemy.damageReduction);
      }
    }
    // Items in the tower's slots: bonus damage against bosses and mini-bosses, and a chance to crit for any tower.
    const items = tower.itemBonus;
    if (items) {
      if (enemy.boss && items.bossDamagePct > 0) effectiveDamage *= 1 + items.bossDamagePct / 100;
      if (!isCrit && items.critChancePct > 0 && Math.random() < items.critChancePct / 100) {
        effectiveDamage *= ITEM_CRIT_MULTIPLIER;
        isCrit = true;
      }
    }
    // LENDÁRIO — a marked enemy takes more from every tower
    if (enemy.markRemainingMs && enemy.markRemainingMs > 0 && enemy.markPct) effectiveDamage *= 1 + enemy.markPct / 100;
    if (items?.markPct && items.markPct > 0) {
      tower.markHitCount = (tower.markHitCount ?? 0) + 1;
      if (tower.markHitCount >= MARK_EVERY_HITS) {
        tower.markHitCount = 0;
        enemy.markPct = Math.max(enemy.markRemainingMs ? (enemy.markPct ?? 0) : 0, items.markPct);
        enemy.markRemainingMs = MARK_DURATION_MS;
      }
    }
    const wasAlive = !isEnemyDead(enemy);
    const actual = applyDamageToEnemy(enemy, effectiveDamage, armorPenetration);
    // TOWER MANA — a kill feeds the tower that landed it.
    if (wasAlive && isEnemyDead(enemy)) gainTowerMana(tower, MANA_PER_KILL, specialsHeld);
    const event: DamageEvent = {
      towerId: tower.id,
      towerType: tower.type,
      enemyId: enemy.id,
      amount: actual,
      targetDamageReduction,
      isCrit,
    };
    damageEvents.push(event);
    return event;
  };

  for (const tower of towers) {
    tickTowerCooldown(tower, dtMs);
    tickTowerSurvivalRegen(tower, dtMs);

    // Normal attack — unchanged cadence/logic. No longer `continue`s the
    // whole tower on a miss/no-target: the Special Attack block below is a
    // fully independent cooldown (Master Implementation spec section
    // 26-28) and must still get its own chance to fire on the same tick
    // even when the normal attack isn't ready or has nothing to hit.
    if (isTowerReadyToAttack(tower)) {
      // TOWER MANA — every normal attack that finds a target charges the special.
      if (resolveNormalAttack(tower, enemies, dealDamage, projectiles, targetMode)) {
        gainTowerMana(tower, manaForAttack(tower.type, tower.msSinceAttack, getTowerStats(tower).attackSpeed), specialsHeld);
        tower.msSinceAttack = 0;
      }
    }

    if (isTowerReadyForSpecial(tower, specialsHeld)) {
      resolveSpecialAttack(tower, enemies, dealDamage, projectiles, targetMode);
    }
  }

  return { projectiles, damageEvents };
}

function resolveNormalAttack(
  tower: TowerInstance,
  enemies: readonly EnemyInstance[],
  dealDamage: (tower: TowerInstance, enemy: EnemyInstance, rawDamage: number, armorPenetration?: number, isCrit?: boolean) => DamageEvent,
  projectiles: ProjectileInstance[],
  targetMode: TargetMode = "BOSS_FIRST",
): boolean {
  const stats = getTowerStats(tower);
  const target = findPrimaryTarget(tower.position, stats.range, enemies, targetMode);
  if (!target) return false;

  // TOWER PRESENTATION PASS — see getTowerMuzzleOffset's own doc comment.
  // Purely cosmetic (the ProjectileInstance `from` point): every distance/
  // range check above and below still uses `tower.position` directly.
  const muzzle = getTowerMuzzleOffset(tower);

  resetTowerCooldown(tower);
  const special = applyMasteryToSpecial(
    applySpecializationToSpecial(
      getTowerSpecialAtLevel(tower.type, tower.level, getEquippedSkinGameplayEffect(tower)),
      tower.specializationId,
      tower.specializationLevel,
    ),
    tower.masteryLevel,
  );

  {
    if (special.type === "IRONWOOD") {
      const bossMult = (enemy: EnemyInstance) => (enemy.boss ? special.bossDamageMultiplier : 1);
      const armorPen = special.bonusArmorPenetration ?? 0;
      const isCrit = Math.random() < special.critChance;
      dealDamage(tower, target, stats.damage * (isCrit ? special.critMultiplier : 1) * bossMult(target), armorPen, isCrit);
      projectiles.push(createProjectile(tower.type, muzzle, target.position, [], false, undefined, tower.equippedSkinId));

      // Extra projectiles (unlocked at level 10/20, see towerStats.ts, plus
      // an optional specialization bonus — see config/specializations.ts)
      // hit additional nearby targets instead of piling more damage onto
      // one — a real behavior change, not just a bigger number.
      const alreadyHit = new Set<string>([target.id]);
      const totalProjectiles = stats.projectileCount + (special.bonusProjectiles ?? 0);
      for (let i = 1; i < totalProjectiles; i++) {
        const extra = findNearestUnhit(tower.position, stats.range, enemies, alreadyHit);
        if (!extra) break;
        const extraCrit = Math.random() < special.critChance;
        dealDamage(tower, extra, stats.damage * (extraCrit ? special.critMultiplier : 1) * bossMult(extra), armorPen, extraCrit);
        projectiles.push(createProjectile(tower.type, muzzle, extra.position, [], false, undefined, tower.equippedSkinId));
        alreadyHit.add(extra.id);
      }
    } else if (special.type === "INFERNO") {
      const comboMult = special.burningComboDamageMultiplier ?? 0;
      for (const enemy of enemies) {
        if (isEnemyDead(enemy)) continue;
        if (distance(target.position, enemy.position) > special.aoeRadius) continue;
        // Detonator specialization: a hit landing on an already-burning
        // target deals bonus impact damage — an "explosion" flavor that
        // reuses the existing burn-flag check instead of a new kill-time hook.
        const mult = enemy.burn ? 1 + comboMult : 1;
        dealDamage(tower, enemy, stats.damage * mult);
        applyBurn(enemy, special.burnDamagePerSecond, special.burnDurationMs, special.burnMaxStacks);
      }
      projectiles.push(createProjectile(tower.type, muzzle, target.position, [], false, undefined, tower.equippedSkinId));
    } else if (special.type === "FROSTBORN") {
      // Shatter specialization: bonus damage against a target that's
      // already fully frozen (a 100% slow) rather than the normal partial one.
      const frozenMult = target.slow?.percent === 1 ? 1 + (special.frozenBonusDamageMultiplier ?? 0) : 1;
      const event = dealDamage(tower, target, stats.damage * frozenMult);
      // Deep Freeze (unlocked at level 10): a chance to fully stop the
      // target instead of the normal partial slow — reuses the exact same
      // slow-effect plumbing (100% = a freeze), no new status type needed.
      const isFreeze = special.freezeChance > 0 && Math.random() < special.freezeChance;
      if (isFreeze) {
        applySlow(target, 1, special.freezeDurationMs);
        event.isFreeze = true;
      } else {
        applySlow(target, special.slowPercent, special.slowDurationMs);
      }
      projectiles.push(createProjectile(tower.type, muzzle, target.position, [], false, undefined, tower.equippedSkinId));
    } else if (special.type === "STORMCALLER") {
      const bonusFlat = special.bonusFlatDamage ?? 0;
      dealDamage(tower, target, stats.damage + bonusFlat, special.armorPenetration);

      const chainImpactPoints: Vector2[] = [];
      const alreadyHit = new Set<string>([target.id]);
      let chainOrigin = target;
      let chainDamage = stats.damage + bonusFlat;

      for (let i = 0; i < special.chainTargets; i++) {
        chainDamage *= special.chainFalloff;
        const next = findNearestUnhit(chainOrigin.position, stats.range * 0.6, enemies, alreadyHit);
        if (!next) break;
        dealDamage(tower, next, chainDamage, special.armorPenetration);
        chainImpactPoints.push(next.position);
        alreadyHit.add(next.id);
        chainOrigin = next;
      }

      projectiles.push(
        createProjectile(tower.type, muzzle, target.position, chainImpactPoints, false, undefined, tower.equippedSkinId),
      );
    }
  }
  if (tower.fusedWith) applyFusedElement(tower, tower.fusedWith, target, stats.damage, stats.range, enemies, dealDamage, projectiles, muzzle);
  return true;
}

/**
 * TORRES DE FUSÃO — the absorbed tower's element rides on every normal hit
 * of the fused tower: its burn, its chill, its lightning jumping on, or its
 * critical shot — at a share of that tower's own special at its own level
 * (config/towerFusion.ts). A second shot of that element flies alongside
 * the tower's own, so both elements read on screen.
 */
function applyFusedElement(
  tower: TowerInstance,
  fused: { type: TowerType; level: number },
  target: EnemyInstance,
  damage: number,
  range: number,
  enemies: readonly EnemyInstance[],
  dealDamage: (tower: TowerInstance, enemy: EnemyInstance, rawDamage: number, armorPenetration?: number, isCrit?: boolean) => DamageEvent,
  projectiles: ProjectileInstance[],
  muzzle: Vector2,
): void {
  if (isEnemyDead(target) && fused.type !== "STORMCALLER") return;
  const sp = getTowerSpecialAtLevel(fused.type, fused.level);
  const chain: Vector2[] = [];
  if (sp.type === "INFERNO") {
    applyBurn(target, sp.burnDamagePerSecond * FUSION_BURN_SHARE, sp.burnDurationMs, 1);
  } else if (sp.type === "FROSTBORN") {
    applySlow(target, sp.slowPercent * FUSION_SLOW_SHARE, sp.slowDurationMs);
  } else if (sp.type === "IRONWOOD") {
    if (!isEnemyDead(target) && Math.random() < sp.critChance * FUSION_CRIT_SHARE) dealDamage(tower, target, damage * (sp.critMultiplier - 1), 0, true);
  } else if (sp.type === "STORMCALLER") {
    const hit = new Set<string>([target.id]);
    let from = target;
    let jump = damage;
    for (let i = 0; i < FUSION_CHAIN_TARGETS; i++) {
      jump *= FUSION_CHAIN_FALLOFF;
      const next = findNearestUnhit(from.position, range * 0.6, enemies, hit);
      if (!next) break;
      dealDamage(tower, next, jump, sp.armorPenetration);
      chain.push(next.position);
      hit.add(next.id);
      from = next;
    }
  }
  projectiles.push(createProjectile(fused.type, muzzle, target.position, chain, false));
}

/**
 * Master Implementation spec section 26-28 — Special Attack. Fully
 * independent of `resolveNormalAttack`'s cooldown/logic above: fires on its
 * own fixed interval (config/towerSpecials.ts), with its own per-type
 * identity, using the SAME `dealDamage`/status-effect plumbing so it's
 * still subject to the real damageReduction/armorPenetration math — just a
 * much bigger, rarer hit, never a second copy of the normal attack's own
 * per-level growth curve. Note: "special" elsewhere in this file (and in
 * config/towerStats.ts's `TowerSpecial`) means the tower's per-level
 * identity stats (crit chance, aoeRadius, etc.) — an unfortunate but
 * pre-existing name collision with the player-facing "Special Attack" this
 * function resolves; kept distinct here as `ultimate`.
 */
function resolveSpecialAttack(
  tower: TowerInstance,
  enemies: readonly EnemyInstance[],
  dealDamage: (tower: TowerInstance, enemy: EnemyInstance, rawDamage: number, armorPenetration?: number, isCrit?: boolean) => DamageEvent,
  projectiles: ProjectileInstance[],
  targetMode: TargetMode = "BOSS_FIRST",
): void {
  const stats = getTowerStats(tower);
  const target = findPrimaryTarget(tower.position, stats.range, enemies, targetMode);
  if (!target) return;

  // TOWER PRESENTATION PASS — see getTowerMuzzleOffset's own doc comment.
  const muzzle = getTowerMuzzleOffset(tower);

  // TOWER MANA — the whole bar is spent; a held (overcharged) bar hits harder.
  const overcharge = spendTowerMana(tower);
  const ultimate = tower.type;
  const damage = stats.damage * overcharge;

  if (ultimate === "IRONWOOD") {
    dealDamage(tower, target, damage * IRONWOOD_SPECIAL.damageMultiplier, IRONWOOD_SPECIAL.armorPenetration);
    projectiles.push({ ...createProjectile(tower.type, muzzle, target.position, [], true, undefined, tower.equippedSkinId), power: overcharge });
  } else if (ultimate === "INFERNO") {
    const infernoSpecial = getTowerSpecialAtLevel("INFERNO", tower.level, getEquippedSkinGameplayEffect(tower)) as Extract<
      TowerSpecial,
      { type: "INFERNO" }
    >;
    const radius = infernoSpecial.aoeRadius * INFERNO_SPECIAL.radiusMultiplier;
    for (const enemy of enemies) {
      if (isEnemyDead(enemy)) continue;
      if (distance(target.position, enemy.position) > radius) continue;
      dealDamage(tower, enemy, damage * INFERNO_SPECIAL.damageMultiplier);
      applyBurn(enemy, infernoSpecial.burnDamagePerSecond, infernoSpecial.burnDurationMs, infernoSpecial.burnMaxStacks);
    }
    projectiles.push({ ...createProjectile(tower.type, muzzle, target.position, [], true, undefined, tower.equippedSkinId), power: overcharge });
  } else if (ultimate === "FROSTBORN") {
    // A nova centered on the TOWER itself, not the target — every enemy in
    // range is fully frozen, not just the primary target (spec: area
    // control identity, distinct from Ironwood's single-target burst).
    for (const enemy of enemies) {
      if (isEnemyDead(enemy)) continue;
      if (distance(tower.position, enemy.position) > stats.range) continue;
      dealDamage(tower, enemy, damage * FROSTBORN_SPECIAL.damageMultiplier);
      applySlow(enemy, 1, FROSTBORN_SPECIAL.freezeDurationMs);
    }
    projectiles.push({ ...createProjectile(tower.type, muzzle, target.position, [], true, undefined, tower.equippedSkinId), power: overcharge });
  } else if (ultimate === "STORMCALLER") {
    const stormSpecial = getTowerSpecialAtLevel(
      "STORMCALLER",
      tower.level,
      getEquippedSkinGameplayEffect(tower),
    ) as Extract<TowerSpecial, { type: "STORMCALLER" }>;
    let chainDamage = damage * STORMCALLER_SPECIAL.damageMultiplier;
    dealDamage(tower, target, chainDamage, stormSpecial.armorPenetration);

    const chainImpactPoints: Vector2[] = [];
    const alreadyHit = new Set<string>([target.id]);
    let chainOrigin = target;
    const totalChain = stormSpecial.chainTargets + STORMCALLER_SPECIAL.extraChainTargets;
    for (let i = 0; i < totalChain; i++) {
      chainDamage *= stormSpecial.chainFalloff;
      const next = findNearestUnhit(chainOrigin.position, stats.range * 0.6, enemies, alreadyHit);
      if (!next) break;
      dealDamage(tower, next, chainDamage, stormSpecial.armorPenetration);
      chainImpactPoints.push(next.position);
      alreadyHit.add(next.id);
      chainOrigin = next;
    }
    projectiles.push({ ...createProjectile(tower.type, muzzle, target.position, chainImpactPoints, true, undefined, tower.equippedSkinId), power: overcharge });
  }
}
