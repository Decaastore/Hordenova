import { ENEMY_DEFINITIONS, getScaledEnemyStats, type EnemyType } from "@/config/enemyStats";
import { getPointAtDistance, type Vector2 } from "@/utils/geometry";
import { getActiveMapLayout } from "@/data/mapLayouts";
import { PORTAL_EMERGE_DISTANCE } from "@/config/gameBalance";
import { CC_DR_DECAY_MS, CC_DR_MAX_STACKS, getCcDurationMultiplier, getCcResistanceTier } from "@/config/ccResistance";
import { getEnragedShieldReduction } from "@/config/enrageShield";
import type { SiegeStyle } from "@/config/towerAssault";

/**
 * P0 root-cause fix (mini-boss HP appearing "stuck"): passive regen
 * (regenPerSecond, below) used to apply unconditionally every tick with no
 * link to recent damage. For the REGENERATOR archetype (e.g.
 * mossback-regenerator, regenPercentPerSecond 0.02) this made a LITERAL,
 * permanent 100%-damage-cancellation stalemate mathematically possible
 * whenever a build's sustained DPS-in-range was at or below the regen's
 * absolute rate — HP climbs to and then pins forever at exactly maxHp
 * (reproduced directly: locked at exactly 2115 for dozens of consecutive
 * ticks against mossback-regenerator under a deliberately weak build).
 * Suppressing regen for a short window after ANY damage (direct hit or
 * burn tick) makes that outcome impossible under real, sustained
 * multi-hit-per-second tower fire while leaving the archetype's intended
 * "needs real pressure, punishes disengagement" identity fully intact for
 * genuinely weak/interrupted fire — mirrors the CC diminishing-returns
 * decay-window pattern (CC_DR_DECAY_MS) above.
 */
export const REGEN_SUPPRESSION_MS = 1800;

export interface SlowEffect {
  percent: number; // 0..1
  remainingMs: number;
}

export interface BurnEffect {
  damagePerSecond: number;
  remainingMs: number;
  /** How many overlapping applications contributed to the current damagePerSecond — see applyBurn. */
  stacks: number;
}

/**
 * Optional boss/mini-boss metadata. Undefined for every regular enemy —
 * bosses are otherwise a normal EnemyInstance (same movement, damage,
 * status-effect pipeline), so combat/rendering code that doesn't care about
 * bosses needs zero special-casing. See engine/BossManager.ts.
 */
export interface BossState {
  bossId: string;
  /** i18n key (bosses.<nameKey>.name) — NOT a display string, see config/bossConfig.ts BossDefinition.i18nKey. */
  nameKey: string;
  isMainBoss: boolean;
  ability: "SUMMON" | "SHIELD" | "REGEN" | "DISABLE" | "BERSERKER" | "NONE";
  abilityIntervalMs: number;
  /** The enemy's normal damageReduction, restored once a SHIELD window ends. */
  baseDamageReduction: number;
  /** World-clock (performance.now()) timestamp a SHIELD window ends, or null when inactive. */
  shieldUntilMs: number | null;
  /** World-clock timestamp the next ability trigger is due. */
  nextAbilityAtMs: number;
  /** Set once the boss crosses its enrage HP threshold — see BossManager.tickBossAbilities. */
  enraged: boolean;
  /** BOSS SIEGE — a boss that comes back already badly wounded is exhausted: it no longer enrages. */
  exhausted?: boolean;

  // -------------------------------------------------------------------
  // Master Implementation Pass spec section 13 — Boss Siege Attack. A
  // separate cadence from `nextAbilityAtMs`/`ability` above (SUMMON/
  // SHIELD/DISABLE/etc never compete with this for the same cooldown).
  // Only main bosses have this (nextSiegeAtMs is null for a mini-boss) —
  // see config/bossSiege.ts's own doc comment for why the scope stops
  // there for this first pass.
  // -------------------------------------------------------------------
  /** World-clock timestamp the next siege attack may begin telegraphing, or null if this boss never sieges. */
  nextSiegeAtMs: number | null;
  /** > 0 while a siege hit is telegraphed and about to land — see BossManager.tickBossSiege. */
  siegeTelegraphRemainingMs: number;
  /** The tower a telegraphed siege will hit, or null when no siege is telegraphing right now. */
  siegeTargetTowerId: string | null;
  /** ATAQUES CONTRA AS TORRES — this boss's signature way of hitting a tower (config/towerAssault.ts). Optional so older fixtures still type-check (missing = CRUSH). */
  siegeStyle?: SiegeStyle;

