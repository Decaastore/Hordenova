import type { ItemBonus } from "@/config/itemRolls";
import { HIGH_GROUND_RANGE_MULT, RUNE_ALTAR_DAMAGE_MULT, type SiteTrait } from "@/data/mapLayouts";
import {
  getTowerLevelStats,
  getTowerVisualStage,
  getUpgradeCost,
  MAX_TOWER_LEVEL,
  TOWER_PRESENTATION_SCALE,
  type TowerLevelStats,
  type TowerType,
} from "@/config/towerStats";
import {
  getSpecializationUpgradeCost,
  isSpecializationForTower,
  SPECIALIZATION_UNLOCK_TOWER_LEVEL,
  type SpecializationId,
} from "@/config/specializations";
import { getTowerSkinDefinition, isGemPurchasableSkin } from "@/config/towerSkins";
import { FUSION_DAMAGE_MULT } from "@/config/towerFusion";
import { MANA_MAX, MANA_OVERCHARGE_MAX, manaGainMultiplier, overchargeMultiplier } from "@/config/towerMana";
import { getMasteryBonuses, getMasteryUpgradeCost } from "@/config/towerMastery";
import { getTowerSurvivalDefinition } from "@/config/towerSurvival";
import { BURN_MS, BURN_SHARE, CURSE_ATTACK_SPEED_MULT, CURSE_MS, FREEZE_MS, STYLE_HIT_SHARE, type SiegeStyle } from "@/config/towerAssault";
import { DEFAULT_UNLOCKED_ITEM_SLOTS, getItemSlotUnlockCost, TOWER_ITEM_SLOT_COUNT } from "@/config/towerItemSlots";
import { getItemDefinition } from "@/config/itemDefinitions";
import type { ItemInstance } from "./Item";
import type { Vector2 } from "@/utils/geometry";

export interface TowerInstance {
  id: string;
  slotId: string;
  type: TowerType;
  level: number;
  position: Vector2;
  cooldownRemainingMs: number;
  /**
   * TOWER MANA (config/towerMana.ts) — charges the Special Attack. Filled by
   * the tower's own normal attacks and kills; the special fires when it
   * reaches MANA_MAX (or, while specials are held, keeps charging up to
   * MANA_OVERCHARGE_MAX for a stronger hit). Transient battle state: a
   * freshly built or rebuilt tower starts empty.
   */
  mana: number;
  /** Time since this tower's last normal attack — what that attack's mana is worth (config/towerMana.ts manaForAttack). */
  msSinceAttack: number;
  /** True once the bar went past full while specials were held — only then does the special get the overcharge bonus. */
  overcharged: boolean;
  /** Season-scoped, per-TYPE Gold mana upgrade level (0..MANA_UPGRADE_MAX_LEVEL), denormalized like `masteryLevel`. */
  manaLevel: number;
  /**
   * MAP LAYOUTS — the kind of build site the tower currently stands on
   * (see data/mapLayouts.ts): HIGH_GROUND extends its range, RUNE_ALTAR
   * raises its damage, for as long as it stays there. Set by GameEngine
   * whenever the tower is placed or moved; undefined/"NONE" = no bonus.
   */
  siteTrait?: SiteTrait;
  /** >0 while jammed by a DISABLER-archetype enemy/mini-boss — see CombatSystem.tickEnemyDisableAbilities. */
  disabledRemainingMs: number;
  /** BOSS FURY — >0 while stunned by a boss roar (drawn as stars circling the tower); the stun itself is disabledRemainingMs. */
  roarStunMs?: number;
  /** BOSS FURY — >0 while immune to another roar stun (config/bossFury.ts ROAR_IMMUNITY_MS). */
  roarImmuneMs?: number;
  /** BOSS ALERT — >0 while the map flags this tower as just hurt by the main boss (a red warning badge over it). */
  bossAlertMs?: number;
  /** Progression 2.0 — the player's chosen build-identity path, null until chosen. Permanent once set (see chooseSpecialization). */
  specializationId: SpecializationId | null;
  /** 0 = not chosen yet. 1..MAX_SPECIALIZATION_LEVEL once chosen — a second, independent gold-sink track from the tower's own level. */
  specializationLevel: number;
  /** Progression 2.0 — cosmetic-only equipped skin id, or null for the default look. Never read by combat code. */
  equippedSkinId: string | null;
  /** TORRES DE FUSÃO (config/towerFusion.ts) — the tower of another element fused into this one, kept whole so it can be split back out. Null for an ordinary tower. */
  fusedWith?: TowerLoadoutEntry | null;
  /** Master Implementation Pass spec section 4-6 — TOWER MASTERY: an uncapped, independent gold-sink track past MAX_TOWER_LEVEL. HORDENOVA Season/Progression v1.0: this is now purely the SEASON-scoped level (resets to 0 every Season) — see `masteryUnlocked` below for the permanent ownership half. See config/towerMastery.ts for the bonus/cost formulas. */
  masteryLevel: number;
  /** HORDENOVA Season/Progression v1.0 — permanent, account-wide-by-type Mastery OWNERSHIP (the one-time Gold purchase, FASE 6 — see config/towerMastery.ts's getMasteryUnlockGoldCost), denormalized onto each tower instance exactly like `masteryLevel` is, kept in sync by GameEngine whenever it changes. Gates whether `masteryLevel` can be raised with Gold at all — see `canUpgradeMastery`. Never reset by a Season boundary. */
  masteryUnlocked: boolean;

