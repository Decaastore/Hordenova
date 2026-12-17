import { beforeEach, describe, expect, it } from "vitest";
import { BOUNTY_ALL_BONUS, CREATURE_STAR_REWARDS, BOSS_STAR_REWARDS, bountiesForWeek, bountyView, bumpBounties, createBountyState, rollBountyWeek, sanitizeBountyState } from "./bestiaryRewards";
import { weekIndex } from "./eternal";
import { GameEngine } from "@/engine/GameEngine";

const WEEK_MS = 7 * 24 * 3600 * 1000;

describe("INCENTIVOS DO BESTIÁRIO — weekly bounties", () => {
  it("are three, the same for everyone in a week, and change the next week", () => {
    const w = weekIndex(Date.UTC(2026, 11, 17));
    expect(bountiesForWeek(w)).toEqual(bountiesForWeek(w));
    expect(bountiesForWeek(w)).toHaveLength(3);
    const changed = [1, 2, 3, 4, 5].some((k) => JSON.stringify(bountiesForWeek(w + k)) !== JSON.stringify(bountiesForWeek(w)).replaceAll(`b${w}`, `b${w + k}`));
    expect(changed).toBe(true);
  });

  it("the two creature bounties never ask for the same creature, and the first is one every region sends", () => {
    for (let w = 2900; w < 2960; w++) {
      const [a, b] = bountiesForWeek(w);
      expect(a!.kind).toBe("KILL_TYPE");
      expect(b!.kind).toBe("KILL_TYPE");
      expect(a!.enemy).not.toBe(b!.enemy);
      expect(["CRAWLER", "RUNNER", "SWARMLING", "BRUTE"]).toContain(a!.enemy);
      expect(["CRAWLER", "RUNNER", "BRUTE", "SHIELDBEARER", "SWARMLING", "REGENERATOR", "IRONCLAD", "DISABLER"]).toContain(b!.enemy);
    }
  });

  it("count the right defeats, stop at the target, and start over on Monday", () => {
    const now = Date.UTC(2026, 11, 17, 12);
    let s = createBountyState(now);
    const [a] = bountiesForWeek(s.week);
    for (let i = 0; i < a!.target + 20; i++) s = bumpBounties(s, { type: a!.enemy!, elite: false, boss: null }, now);
    expect(s.progress[a!.id]).toBe(a!.target);
    // a boss of that type does not count as the creature
    const before = s.progress[a!.id];
    s = bumpBounties({ ...s, progress: {} }, { type: a!.enemy!, elite: false, boss: "mini" }, now);
    expect(s.progress[a!.id] ?? 0).toBe(0);
    expect(before).toBe(a!.target);
    expect(rollBountyWeek(s, now + WEEK_MS).progress).toEqual({});
  });

  it("a broken or old save comes back clean", () => {
    expect(sanitizeBountyState(null).claimed).toEqual([]);
    expect(sanitizeBountyState({ week: 1, progress: { x: 5 }, claimed: ["x"], bonusClaimed: true }).progress).toEqual({});
  });
});

describe("INCENTIVOS DO BESTIÁRIO — in battle", () => {
  beforeEach(() => window.localStorage.clear());

  type Internals = { bestiaryKills: Record<string, number>; awardStar(kind: "creature" | "boss", id: string, before: number, after: number): void; bounties: ReturnType<typeof createBountyState>; gold: number };

  it("each new star pays its reward once and is announced", () => {
    const engine = new GameEngine();
    const inner = engine as unknown as Internals;
    const gold0 = inner.gold;
    const shards0 = engine.getHudSnapshot().gemShards;
    inner.awardStar("creature", "CRAWLER", 0, 1);
    const star = engine.getHudSnapshot().bestiaryStar!;
    expect(star).toMatchObject({ kind: "creature", id: "CRAWLER", stars: 1, reward: CREATURE_STAR_REWARDS[0] });
    expect(inner.gold).toBe(gold0 + (CREATURE_STAR_REWARDS[0]!.gold ?? 0));
    expect(engine.getHudSnapshot().gemShards).toBe(shards0 + (CREATURE_STAR_REWARDS[0]!.shards ?? 0));
    // no new star: nothing paid, no new notice
    inner.awardStar("creature", "CRAWLER", 1, 1);
    expect(engine.getHudSnapshot().bestiaryStar!.seq).toBe(star.seq);
    inner.awardStar("boss", "hollow-warden", 0, 1);
    expect(engine.getHudSnapshot().bestiaryStar).toMatchObject({ kind: "boss", stars: 1, reward: BOSS_STAR_REWARDS[0] });
  });

  it("a bounty is claimed once, only when done, and the bonus only after all three", () => {
    const engine = new GameEngine();
    const inner = engine as unknown as Internals;
    const view = engine.getBestiaryBounties();
    const [a, b, c] = view.list;
    expect(engine.claimBestiaryBounty(a!.id)).toBe(false);
    inner.bounties = { ...inner.bounties, week: view.week, progress: { [a!.id]: a!.target, [b!.id]: b!.target, [c!.id]: c!.target } };
    const shards0 = engine.getHudSnapshot().gemShards;
    expect(engine.claimBestiaryBounty(a!.id)).toBe(true);
    expect(engine.claimBestiaryBounty(a!.id)).toBe(false);
    expect(engine.getHudSnapshot().gemShards).toBe(shards0 + (a!.reward.shards ?? 0));
    expect(engine.claimBestiaryBounty("bonus")).toBe(false);
    expect(engine.claimBestiaryBounty(b!.id)).toBe(true);
    expect(engine.claimBestiaryBounty(c!.id)).toBe(true);
    const before = engine.getHudSnapshot().gemShards;
    expect(engine.claimBestiaryBounty("bonus")).toBe(true);
    expect(engine.getHudSnapshot().gemShards).toBe(before + (BOUNTY_ALL_BONUS.shards ?? 0));
    expect(engine.claimBestiaryBounty("bonus")).toBe(false);
    expect(bountyView(inner.bounties).bonusClaimed).toBe(true);
  });
});