  // BOSS FURY (config/bossFury.ts) — stun roar, phase barrier, mini-boss harden.
  /** World-clock time the next roar wind-up starts. */
  nextRoarAtMs?: number;
  /** > 0 while the roar is winding up (the warning ring); the stun lands when it reaches 0. */
  roarTelegraphRemainingMs?: number;
  /** The wind-up's full length and radius (for drawing the ring at the right size and pace). */
  roarTelegraphTotalMs?: number;
  roarRadius?: number;
  /** Counts up from 0 right after a roar lands (drawn as the shockwave), capped. */
  roarSinceMs?: number;
  /** The phase barrier / harden: world-clock time it ends, or null when down. */
  barrierUntilMs?: number | null;
  /** Each boss raises its barrier (or hardens) once. */
  barrierUsed?: boolean;
}

/** DISABLER-archetype enemies (regular or mini-boss) periodically jam the nearest tower — see CombatSystem.tickEnemyDisableAbilities. */
export interface DisablerState {
  nextTriggerAtMs: number;
}

export interface EnemyInstance {
  id: string;
  type: EnemyType;
  hp: number;
  maxHp: number;
  baseSpeed: number;
  goldReward: number;
  damageReduction: number;
  /** Fraction of maxHp healed per second while alive. 0 for most enemies (REGENERATOR archetype, some mini-bosses). */
  regenPerSecond: number;
  distanceTraveled: number;
  position: Vector2;
  direction: Vector2;
  slow: SlowEffect | null;
  burn: BurnEffect | null;
  /** LENDÁRIO (Olho do Guardião) — while > 0, this enemy takes +markPct% damage from every tower (CombatSystem.tickCombat). */
  markRemainingMs?: number;
  markPct?: number;
  boss?: BossState;
  disablerState?: DisablerState;
  /** ATAQUES CONTRA AS TORRES — set only on the Elite Thrower (config/towerAssault.ts): its boulder-throw cadence, telegraph and target. */
  thrower?: ThrowerState;
  /** Elite modifier applied at spawn — see BossManager-style creation in GameEngine.maybeSpawnElite. Purely a marker for rendering/rewards; its stat bumps are already baked into hp/goldReward. Castle damage is unaffected — Elite is a Normal-category enemy for CastleDamageCategory purposes (config/castleDamage.ts), the spec's 3-tier Normal/Mini-Boss/Boss split has no separate Elite tier. */
  elite?: boolean;
  /**
   * AUDITORIA E CORREÇÃO GERAL spec sections 24-25 — CC diminishing-returns
   * bookkeeping (see config/ccResistance.ts). U2 (v1.0 infinite-progression
   * freeze): every enemy, including plain ones, now resolves to at least
   * the ELITE tier, so this accumulates for all of them the same way.
   * `ccResistanceDecayRemainingMs` only ticks down while
   * `ccResistanceStacks > 0`; see advanceEnemy.
   */
  ccResistanceStacks: number;
  ccResistanceDecayRemainingMs: number;
  /**
   * Milliseconds elapsed since this enemy last took damage (direct hit or
   * burn tick) — resets to 0 on any actual damage, counts up otherwise.
   * Passive regen only applies once this reaches REGEN_SUPPRESSION_MS; see
   * the doc comment on that constant above for why this field exists.
   * Starts at REGEN_SUPPRESSION_MS so a freshly-spawned, undamaged enemy can
   * regen immediately (there is nothing to suppress yet).
   */
  msSinceLastDamage: number;
}

let nextEnemyId = 1;