  // -------------------------------------------------------------------
  // Master Implementation Pass spec section 12-13 — TOWER SURVIVAL /
  // BOSS SIEGE ATTACK. Deliberately TRANSIENT (not part of
  // TowerLoadoutEntry / SaveData): a tower's current battle HP resets to
  // full on every retryPhase(), exactly like Castle HP already does (see
  // GameEngine.resetAttemptState) — never a lingering, unrecoverable
  // "damaged" state carried into a fresh attempt. Level/Mastery/
  // Specialization stay the only permanent parts of a tower.
  // -------------------------------------------------------------------
  hp: number;
  maxHp: number;
  /** 0 for a tower type with no shield identity (see config/towerSurvival.ts) — always <= its type's maxShield. */
  shieldHp: number;
  /** ATAQUES CONTRA AS TORRES (config/towerAssault.ts) — a BURN-style hit sets the tower burning: this much raw damage per second for remainingMs. Transient, like hp. */
  siegeBurn?: { dps: number; remainingMs: number } | null;
  /** >0 while a CURSE-style hit slows the tower's attacks (CURSE_ATTACK_SPEED_MULT). */
  cursedRemainingMs?: number;
  /** Bumped once per landed hit — the renderers diff it to play exactly one impact per hit (burn ticks don't bump it). */
  siegeHitSeq?: number;
  /** The style and origin of the last landed hit, for that impact's look (a boulder arc from where an Elite threw it, ice, fire, curse). */
  lastSiegeStyle?: SiegeStyle;
  lastSiegeFrom?: Vector2;
  /** Bumped by every paid repair — the renderers diff it to play the "restored" effect once. */
  repairSeq?: number;
  /** LENDÁRIO (Olho do Guardião) — hits landed since this tower's last mark (runtime only). */
  markHitCount?: number;

  /**
   * BALANCEAMENTO DEFINITIVO spec section 7 — Tower Equipment Slots.
   * Fixed-length (TOWER_ITEM_SLOT_COUNT) array; each entry is either an
   * owned ItemInstance.instanceId (equipped) or null (empty). Permanent —
   * carried in TowerLoadoutEntry, never reset by a Season boundary or a
   * retryPhase() (equipping is a build decision, not battle state).
   */
  equippedItemInstanceIds: (string | null)[];
  /** Combined bonus of the items in this tower's slots plus the castle talents (config/talents.ts) — derived, kept up to date by the engine (GameEngine.refreshItemBonusesIfDue), never saved. */
  itemBonus?: ItemBonus;

  /**
   * SISTEMA DE SLOTS DE EQUIPAMENTO — permanent, per-TOWER-TYPE slot
   * ownership (mirrors `masteryUnlocked`'s pattern exactly, but per-slot
   * rather than a single boolean). Fixed-length (TOWER_ITEM_SLOT_COUNT);
   * index 0 is always true (the free slot). Denormalized onto every tower
   * instance of the same type, kept in sync by GameEngine whenever it
   * changes. Never reset by a Season boundary. Independent from
   * `equippedItemInstanceIds` — a slot can be unlocked with nothing equipped
   * in it, and unequipping/swapping an item never re-locks its slot.
   */
  unlockedItemSlots: boolean[];
}

/**
 * Persistent shape of a tower — what survives across attempts/reloads in
 * SaveData. Deliberately excludes runtime-only fields (id, position,
 * cooldown) that get regenerated by `createTowerInstance` on resume.
 */
export interface TowerLoadoutEntry {
  slotId: string;
  type: TowerType;
  level: number;
  /** Optional so existing fixtures/tests written before Progression 2.0 still typecheck — SaveSystem.parseTowerLoadout and GameEngine.persist() always populate these on real data. */
  specializationId?: SpecializationId | null;
  specializationLevel?: number;
  equippedSkinId?: string | null;
  /** Optional for the same reason as the specialization fields above — self-heals to 0 on load for a save written before Mastery existed. */
  masteryLevel?: number;
  /** Optional for the same reason — self-heals to an all-empty (TOWER_ITEM_SLOT_COUNT nulls) array on load for a save written before Item Slots existed. */
  equippedItemInstanceIds?: (string | null)[];
  /** TORRES DE FUSÃO — the tower fused into this one (one level deep, never itself fused). Absent/null on an ordinary tower. */
  fusedWith?: TowerLoadoutEntry | null;
}

