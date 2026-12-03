/**
 * PAINEL DE ADMIN — the shape of everything the panel shows, and where it
 * comes from.
 *
 * With the online server on, the numbers come from one call,
 * `admin_dashboard(days)` (supabase/migrations/0004_admin_analytics.sql),
 * which only the admins listed in `support_admins` can make.
 *
 * With the server off there are no other players' numbers anywhere — each
 * device keeps its own. So the panel shows a PREVIEW built the same way from
 * this device's own queue (telemetry/gameTelemetry.ts + the balance queue):
 * real data, just one player's. Money is always zero there, because nothing
 * can be sold without the server.
 */
import { pendingBalanceEvents, type BalanceEvent } from "@/telemetry/balanceTelemetry";
import { readQueue, type TelemetryEvent } from "@/telemetry/gameTelemetry";

export interface DailyRow {
  day: string;
  active: number;
  new: number;
  minutes: number;
  cents: number;
  purchases: number;
}

export interface Dashboard {
  generatedAt: string;
  days: number;
  players: {
    total: number;
    accounts: number;
    newToday: number;
    newPeriod: number;
    activeToday: number;
    active7: number;
    active30: number;
    minutesToday: number;
    minutesPeriod: number;
    onlineNow: number;
  };
  revenue: {
    todayCents: number;
    periodCents: number;
    monthCents: number;
    allTimeCents: number;
    feesMonthCents: number;
    purchasesPeriod: number;
    payersPeriod: number;
    refundsPeriodCents: number;
    refundsPeriod: number;
    creatorShareMonthCents: number;
    marketingMonthCents: number;
    byPack: { pack: string; purchases: number; cents: number }[];
  };
  daily: DailyRow[];
  retention: { cohort: number; d1: number; d7: number; d30: number; eligibleD1: number; eligibleD7: number; eligibleD30: number };
  sources: { source: string; campaign: string | null; players: number; payers: number; cents: number }[];
  devices: Record<string, number>;
  inputs: { touch: number; mouse: number; gamepad: number };
  languages: Record<string, number>;
  creators: { code: string; name: string; status: string; players: number; supporters: number; monthCents: number; allTimeCents: number; pct: number }[];
  waves: {
    bestWaveBuckets: Record<string, number>;
    castleFalls: { wave: number; falls: number; players: number }[];
    bossTries: { wave: number; wins: number; avgFalls: number }[];
  };
  economy: {
    freeEarned: number;
    freeSpent: number;
    purchasedSpent: number;
    cosmetics: number;
    auctionsSold: number;
    topItems: { item: string; n: number; gems: number }[];
  };
  views: Record<string, number>;
  topPlayers: { id: string; bestWave: number; seasonBestWave: number; updatedAt: string }[];
  support: { open: number; newPeriod: number };
  live: { pointsPeriod: number; redemptionsPeriod: number };
  marketing: { id: number; month: string; channel: string; cents: number; note: string | null }[];
}

export const WAVE_BUCKETS = ["1-9", "10-24", "25-49", "50-99", "100+"] as const;

export function waveBucket(w: number): (typeof WAVE_BUCKETS)[number] {
  return w < 10 ? "1-9" : w < 25 ? "10-24" : w < 50 ? "25-49" : w < 100 ? "50-99" : "100+";
}

/** A calendar day (YYYY-MM-DD) in Brasília time, like the server. */
export function brDay(ms: number): string {
  return new Date(ms - 3 * 3600_000).toISOString().slice(0, 10);
}

function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function count<K extends string>(map: Record<K, number>, k: K, n = 1) {
  map[k] = (map[k] ?? 0) + n;
}

/**
 * The same dashboard, computed from this device's own events (the preview
 * while the server is off). Pure: pass the events and "now" in tests.
 */