/**
 * DIFICULDADE INDIVIDUAL POR JOGADOR — `difficultyMultiplier` is the ONLY
 * seam this per-player adjustment enters through. It defaults to 1 (byte-
 * for-byte the old behavior) so every existing call site/test that doesn't
 * pass it is completely unaffected. GameEngine is the only real caller that
 * passes a computed value (see engine/CombatPower.ts + config/
 * difficultyScaling.ts) — it is applied ONLY to HP, never to speed, damage
 * reduction, or gold reward, and never to a Boss/Mini-Boss (those are
 * created via GameEngine's own separate BossManager path, which never
 * calls this function with anything but the default 1).
 */
export function createEnemyInstance(type: EnemyType, waveNumber: number, difficultyMultiplier = 1): EnemyInstance {
  const stats = getScaledEnemyStats(type, waveNumber);
  const def = ENEMY_DEFINITIONS[type];
  const start = getPointAtDistance(getActiveMapLayout().path, 0);
  const hp = Math.max(1, Math.round(stats.hp * difficultyMultiplier));
  return {
    id: `enemy-${nextEnemyId++}`,
    type,
    hp,
    maxHp: hp,
    baseSpeed: stats.speed,
    goldReward: stats.goldReward,
    damageReduction: stats.damageReduction,
    regenPerSecond: stats.regenPerSecond,
    distanceTraveled: 0,
    position: start.position,
    direction: start.direction,
    slow: null,
    burn: null,
    disablerState: def.disablerIntervalMs !== undefined ? { nextTriggerAtMs: 0 } : undefined,
    ccResistanceStacks: 0,
    ccResistanceDecayRemainingMs: 0,
    msSinceLastDamage: REGEN_SUPPRESSION_MS,
  };
}

export function getEffectiveSpeed(enemy: EnemyInstance): number {
  // still climbing out of the rift: never held inside it by a slow/freeze
  if (!enemy.slow || enemy.distanceTraveled < PORTAL_EMERGE_DISTANCE) return enemy.baseSpeed;
  return enemy.baseSpeed * (1 - enemy.slow.percent);
}

export interface AdvanceResult {
  reachedEnd: boolean;
  burnDamageDealt: number;
}

/** Mutates `enemy` in place: moves it along the path and ticks status effects. */
export function advanceEnemy(enemy: EnemyInstance, dtMs: number, burnTakenMultiplier = 1): AdvanceResult {
  const dtSeconds = dtMs / 1000;
  let burnDamageDealt = 0;

  if (enemy.burn) {
    // burnTakenMultiplier: the horde's adaptation to fire (config/hordeAdaptation.ts), 1 = none.
    const tickDamage = enemy.burn.damagePerSecond * dtSeconds * burnTakenMultiplier;
    enemy.hp = Math.max(0, enemy.hp - tickDamage);
    burnDamageDealt = tickDamage;
    enemy.burn.remainingMs -= dtMs;
    if (enemy.burn.remainingMs <= 0) enemy.burn = null;
    if (tickDamage > 0) enemy.msSinceLastDamage = 0;
  }

  // See REGEN_SUPPRESSION_MS's doc comment: regen is gated behind a
  // no-recent-damage window so sustained fire can never be fully cancelled
  // out by passive healing, no matter how weak the fire is per-hit.
  if (enemy.regenPerSecond > 0 && enemy.hp > 0 && enemy.msSinceLastDamage >= REGEN_SUPPRESSION_MS) {
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.regenPerSecond * dtSeconds);
  }
  enemy.msSinceLastDamage += dtMs;

  if (enemy.slow) {
    enemy.slow.remainingMs -= dtMs;
    // `!(remainingMs > 0)` rather than `remainingMs <= 0`: also catches
    // NaN (NaN <= 0 is false, which would otherwise let a corrupted
    // duration — see applySlow's guard below — leave the enemy stuck
    // "frozen" forever, since NaN can never satisfy a <= comparison).
    if (!(enemy.slow.remainingMs > 0)) enemy.slow = null;
  }

  // AUDITORIA E CORREÇÃO GERAL spec section 25 — CC resistance decays back
  // toward baseline after a stretch without a NEW stack-increasing hit
  // (applySlow stops refreshing this once already at CC_DR_MAX_STACKS, so
  // sustained fire against an already-immune target can't hold the decay
  // clock open forever — recovery is guaranteed even under constant fire).
  if (enemy.ccResistanceStacks > 0) {
    enemy.ccResistanceDecayRemainingMs -= dtMs;
    if (!(enemy.ccResistanceDecayRemainingMs > 0)) {
      enemy.ccResistanceStacks -= 1;
      enemy.ccResistanceDecayRemainingMs = CC_DR_DECAY_MS;
    }
  }

  // Every map is crossed in the same time: speedScale shrinks/stretches the
  // distance covered per tick to the active road's length (1 on the
  // original map). See data/mapLayouts.ts.
  const layout = getActiveMapLayout();
  const distanceDelta = getEffectiveSpeed(enemy) * dtSeconds * layout.speedScale;
  enemy.distanceTraveled += distanceDelta;

  const sample = getPointAtDistance(layout.path, enemy.distanceTraveled);
  enemy.position = sample.position;
  enemy.direction = sample.direction;

  return { reachedEnd: sample.finished, burnDamageDealt };
}

