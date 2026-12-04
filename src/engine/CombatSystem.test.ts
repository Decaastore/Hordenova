import { afterEach, describe, expect, it, vi } from "vitest";
import { tickCombat } from "./CombatSystem";
import { createTowerInstance } from "@/entities/Tower";
import { advanceEnemy, createEnemyInstance, isEnemyDead } from "@/entities/Enemy";
import { getTowerLevelStats, TOWER_TYPES } from "@/config/towerStats";

const TICK_MS = 50;
const MAX_SIMULATED_MS = 15_000; // a whole Crawler must die well within this on Wave 1

describe("CombatSystem", () => {
  it.each(TOWER_TYPES)(
    "a Level 1 %s can kill a Wave 1 Crawler standing in range",
    (type) => {
      const tower = createTowerInstance("slot-test", type, { x: 0, y: 0 });
      const enemy = createEnemyInstance("CRAWLER", 1);
      enemy.position = { x: 20, y: 0 }; // well within every tower's Level 1 range
      enemy.distanceTraveled = 0;

      let elapsed = 0;
      while (!isEnemyDead(enemy) && elapsed < MAX_SIMULATED_MS) {
        tickCombat([tower], [enemy], TICK_MS);
        elapsed += TICK_MS;
      }

      expect(isEnemyDead(enemy)).toBe(true);
    },
  );

  it("a tower with no enemy in range deals no damage", () => {
    const tower = createTowerInstance("slot-test", "IRONWOOD", { x: 0, y: 0 });
    const enemy = createEnemyInstance("CRAWLER", 1);
    enemy.position = { x: 9999, y: 9999 };

    tickCombat([tower], [enemy], 5000);

    expect(enemy.hp).toBe(enemy.maxHp);
  });

  it("Frostborn applies a slow effect on hit", () => {
    const tower = createTowerInstance("slot-test", "FROSTBORN", { x: 0, y: 0 });
    const enemy = createEnemyInstance("CRAWLER", 1);
    enemy.position = { x: 20, y: 0 };

    tickCombat([tower], [enemy], 1100); // one attack cycle at ~1.1 atk/s

    expect(enemy.slow).not.toBeNull();
  });

  it("Inferno damages every enemy within its AoE radius, not just the primary target", () => {
    const tower = createTowerInstance("slot-test", "INFERNO", { x: 0, y: 0 });
    const primary = createEnemyInstance("CRAWLER", 1);
    primary.position = { x: 20, y: 0 };
    const bystander = createEnemyInstance("CRAWLER", 1);
    bystander.position = { x: 30, y: 0 }; // within Inferno's AoE radius of the primary target

    tickCombat([tower], [primary, bystander], 1000);

    expect(primary.hp).toBeLessThan(primary.maxHp);
    expect(bystander.hp).toBeLessThan(bystander.maxHp);
  });

  describe("role differentiation (Core Gameplay polish)", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("Stormcaller's Arcane Surge (armor penetration, unlocked at level 10) lets a higher fraction of raw damage through an armored target than Level 1", () => {
      vi.spyOn(Math, "random").mockReturnValue(0.99); // no crit/other RNG to worry about on this tower

      const lowLevel = createTowerInstance("slot-test", "STORMCALLER", { x: 0, y: 0 }, 1);
      const highLevel = createTowerInstance("slot-test", "STORMCALLER", { x: 0, y: 0 }, 20);
      const lowTarget = createEnemyInstance("SHIELDBEARER", 1);
      const highTarget = createEnemyInstance("SHIELDBEARER", 1);
      lowTarget.position = { x: 20, y: 0 };
      highTarget.position = { x: 20, y: 0 };

      tickCombat([lowLevel], [lowTarget], 50);
      tickCombat([highLevel], [highTarget], 50);

      // Normalize by each level's raw damage so the comparison isolates
      // armor penetration instead of just "higher level hits harder".
      const lowRetainedFraction = (lowTarget.maxHp - lowTarget.hp) / getTowerLevelStats("STORMCALLER", 1).damage;
      const highRetainedFraction = (highTarget.maxHp - highTarget.hp) / getTowerLevelStats("STORMCALLER", 20).damage;

      expect(lowRetainedFraction).toBeCloseTo(1 - 0.35, 2); // Level 1: zero penetration, Shieldbearer's flat 35% reduction applies fully
      expect(highRetainedFraction).toBeGreaterThan(lowRetainedFraction);
    });

    it("Frostborn's Deep Freeze (unlocked at level 10) can fully stop a target, unlike Level 1's partial slow", () => {
      vi.spyOn(Math, "random").mockReturnValue(0); // guarantees the freeze-chance roll succeeds

      const tower = createTowerInstance("slot-test", "FROSTBORN", { x: 0, y: 0 }, 10);
      const target = createEnemyInstance("CRAWLER", 1);
      target.position = { x: 20, y: 0 };

      tickCombat([tower], [target], 50);

      expect(target.slow).not.toBeNull();
      expect(target.slow!.percent).toBe(1);
    });

    it("Frostborn below level 10 never freezes, only ever partially slows", () => {
      vi.spyOn(Math, "random").mockReturnValue(0); // would trigger freeze if it were possible

      const tower = createTowerInstance("slot-test", "FROSTBORN", { x: 0, y: 0 }, 1);
      const target = createEnemyInstance("CRAWLER", 1);
      target.position = { x: 20, y: 0 };

      tickCombat([tower], [target], 50);

      expect(target.slow).not.toBeNull();
      expect(target.slow!.percent).toBeLessThan(1);
    });

    it("Inferno's Wildfire (burn stacking, unlocked at level 10) deals more sustained damage than a Level 1 Inferno's single burn", () => {
      const lowLevel = createTowerInstance("slot-test", "INFERNO", { x: 0, y: 0 }, 1);
      const highLevel = createTowerInstance("slot-test", "INFERNO", { x: 0, y: 0 }, 10);
      const lowTarget = createEnemyInstance("CRAWLER", 1);
      const highTarget = createEnemyInstance("CRAWLER", 1);
      lowTarget.position = { x: 20, y: 0 };
      highTarget.position = { x: 20, y: 0 };

      // Two attack cycles so a second burn application can stack on the high-level tower.
      tickCombat([lowLevel], [lowTarget], 1200);
      tickCombat([lowLevel], [lowTarget], 1200);
      tickCombat([highLevel], [highTarget], 1200);
      tickCombat([highLevel], [highTarget], 1200);

      expect(highTarget.burn!.stacks).toBeGreaterThan(1);
      expect(highTarget.burn!.damagePerSecond).toBeGreaterThan(lowTarget.burn!.damagePerSecond);
    });

    it("Ironwood's Giant Slayer (unlocked at level 15) deals bonus damage specifically against bosses", () => {
      vi.spyOn(Math, "random").mockReturnValue(0.99); // never crit, isolate the boss-damage multiplier

      const tower = createTowerInstance("slot-test", "IRONWOOD", { x: 0, y: 0 }, 15);
      const bossTarget = createEnemyInstance("BRUTE", 1);
      const regularTarget = createEnemyInstance("BRUTE", 1);
      bossTarget.position = { x: 20, y: 0 };
      regularTarget.position = { x: 20, y: 0 };
      bossTarget.boss = {
        bossId: "test",
        nameKey: "TEST_BOSS",
        isMainBoss: true,
        ability: "NONE",
        abilityIntervalMs: 1000,
        baseDamageReduction: 0,
        shieldUntilMs: null,
        nextAbilityAtMs: 0,
        enraged: false,
        nextSiegeAtMs: null,
        siegeTelegraphRemainingMs: 0,
        siegeTargetTowerId: null,
      };

      tickCombat([tower], [bossTarget], 50);
      // Separate tower instance for the second hit — reusing one tower
      // across two tickCombat calls this close together would leave it on
      // cooldown for the second shot, which isn't what this test is about.
      const towerForRegular = createTowerInstance("slot-test-2", "IRONWOOD", { x: 0, y: 0 }, 15);
      tickCombat([towerForRegular], [regularTarget], 50);

      const bossDamageTaken = bossTarget.maxHp - bossTarget.hp;
      const regularDamageTaken = regularTarget.maxHp - regularTarget.hp;
      expect(bossDamageTaken).toBeGreaterThan(regularDamageTaken);
    });

    it("Ironwood below level 15 deals identical damage to bosses and regular enemies", () => {
      vi.spyOn(Math, "random").mockReturnValue(0.99);

      const tower = createTowerInstance("slot-test", "IRONWOOD", { x: 0, y: 0 }, 5);
      const bossTarget = createEnemyInstance("BRUTE", 1);
      const regularTarget = createEnemyInstance("BRUTE", 1);
      bossTarget.position = { x: 20, y: 0 };
      regularTarget.position = { x: 20, y: 0 };
      bossTarget.boss = {
        bossId: "test",
        nameKey: "TEST_BOSS",
        isMainBoss: true,
        ability: "NONE",
        abilityIntervalMs: 1000,
        baseDamageReduction: 0,
        shieldUntilMs: null,
        nextAbilityAtMs: 0,
        enraged: false,
        nextSiegeAtMs: null,
        siegeTelegraphRemainingMs: 0,
        siegeTargetTowerId: null,
      };

      tickCombat([tower], [bossTarget], 50);
      const towerForRegular = createTowerInstance("slot-test-2", "IRONWOOD", { x: 0, y: 0 }, 5);
      tickCombat([towerForRegular], [regularTarget], 50);

      expect(bossTarget.hp).toBe(regularTarget.hp);
    });
  });

  describe("Frostborn freeze — permanent-freeze bug regression (through the real combat path)", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("a target frozen once and then kept in range/attacked continuously still thaws on schedule, not permanently", () => {
      // Worst case for the old bug: guarantee every single hit rolls a
      // freeze (Math.random -> 0 always beats freezeChance), so the target
      // is frozen at every attack opportunity — if freeze application
      // itself could self-extend indefinitely, this would never thaw.
      vi.spyOn(Math, "random").mockReturnValue(0);

      const tower = createTowerInstance("slot-test", "FROSTBORN", { x: 0, y: 0 }, 10); // Deep Freeze unlocked
      const target = createEnemyInstance("CRAWLER", 1);
      target.position = { x: 20, y: 0 }; // stays in range the whole time — can't flee while frozen anyway

      tickCombat([tower], [target], 50);
      expect(target.slow).not.toBeNull();
      expect(target.slow!.percent).toBe(1);
      const freezeDurationMs = target.slow!.remainingMs;

      // Stop attacking (tower cooldown resets only via resetTowerCooldown,
      // which only fires on an actual hit — no further tickCombat calls
      // here) and let the freeze itself run out. It must thaw purely from
      // elapsed time, with no combat interaction re-touching it at all.
      advanceEnemy(target, freezeDurationMs);
      expect(target.slow).toBeNull();
    });

    it("a Frostborn tower that keeps re-attacking a target which is NOT re-rolling freeze (only partial slows) never re-extends an earlier freeze forever", () => {
      // First hit: force a freeze. Every hit after: force a partial slow
      // (no freeze) — this is exactly the real-world sequence that used to
      // cause the permanent-freeze bug (see entities/Enemy.ts applySlow).
      let callCount = 0;
      vi.spyOn(Math, "random").mockImplementation(() => (callCount++ === 0 ? 0 : 0.999));

      const tower = createTowerInstance("slot-test", "FROSTBORN", { x: 0, y: 0 }, 10);
      const target = createEnemyInstance("CRAWLER", 1);
      target.position = { x: 20, y: 0 };

      // First attack cycle: freezes the target.
      tickCombat([tower], [target], 50);
      const cooldownMs = target.slow ? 1000 / getTowerLevelStats("FROSTBORN", 10).attackSpeed : 0;
      expect(target.slow!.percent).toBe(1);
      const freezeDurationMs = target.slow!.remainingMs;

      // Keep ticking through many more attack cycles (each landing a
      // partial slow, never another freeze) well past the ORIGINAL freeze
      // duration. If the bug were still present, remainingMs would keep
      // getting refreshed by every partial-slow hit and target.slow would
      // still report percent === 1 here. Mirrors GameEngine's real tick
      // order — tickCombat, then advanceEnemy — since tickCombat alone
      // never decrements a status effect's remainingMs; that only happens
      // inside advanceEnemy.
      let elapsed = 0;
      const totalWindow = freezeDurationMs + cooldownMs * 3; // several extra attack cycles past when it should have thawed
      while (elapsed < totalWindow) {
        tickCombat([tower], [target], 50);
        advanceEnemy(target, 50);
        target.position = { x: 20, y: 0 }; // stay in range even once no longer frozen — irrelevant to what this test checks
        elapsed += 50;
      }

      expect(target.slow === null || target.slow!.percent < 1).toBe(true);
    });
  });
});

