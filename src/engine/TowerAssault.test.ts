import { describe, expect, it } from "vitest";
import { collectSiegeWarnings, tickEliteThrower } from "./BossManager";
import { blessedShotType } from "@/config/waveElements";
import { isPurchasedSkinLook } from "@/config/towerSkins";
import { createEnemyInstance } from "@/entities/Enemy";
import { applyTowerAssault, createTowerInstance, getTowerStats, repairTowerState, tickTowerAssaultEffects } from "@/entities/Tower";
import {
  BURN_MS,
  BURN_SHARE,
  CURSE_ATTACK_SPEED_MULT,
  CURSE_MS,
  FREEZE_MS,
  getRepairCost,
  isThrowerEliteWave,
  siegeStyleForBoss,
  STYLE_HIT_SHARE,
  THROWER_DAMAGE_FRACTION,
  THROWER_RADIUS,
  THROWER_TELEGRAPH_MS,
} from "@/config/towerAssault";

const NOW = 10_000;
const FROM = { x: 5, y: 5 };

describe("Bênção elemental (visual)", () => {
  it("every tower fires in the blessed element, except a purchased skin, and nothing changes without a blessing", () => {
    expect(blessedShotType("IRONWOOD", false, "FIRE")).toBe("INFERNO");
    expect(blessedShotType("STORMCALLER", false, "ICE")).toBe("FROSTBORN");
    expect(blessedShotType("IRONWOOD", true, "FIRE")).toBe("IRONWOOD");
    expect(blessedShotType("IRONWOOD", false, null)).toBe("IRONWOOD");
    expect(isPurchasedSkinLook(null)).toBe(false);
    expect(isPurchasedSkinLook("INFERNO_PACK_EMBERHEART")).toBe(true);
    expect(isPurchasedSkinLook("IRONWOOD_SEASON_RANK")).toBe(false);
  });
});