/**
 * Applies `rawDamage` after the enemy's damage reduction. `armorPenetration`
 * (0..1, default 0 — every existing caller is unaffected) ignores that
 * fraction of the reduction for this hit only, without touching the
 * enemy's actual `damageReduction` field — Stormcaller's Arcane Surge is
 * the only caller that passes a non-zero value. Returns actual damage dealt.
 *
 * SHIELD DURANTE O MODO ENFURECIDO — a second, independent reduction layer
 * (config/enrageShield.ts) stacks multiplicatively on top of the normal
 * damageReduction/armorPenetration math whenever `enemy.boss.enraged` is
 * true (the ONE real Enraged flag — see engine/BossManager.ts, never a
 * second parallel state here). It reads that live flag on every call, so
 * it can never linger a single tick past Enraged actually ending, and it
 * never touches HP/maxHp directly — this is purely a smaller fraction of
 * `rawDamage` reaching `enemy.hp`, same shape as every other reduction.
 */
export function applyDamageToEnemy(enemy: EnemyInstance, rawDamage: number, armorPenetration = 0): number {
  const normalReduction = enemy.damageReduction * (1 - armorPenetration);
  const enrageShieldReduction = getEnragedShieldReduction(
    enemy.boss !== undefined,
    enemy.boss?.isMainBoss === true,
    enemy.boss?.enraged === true,
  );
  const survivingFraction = (1 - normalReduction) * (1 - enrageShieldReduction);
  const actualDamage = rawDamage * survivingFraction;
  enemy.hp = Math.max(0, enemy.hp - actualDamage);
  if (actualDamage > 0) enemy.msSinceLastDamage = 0;
  return actualDamage;
}

export function isEnemyDead(enemy: EnemyInstance): boolean {
  return enemy.hp <= 0;
}

/**
 * Applies a slow (percent 0..1; 1 = a full freeze — Frostborn's Deep Freeze
 * reuses this exact plumbing, see CombatSystem.ts). Percent-or-stronger
 * reapplications refresh/replace the effect outright — that's the intended
 * "renew on a fresh hit" behavior.
 *
 * BUGFIX (permanent-freeze): a WEAKER reapplication landing on an already
 * more-slowed/frozen target must be a complete no-op — it must NOT touch
 * `remainingMs` at all. The previous code took `Math.max(remainingMs,
 * durationMs)` here, which extended the STRONGER effect's timer using the
 * WEAKER hit's own (unrelated) duration. Because a frozen enemy has 0
 * effective speed, it can never leave tower range to break the cycle: every
 * later hit — freeze-roll or not — kept re-extending the freeze before it
 * could expire, so a target that got frozen once next to an active tower
 * stayed frozen indefinitely. Ignoring weaker reapplications outright
 * removes that self-sustaining refresh loop while leaving every
 * same-or-stronger case (the normal, intended path) unchanged.
 *
 * Also guards against an invalid `durationMs` (undefined/NaN/Infinity/<=0)
 * ever being able to create an effect at all, and clamps `percent` to
 * 0..1 — neither should be reachable from real callers today, but a
 * corrupted value here is exactly the kind of thing that must never
 * produce a permanent status effect.
 */