let nextTowerId = 1;

export function createTowerInstance(
  slotId: string,
  type: TowerType,
  position: Vector2,
  initialLevel = 1,
  specializationId: SpecializationId | null = null,
  specializationLevel = 0,
  equippedSkinId: string | null = null,
  masteryLevel = 0,
  masteryUnlocked = false,
  equippedItemInstanceIds: (string | null)[] = Array(TOWER_ITEM_SLOT_COUNT).fill(null),
  unlockedItemSlots: boolean[] = [...DEFAULT_UNLOCKED_ITEM_SLOTS],
  manaLevel = 0,
): TowerInstance {
  return {
    id: `tower-${nextTowerId++}`,
    slotId,
    type,
    level: Math.min(Math.max(initialLevel, 1), MAX_TOWER_LEVEL),
    position,
    cooldownRemainingMs: 0,
    // A freshly-built tower must charge up before its first Special Attack.
    mana: 0,
    msSinceAttack: 0,
    overcharged: false,
    manaLevel,
    disabledRemainingMs: 0,
    specializationId,
    specializationLevel,
    equippedSkinId,
    masteryLevel,
    masteryUnlocked,
    equippedItemInstanceIds,
    unlockedItemSlots,
    fusedWith: null,
    ...survivalStatsForFreshTower(type),
  };
}

function survivalStatsForFreshTower(type: TowerType): Pick<TowerInstance, "hp" | "maxHp" | "shieldHp"> {
  const def = getTowerSurvivalDefinition(type);
  return { hp: def.maxHp, maxHp: def.maxHp, shieldHp: def.maxShield };
}

/** Restores a tower's battle HP/shield to full — called once per tower at the start of every attempt (see GameEngine.resetAttemptState), the same "fresh attempt" treatment Castle HP already gets. */
export function resetTowerSurvival(tower: TowerInstance): void {
  const fresh = survivalStatsForFreshTower(tower.type);
  tower.hp = fresh.hp;
  tower.maxHp = fresh.maxHp;
  tower.shieldHp = fresh.shieldHp;
  tower.siegeBurn = null;
  tower.cursedRemainingMs = 0;
}

/** Flat HP/shield regeneration per second (Recovery — spec section 12), ticked every combat frame alongside tickTowerCooldown. */
export function tickTowerSurvivalRegen(tower: TowerInstance, dtMs: number): void {
  const def = getTowerSurvivalDefinition(tower.type);
  const dtSeconds = dtMs / 1000;
  if (def.maxShield > 0 && tower.shieldHp < def.maxShield) {
    tower.shieldHp = Math.min(def.maxShield, tower.shieldHp + def.shieldRegenPerSecond * dtSeconds);
  }
  if (tower.hp < tower.maxHp) {
    tower.hp = Math.min(tower.maxHp, tower.hp + def.hpRegenPerSecond * dtSeconds);
  }
}

export interface SiegeDamageResult {
  /** Actual amount subtracted from HP (after shield absorption and armor reduction) — 0 if the shield fully absorbed the hit. */
  damageToHp: number;
  /** True the instant this hit brought the tower's HP to exactly 0 (was above 0 before). */
  towerJustDisabled: boolean;
}

/**
 * Resolves one Boss Siege Attack hit against `tower` — Mastery's
 * siegeResistance (a bounded fraction, see config/towerMastery.ts) shrinks
 * the raw hit first, then shield absorbs, then armor reduces what's left,
 * remainder comes off HP. Reaching 0 HP disables the tower (reuses the
 * exact same disabledRemainingMs mechanic a DISABLER enemy already uses)
 * for `disableDurationMs` rather than destroying it — a tower is never
 * permanently lost to this.
 */
export function applySiegeDamage(tower: TowerInstance, rawDamage: number, disableDurationMs: number): SiegeDamageResult {
  const def = getTowerSurvivalDefinition(tower.type);
  const siegeResistance = tower.masteryLevel > 0 ? getMasteryBonuses(tower.masteryLevel).siegeResistance : 0;
  let remaining = rawDamage * (1 - siegeResistance);

  if (tower.shieldHp > 0) {
    const absorbed = Math.min(tower.shieldHp, remaining);
    tower.shieldHp -= absorbed;
    remaining -= absorbed;
  }

  const afterArmor = remaining * (1 - def.armor);
  const wasAboveZero = tower.hp > 0;
  tower.hp = Math.max(0, tower.hp - afterArmor);
  const towerJustDisabled = wasAboveZero && tower.hp === 0;
  if (towerJustDisabled) disableTower(tower, disableDurationMs);

  return { damageToHp: afterArmor, towerJustDisabled };
}

