import { beforeEach, describe, expect, it, vi } from "vitest";
import { GameEngine } from "./GameEngine";
import { loadSave, updateSave } from "./SaveSystem";
import { generateWaveSpawns } from "@/config/waveConfig";
import { directorExtraCount, DIRECTOR_START_WAVE } from "@/config/hordeDirector";
import { isBossMilestone } from "@/config/waveConfig";
import { isMiniBossWave } from "@/config/bossConfig";
import { TOWER_SLOTS } from "@/data/mapWhisperingWoods";

/** DIRETOR DA HORDA — proven through the real engine, not just the pure rules. */
describe("GameEngine — Diretor da Horda", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  function plainWaveFrom(start: number): number {
    let w = start;
    while (isBossMilestone(w) || isMiniBossWave(w)) w++;
    return w;
  }

  it("a saved Investida makes the next plain wave bigger, and resuming the game doesn't lower it", () => {
    const wave = plainWaveFrom(DIRECTOR_START_WAVE + 6);
    updateSave({ currentWave: wave, gold: 0, hordeDirector: { pressure: 2, streak: 0 }, towerLoadout: [{ slotId: TOWER_SLOTS[0]!.id, type: "IRONWOOD", level: 1 }] });
    const engine = new GameEngine();
    engine.startRun();
    const base = generateWaveSpawns(wave).length;
    const hud = engine.getHudSnapshot();
    expect(hud.director.pressure).toBe(2);
    expect(hud.director.wavePressure).toBe(2);
    expect(hud.director.extraPct).toBe(30);
    // the queue already started spawning; queued + alive covers the whole wave
    const engineAny = engine as unknown as { wave: { spawnQueue: unknown[] }; enemies: unknown[] };
    expect(engineAny.wave.spawnQueue.length + engineAny.enemies.length).toBe(base + directorExtraCount(base, 2));
  });

  it("no Investida before the Director's start wave", () => {
    updateSave({ currentWave: 3, gold: 0, hordeDirector: { pressure: 3, streak: 0 }, towerLoadout: [{ slotId: TOWER_SLOTS[0]!.id, type: "IRONWOOD", level: 1 }] });
    const engine = new GameEngine();
    engine.startRun();
    expect(engine.getHudSnapshot().director.wavePressure).toBe(0);
  });

  it("the Investida is saved with the run", () => {
    const wave = plainWaveFrom(DIRECTOR_START_WAVE + 6);
    updateSave({ currentWave: wave, hordeDirector: { pressure: 1, streak: 1 } });
    const engine = new GameEngine();
    engine.startRun();
    engine.update(100);
    expect(loadSave().hordeDirector.pressure).toBe(1);
  });
});
