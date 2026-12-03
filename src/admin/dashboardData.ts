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
  marketing: { id: number; month: string; channel: string; source?: string | null; cents: number; note: string | null }[];
}

/** The full panel's extra sections (admin_insights() on the server, localInsights() on a device). */
export interface Insights {
  funnel: { arrived: number; firstRun: number; tutorial: number; wave10: number; account: number; purchase: number };
  sessions: { count: number; avgMinutes: number; medianMinutes: number; perPlayerDay: number };
  /** Visits starting at each hour 0–23 (Brasília). */
  hours: number[];
  /** Visits starting on each weekday, Monday first. */
  weekdays: number[];
  towers: Record<string, number>;
  avgTowerLevel: number;
  skins: { skin: string; n: number }[];
  castleSkins: Record<string, number>;
  director: { levels: Record<string, number>; ups: number; downs: number };
  features: { feature: string; times: number; players: number }[];
  duel: { matches: number; wins: number; players: number; leagues: Record<string, number> };
  pass: { players: number; levels: Record<string, number> };
  colossus: { attempts: number; players: number };
  vip: { starts: number; players: number };
  store: { item: string; kind: string; tries: number; bought: number; noGems: number; players: number }[];
  market: { listed: number; sold: number; byItem: { item: string; sold: number; avgPrice: number; maxPrice: number }[] };
  ltv: { source: string; players: number; d7Cents: number; d30Cents: number; d90Cents: number; spentCents: number }[];
  errors: { total: number; players: number; perHundredVisits: number | null; top: { type: string; message: string; n: number; players: number; devices: string }[]; byDevice: Record<string, number> };
  perf: { device: string; loadMs: number | null; fps: number | null; lowFpsShare: number | null }[];
  countries: Record<string, number>;
  regions: Record<string, number>;
}

export type FullDashboard = Dashboard & Insights;

function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const a = [...xs].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m]! : (a[m - 1]! + a[m]!) / 2;
}

/** Brasília hour (0–23) and ISO weekday (1 = Monday) of a moment. */
function brClock(ms: number): { hour: number; weekday: number } {
  const d = new Date(ms - 3 * 3600_000);
  return { hour: d.getUTCHours(), weekday: ((d.getUTCDay() + 6) % 7) + 1 };
}