/**
 * ATAQUES CONTRA AS TORRES — lands one telegraphed hit from an Elite
 * Thrower, Mini-Boss or Boss. `rawDamage` is the full hit (target maxHp ×
 * the attacker's fraction); the style decides how much lands now and what
 * lingers (config/towerAssault.ts). Goes through applySiegeDamage, so
 * Mastery, shield and armor still protect, and a tower is never destroyed.
 */
export function applyTowerAssault(tower: TowerInstance, rawDamage: number, style: SiegeStyle, from: Vector2, disableOnDepletionMs: number): SiegeDamageResult {
  const result = applySiegeDamage(tower, rawDamage * STYLE_HIT_SHARE[style], disableOnDepletionMs);
  if (style === "FREEZE") disableTower(tower, FREEZE_MS);
  else if (style === "BURN") tower.siegeBurn = { dps: (rawDamage * BURN_SHARE) / (BURN_MS / 1000), remainingMs: BURN_MS };
  else if (style === "CURSE") tower.cursedRemainingMs = Math.max(tower.cursedRemainingMs ?? 0, CURSE_MS);
  tower.siegeHitSeq = (tower.siegeHitSeq ?? 0) + 1;
  tower.lastSiegeStyle = style;
  tower.lastSiegeFrom = { x: from.x, y: from.y };
  return result;
}

/** Ticks a tower's lingering fire and curse. */
export function tickTowerAssaultEffects(tower: TowerInstance, dtMs: number, disableOnDepletionMs: number): void {
  const burn = tower.siegeBurn;
  if (burn && burn.remainingMs > 0) {
    const step = Math.min(dtMs, burn.remainingMs);
    burn.remainingMs -= step;
    applySiegeDamage(tower, burn.dps * (step / 1000), disableOnDepletionMs);
    if (burn.remainingMs <= 0) tower.siegeBurn = null;
  }
  if (tower.cursedRemainingMs) tower.cursedRemainingMs = Math.max(0, tower.cursedRemainingMs - dtMs);
}

/** Paid repair (GameEngine.repairTower): full HP, and fire, curse and ice are gone. */
export function repairTowerState(tower: TowerInstance): void {
  tower.repairSeq = (tower.repairSeq ?? 0) + 1;
  tower.hp = tower.maxHp;
  tower.siegeBurn = null;
  tower.cursedRemainingMs = 0;
  tower.disabledRemainingMs = 0;
}

/**
 * The single choke point every combat call site reads a tower's effective
 * damage/attack-speed/range from (CombatSystem.ts's resolveNormalAttack,
 * resolveSpecialAttack, and every chain/crit/frozen-bonus damage
 * calculation).
 *
 * INFINITE BALANCE OVERHAUL — masteryLevel IS read here again, but not the
 * way the old (now-removed) uniform "+X% DPS" version did it. Mastery's
 * combat effect is now small, deliberately damage-weighted last of its five
 * dimensions (see config/towerMastery.ts's getMasteryBonuses doc comment —
 * range is the largest per-point effect, damage the smallest), diminishing-
 * returns shaped (masteryEffectScale), and funded entirely by Gold after a
 * one-time Gems unlock — never a recurring Gems purchase. That is why this
 * no longer violates the NEVER-P2W contract: Gems buy access to the track,
 * Gold buys every point of power in it, exactly like Specialization.
 *
 * TOWER SKIN SYSTEM v3 — a skin's own `gameplayEffect` (config/towerSkins.ts)
 * is applied last, on top of Mastery, and ONLY when `tower.equippedSkinId`
 * is actually set — this is the ONE deliberate, explicit exception to the
 * "Gems never buy combat power directly" pattern above, scoped tightly on
 * purpose: every field is small (±8% or less, see SkinGameplayEffect's own
 * doc comment) and every commercial skin pairs exactly one upside with one
 * downside (a sidegrade, never a strict upgrade — towerSkins.test.ts proves
 * this numerically for all 20). A skin merely being PREVIEWED in the shop
 * never reaches this function with a different `tower` object at all (see
 * ui/TowerInfoPanel.tsx's SkinPreviewCanvas, which renders a disposable
 * copy purely for drawing) — this is the only place the effect is ever
 * read, so there is no separate "preview must not apply the bonus" check
 * needed here; it is structurally impossible for a preview to reach it.
 */