describe("Ataques contra as torres", () => {
  it("each style lands a different hit: CRUSH all at once, FREEZE freezes, BURN keeps burning, CURSE slows attacks", () => {
    const crush = createTowerInstance("s1", "STORMCALLER", { x: 0, y: 0 });
    applyTowerAssault(crush, 100, "CRUSH", FROM, 3000);
    expect(crush.hp).toBeCloseTo(crush.maxHp - 100 * STYLE_HIT_SHARE.CRUSH);

    const freeze = createTowerInstance("s2", "STORMCALLER", { x: 0, y: 0 });
    applyTowerAssault(freeze, 100, "FREEZE", FROM, 3000);
    expect(freeze.disabledRemainingMs).toBe(FREEZE_MS);
    expect(freeze.hp).toBeCloseTo(freeze.maxHp - 100 * STYLE_HIT_SHARE.FREEZE);

    const burn = createTowerInstance("s3", "STORMCALLER", { x: 0, y: 0 });
    applyTowerAssault(burn, 100, "BURN", FROM, 3000);
    const afterImpact = burn.hp;
    tickTowerAssaultEffects(burn, BURN_MS, 3000);
    expect(afterImpact - burn.hp).toBeCloseTo(100 * BURN_SHARE);
    expect(burn.siegeBurn).toBeNull();

    const curse = createTowerInstance("s4", "STORMCALLER", { x: 0, y: 0 });
    const before = getTowerStats(curse).attackSpeed;
    applyTowerAssault(curse, 100, "CURSE", FROM, 3000);
    expect(getTowerStats(curse).attackSpeed).toBeCloseTo(before * CURSE_ATTACK_SPEED_MULT, 1);
    tickTowerAssaultEffects(curse, CURSE_MS, 3000);
    expect(getTowerStats(curse).attackSpeed).toBeCloseTo(before, 2);
  });

  it("a tower is never destroyed: at 0 HP it only goes dark for a while", () => {
    const tower = createTowerInstance("s1", "STORMCALLER", { x: 0, y: 0 });
    applyTowerAssault(tower, tower.maxHp * 5, "CRUSH", FROM, 3000);
    expect(tower.hp).toBe(0);
    expect(tower.disabledRemainingMs).toBe(3000);
  });

  it("every landed hit bumps the hit counter once (burn ticks don't), so the screen plays exactly one impact", () => {
    const tower = createTowerInstance("s1", "IRONWOOD", { x: 0, y: 0 });
    applyTowerAssault(tower, 50, "BURN", FROM, 3000);
    tickTowerAssaultEffects(tower, 1000, 3000);
    expect(tower.siegeHitSeq).toBe(1);
    expect(tower.lastSiegeStyle).toBe("BURN");
    expect(tower.lastSiegeFrom).toEqual(FROM);
  });

  it("repair costs Gold only when there is something to repair, and fixes HP, fire, curse and ice", () => {
    const tower = createTowerInstance("s1", "INFERNO", { x: 0, y: 0 });
    expect(getRepairCost(tower)).toBe(0);
    applyTowerAssault(tower, 120, "BURN", FROM, 3000);
    applyTowerAssault(tower, 60, "CURSE", FROM, 3000);
    applyTowerAssault(tower, 60, "FREEZE", FROM, 3000);
    expect(getRepairCost(tower)).toBeGreaterThan(0);
    repairTowerState(tower);
    expect(tower.hp).toBe(tower.maxHp);
    expect(tower.siegeBurn).toBeNull();
    expect(tower.cursedRemainingMs).toBe(0);
    expect(tower.disabledRemainingMs).toBe(0);
    expect(getRepairCost(tower)).toBe(0);
    expect(tower.repairSeq).toBe(1);
  });

  it("the Elite Thrower telegraphs, then throws a boulder at the nearest tower in reach", () => {
    const elite = createEnemyInstance("BRUTE", 10);
    elite.position = { x: 0, y: 0 };
    elite.thrower = { nextThrowAtMs: NOW, telegraphRemainingMs: 0, targetTowerId: null };
    const near = createTowerInstance("s1", "IRONWOOD", { x: 50, y: 0 });
    const far = createTowerInstance("s2", "IRONWOOD", { x: THROWER_RADIUS + 50, y: 0 });
    expect(tickEliteThrower(elite, NOW, 16, [far, near])).toBeNull();
    expect(elite.thrower.targetTowerId).toBe(near.id);
    const warnings = collectSiegeWarnings([elite]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]!.towerId).toBe(near.id);
    const hit = tickEliteThrower(elite, NOW + THROWER_TELEGRAPH_MS, THROWER_TELEGRAPH_MS, [far, near]);
    expect(hit).toEqual({ targetTowerId: near.id, rawDamage: near.maxHp * THROWER_DAMAGE_FRACTION, style: "CRUSH", from: { x: 0, y: 0 } });
    expect(collectSiegeWarnings([elite])).toHaveLength(0);
  });

  it("a Thrower with no tower in reach just keeps walking", () => {
    const elite = createEnemyInstance("BRUTE", 10);
    elite.position = { x: 0, y: 0 };
    elite.thrower = { nextThrowAtMs: NOW, telegraphRemainingMs: 0, targetTowerId: null };
    const far = createTowerInstance("s1", "IRONWOOD", { x: THROWER_RADIUS * 3, y: 0 });
    expect(tickEliteThrower(elite, NOW, 16, [far])).toBeNull();
    expect(elite.thrower.targetTowerId).toBeNull();
  });

  it("Elite waves alternate Thrower / classic Elite, and bosses have their own styles", () => {
    expect(isThrowerEliteWave(10)).toBe(true);
    expect(isThrowerEliteWave(11)).toBe(false);
    expect(siegeStyleForBoss("glacial-sovereign")).toBe("FREEZE");
    expect(siegeStyleForBoss("molten-colossus")).toBe("BURN");
    expect(siegeStyleForBoss("grave-tyrant")).toBe("CURSE");
    expect(siegeStyleForBoss("hollow-warden")).toBe("CRUSH");
  });
});
