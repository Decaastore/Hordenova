import { beforeEach, describe, expect, it } from "vitest";
import { brDay, localDashboard, moneySummary, waveBucket, type Dashboard } from "./dashboardData";
import { deviceClass, readOrigin, readQueue, startTelemetry, track, TELEMETRY_QUEUE_MAX, type TelemetryEvent } from "@/telemetry/gameTelemetry";
import { appendLedgerEvent } from "@/engine/EconomyLedger";
import { updateSave } from "@/engine/SaveSystem";
import type { BalanceEvent } from "@/telemetry/balanceTelemetry";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 2, 15, 0, 0); // 02/12/2026 12:00 in Brasília
const ev = (anonId: string, kind: TelemetryEvent["kind"], at: number, props: TelemetryEvent["props"] = {}): TelemetryEvent => ({ id: `${anonId}-${kind}-${at}`, anonId, kind, at, props });

describe("Painel: the numbers from raw events", () => {
  const events: TelemetryEvent[] = [
    ev("A", "SESSION_START", NOW - 3 * DAY, { device: "PHONE", input: "TOUCH", lang: "pt-BR", source: "creator", creator: "TESTE_1" }),
    ev("A", "PLAY_TIME", NOW - 3 * DAY, { minutes: 1 }),
    ev("A", "SESSION_START", NOW - 2 * DAY, { device: "PHONE", input: "TOUCH", lang: "pt-BR", source: "creator" }),
    ev("A", "WAVE_BEST", NOW - 2 * DAY, { wave: 30 }),
    ev("A", "ECONOMY", NOW - 2 * DAY, { type: "GEMS_SPENT", amount: 120, currency: "FREE", item: "SKIN_X" }),
    ev("B", "SESSION_START", NOW - 60_000, { device: "DESKTOP", input: "MOUSE", lang: "en-US", source: "instagram", campaign: "lanc" }),
    ev("B", "GAMEPAD", NOW - 60_000, { connected: true }),
    ev("B", "PLAY_TIME", NOW - 30_000, { minutes: 1 }),
    ev("B", "VIEW", NOW - 30_000, { view: "STORE" }),
    ev("B", "WAVE_BEST", NOW - 30_000, { wave: 5 }),
  ];
  const balance: BalanceEvent[] = [
    { type: "castle_fell", device: "B", at: NOW - 20_000, mode: "main", wave: 12, phase: 2, map: "x", boss: false, bossFallStreak: 0, restartedPhase: false, defence: { towerCount: 1, towersByType: {}, avgTowerLevel: 1, maxTowerLevel: 1, castleMaxHp: 100 } },
  ];
  const d = localDashboard(events, balance, 7, NOW);

  it("counts players, activity, play time and who's online", () => {
    expect(d.players.total).toBe(2);
    expect(d.players.newToday).toBe(1);
    expect(d.players.newPeriod).toBe(2);
    expect(d.players.activeToday).toBe(1);
    expect(d.players.active7).toBe(2);
    expect(d.players.minutesPeriod).toBe(2);
    expect(d.players.onlineNow).toBe(1);
    expect(d.daily).toHaveLength(7);
    expect(d.daily.at(-1)!.day).toBe("2026-12-02");
  });

  it("counts who came back the next day", () => {
    expect(d.retention.cohort).toBe(2);
    expect(d.retention.d1).toBe(1);
    expect(d.retention.eligibleD1).toBe(1);
  });

  it("splits by origin, device, way of playing and language", () => {
    expect(d.sources.map((s) => s.source).sort()).toEqual(["creator", "instagram"]);
    expect(d.sources.find((s) => s.source === "instagram")?.campaign).toBe("lanc");
    expect(d.devices).toEqual({ PHONE: 1, DESKTOP: 1 });
    expect(d.inputs).toEqual({ touch: 1, mouse: 1, gamepad: 1 });
    expect(d.languages).toEqual({ pt: 1, en: 1 });
    expect(d.views).toEqual({ STORE: 1 });
  });

  it("shows how far players get and where the castle falls", () => {
    expect(d.waves.bestWaveBuckets).toEqual({ "25-49": 1, "1-9": 1 });
    expect(d.waves.castleFalls).toEqual([{ wave: 12, falls: 1, players: 1 }]);
    expect(waveBucket(9)).toBe("1-9");
    expect(waveBucket(100)).toBe("100+");
  });

  it("sums the Gem economy", () => {
    expect(d.economy.freeSpent).toBe(120);
    expect(d.economy.topItems).toEqual([{ item: "SKIN_X", n: 1, gems: 120 }]);
  });

  it("never invents money on a device: revenue is zero without the server", () => {
    expect(d.revenue.allTimeCents).toBe(0);
    expect(d.creators).toEqual([]);
  });

  it("works out what's left in the month after fees, creators and ads", () => {
    const live: Dashboard = {
      ...d,
      players: { ...d.players, active30: 10 },
      revenue: { ...d.revenue, monthCents: 100_000, periodCents: 50_000, purchasesPeriod: 5, payersPeriod: 4, feesMonthCents: 5_000, creatorShareMonthCents: 2_000, marketingMonthCents: 30_000 },
    };
    const m = moneySummary(live);
    expect(m.netMonthCents).toBe(63_000);
    expect(m.ticketCents).toBe(10_000);
    expect(m.arppuCents).toBe(12_500);
    expect(m.payerRate).toBeCloseTo(0.4);
  });

  it("uses Brasília days", () => {
    expect(brDay(Date.UTC(2026, 11, 2, 2, 0))).toBe("2026-12-01");
    expect(brDay(Date.UTC(2026, 11, 2, 3, 0))).toBe("2026-12-02");
  });
});