export function getTowerStats(tower: TowerInstance): TowerLevelStats {
  const levelStats = getTowerLevelStats(tower.type, tower.level);
  let damage = levelStats.damage;
  let attackSpeed = levelStats.attackSpeed;
  let range = levelStats.range;

  if (tower.masteryLevel > 0) {
    const bonuses = getMasteryBonuses(tower.masteryLevel);
    damage *= bonuses.damageMultiplier;
    attackSpeed *= bonuses.attackSpeedMultiplier;
    range *= bonuses.rangeMultiplier;
  }

  if (tower.siteTrait === "HIGH_GROUND") range *= HIGH_GROUND_RANGE_MULT;
  else if (tower.siteTrait === "RUNE_ALTAR") damage *= RUNE_ALTAR_DAMAGE_MULT;

  // Items equipped in the tower's slots (config/itemRolls.ts) — small percentages.
  if (tower.itemBonus) {
    damage *= 1 + tower.itemBonus.damagePct / 100;
    attackSpeed *= 1 + tower.itemBonus.attackSpeedPct / 100;
    range *= 1 + tower.itemBonus.rangePct / 100;
  }

  // ATAQUES CONTRA AS TORRES — a cursed tower attacks slower for a while.
  if ((tower.cursedRemainingMs ?? 0) > 0) attackSpeed *= CURSE_ATTACK_SPEED_MULT;

  // a fused tower carries the power of both towers in one
  if (tower.fusedWith) damage *= FUSION_DAMAGE_MULT;

  const skinEffect = tower.equippedSkinId ? getTowerSkinDefinition(tower.equippedSkinId)?.gameplayEffect : undefined;
  if (skinEffect) {
    if (skinEffect.damageMult) damage *= skinEffect.damageMult;
    if (skinEffect.attackSpeedMult) attackSpeed *= skinEffect.attackSpeedMult;
    if (skinEffect.rangeMult) range *= skinEffect.rangeMult;
  }

  return {
    ...levelStats,
    damage: round2(damage),
    attackSpeed: round2(attackSpeed),
    range: round2(range),
  };
}

/** The currently equipped skin's gameplay effect, or undefined for the default look / an unrecognized id — the one place CombatSystem.ts and the UI should read this from, so "which skin's effect applies" is never computed two different ways. */
export function getEquippedSkinGameplayEffect(tower: TowerInstance) {
  return tower.equippedSkinId ? getTowerSkinDefinition(tower.equippedSkinId)?.gameplayEffect : undefined;
}

/**
 * TOWER PRESENTATION PASS — attack origin. Every projectile used to spawn
 * from `tower.position` itself (the tower's ground-level anchor point,
 * where CombatSystem also measures range from) even though every
 * archetype's actual drawn weapon sits well above it — Ironwood's ballista
 * mount, Inferno's furnace mouth, Frostborn's crystal core, Stormcaller's
 * rune orb. A player watching a shot leave the tower saw it appear at the
 * base, not the weapon. This returns that same visual weapon point in
 * world space, using the exact Y each archetype's own draw function in
 * EntityRenderer.ts positions its weapon at (scaled by the same
 * `visualScale` the renderer draws the body at, so it never drifts out of
 * sync with what's on screen), purely so CombatSystem can hand
 * `createProjectile` a better `from` — ProjectileInstance is explicitly
 * documented as carrying no gameplay authority, so this only ever affects
 * where the cosmetic projectile animation starts, never range, damage, or
 * any other combat resolution (which all still key off `tower.position`
 * directly, untouched by this function).
 */
