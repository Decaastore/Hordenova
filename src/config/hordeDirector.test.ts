import { describe, expect, it } from "vitest";
import {
  createHordeDirector,
  directorAfterWave,
  directorExtraCount,
  directorGoldBonus,
  sanitizeHordeDirector,
  withDirectorExtra,
  DIRECTOR_MAX_PRESSURE,
  DIRECTOR_START_WAVE,
  type HordeDirector,
  type WaveReading,
} from "./hordeDirector";
import { createBossInstance, tickBossSiege } from "@/engine/BossManager";
import { MAIN_BOSSES } from "@/config/bossConfig";
import { createTowerInstance } from "@/entities/Tower";
import type { EnemyType } from "./enemyStats";

const W = DIRECTOR_START_WAVE;
const crushed = (wave: number): WaveReading => ({ wave, breached: false, kills: 20, progressSum: 20 * 0.3 });
const fought = (wave: number): WaveReading => ({ wave, breached: false, kills: 20, progressSum: 20 * 0.7 });
const breached = (wave: number): WaveReading => ({ wave, breached: true, kills: 20, progressSum: 20 * 0.3 });

function run(readings: WaveReading[], start: HordeDirector = createHordeDirector()): HordeDirector {
  let d = start;
  for (const r of readings) d = directorAfterWave(d, r).director;
  return d;
}

describe("Diretor da Horda: reading the waves", () => {
  it("stays plain before its start wave, however the waves go", () => {
    expect(run([crushed(1), crushed(2), crushed(3), crushed(W - 1)]).pressure).toBe(0);
  });

  it("two crushed waves in a row raise the Investida one level, up to the cap", () => {
    const one = directorAfterWave(directorAfterWave(createHordeDirector(), crushed(W)).director, crushed(W + 1));
    expect(one.director.pressure).toBe(1);
    expect(one.change).toBe("UP");
    const many = run(Array.from({ length: 20 }, (_, i) => crushed(W + i)));
    expect(many.pressure).toBe(DIRECTOR_MAX_PRESSURE);
  });

  it("a wave that was a real fight breaks the streak without lowering the level", () => {
    const d = run([crushed(W), crushed(W + 1), crushed(W + 2), fought(W + 3), crushed(W + 4)]);
    expect(d.pressure).toBe(1);
    expect(d.streak).toBe(1);
  });

  it("a breach lowers the Investida one level", () => {
    const top = { pressure: 2, streak: 1 };
    const r = directorAfterWave(top, breached(W + 10));
    expect(r.director).toEqual({ pressure: 1, streak: 0 });
    expect(r.change).toBe("DOWN");
    expect(directorAfterWave(createHordeDirector(), breached(W)).change).toBeNull();
  });

  it("is deterministic: the same waves always give the same pressure", () => {
    const seq = [crushed(W), fought(W + 1), crushed(W + 2), crushed(W + 3), breached(W + 4), crushed(W + 5), crushed(W + 6)];
    expect(run(seq)).toEqual(run(seq));
  });
});

describe("Diretor da Horda: what the Investida does", () => {
  const queue: EnemyType[] = Array.from({ length: 20 }, (_, i) => (i % 2 ? "CRAWLER" : "RUNNER") as EnemyType);

  it("adds 15% more enemies per level, with the wave's own mix", () => {
    expect(directorExtraCount(20, 0)).toBe(0);
    expect(directorExtraCount(20, 1)).toBe(3);
    expect(directorExtraCount(20, 3)).toBe(9);
    const out = withDirectorExtra(queue, 2);
    expect(out).toHaveLength(26);
    for (const t of out) expect(queue).toContain(t);
    expect(withDirectorExtra(queue, 0)).toEqual(queue);
  });

  it("pays 15% more gold per level for a clean hold", () => {
    expect(directorGoldBonus(1000, 0)).toBe(0);
    expect(directorGoldBonus(1000, 1)).toBe(150);
    expect(directorGoldBonus(1000, 3)).toBe(450);
    expect(directorGoldBonus(1000, 99)).toBe(450);
  });

  it("restores old or broken saves safely", () => {
    expect(sanitizeHordeDirector(undefined)).toEqual({ pressure: 0, streak: 0 });
    expect(sanitizeHordeDirector({ pressure: 9, streak: -3 })).toEqual({ pressure: DIRECTOR_MAX_PRESSURE, streak: 0 });
    expect(sanitizeHordeDirector({ pressure: "x" })).toEqual({ pressure: 0, streak: 0 });
  });
});

describe("Diretor da Horda: bosses hunt the tower that hurts them", () => {
  it("the siege goes for the tower in range that dealt the most damage to bosses, not just the nearest", () => {
    const boss = createBossInstance(MAIN_BOSSES["hollow-warden"]!, 10, 100_000);
    boss.position = { x: 0, y: 0 };
    const near = createTowerInstance("slot-near", "IRONWOOD", { x: 10, y: 0 });
    const killer = createTowerInstance("slot-killer", "INFERNO", { x: 40, y: 0 });
    const far = createTowerInstance("slot-far", "STORMCALLER", { x: 5000, y: 0 });
    const damage = new Map([
      [killer.id, 900],
      [near.id, 100],
      [far.id, 99_999], // out of range: never picked
    ]);
    tickBossSiege(boss, boss.boss!.nextSiegeAtMs!, 100, [near, killer, far], damage);
    expect(boss.boss!.siegeTargetTowerId).toBe(killer.id);
  });

  it("with no damage recorded it falls back to the nearest tower", () => {
    const boss = createBossInstance(MAIN_BOSSES["hollow-warden"]!, 10, 100_000);
    boss.position = { x: 0, y: 0 };
    const near = createTowerInstance("slot-near", "IRONWOOD", { x: 10, y: 0 });
    const other = createTowerInstance("slot-other", "INFERNO", { x: 40, y: 0 });
    tickBossSiege(boss, boss.boss!.nextSiegeAtMs!, 100, [near, other], new Map());
    expect(boss.boss!.siegeTargetTowerId).toBe(near.id);
  });
});
