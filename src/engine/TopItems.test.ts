import { describe, expect, it } from "vitest";
import { tickCombat } from "./CombatSystem";
import { createTowerInstance } from "@/entities/Tower";
import { createEnemyInstance } from "@/entities/Enemy";
import { MARK_DURATION_MS, MARK_EVERY_HITS } from "@/config/itemRolls";

describe("top items in combat", () => {
  it("the Legendary eye marks its target every few hits, and a marked enemy takes more from every tower", () => {
    const eye = createTowerInstance("a", "IRONWOOD", { x: 0, y: 0 });
    eye.itemBonus = { damagePct: 0, attackSpeedPct: 0, bossDamagePct: 0, critChancePct: 0, rangePct: 0, markPct: 25 };
    const enemy = createEnemyInstance("BRUTE", 40);
    enemy.position = { x: 20, y: 0 };
    let t = 0;
    while (!(enemy.markRemainingMs && enemy.markRemainingMs > 0) && t < 30_000) {
      tickCombat([eye], [enemy], 50);
      t += 50;
    }
    expect(enemy.markRemainingMs).toBeGreaterThan(0);
    expect(enemy.markPct).toBe(25);
    expect(eye.markHitCount ?? 0).toBeLessThan(MARK_EVERY_HITS);

    // the same plain tower hits harder on the marked enemy than on an unmarked twin
    const plainA = createTowerInstance("b", "FROSTBORN", { x: 0, y: 0 });
    const plainB = createTowerInstance("c", "FROSTBORN", { x: 0, y: 0 });
    const marked = createEnemyInstance("BRUTE", 40);
    const unmarked = createEnemyInstance("BRUTE", 40);
    marked.position = unmarked.position = { x: 20, y: 0 };
    marked.markRemainingMs = MARK_DURATION_MS;
    marked.markPct = 25;
    const a = tickCombat([plainA], [marked], 50).damageEvents.reduce((s, e) => s + e.amount, 0);
    const b = tickCombat([plainB], [unmarked], 50).damageEvents.reduce((s, e) => s + e.amount, 0);
    expect(a).toBeGreaterThan(0);
    expect(a / b).toBeCloseTo(1.25, 1);
  });

  it("a mark fades after its duration", () => {
    const enemy = createEnemyInstance("BRUTE", 1);
    enemy.position = { x: 9999, y: 9999 };
    enemy.markRemainingMs = MARK_DURATION_MS;
    enemy.markPct = 25;
    tickCombat([], [enemy], MARK_DURATION_MS + 10);
    expect(enemy.markRemainingMs).toBe(0);
    expect(enemy.markPct).toBe(0);
  });
});