export function getTowerMuzzleOffset(tower: TowerInstance): Vector2 {
  // TOWER REDESIGN MASTER PASS v2 — fixed at every level, matching
  // EntityRenderer.drawTower's own `visualScale` (Regra Absoluta Nº 1: a
  // tower's drawn body/weapon position never grows with level).
  const visualScale = TOWER_PRESENTATION_SCALE;

  let localY: number;
  switch (tower.type) {
    case "IRONWOOD":
      localY = -34; // ballista mount (drawIronwood's `mountY`)
      break;
    case "INFERNO":
      localY = -6; // furnace mouth (drawInferno's glowing opening)
      break;
    case "FROSTBORN": {
      const visualStage = getTowerVisualStage(tower.level);
      const spireH = 20 + Math.min(visualStage, 6) * 2.6;
      localY = -spireH * 0.62; // frozen core (drawFrostborn's `coreY`)
      break;
    }
    case "STORMCALLER":
      localY = -32; // rune orb (drawStormcaller's `orbY`)
      break;
  }
  return { x: tower.position.x, y: tower.position.y + localY * visualScale };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

// ---------------------------------------------------------------------------
// Master Implementation Pass spec sections 3-6 — Tower Mastery.
// ---------------------------------------------------------------------------

/**
 * HORDENOVA Season/Progression v1.0 — Mastery ownership (`masteryUnlocked`,
 * permanent) is now fully separate from Mastery progression (`masteryLevel`,
 * Season-scoped). The one-time Gems unlock is a pure GameEngine/account-
 * level concern (it flips `masteryUnlocked` for a TOWER TYPE, permanently —
 * see GameEngine.unlockSelectedTowerMastery) and no longer mutates
 * `masteryLevel` at all: unlocking grants ACCESS to the Gold-upgrade track
 * below, not a free first level. `canUnlockMastery`/`unlockMastery` (which
 * used to live here, gated on `masteryLevel <= 0`) are gone — there is no
 * tower-instance-local notion of "unlocked" left to check or mutate.
 */

/** No max level (spec: "SEM CAP REAL") — purchasable once the tower TYPE's Mastery ownership has ever been purchased, regardless of the current (Season-scoped) masteryLevel value — including a freshly Season-reset 0. */
export function canUpgradeMastery(tower: TowerInstance): boolean {
  return tower.masteryUnlocked === true;
}

/** GOLD cost for the selected tower's NEXT mastery level. Only meaningful once unlocked (masteryLevel >= 1) — the 0 -> 1 step uses getMasteryUnlockGoldCost (also Gold, FASE 6) instead. */
export function getMasteryUpgradeCostFor(tower: TowerInstance): number {
  return getMasteryUpgradeCost(tower.type, tower.masteryLevel);
}

/** Mutates `tower` in place, incrementing its mastery level (caller owns gold deduction, exactly like upgradeTower above). */
export function upgradeMastery(tower: TowerInstance): void {
  tower.masteryLevel += 1;
}

/**
 * "Trocar Especialização" — HORDENOVA Season/Progression v1.0. Replaces the
 * old Specialization Respec Token system entirely (removed): switching is
 * now a flat, unconditional 200 Gems purchase (see config/specializations.ts's
 * SPECIALIZATION_CHANGE_GEM_COST), never something earned by leveling
 * Mastery. Requires a specialization already chosen — GameEngine is
 * responsible for checking the NEW path is one this account already owns
 * (see unlockedSpecializationIds) and for the Gems deduction before calling
 * `switchSpecialization` below.
 */
export function canSwitchSpecialization(tower: TowerInstance): boolean {
  return tower.specializationId !== null;
}

/**
 * Mutates `tower` in place: switches the active specialization to `newId`,
 * starting its level fresh at 1 for this tower instance (the ABANDONED
 * path's level progress on this instance is not preserved — the same
 * limitation the old Respec Token system already had). Touches ONLY
 * specializationId/specializationLevel — level, masteryLevel, HP, equipped
 * skin, and every other field are left completely untouched. Caller owns
 * checking canSwitchSpecialization, verifying `newId` is already owned, and
 * the Gems deduction.
 */
export function switchSpecialization(tower: TowerInstance, newId: SpecializationId): void {
  tower.specializationId = newId;
  tower.specializationLevel = 1;
}

export function canUpgradeTower(tower: TowerInstance): boolean {
  return tower.level < MAX_TOWER_LEVEL;
}

export function getTowerUpgradeCost(tower: TowerInstance): number | null {
  const raw = getUpgradeCost(tower.type, tower.level);
  return raw === null ? null : applyMasteryGoldDiscount(tower, raw);
}

/**
 * Mastery's goldCostReduction (see config/towerMastery.ts's getMasteryBonuses
 * doc comment: "every Gold price a tower of this type charges — level,
 * specialization") shaves a bounded fraction off both of those prices, never
 * off Mastery's own price (that would be self-referential). Rounds up so a
 * heavily-discounted price never floors to 0 and becomes a free upgrade.
 */
function applyMasteryGoldDiscount(tower: TowerInstance, rawCost: number): number {
  if (tower.masteryLevel <= 0) return rawCost;
  const discount = getMasteryBonuses(tower.masteryLevel).goldCostReduction;
  return Math.max(1, Math.ceil(rawCost * (1 - discount)));
}

/** Mutates `tower` in place, incrementing its level (caller owns gold deduction). */
export function upgradeTower(tower: TowerInstance): void {
  if (canUpgradeTower(tower)) tower.level += 1;
}

/** Mutates `tower` in place, ticking its attack cooldown and any active jam down. */
export function tickTowerCooldown(tower: TowerInstance, dtMs: number): void {
  tower.cooldownRemainingMs = Math.max(0, tower.cooldownRemainingMs - dtMs);
  tower.msSinceAttack += dtMs;
  tower.disabledRemainingMs = Math.max(0, tower.disabledRemainingMs - dtMs);
  if (tower.roarStunMs) tower.roarStunMs = Math.max(0, tower.roarStunMs - dtMs);
  if (tower.roarImmuneMs) tower.roarImmuneMs = Math.max(0, tower.roarImmuneMs - dtMs);
  if (tower.bossAlertMs) tower.bossAlertMs = Math.max(0, tower.bossAlertMs - dtMs);
}

export function isTowerReadyToAttack(tower: TowerInstance): boolean {
  return tower.cooldownRemainingMs <= 0 && tower.disabledRemainingMs <= 0;
}

/** Special Attack readiness — a full mana bar (config/towerMana.ts), never while specials are held; shares the disable-jam gate (a disabled tower can't fire either attack). */
export function isTowerReadyForSpecial(tower: TowerInstance, specialsHeld = false): boolean {
  return !specialsHeld && tower.mana >= MANA_MAX && tower.disabledRemainingMs <= 0;
}

/**
 * Adds mana from the tower's own hit or kill. Outside a hold the bar may run
 * a little past full for the tick the special fires on, and that surplus is
 * kept for the next charge (so the special keeps its exact interval, not
 * "interval rounded up to the next attack"). While specials are held it
 * charges up to the overcharge cap, and the special then hits harder.
 */
export function gainTowerMana(tower: TowerInstance, amount: number, specialsHeld = false): void {
  if (tower.mana >= MANA_OVERCHARGE_MAX) return;
  const next = Math.min(MANA_OVERCHARGE_MAX, tower.mana + amount * manaGainMultiplier(tower.manaLevel, tower.equippedSkinId));
  // Snap float dust (ten gains of 10 can sum to 99.9999…) so a bar that is full reads as full.
  tower.mana = Math.abs(next - MANA_MAX) < 1e-6 ? MANA_MAX : next;
  if (specialsHeld && tower.mana > MANA_MAX) tower.overcharged = true;
}

/** Jams the tower for `durationMs` (a DISABLER-archetype hit) — refreshes rather than stacks. */
export function disableTower(tower: TowerInstance, durationMs: number): void {
  tower.disabledRemainingMs = Math.max(tower.disabledRemainingMs, durationMs);
}

/** Resets the cooldown based on the tower's current attack speed (attacks/second). */
export function resetTowerCooldown(tower: TowerInstance): void {
  const stats = getTowerStats(tower);
  tower.cooldownRemainingMs = 1000 / stats.attackSpeed;
}

/** Spends a full bar on a special and returns its damage multiplier: the overcharge bonus after a hold (the whole bar goes), otherwise 1 with any surplus kept. */
export function spendTowerMana(tower: TowerInstance): number {
  if (tower.overcharged) {
    const mult = overchargeMultiplier(tower.mana);
    tower.mana = 0;
    tower.overcharged = false;
    return mult;
  }
  tower.mana = Math.max(0, tower.mana - MANA_MAX);
  return 1;
}

// ---------------------------------------------------------------------------
// Progression 2.0 — Specialization / Upgrade Slot.
// ---------------------------------------------------------------------------

export function canChooseSpecialization(tower: TowerInstance): boolean {
  return tower.specializationId === null && tower.level >= SPECIALIZATION_UNLOCK_TOWER_LEVEL;
}

/** Mutates `tower` in place. A no-op if a specialization is already chosen, the tower isn't high enough level yet, or `id` doesn't belong to this tower's type. Caller owns gold deduction (choosing costs the level-0->1 specialization price). */
export function chooseSpecialization(tower: TowerInstance, id: SpecializationId): boolean {
  if (!canChooseSpecialization(tower)) return false;
  if (!isSpecializationForTower(id, tower.type)) return false;
  tower.specializationId = id;
  tower.specializationLevel = 1;
  return true;
}

/**
 * INFINITE BALANCE OVERHAUL — both the level AND the combat effect are
 * genuinely uncapped now (see config/specializations.ts's specializationEffectScale
 * — diminishing returns, never flat). So "can upgrade" is simply "has a path
 * chosen" — there is no level at which this returns false.
 */
export function canUpgradeSpecialization(tower: TowerInstance): boolean {
  return tower.specializationId !== null;
}

export function getSpecializationUpgradeCostFor(tower: TowerInstance): number | null {
  if (!tower.specializationId) return null;
  return applyMasteryGoldDiscount(tower, getSpecializationUpgradeCost(tower.type, tower.specializationLevel));
}

/** Mutates `tower` in place, incrementing its specialization level (caller owns gold deduction). */
export function upgradeSpecialization(tower: TowerInstance): void {
  if (canUpgradeSpecialization(tower)) tower.specializationLevel += 1;
}

// ---------------------------------------------------------------------------
// Progression 2.0 — Skins. VISUALLY always cosmetic-only (a skin never
// changes footprint/silhouette scale). TOWER SKIN SYSTEM v3 adds one small,
// bounded, explicit gameplay effect per commercial skin — see getTowerStats
// above and SkinGameplayEffect's own doc comment in config/towerSkins.ts —
// applied ONLY through `tower.equippedSkinId`, never through ownership or
// preview alone (equipSkin below is still the only function that ever
// mutates `equippedSkinId`).
// ---------------------------------------------------------------------------

/**
 * SEASON-RESET-CORRECTION — skin ownership, not live tower level, is the
 * gate. Tower level is Season-scoped (resets to 0 every Season), but a skin
 * bought/unlocked with real Gems must stay equippable forever afterward
 * (spec example: "Skin Astral" unlocked at Lv15 in Season 1 stays equippable
 * in Season 2 even though the tower is back at level 0). `ownedSkinIds` is
 * the permanent SaveData.ownedTowerSkinIds set — see GameEngine for how a
 * skin actually enters it (getNewlyUnlockedSkinIds below).
 */
export function canEquipSkin(tower: TowerInstance, skinId: string, ownedSkinIds: ReadonlySet<string>): boolean {
  const def = getTowerSkinDefinition(skinId);
  return !!def && def.towerType === tower.type && ownedSkinIds.has(skinId);
}

/** Mutates `tower` in place. `skinId` of null clears back to the default look. Purely cosmetic — never touches level/specialization/stats. */
export function equipSkin(tower: TowerInstance, skinId: string | null, ownedSkinIds: ReadonlySet<string>): boolean {
  if (skinId === null) {
    tower.equippedSkinId = null;
    return true;
  }
  if (!canEquipSkin(tower, skinId, ownedSkinIds)) return false;
  tower.equippedSkinId = skinId;
  return true;
}

/**
 * Whether `skinId` is currently purchasable for `tower` — reached the
 * required level (this Season or a prior one; level itself doesn't persist,
 * but the fact that a tower of this type has been leveled enough IS
 * re-earnable every Season) and not already owned. Caller (GameEngine)
 * still owns checking/deducting Gems — see towerSkins.ts's gemCost.
 */
export function canPurchaseSkin(tower: TowerInstance, skinId: string, ownedSkinIds: ReadonlySet<string>): boolean {
  const def = getTowerSkinDefinition(skinId);
  return !!def && isGemPurchasableSkin(def) && def.towerType === tower.type && tower.level >= def.unlockLevel && !ownedSkinIds.has(skinId);
}

// ---------------------------------------------------------------------------
// BALANCEAMENTO DEFINITIVO spec section 7 — Tower Equipment Slots (architecture
// only — see config/towerItemSlots.ts's own doc comment for the full scope
// note). GameEngine owns cross-tower bookkeeping (an item can't be equipped
// on two towers at once, and must actually be in the account's inventory);
// these functions only ever touch the ONE tower passed in, mirroring the
// equipSkin/canEquipSkin split above.
// ---------------------------------------------------------------------------

/**
 * Whether `item` can go into `tower`'s slot `slotIndex` right now. Callers
 * (GameEngine) are responsible for `alreadyEquippedElsewhere` — whether this
 * exact ItemInstance is currently equipped on any OTHER tower (this tower's
 * own other slots don't count; re-equipping into a different slot on the
 * same tower is just a slot change, not a duplication).
 */
export function canEquipItem(
  tower: TowerInstance,
  slotIndex: number,
  item: Pick<ItemInstance, "itemDefinitionId" | "pendingTrade" | "pendingAuction">,
  alreadyEquippedElsewhere: boolean,
): boolean {
  if (slotIndex < 0 || slotIndex >= TOWER_ITEM_SLOT_COUNT) return false;
  if (!tower.unlockedItemSlots[slotIndex]) return false;
  if (alreadyEquippedElsewhere) return false;
  if (item.pendingTrade || item.pendingAuction) return false;
  const def = getItemDefinition(item.itemDefinitionId);
  return !!def && def.category !== "COSMETIC";
}

/** Mutates `tower` in place — caller owns the canEquipItem check beforehand. */
export function equipItem(tower: TowerInstance, slotIndex: number, instanceId: string): void {
  tower.equippedItemInstanceIds[slotIndex] = instanceId;
}

/** Mutates `tower` in place. A no-op if `slotIndex` is out of range or already empty. */
export function unequipItem(tower: TowerInstance, slotIndex: number): void {
  if (slotIndex < 0 || slotIndex >= TOWER_ITEM_SLOT_COUNT) return;
  tower.equippedItemInstanceIds[slotIndex] = null;
}

/**
 * SISTEMA DE SLOTS DE EQUIPAMENTO — whether `slotIndex` is purchasable right
 * now: in range, not already unlocked, and not the always-free slot 0
 * (which is never "purchasable" — it's already unlocked). Gems-sufficiency
 * is a GameEngine concern (mirrors canUnlockSelectedTowerMastery's split:
 * this function only knows tower-instance state).
 */
export function canUnlockItemSlot(tower: TowerInstance, slotIndex: number): boolean {
  if (slotIndex < 0 || slotIndex >= TOWER_ITEM_SLOT_COUNT) return false;
  if (getItemSlotUnlockCost(slotIndex) <= 0) return false;
  return tower.unlockedItemSlots[slotIndex] !== true;
}

/** Mutates `tower` in place — caller (GameEngine) owns the Gems check/deduction and confirmation step beforehand. Permanent: never call this to "re-lock" a slot. */
export function unlockItemSlot(tower: TowerInstance, slotIndex: number): void {
  if (slotIndex < 0 || slotIndex >= TOWER_ITEM_SLOT_COUNT) return;
  tower.unlockedItemSlots[slotIndex] = true;
}
