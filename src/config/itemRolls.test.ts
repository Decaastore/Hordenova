import { describe, expect, it } from "vitest";
import { ITEM_DEFINITIONS } from "./itemDefinitions";
import { ITEM_CRIT_MULTIPLIER, effectRange, itemBonusFrom, itemEffectsOf, itemRollQuality, rerollCost, rollItemEffects } from "./itemRolls";
import { createItemInstance } from "@/entities/Item";

describe("item rolls", () => {
  it("every roll lands inside the range the item shows", () => {
    for (const def of Object.values(ITEM_DEFINITIONS)) {
      for (const r of [0, 0.37, 0.999]) {
        const rolls = rollItemEffects(def, () => r);
        def.effects.forEach((effect, i) => {
          const { min, max } = effectRange(effect, def.rarity);
          expect(rolls[i]).toBeGreaterThanOrEqual(min);
          expect(rolls[i]).toBeLessThanOrEqual(max);
        });
      }
    }
  });

  it("rarer items give much more, and the top ones carry several effects", () => {
    const total = (id: keyof typeof ITEM_DEFINITIONS) => ITEM_DEFINITIONS[id].effects.reduce((s, e) => s + e.value, 0);
    expect(total("crown_of_the_hollow_king")).toBeGreaterThan(total("wardens_eye"));
    expect(total("wardens_eye")).toBeGreaterThan(total("ancient_core"));
    expect(ITEM_DEFINITIONS.crown_of_the_hollow_king.effects.length).toBe(4);
  });

  it("each top rarity is worth it: the worst Mythic beats the best Legendary, the worst Legendary beats the best Epic", () => {
    // general damage on the tower that wears it (crits at ITEM_CRIT_MULTIPLIER; mark/aura/boss bonus left out)
    const power = (id: keyof typeof ITEM_DEFINITIONS, side: "min" | "max") => {
      const def = ITEM_DEFINITIONS[id];
      let dmg = 0, as = 0, crit = 0;
      for (const e of def.effects) {
        const v = effectRange(e, def.rarity)[side];
        if (e.kind === "TOWER_DAMAGE_PERCENT") dmg += v;
        else if (e.kind === "TOWER_ATTACK_SPEED_PERCENT") as += v;
        else if (e.kind === "CRIT_CHANCE_PERCENT") crit += v;
      }
      return (1 + dmg / 100) * (1 + as / 100) * (1 + (crit / 100) * (ITEM_CRIT_MULTIPLIER - 1));
    };
    expect(power("crown_of_the_hollow_king", "min")).toBeGreaterThan(power("wardens_eye", "max"));
    expect(power("wardens_eye", "min")).toBeGreaterThan(power("hollow_sigil", "max"));
    expect(power("hollow_sigil", "min")).toBeGreaterThan(1);
    // the specials only live on the top two
    expect(itemBonusFrom([{ itemDefinitionId: "wardens_eye" }]).markPct).toBe(25);
    expect(itemBonusFrom([{ itemDefinitionId: "crown_of_the_hollow_king" }]).auraDamagePct).toBe(10);
  });

  it("a new copy carries its own rolls; an old copy without rolls uses the listed value", () => {
    const item = createItemInstance("mosswood_charm", "p1", { type: "BOSS_DROP", refId: "hollow-warden" });
    expect(item.rolls).toHaveLength(1);
    const old = { itemDefinitionId: "mosswood_charm" };
    expect(itemEffectsOf(old)[0]!.value).toBe(ITEM_DEFINITIONS.mosswood_charm.effects[0]!.value);
    expect(itemRollQuality(old)).toBeCloseTo(0.5, 5);
  });

  it("items with no effects can't be re-rolled; rarer items cost more", () => {
    expect(rerollCost({ itemDefinitionId: "warden_fragment" })).toBeNull();
    expect(rerollCost({ itemDefinitionId: "wardens_eye" })!).toBeGreaterThan(rerollCost({ itemDefinitionId: "mosswood_charm" })!);
  });

  it("equipped items add up into the tower's bonus", () => {
    const bonus = itemBonusFrom([
      { itemDefinitionId: "mosswood_charm", rolls: [3] },
      { itemDefinitionId: "crown_of_the_hollow_king", rolls: [30, 15, 10] },
      { itemDefinitionId: "hollow_sigil", rolls: [20, 5] },
    ]);
    expect(bonus.damagePct).toBeCloseTo(3 + 30 + 5);
    expect(bonus.bossDamagePct).toBe(15 + 20);
    expect(bonus.attackSpeedPct).toBe(10);
  });
});
