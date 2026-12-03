import { beforeEach, describe, expect, it } from "vitest";
import { computeAlerts, localDashboard, localInsights, toCsv, type FullDashboard } from "./dashboardData";
import { readQueue, type TelemetryEvent } from "@/telemetry/gameTelemetry";
import { ERRORS_PER_VISIT, loadoutProps, saveSignals, trackError, trackMilestone } from "@/telemetry/gameSignals";
import { DEFAULT_SAVE_DATA } from "@/engine/SaveSystem";
const createSave = () => structuredClone(DEFAULT_SAVE_DATA);

const NOW = Date.UTC(2026, 11, 2, 15, 0, 0); // 12:00 in Brasília, a Wednesday
const MIN = 60_000;
const ev = (anonId: string, kind: TelemetryEvent["kind"], at: number, props: TelemetryEvent["props"] = {}): TelemetryEvent => ({ id: `${anonId}-${kind}-${at}-${JSON.stringify(props)}`, anonId, kind, at, props });

describe("Painel completo: the extra sections", () => {
  const events: TelemetryEvent[] = [
    ev("A", "SESSION_START", NOW - 30 * MIN, { s: "v1", device: "PHONE" }),
    ev("A", "MILESTONE", NOW - 29 * MIN, { s: "v1", step: "FIRST_RUN" }),
    ev("A", "MILESTONE", NOW - 20 * MIN, { s: "v1", step: "TUTORIAL_DONE" }),
    ev("A", "WAVE_BEST", NOW - 10 * MIN, { s: "v1", wave: 10 }),
    ev("A", "LOADOUT", NOW - 29 * MIN, { s: "v1", t_IRONWOOD: 3, t_INFERNO: 1, towers: 4, avgLevel: 5, skins: "SKIN_A,SKIN_B", castleSkin: "CASTLE_X" }),
    ev("A", "DIRECTOR", NOW - 12 * MIN, { s: "v1", pressure: 1, change: "UP", wave: 18 }),
    ev("A", "FEATURE", NOW - 15 * MIN, { s: "v1", feature: "FORGE" }),
    ev("A", "DUEL", NOW - 5 * MIN, { s: "v1", result: "WIN", league: "SILVER" }),
    ev("A", "STORE", NOW - 8 * MIN, { s: "v1", item: "SKIN_FROST", kind: "SKIN_FREE", ok: false, reason: "INSUFFICIENT_GEMS" }),
    ev("A", "STORE", NOW - 7 * MIN, { s: "v1", item: "SKIN_FROST", kind: "SKIN_FREE", ok: true, reason: null }),
    ev("A", "PERF", NOW - 29 * MIN, { s: "v1", metric: "FPS", fps: 24, device: "PHONE" }),
    ev("A", "PERF", NOW - 28 * MIN, { s: "v1", metric: "LOAD", ms: 2000, device: "PHONE" }),
    ev("A", "GEO", NOW - 29 * MIN, { s: "v1", country: "BR", region: "SP" }),
    ev("A", "ECONOMY", NOW - 6 * MIN, { s: "v1", type: "AUCTION_SETTLED_SOLD", amount: 800, item: "SWORD" }),
    ev("B", "SESSION_START", NOW - 2 * MIN, { s: "v2", device: "DESKTOP" }),
    ev("B", "ERROR", NOW - MIN, { s: "v2", type: "webgl_lost", message: "3D perdido", device: "DESKTOP" }),
    ev("B", "GEO", NOW - MIN, { s: "v2", country: "PT", region: "11" }),
  ];
  const i = localInsights(events, 7, NOW);

  it("follows the entry funnel step by step", () => {
    expect(i.funnel).toEqual({ arrived: 2, firstRun: 1, tutorial: 1, wave10: 1, account: 0, purchase: 0 });
  });

  it("measures visits and when they start (Brasília time)", () => {
    expect(i.sessions.count).toBe(2);
    expect(i.sessions.avgMinutes).toBe(13); // A: 30 → 5 min ago = 25 min; B: 2 → 1 min ago = 1 min
    expect(i.hours[11]).toBe(2); // 11:30 and 11:58
    expect(i.weekdays[2]).toBe(2); // Wednesday
  });

  it("counts towers, skins, the Director, features, the Duel, the Store and the Marketplace", () => {
    expect(i.towers).toEqual({ IRONWOOD: 3, INFERNO: 1 });
    expect(i.skins.map((x) => x.skin).sort()).toEqual(["SKIN_A", "SKIN_B"]);
    expect(i.castleSkins).toEqual({ CASTLE_X: 1 });
    expect(i.director).toEqual({ levels: { "1": 1 }, ups: 1, downs: 0 });
    expect(i.features).toEqual([{ feature: "FORGE", times: 1, players: 1 }]);
    expect(i.duel).toMatchObject({ matches: 1, wins: 1, leagues: { SILVER: 1 } });
    expect(i.store).toEqual([{ item: "SKIN_FROST", kind: "SKIN_FREE", tries: 2, bought: 1, noGems: 1, players: 1 }]);
    expect(i.market.byItem).toEqual([{ item: "SWORD", sold: 1, avgPrice: 800, maxPrice: 800 }]);
  });

  it("shows errors, performance and where players are", () => {
    expect(i.errors.total).toBe(1);
    expect(i.errors.perHundredVisits).toBe(50);
    expect(i.perf).toEqual([{ device: "PHONE", loadMs: 2000, fps: 24, lowFpsShare: 100 }]);
    expect(i.countries).toEqual({ BR: 1, PT: 1 });
    expect(i.regions).toEqual({ SP: 1 });
  });

  it("raises an alert when the game runs slow on a kind of device, and stays quiet otherwise", () => {
    const full: FullDashboard = { ...localDashboard(events, [], 7, NOW), ...i };
    expect(computeAlerts(full).some((a) => a.text.includes("Celular"))).toBe(true);
    const calm: FullDashboard = { ...full, perf: [] };
    expect(computeAlerts(calm)).toEqual([]);
  });

  it("downloads tables as spreadsheets Excel opens in Portuguese (; and BOM), quoting what needs it", () => {
    const csv = toCsv(["Item", "Valor"], [["Skin; rara", 10], ['Dito "assim"', null]]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain('"Skin; rara";10');
    expect(csv).toContain('"Dito ""assim""";');
  });
});

describe("Painel completo: signals from the game", () => {
  beforeEach(() => window.localStorage.clear());

  it("each funnel step is recorded once per device", () => {
    expect(trackMilestone("FIRST_RUN")).toBe(true);
    expect(trackMilestone("FIRST_RUN")).toBe(false);
    expect(readQueue().filter((e) => e.kind === "MILESTONE")).toHaveLength(1);
  });

  it("errors are deduplicated and capped per visit", () => {
    for (let k = 0; k < 40; k++) trackError("error", `falha ${k % 20}`);
    trackError("error", "falha 0");
    expect(readQueue().filter((e) => e.kind === "ERROR")).toHaveLength(ERRORS_PER_VISIT);
  });

  it("reads Duel matches, Pass levels, the Global Boss, VIP, the Director and the Rift from the save", () => {
    const a = createSave();
    const b = structuredClone(a);
    b.duel = { ...b.duel, wins: a.duel.wins + 1, trophies: a.duel.trophies + 30 };
    b.seasonPass = { seasonNumber: 24, xp: 999_999, claimedFree: [] };
    a.seasonPass = { seasonNumber: 24, xp: 0, claimedFree: [] };
    b.colossus = { ...b.colossus, weekAttempts: (a.colossus?.weekAttempts ?? 0) + 1 };
    b.vip = { ...b.vip, until: Date.now() + 30 * 86_400_000 };
    b.hordeDirector = { pressure: 2, streak: 0 };
    b.riftsCleared = (a.riftsCleared ?? 0) + 1;
    const kinds = saveSignals(a, b).map((x) => x.kind);
    expect(kinds).toEqual(["DUEL", "PASS", "COLOSSUS", "VIP", "DIRECTOR", "FEATURE"]);
    expect(saveSignals(a, structuredClone(a))).toEqual([]);
  });

  it("flattens the defence a battle opens with", () => {
    const p = loadoutProps({
      towerLoadout: [
        { slotId: "s1", type: "IRONWOOD", level: 10, equippedSkinId: "SKIN_A" },
        { slotId: "s2", type: "IRONWOOD", level: 20 },
        { slotId: "s3", type: "INFERNO", level: 30 },
      ] as never,
      equippedTowerSkinByType: { INFERNO: "SKIN_B" } as never,
      equippedCastleSkinId: null,
    });
    expect(p).toMatchObject({ t_IRONWOOD: 2, t_INFERNO: 1, towers: 3, avgLevel: 20, skins: "SKIN_A,SKIN_B", castleSkin: null });
  });
});