describe("Telemetria: what the game records", () => {
  beforeEach(() => window.localStorage.clear());

  it("tells phones, tablets and computers apart", () => {
    expect(deviceClass(390, 844, true, "Mozilla iPhone")).toBe("PHONE");
    expect(deviceClass(820, 1180, true, "Mozilla iPad")).toBe("TABLET");
    expect(deviceClass(1920, 1080, false, "Mozilla Windows")).toBe("DESKTOP");
    expect(deviceClass(1280, 800, true, "Mozilla Linux")).toBe("TABLET");
  });

  it("keeps where the player came from: campaign, creator link, another site or direct", () => {
    expect(readOrigin("?utm_source=Instagram&utm_campaign=lanc", "", "hordenova.vercel.app").source).toBe("instagram");
    expect(readOrigin("?criador=teste_1", "", "hordenova.vercel.app")).toMatchObject({ source: "creator", creator: "TESTE_1" });
    expect(readOrigin("", "https://www.youtube.com/watch?v=1", "hordenova.vercel.app").source).toBe("youtube.com");
    expect(readOrigin("", "https://hordenova.vercel.app/", "hordenova.vercel.app").source).toBe("direct");
  });

  it("the queue is capped so a device without the server never fills up", () => {
    for (let i = 0; i < TELEMETRY_QUEUE_MAX + 25; i++) track("VIEW", { view: "HOME" }, i);
    const q = readQueue();
    expect(q).toHaveLength(TELEMETRY_QUEUE_MAX);
    expect(q[0]!.at).toBe(25);
  });

  it("records the session once, the Gem economy as it moves, and new best waves", () => {
    const stop = startTelemetry();
    appendLedgerEvent({ eventType: "GEMS_SPENT", fromOwner: "player", toOwner: null, source: "store", amount: 300, currency: "FREE", itemDefinitionId: "SKIN_FROST" });
    appendLedgerEvent({ eventType: "ITEM_DROPPED", fromOwner: null, toOwner: "player", source: "wave" });
    updateSave({ bestWave: 12 });
    stop();
    const kinds = readQueue().map((e) => e.kind);
    expect(kinds.filter((k) => k === "SESSION_START")).toHaveLength(1);
    const econ = readQueue().filter((e) => e.kind === "ECONOMY");
    expect(econ).toHaveLength(1);
    expect(econ[0]!.props).toMatchObject({ type: "GEMS_SPENT", amount: 300, currency: "FREE", item: "SKIN_FROST" });
    expect(readQueue().filter((e) => e.kind === "WAVE_BEST").map((e) => e.props.wave)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});
