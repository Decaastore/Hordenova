import { beforeEach, describe, expect, it } from "vitest";
import { GameEngine } from "./GameEngine";
import { BOSS_ALERT_BADGE_MS } from "@/config/bossFury";
import { FREEZE_MS } from "@/config/towerAssault";
import { createTowerInstance, tickTowerCooldown, type TowerInstance } from "@/entities/Tower";
import type { SiegeHitEvent } from "./BossManager";

type Internals = {
  towers: TowerInstance[];
  landTowerAssault(hit: SiegeHitEvent | null, fromMainBoss?: boolean): void;
};

function setup() {
  const engine = new GameEngine();
  const inner = engine as unknown as Internals;
  const tower = createTowerInstance("site-x", "IRONWOOD", { x: 100, y: 100 });
  inner.towers.push(tower);
  const hit = (style: SiegeHitEvent["style"], rawDamage: number): SiegeHitEvent => ({ targetTowerId: tower.id, rawDamage, style, from: { x: 0, y: 0 } });
  return { engine, inner, tower, hit };
}

describe("BOSS ALERT — the player is told when the main boss hurts a tower", () => {
  beforeEach(() => window.localStorage.clear());

  it("a main-boss blow raises a warning naming the tower, its HP left and how long the effect lasts, and badges the tower", () => {
    const { engine, inner, tower, hit } = setup();
    expect(engine.getHudSnapshot().towerAlert).toBeNull();
    inner.landTowerAssault(hit("FREEZE", tower.maxHp * 0.5), true);
    const alert = engine.getHudSnapshot().towerAlert!;
    expect(alert.kind).toBe("FREEZE");
    expect(alert.towerIds).toEqual([tower.id]);
    expect(alert.towerType).toBe("IRONWOOD");
    expect(alert.hpPct).toBe(Math.round((tower.hp / tower.maxHp) * 100));
    expect(alert.hpPct).toBeLessThan(100);
    expect(alert.seconds).toBe(FREEZE_MS / 1000);
    expect(tower.bossAlertMs).toBe(BOSS_ALERT_BADGE_MS);
    // the badge wears off with time
    tickTowerCooldown(tower, BOSS_ALERT_BADGE_MS);
    expect(tower.bossAlertMs).toBe(0);
  });

  it("each new blow is a new warning; a knock-down says so", () => {
    const { engine, inner, tower, hit } = setup();
    inner.landTowerAssault(hit("CRUSH", tower.maxHp * 0.1), true);
    const first = engine.getHudSnapshot().towerAlert!;
    inner.landTowerAssault(hit("CRUSH", tower.maxHp * 50), true);
    const second = engine.getHudSnapshot().towerAlert!;
    expect(second.seq).toBeGreaterThan(first.seq);
    expect(second.kind).toBe("DOWN");
    expect(second.hpPct).toBe(0);
    expect(second.seconds).toBeGreaterThan(0);
  });

  it("blows from mini-bosses and elite throwers do not raise the main-boss warning", () => {
    const { engine, inner, tower, hit } = setup();
    inner.landTowerAssault(hit("CRUSH", tower.maxHp * 0.2), false);
    expect(engine.getHudSnapshot().towerAlert).toBeNull();
    expect(tower.bossAlertMs ?? 0).toBe(0);
  });
});