describe("target priority — a boss in range is never left unhurt", () => {
  it("shoots a mini-boss or boss in range before weaker creatures that walk ahead of it, main boss first", async () => {
    const { findPrimaryTarget } = await import("./CombatSystem");
    const ahead = createEnemyInstance("RUNNER", 10);
    ahead.position = { x: 10, y: 0 };
    ahead.distanceTraveled = 500;
    const mini = createEnemyInstance("BRUTE", 10);
    mini.position = { x: 20, y: 0 };
    mini.distanceTraveled = 100;
    mini.boss = { isMainBoss: false } as never;
    const main = createEnemyInstance("BRUTE", 10);
    main.position = { x: 30, y: 0 };
    main.distanceTraveled = 50;
    main.boss = { isMainBoss: true } as never;

    expect(findPrimaryTarget({ x: 0, y: 0 }, 100, [ahead, mini])).toBe(mini);
    expect(findPrimaryTarget({ x: 0, y: 0 }, 100, [ahead, mini, main])).toBe(main);
    // out of range, the boss doesn't pull the tower off what it can reach
    expect(findPrimaryTarget({ x: 0, y: 0 }, 15, [ahead, mini, main])).toBe(ahead);
    // with no boss around, the creature furthest along the road comes first
    const behind = createEnemyInstance("CRAWLER", 10);
    behind.position = { x: 5, y: 0 };
    behind.distanceTraveled = 10;
    expect(findPrimaryTarget({ x: 0, y: 0 }, 100, [behind, ahead])).toBe(ahead);
  });

  it("Alvo das torres: each choice picks its own target, and only among what is in range", async () => {
    const { findPrimaryTarget } = await import("./CombatSystem");
    const ahead = createEnemyInstance("RUNNER", 10);
    ahead.position = { x: 10, y: 0 };
    ahead.distanceTraveled = 500;
    ahead.hp = 50;
    const mini = createEnemyInstance("BRUTE", 10);
    mini.position = { x: 20, y: 0 };
    mini.distanceTraveled = 100;
    mini.hp = 3_000;
    mini.boss = { isMainBoss: false } as never;
    const main = createEnemyInstance("BRUTE", 10);
    main.position = { x: 30, y: 0 };
    main.distanceTraveled = 50;
    main.hp = 2_000;
    main.boss = { isMainBoss: true } as never;
    const all = [ahead, mini, main];
    const o = { x: 0, y: 0 };

    expect(findPrimaryTarget(o, 100, all, "BOSS_FIRST")).toBe(main);
    expect(findPrimaryTarget(o, 100, all, "MINIBOSS_FIRST")).toBe(mini);
    expect(findPrimaryTarget(o, 100, [ahead, main], "MINIBOSS_FIRST")).toBe(main); // no mini-boss: the boss
    expect(findPrimaryTarget(o, 100, all, "PROTECT_CASTLE")).toBe(ahead); // closest to the castle, bosses or not
    expect(findPrimaryTarget(o, 100, all, "TOUGHEST")).toBe(mini); // most HP left
    main.hp = 9_000;
    expect(findPrimaryTarget(o, 100, all, "TOUGHEST")).toBe(main);
    // range still rules every choice
    expect(findPrimaryTarget(o, 15, all, "MINIBOSS_FIRST")).toBe(ahead);
    expect(findPrimaryTarget(o, 15, all, "TOUGHEST")).toBe(ahead);
  });

  it("Alvo das torres: the whole tick follows the choice (Protect the castle leaves the boss for later)", () => {
    const tower = createTowerInstance("slot", "IRONWOOD", { x: 0, y: 0 });
    tower.cooldownRemainingMs = 0;
    const runner = createEnemyInstance("RUNNER", 10);
    runner.position = { x: 10, y: 0 };
    runner.distanceTraveled = 500;
    const boss = createEnemyInstance("BRUTE", 10);
    boss.position = { x: 20, y: 0 };
    boss.distanceTraveled = 10;
    boss.boss = { isMainBoss: true, bossId: "x", shieldUntilMs: null, baseDamageReduction: 0 } as never;
    const first = tickCombat([tower], [runner, boss], 16, 0, false, undefined, "PROTECT_CASTLE");
    expect(first.damageEvents[0]?.enemyId).toBe(runner.id);
    const t2 = createTowerInstance("slot", "IRONWOOD", { x: 0, y: 0 });
    t2.cooldownRemainingMs = 0;
    const second = tickCombat([t2], [runner, boss], 16, 0, false, undefined, "BOSS_FIRST");
    expect(second.damageEvents[0]?.enemyId).toBe(boss.id);
  });

  it("A Horda que aprende: the adaptation multiplier scales a tower's damage and Inferno's burn", () => {
    const hitWith = (mult: number) => {
      const tower = createTowerInstance("slot", "IRONWOOD", { x: 0, y: 0 });
      const enemy = createEnemyInstance("BRUTE", 1);
      enemy.position = { x: 10, y: 0 };
      const before = enemy.hp;
      vi.spyOn(Math, "random").mockReturnValue(0.99); // no crit
      tickCombat([tower], [enemy], 10_000, 0, false, { IRONWOOD: mult, INFERNO: 1, FROSTBORN: 1, STORMCALLER: 1 });
      vi.restoreAllMocks();
      return before - enemy.hp;
    };
    const plain = hitWith(1);
    expect(plain).toBeGreaterThan(0);
    expect(hitWith(0.8)).toBeCloseTo(plain * 0.8, 3);

    const burning = (mult: number) => {
      const enemy = createEnemyInstance("BRUTE", 1);
      enemy.burn = { damagePerSecond: 10, remainingMs: 5000, stacks: 1 };
      return advanceEnemy(enemy, 1000, mult).burnDamageDealt;
    };
    expect(burning(0.75)).toBeCloseTo(burning(1) * 0.75);
  });
});