export function localDashboard(events: readonly TelemetryEvent[], balance: readonly BalanceEvent[], days: number, now = Date.now()): Dashboard {
  const today = brDay(now);
  const since = addDays(today, -(days - 1));
  const inPeriod = (e: { at: number }) => brDay(e.at) >= since;
  const sessions = events.filter((e) => e.kind === "SESSION_START").sort((a, b) => a.at - b.at);
  const firstDay = new Map<string, string>();
  const firstSession = new Map<string, TelemetryEvent>();
  for (const s of sessions) {
    if (!firstDay.has(s.anonId)) {
      firstDay.set(s.anonId, brDay(s.at));
      firstSession.set(s.anonId, s);
    }
  }
  const activeOn = (day: string) => new Set(events.filter((e) => brDay(e.at) === day).map((e) => e.anonId)).size;
  const activeSince = (n: number) => new Set(events.filter((e) => brDay(e.at) > addDays(today, -n)).map((e) => e.anonId)).size;
  const minutes = (pred: (e: TelemetryEvent) => boolean) =>
    events.filter((e) => e.kind === "PLAY_TIME" && pred(e)).reduce((a, e) => a + (Number(e.props.minutes) || 0), 0);

  const daily: DailyRow[] = [];
  for (let d = since; d <= today; d = addDays(d, 1)) {
    daily.push({
      day: d,
      active: activeOn(d),
      new: [...firstDay.values()].filter((f) => f === d).length,
      minutes: minutes((e) => brDay(e.at) === d),
      cents: 0,
      purchases: 0,
    });
  }

  const cohort = [...firstDay.entries()].filter(([, f]) => f >= since);
  const playedBetween = (id: string, a: string, b: string) => events.some((e) => e.anonId === id && brDay(e.at) >= a && brDay(e.at) <= b);
  const retention = {
    cohort: cohort.length,
    d1: cohort.filter(([id, f]) => playedBetween(id, addDays(f, 1), addDays(f, 1))).length,
    d7: cohort.filter(([id, f]) => playedBetween(id, addDays(f, 7), addDays(f, 13))).length,
    d30: cohort.filter(([id, f]) => playedBetween(id, addDays(f, 30), addDays(f, 36))).length,
    eligibleD1: cohort.filter(([, f]) => f <= addDays(today, -1)).length,
    eligibleD7: cohort.filter(([, f]) => f <= addDays(today, -7)).length,
    eligibleD30: cohort.filter(([, f]) => f <= addDays(today, -30)).length,
  };

  const sourceMap = new Map<string, { source: string; campaign: string | null; players: number; payers: number; cents: number }>();
  for (const [id, f] of cohort) {
    void f;
    const p = firstSession.get(id)?.props ?? {};
    const source = String(p.source ?? "direct");
    const campaign = p.campaign ? String(p.campaign) : null;
    const key = `${source}|${campaign ?? ""}`;
    const row = sourceMap.get(key) ?? { source, campaign, players: 0, payers: 0, cents: 0 };
    row.players += 1;
    sourceMap.set(key, row);
  }

  const devices: Record<string, number> = {};
  const languages: Record<string, number> = {};
  const inputs = { touch: 0, mouse: 0, gamepad: 0 };
  const seenDevice = new Set<string>();
  for (const s of sessions.filter(inPeriod)) {
    if (seenDevice.has(s.anonId)) continue;
    seenDevice.add(s.anonId);
    count(devices, String(s.props.device ?? "?"));
    count(languages, String(s.props.lang ?? "?").slice(0, 2));
    if (s.props.input === "TOUCH") inputs.touch++;
    else if (s.props.input === "MOUSE") inputs.mouse++;
  }
  inputs.gamepad = new Set(events.filter((e) => e.kind === "GAMEPAD" && inPeriod(e)).map((e) => e.anonId)).size;

  const bestByPlayer = new Map<string, number>();
  for (const e of events) if (e.kind === "WAVE_BEST") bestByPlayer.set(e.anonId, Math.max(bestByPlayer.get(e.anonId) ?? 0, Number(e.props.wave) || 0));
  const bestWaveBuckets: Record<string, number> = {};
  for (const w of bestByPlayer.values()) count(bestWaveBuckets, waveBucket(w));

  const falls = new Map<number, { falls: number; players: Set<string> }>();
  const boss = new Map<number, number[]>();
  for (const b of balance.filter(inPeriod)) {
    if (b.type === "castle_fell") {
      const r = falls.get(b.wave) ?? { falls: 0, players: new Set<string>() };
      r.falls++;
      r.players.add(b.device);
      falls.set(b.wave, r);
    } else (boss.get(b.wave) ?? boss.set(b.wave, []).get(b.wave)!).push(b.fallsBeforeWin);
  }

  const econ = events.filter((e) => e.kind === "ECONOMY" && inPeriod(e));
  const sum = (pred: (e: TelemetryEvent) => boolean) => econ.filter(pred).reduce((a, e) => a + (Number(e.props.amount) || 0), 0);
  const items = new Map<string, { n: number; gems: number }>();
  for (const e of econ) {
    if (e.props.type !== "GEMS_SPENT" && e.props.type !== "COSMETIC_PURCHASED") continue;
    const k = String(e.props.item ?? e.props.source ?? "?");
    const r = items.get(k) ?? { n: 0, gems: 0 };
    r.n++;
    r.gems += Number(e.props.amount) || 0;
    items.set(k, r);
  }

  const views: Record<string, number> = {};
  for (const e of events) if (e.kind === "VIEW" && inPeriod(e)) count(views, String(e.props.view ?? "?"));

  return {
    generatedAt: new Date(now).toISOString(),
    days,
    players: {
      total: firstDay.size,
      accounts: 0,
      newToday: [...firstDay.values()].filter((f) => f === today).length,
      newPeriod: cohort.length,
      activeToday: activeOn(today),
      active7: activeSince(7),
      active30: activeSince(30),
      minutesToday: minutes((e) => brDay(e.at) === today),
      minutesPeriod: minutes(inPeriod),
      onlineNow: new Set(events.filter((e) => e.at > now - 5 * 60_000).map((e) => e.anonId)).size,
    },
    revenue: {
      todayCents: 0,
      periodCents: 0,
      monthCents: 0,
      allTimeCents: 0,
      feesMonthCents: 0,
      purchasesPeriod: 0,
      payersPeriod: 0,
      refundsPeriodCents: 0,
      refundsPeriod: 0,
      creatorShareMonthCents: 0,
      marketingMonthCents: 0,
      byPack: [],
    },
    daily,
    retention,
    sources: [...sourceMap.values()].sort((a, b) => b.players - a.players),
    devices,
    inputs,
    languages,
    creators: [],
    waves: {
      bestWaveBuckets,
      castleFalls: [...falls.entries()]
        .map(([wave, r]) => ({ wave, falls: r.falls, players: r.players.size }))
        .sort((a, b) => b.falls - a.falls)
        .slice(0, 12),
      bossTries: [...boss.entries()].map(([wave, l]) => ({ wave, wins: l.length, avgFalls: Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 100) / 100 })).sort((a, b) => a.wave - b.wave),
    },
    economy: {
      freeEarned: sum((e) => e.props.type === "GEMS_EARNED" && e.props.currency === "FREE"),
      freeSpent: sum((e) => e.props.type === "GEMS_SPENT" && e.props.currency === "FREE"),
      purchasedSpent: sum((e) => e.props.type === "GEMS_SPENT" && e.props.currency === "PURCHASED"),
      cosmetics: econ.filter((e) => e.props.type === "COSMETIC_PURCHASED").length,
      auctionsSold: econ.filter((e) => e.props.type === "AUCTION_SETTLED_SOLD").length,
      topItems: [...items.entries()].map(([item, r]) => ({ item, ...r })).sort((a, b) => b.n - a.n).slice(0, 10),
    },
    views,
    topPlayers: [],
    support: { open: 0, newPeriod: 0 },
    live: { pointsPeriod: 0, redemptionsPeriod: 0 },
    marketing: [],
  };
}

/** This device's own preview (server off). */
export function devicePreview(days: number): Dashboard {
  return localDashboard(readQueue(), pendingBalanceEvents(), days);
}

/** Derived money figures the panel shows: what's left after the provider's fees, the creators' share and the ads. */
export function moneySummary(d: Dashboard) {
  const r = d.revenue;
  const net = r.monthCents - r.feesMonthCents - r.creatorShareMonthCents - r.marketingMonthCents;
  const newMonth = d.daily.filter((x) => x.day.slice(0, 7) === d.daily[d.daily.length - 1]?.day.slice(0, 7)).reduce((a, x) => a + x.new, 0);
  return {
    netMonthCents: net,
    ticketCents: r.purchasesPeriod ? Math.round(r.periodCents / r.purchasesPeriod) : 0,
    arppuCents: r.payersPeriod ? Math.round(r.periodCents / r.payersPeriod) : 0,
    payerRate: d.players.active30 ? r.payersPeriod / d.players.active30 : 0,
    costPerPlayerCents: r.marketingMonthCents && newMonth ? Math.round(r.marketingMonthCents / newMonth) : null,
  };
}