export function applySlow(enemy: EnemyInstance, percent: number, durationMs: number): void {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return;
  const clampedPercent = Math.min(Math.max(percent, 0), 1);

  // AUDITORIA E CORREÇÃO GERAL spec sections 24-25 — tiered CC resistance +
  // diminishing returns (config/ccResistance.ts). U2 (v1.0 infinite-
  // progression freeze): a plain enemy now resolves to the ELITE tier
  // exactly, same as an elite-tagged one — there is no zero-resistance tier
  // left in practice. This is what guarantees a Boss/Mini-Boss/Elite/plain
  // enemy alike can never be kept permanently frozen no matter how often a
  // same-or-stronger reapplication
  // would otherwise refresh the timer to full: eventually the stack caps
  // and the effective duration is forced to 0 (a genuine, temporary immunity).
  const tier = getCcResistanceTier(enemy.boss !== undefined, enemy.boss?.isMainBoss === true, enemy.elite === true);
  const effectiveDurationMs = durationMs * getCcDurationMultiplier(tier, enemy.ccResistanceStacks);
  if (tier !== "NORMAL" && enemy.ccResistanceStacks < CC_DR_MAX_STACKS) {
    enemy.ccResistanceStacks += 1;
    enemy.ccResistanceDecayRemainingMs = CC_DR_DECAY_MS;
  }
  if (!(effectiveDurationMs > 0)) return; // fully resisted this application — a real, temporary immunity window, not a bug.

  if (!enemy.slow || clampedPercent >= enemy.slow.percent) {
    enemy.slow = { percent: clampedPercent, remainingMs: effectiveDurationMs };
  }
  // else: strictly weaker than the active effect — no-op, see doc comment above.
}

/**
 * Applies a burn. `maxStacks` (default 1 — every existing caller is
 * unaffected) lets Inferno's Wildfire unlock overlap burn applications: a
 * fresh hit while an under-cap burn is still active adds its DPS on top
 * (and refreshes duration) instead of just replacing it; at or above the
 * cap it only refreshes duration.
 */
export function applyBurn(enemy: EnemyInstance, damagePerSecond: number, durationMs: number, maxStacks = 1): void {
  const current = enemy.burn;
  if (current && current.stacks < maxStacks) {
    enemy.burn = { damagePerSecond: current.damagePerSecond + damagePerSecond, remainingMs: durationMs, stacks: current.stacks + 1 };
  } else if (current) {
    enemy.burn = { ...current, remainingMs: durationMs };
  } else {
    enemy.burn = { damagePerSecond, remainingMs: durationMs, stacks: 1 };
  }
}

/**
 * Elite variant of a regular enemy — spec section 5: NOT just a bigger HP
 * number. Stat multipliers are baked into the instance at creation (hp,
 * speed, damage-to-base, gold reward); regen is the one "special ability"
 * currently wired up, reusing the exact same passive-heal mechanism as the
 * Regenerator archetype rather than inventing an elite-only system.
 */
export interface ThrowerState {
  /** World-clock time the next throw may start its wind-up. */
  nextThrowAtMs: number;
  /** >0 while a boulder is about to be thrown at `targetTowerId`. */
  telegraphRemainingMs: number;
  targetTowerId: string | null;
}

export interface EliteModifier {
  hpMultiplier: number;
  speedMultiplier: number;
  rewardMultiplier: number;
  regenPercentPerSecond: number;
}

export function createEliteEnemyInstance(
  type: EnemyType,
  waveNumber: number,
  modifier: EliteModifier,
  difficultyMultiplier = 1,
): EnemyInstance {
  const enemy = createEnemyInstance(type, waveNumber, difficultyMultiplier);
  enemy.hp = Math.round(enemy.hp * modifier.hpMultiplier);
  enemy.maxHp = enemy.hp;
  enemy.baseSpeed *= modifier.speedMultiplier;
  enemy.goldReward = Math.round(enemy.goldReward * modifier.rewardMultiplier);
  enemy.regenPerSecond = enemy.maxHp * modifier.regenPercentPerSecond;
  enemy.elite = true;
  return enemy;
}