/** The extra sections from this device's own events (pure — tested). */
export function localInsights(events: readonly TelemetryEvent[], days: number, now = Date.now()): Insights {
  const since = addDays(brDay(now), -(days - 1));
  const per = events.filter((e) => brDay(e.at) >= since);
  const of = (k: TelemetryEvent["kind"]) => per.filter((e) => e.kind === k);
  const players = (xs: readonly TelemetryEvent[]) => new Set(xs.map((e) => e.anonId)).size;
  const latestBy = (xs: readonly TelemetryEvent[]) => {
    const m = new Map<string, TelemetryEvent>();
    for (const e of [...xs].sort((a, b) => a.at - b.at)) m.set(e.anonId, e);
    return [...m.values()];
  };

  // funnel: of the players who arrived in the period
  const firstAt = new Map<string, number>();
  for (const e of events) if (e.kind === "SESSION_START" && !(firstAt.get(e.anonId)! <= e.at)) firstAt.set(e.anonId, e.at);
  const arrived = [...firstAt.entries()].filter(([, at]) => brDay(at) >= since).map(([id]) => id);
  const did = (id: string, pred: (e: TelemetryEvent) => boolean) => events.some((e) => e.anonId === id && pred(e));
  const step = (name: string) => (e: TelemetryEvent) => e.kind === "MILESTONE" && e.props.step === name;

  // visits
  const visits = new Map<string, { a: number; b: number }>();
  for (const e of per) {
    const s = e.props.s;
    if (typeof s !== "string") continue;
    const k = `${e.anonId}|${s}`;
    const v = visits.get(k);
    if (!v) visits.set(k, { a: e.at, b: e.at });
    else {
      v.a = Math.min(v.a, e.at);
      v.b = Math.max(v.b, e.at);
    }
  }
  const lengths = [...visits.values()].map((v) => (v.b - v.a) / 60_000);
  const playerDays = new Set(per.map((e) => `${e.anonId}|${brDay(e.at)}`)).size;
  const hours = Array.from({ length: 24 }, () => 0);
  const weekdays = Array.from({ length: 7 }, () => 0);
  for (const v of visits.values()) {
    const c = brClock(v.a);
    hours[c.hour]!++;
    weekdays[c.weekday - 1]!++;
  }

  // loadouts
  const towers: Record<string, number> = {};
  const skinPlayers = new Map<string, Set<string>>();
  const castleSkins: Record<string, Set<string>> = {};
  const levels: number[] = [];
  for (const e of of("LOADOUT")) {
    for (const [k, v] of Object.entries(e.props)) if (k.startsWith("t_")) towers[k.slice(2)] = (towers[k.slice(2)] ?? 0) + (Number(v) || 0);
    if (typeof e.props.avgLevel === "number") levels.push(e.props.avgLevel);
    for (const sk of String(e.props.skins ?? "").split(",").filter(Boolean)) (skinPlayers.get(sk) ?? skinPlayers.set(sk, new Set()).get(sk)!).add(e.anonId);
    if (e.props.castleSkin) (castleSkins[String(e.props.castleSkin)] ??= new Set()).add(e.anonId);
  }

  const dirLevels: Record<string, number> = {};
  for (const e of latestBy(events.filter((x) => x.kind === "DIRECTOR"))) count(dirLevels, String(e.props.pressure ?? 0));

  const featureMap = new Map<string, TelemetryEvent[]>();
  for (const e of of("FEATURE")) (featureMap.get(String(e.props.feature)) ?? featureMap.set(String(e.props.feature), []).get(String(e.props.feature))!).push(e);

  const leagues: Record<string, number> = {};
  for (const e of latestBy(events.filter((x) => x.kind === "DUEL"))) count(leagues, String(e.props.league ?? "?"));
  const passLevels: Record<string, number> = {};
  const passLatest = latestBy(of("PASS"));
  for (const e of passLatest) {
    const l = Number(e.props.level) || 0;
    count(passLevels, l < 10 ? "1-9" : l < 20 ? "10-19" : l < 30 ? "20-29" : l < 40 ? "30-39" : "40+");
  }

  const storeMap = new Map<string, TelemetryEvent[]>();
  for (const e of of("STORE")) (storeMap.get(`${e.props.item}|${e.props.kind}`) ?? storeMap.set(`${e.props.item}|${e.props.kind}`, []).get(`${e.props.item}|${e.props.kind}`)!).push(e);

  const sold = of("ECONOMY").filter((e) => e.props.type === "AUCTION_SETTLED_SOLD");
  const soldBy = new Map<string, number[]>();
  for (const e of sold) if (e.props.item) (soldBy.get(String(e.props.item)) ?? soldBy.set(String(e.props.item), []).get(String(e.props.item))!).push(Number(e.props.amount) || 0);

  const errs = of("ERROR");
  const errMap = new Map<string, TelemetryEvent[]>();
  for (const e of errs) (errMap.get(`${e.props.type}|${e.props.message}`) ?? errMap.set(`${e.props.type}|${e.props.message}`, []).get(`${e.props.type}|${e.props.message}`)!).push(e);
  const errByDevice: Record<string, number> = {};
  for (const e of errs) count(errByDevice, String(e.props.device ?? "?"));

  const perfDevices = [...new Set(of("PERF").map((e) => String(e.props.device ?? "?")))];
  const geo = latestBy(of("GEO"));
  const countries: Record<string, number> = {};
  const regions: Record<string, number> = {};
  for (const e of geo) {
    count(countries, String(e.props.country ?? "?"));
    if (e.props.country === "BR") count(regions, String(e.props.region ?? "?"));
  }

  return {
    funnel: {
      arrived: arrived.length,
      firstRun: arrived.filter((id) => did(id, step("FIRST_RUN"))).length,
      tutorial: arrived.filter((id) => did(id, step("TUTORIAL_DONE"))).length,
      wave10: arrived.filter((id) => did(id, (e) => e.kind === "WAVE_BEST" && Number(e.props.wave) >= 10)).length,
      account: arrived.filter((id) => did(id, step("ACCOUNT"))).length,
      purchase: 0,
    },
    sessions: {
      count: visits.size,
      avgMinutes: lengths.length ? Math.round((lengths.reduce((a, b) => a + b, 0) / lengths.length) * 10) / 10 : 0,
      medianMinutes: Math.round((median(lengths) ?? 0) * 10) / 10,
      perPlayerDay: playerDays ? Math.round((visits.size / playerDays) * 100) / 100 : 0,
    },
    hours,
    weekdays,
    towers,
    avgTowerLevel: levels.length ? Math.round((levels.reduce((a, b) => a + b, 0) / levels.length) * 10) / 10 : 0,
    skins: [...skinPlayers.entries()].map(([skin, set]) => ({ skin, n: set.size })).sort((a, b) => b.n - a.n).slice(0, 15),
    castleSkins: Object.fromEntries(Object.entries(castleSkins).map(([k, v]) => [k, v.size])),
    director: { levels: dirLevels, ups: of("DIRECTOR").filter((e) => e.props.change === "UP").length, downs: of("DIRECTOR").filter((e) => e.props.change === "DOWN").length },
    features: [...featureMap.entries()].map(([feature, xs]) => ({ feature, times: xs.length, players: players(xs) })).sort((a, b) => b.players - a.players),
    duel: { matches: of("DUEL").length, wins: of("DUEL").filter((e) => e.props.result === "WIN").length, players: players(of("DUEL")), leagues },
    pass: { players: passLatest.length, levels: passLevels },
    colossus: { attempts: of("COLOSSUS").length, players: players(of("COLOSSUS")) },
    vip: { starts: of("VIP").length, players: players(of("VIP")) },
    store: [...storeMap.values()]
      .map((xs) => ({ item: String(xs[0]!.props.item), kind: String(xs[0]!.props.kind), tries: xs.length, bought: xs.filter((e) => e.props.ok === true).length, noGems: xs.filter((e) => String(e.props.reason ?? "").startsWith("INSUFFICIENT")).length, players: players(xs) }))
      .sort((a, b) => b.tries - a.tries)
      .slice(0, 25),
    market: {
      listed: of("ECONOMY").filter((e) => e.props.type === "AUCTION_LISTED").length,
      sold: sold.length,
      byItem: [...soldBy.entries()].map(([item, ps]) => ({ item, sold: ps.length, avgPrice: Math.round(ps.reduce((a, b) => a + b, 0) / ps.length), maxPrice: Math.max(...ps) })).sort((a, b) => b.sold - a.sold),
    },
    ltv: [],
    errors: {
      total: errs.length,
      players: players(errs),
      perHundredVisits: visits.size ? Math.round((1000 * errs.length) / visits.size) / 10 : null,
      top: [...errMap.values()].map((xs) => ({ type: String(xs[0]!.props.type), message: String(xs[0]!.props.message), n: xs.length, players: players(xs), devices: [...new Set(xs.map((e) => String(e.props.device ?? "?")))].join(",") })).sort((a, b) => b.n - a.n).slice(0, 15),
      byDevice: errByDevice,
    },
    perf: perfDevices.map((device) => {
      const mine = of("PERF").filter((e) => String(e.props.device ?? "?") === device);
      const fps = mine.filter((e) => e.props.metric === "FPS").map((e) => Number(e.props.fps) || 0);
      const load = median(mine.filter((e) => e.props.metric === "LOAD").map((e) => Number(e.props.ms) || 0));
      const f = median(fps);
      return { device, loadMs: load === null ? null : Math.round(load), fps: f === null ? null : Math.round(f), lowFpsShare: fps.length ? Math.round((100 * fps.filter((x) => x < 30).length) / fps.length) : null };
    }),
    countries,
    regions,
  };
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
export function devicePreview(days: number): FullDashboard {
  const events = readQueue();
  return { ...localDashboard(events, pendingBalanceEvents(), days), ...localInsights(events, days) };
}

/** A table as a spreadsheet file (CSV, opens in Excel/Google Sheets). Semicolon-separated, like Brazilian Excel expects. */
export function toCsv(head: readonly string[], rows: readonly (readonly (string | number | null | undefined)[])[]): string {
  const cell = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\uFEFF" + [head, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
}

export interface Alert {
  level: "BAD" | "WARN" | "GOOD";
  text: string;
}

/**
 * ALERTAS — what changed enough to deserve a look, comparing today (and
 * the last days) with the days before it. Only real swings with enough
 * volume to mean something; nothing when there's too little data.
 */
export function computeAlerts(d: FullDashboard): Alert[] {
  const out: Alert[] = [];
  const days = d.daily;
  if (days.length >= 8) {
    const today = days[days.length - 1]!;
    const prev = days.slice(-8, -1);
    const avg = (f: (r: DailyRow) => number) => prev.reduce((a, r) => a + f(r), 0) / prev.length;
    const aActive = avg((r) => r.active);
    const aCents = avg((r) => r.cents);
    const aNew = avg((r) => r.new);
    const hourShare = Math.max(0.15, brClockHourShare(Date.now()));
    if (aActive >= 20 && today.active < aActive * hourShare * 0.5) out.push({ level: "BAD", text: `Poucos jogadores hoje até agora: ${today.active}, contra ${Math.round(aActive)} por dia na última semana.` });
    if (aActive >= 20 && today.active > aActive * 1.8) out.push({ level: "GOOD", text: `Movimento forte hoje: ${today.active} jogadores, quase o dobro da média da semana (${Math.round(aActive)}).` });
    if (aCents >= 5000 && today.cents < aCents * hourShare * 0.4) out.push({ level: "WARN", text: `As vendas de hoje estão bem abaixo do normal: R$ ${(today.cents / 100).toFixed(2).replace(".", ",")} até agora, contra R$ ${(aCents / 100).toFixed(2).replace(".", ",")} por dia.` });
    if (aNew >= 10 && today.new > aNew * 2) out.push({ level: "GOOD", text: `Chegada de gente nova hoje: ${today.new}, contra ${Math.round(aNew)} por dia. Veja em "De onde vêm" quem trouxe.` });
  }
  if (d.errors.total >= 10 && (d.errors.perHundredVisits ?? 0) >= 5) out.push({ level: "BAD", text: `Muitos erros: ${d.errors.perHundredVisits} a cada 100 visitas. O mais comum: "${d.errors.top[0]?.message ?? "?"}".` });
  for (const p of d.perf) if ((p.lowFpsShare ?? 0) >= 40 && p.fps !== null) out.push({ level: "WARN", text: `${p.device === "PHONE" ? "Celular" : p.device === "TABLET" ? "Tablet" : "Computador"}: ${p.lowFpsShare}% das medições abaixo de 30 quadros por segundo — o jogo está pesado nesses aparelhos.` });
  if (d.revenue.refundsPeriod >= 3 && d.revenue.purchasesPeriod > 0 && d.revenue.refundsPeriod / d.revenue.purchasesPeriod >= 0.1) out.push({ level: "WARN", text: `Reembolsos altos: ${d.revenue.refundsPeriod} para ${d.revenue.purchasesPeriod} compras no período.` });
  if (d.funnel.arrived >= 20 && d.funnel.firstRun / d.funnel.arrived < 0.5) out.push({ level: "WARN", text: `Metade de quem chega nem começa a jogar (${Math.round((100 * d.funnel.firstRun) / d.funnel.arrived)}% começaram). Vale olhar a Home e o botão de jogar.` });
  if (d.support.open >= 10) out.push({ level: "WARN", text: `${d.support.open} chamados de suporte esperando resposta.` });
  return out;
}

/** How much of a typical day has gone by at this hour (Brasília) — so "today so far" isn't compared with a whole day. */
function brClockHourShare(ms: number): number {
  return (brClock(ms).hour + 1) / 24;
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
