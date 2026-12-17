import { describe, expect, it } from "vitest";
import { BOSS_CREATURE, CREATURE_FILES, CREATURE_STAND_IN, EXTRA_CREATURE_FILES, availableCreature, creatureFor } from "./creatures";
import { MAIN_BOSSES, MINI_BOSSES } from "@/config/bossConfig";
import { PHASES } from "@/config/phaseConfig";

const ALL_FILES: Record<string, string> = { ...CREATURE_FILES, ...EXTRA_CREATURE_FILES };

describe("boss creatures", () => {
  it("gives every Boss and Mini-Boss one of the Mixamo monsters", () => {
    for (const id of [...Object.keys(MAIN_BOSSES), ...Object.keys(MINI_BOSSES)]) {
      expect(BOSS_CREATURE[id], id).toBeDefined();
      expect(ALL_FILES[BOSS_CREATURE[id]!], id).toBeDefined();
    }
  });

  it("uses the whole roster, old and new bodies", () => {
    expect(new Set(Object.values(BOSS_CREATURE)).size).toBe(Object.keys(ALL_FILES).length);
  });

  it("no two region Bosses share a body, and no two Mini-Bosses do", () => {
    const mains = Object.keys(MAIN_BOSSES).map((id) => BOSS_CREATURE[id]);
    const minis = Object.keys(MINI_BOSSES).map((id) => BOSS_CREATURE[id]);
    expect(new Set(mains).size).toBe(mains.length);
    expect(new Set(minis).size).toBe(minis.length);
  });

  it("never repeats a body between neighbouring regions' bosses, nor between a region's Boss and its Mini-Boss", () => {
    const phases = PHASES.filter((p) => MAIN_BOSSES[p.mainBossId]);
    phases.forEach((p, i) => {
      if (i > 0) expect(BOSS_CREATURE[p.mainBossId]).not.toBe(BOSS_CREATURE[phases[i - 1]!.mainBossId]);
      if (p.miniBossId) expect(BOSS_CREATURE[p.miniBossId]).not.toBe(BOSS_CREATURE[p.mainBossId]);
    });
  });

  it("creatureFor picks the boss's own body", () => {
    expect(creatureFor("BRUTE", true, true, "glacial-sovereign")).toBe("sorceress");
    expect(creatureFor("BRUTE", true, false, "unknown")).toBe("pumpkin");
  });

  it("a new body still downloading stands in with an already loaded one", () => {
    for (const [extra, stand] of Object.entries(CREATURE_STAND_IN)) {
      expect(CREATURE_FILES[stand as keyof typeof CREATURE_FILES], extra).toBeDefined();
      expect(availableCreature(extra as keyof typeof EXTRA_CREATURE_FILES, {})).toBe(stand);
    }
  });
});
