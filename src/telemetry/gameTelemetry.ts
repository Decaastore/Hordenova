/**
 * GAME TELEMETRY — what the owner's admin panel (screens/AdminScreen.tsx) counts.
 * It shares the anonymous device id with telemetry/balanceTelemetry.ts (where
 * the castle falls, how many tries each boss takes) and, once the online
 * server is on, delivers both queues to the same table.
 *
 * Every device keeps a small queue of anonymous game events: a session
 * starting (with the kind of device, how it's played and where the player
 * came from), play time, waves reached, the run's falls, every move of the
 * Gem economy (mirrored from engine/EconomyLedger.ts), creator codes and
 * controllers. Nothing personal: no name, no e-mail, no IP is stored here —
 * just a random id for the device, and the account id once the player
 * signs in.
 *
 * While the online server is off the queue only fills (capped), so the
 * admin panel can show this device's own numbers; once the server is on
 * (net/cloud.ts) it sends the queue in batches to `telemetry_events`
 * (supabase/migrations/0004_admin_analytics.sql) and empties it.
 */
import { CLOUD_ENABLED, getCloudClient, getCloudUser } from "@/net/cloud";
import { balanceEventKey, deviceId, pendingBalanceEvents, removeBalanceEvents } from "./balanceTelemetry";
import { onLedgerAppend } from "@/engine/EconomyLedger";
import { loadSave, onSaveWritten } from "@/engine/SaveSystem";
import { SAVE_STORAGE_KEY } from "@/config/gameBalance";
import { startGameSignals } from "./gameSignals";

export type TelemetryKind =
  | "SESSION_START"
  | "PLAY_TIME"
  | "VIEW"
  | "WAVE_BEST"
  | "BALANCE"
  | "ECONOMY"
  | "CREATOR_CODE"
  | "GAMEPAD"
  // the full panel (telemetry/gameSignals.ts)
  | "MILESTONE"
  | "LOADOUT"
  | "DIRECTOR"
  | "FEATURE"
  | "DUEL"
  | "PASS"
  | "COLOSSUS"
  | "VIP"
  | "STORE"
  | "ERROR"
  | "PERF"
  | "GEO";

export interface TelemetryEvent {
  id: string;
  at: number;
  kind: TelemetryKind;
  anonId: string;
  props: Record<string, string | number | boolean | null>;
}

export type DeviceClass = "DESKTOP" | "PHONE" | "TABLET";
export type InputKind = "MOUSE" | "TOUCH" | "GAMEPAD";

const QUEUE_KEY = "hordenova.telemetry.v1";
const ORIGIN_KEY = "hordenova.origin.v1";
export const TELEMETRY_QUEUE_MAX = 1000;
const FLUSH_EVERY_MS = 30_000;
const BATCH = 200;
/** One PLAY_TIME tick per minute of visible play. */
const PLAY_TICK_MS = 60_000;
/** Best-wave events are kept for every 5th wave (plus the first ten), so the queue stays small. */
export const WAVE_STEP = 5;

/** The creator code a save supports, when this build has the Creator Program (null otherwise). */
const creatorOf = (save: unknown): string | null => (save as { creatorCode?: string | null }).creatorCode ?? null;

/** Economy events worth counting on the panel (ITEM_* churn stays on the device). */
const ECONOMY_TYPES = new Set<string>([
  "GEMS_EARNED",
  "GEMS_SPENT",
  "GEM_SHARDS_EARNED",
  "COSMETIC_PURCHASED",
  "INVENTORY_EXPANSION_PURCHASED",
  "AUCTION_LISTED",
  "AUCTION_SETTLED_SOLD",
  "GEMS_TRADED",
  "CREATOR_SALE",
]);

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function uid(): string {
  const c = typeof crypto !== "undefined" ? crypto : null;
  if (c && "randomUUID" in c) return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** The anonymous id of this device (shared with the balance telemetry). */
export function getAnonId(): string {
  return deviceId();
}

export function readQueue(): TelemetryEvent[] {
  try {
    const raw = storage()?.getItem(QUEUE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as TelemetryEvent[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(q: TelemetryEvent[]): void {
  try {
    storage()?.setItem(QUEUE_KEY, JSON.stringify(q.length > TELEMETRY_QUEUE_MAX ? q.slice(q.length - TELEMETRY_QUEUE_MAX) : q));
  } catch {
    /* storage full — the newest events are simply lost */
  }
}

/** This page load's visit — every event carries it (props.s), so the panel can measure each visit's length. */
export const SESSION_ID = uid().slice(0, 12);

export function track(kind: TelemetryKind, props: TelemetryEvent["props"] = {}, now = Date.now()): TelemetryEvent {
  const ev: TelemetryEvent = { id: uid(), at: now, kind, anonId: getAnonId(), props: { ...props, s: SESSION_ID } };
  const q = readQueue();
  q.push(ev);
  writeQueue(q);
  return ev;
}

/** What kind of device this is, from the screen and the pointer (no fingerprinting beyond that). */
export function deviceClass(w: number, h: number, coarse: boolean, ua: string): DeviceClass {
  const short = Math.min(w, h);
  const long = Math.max(w, h);
  if (/iPad|Tablet/i.test(ua) || (coarse && short >= 600 && long >= 900)) return "TABLET";
  if (/Mobi|Android|iPhone/i.test(ua) || (coarse && short < 600)) return "PHONE";
  return "DESKTOP";
}

/** Where the player first came from: a creator link, a campaign link (utm_*), or another site. Kept from the very first visit. */
export interface Origin {
  source: string;
  medium: string | null;
  campaign: string | null;
  creator: string | null;
  firstSeenAt: number;
}

export function readOrigin(search: string, referrer: string, ownHost: string, now = Date.now()): Origin {
  const q = new URLSearchParams(search);
  const creator = (q.get("criador") ?? q.get("creator") ?? "").trim().toUpperCase() || null;
  let refHost: string | null = null;
  try {
    refHost = referrer ? new URL(referrer).hostname.replace(/^www\./, "") : null;
  } catch {
    refHost = null;
  }
  if (refHost && refHost === ownHost.replace(/^www\./, "")) refHost = null;
  const utm = q.get("utm_source");
  const source = utm ? utm.toLowerCase() : creator ? "creator" : refHost ?? "direct";
  return { source, medium: q.get("utm_medium"), campaign: q.get("utm_campaign"), creator, firstSeenAt: now };
}

function firstOrigin(): Origin {
  const s = storage();
  try {
    const raw = s?.getItem(ORIGIN_KEY);
    if (raw) return JSON.parse(raw) as Origin;
  } catch {
    /* ignore */
  }
  const o = readOrigin(window.location.search, document.referrer, window.location.hostname);
  try {
    s?.setItem(ORIGIN_KEY, JSON.stringify(o));
  } catch {
    /* ignore */
  }
  return o;
}

let started = false;
/** One SESSION_START per page load, even if the app remounts (React's dev double-mount). */
let sessionTracked = false;
let input: InputKind = "MOUSE";

/** Starts counting on this device. Safe to call more than once; does nothing outside a browser. */
export function startTelemetry(): () => void {
  if (started || typeof window === "undefined") return () => {};
  started = true;
  const coarse = !!window.matchMedia?.("(pointer: coarse)").matches;
  input = coarse ? "TOUCH" : "MOUSE";
  const device = deviceClass(window.screen?.width ?? window.innerWidth, window.screen?.height ?? window.innerHeight, coarse, navigator.userAgent);
  const origin = firstOrigin();
  const save = loadSave();
  if (!sessionTracked) {
    sessionTracked = true;
    track("SESSION_START", {
      device,
      input,
      lang: (navigator.language || "").slice(0, 5),
      source: origin.source,
      medium: origin.medium,
      campaign: origin.campaign,
      creator: creatorOf(save) ?? origin.creator,
      returning: save.bestWave > 0,
      bestWave: save.bestWave,
    });
  }

  // play time, a minute at a time, only while the page is visible
  const playTimer = window.setInterval(() => {
    if (!document.hidden) track("PLAY_TIME", { minutes: 1, input });
  }, PLAY_TICK_MS);

  // best wave, creator code and the castle falling, read from the save as it changes
  let lastBest = save.bestWave;
  let lastCreator = creatorOf(save);
  const offSave = onSaveWritten((key) => {
    if (key !== SAVE_STORAGE_KEY) return;
    const s = loadSave();
    if (s.bestWave > lastBest) {
      for (let w = lastBest + 1; w <= s.bestWave; w++) if (w <= 10 || w % WAVE_STEP === 0) track("WAVE_BEST", { wave: w });
      lastBest = s.bestWave;
    }
    if (creatorOf(s) !== lastCreator) {
      lastCreator = creatorOf(s);
      track("CREATOR_CODE", { code: lastCreator });
    }
  });

  // the Gem economy, as it happens
  const offLedger = onLedgerAppend((e) => {
    if (!ECONOMY_TYPES.has(e.eventType)) return;
    track("ECONOMY", { type: e.eventType, amount: e.amount ?? null, currency: e.currency ?? null, item: e.itemDefinitionId ?? null, source: e.source.slice(0, 60) });
  });

  // how people play: the first touch, the first controller
  const onTouch = () => {
    if (input !== "TOUCH") input = "TOUCH";
  };
  const onPad = () => {
    if (input !== "GAMEPAD") {
      input = "GAMEPAD";
      track("GAMEPAD", { connected: true });
    }
  };
  window.addEventListener("touchstart", onTouch, { passive: true, once: true });
  window.addEventListener("gamepadconnected", onPad);

  // everything else the full panel counts (modes, store, errors, performance, location…)
  const offSignals = startGameSignals(device);

  // send what's queued when the server is on
  const flushTimer = CLOUD_ENABLED ? window.setInterval(() => void flushTelemetry(), FLUSH_EVERY_MS) : 0;
  const onHide = () => {
    if (document.hidden) void flushTelemetry();
  };
  if (CLOUD_ENABLED) document.addEventListener("visibilitychange", onHide);

  return () => {
    window.clearInterval(playTimer);
    if (flushTimer) window.clearInterval(flushTimer);
    offSave();
    offLedger();
    offSignals();
    window.removeEventListener("touchstart", onTouch);
    window.removeEventListener("gamepadconnected", onPad);
    document.removeEventListener("visibilitychange", onHide);
    started = false;
  };
}

/** Records a screen being opened (the panel shows which pages people use). */
export function trackView(view: string): void {
  track("VIEW", { view });
  currentView = view;
  if (view === "GAME") onEnterGame();
}

/** The screen open right now (the frame-rate sampler only measures the battle). */
export let currentView = "HOME";
let onEnterGame: () => void = () => {};
/** gameSignals.ts plugs in what happens when a battle opens (first-run milestone, loadout snapshot). */
export function setEnterGameHook(fn: () => void): void {
  onEnterGame = fn;
}

let flushing = false;

/** Sends the queue to the server in batches; keeps anything that fails for the next try. */
export async function flushTelemetry(): Promise<number> {
  if (!CLOUD_ENABLED || flushing) return 0;
  const sb = await getCloudClient();
  if (!sb) return 0;
  flushing = true;
  let sent = 0;
  try {
    for (;;) {
      const q = readQueue();
      if (!q.length) break;
      const batch = q.slice(0, BATCH);
      const user = getCloudUser();
      const rows = batch.map((e) => ({
        id: e.id,
        anon_id: e.anonId,
        user_id: user?.id ?? null,
        kind: e.kind,
        props: e.props,
        occurred_at: new Date(e.at).toISOString(),
      }));
      const { error } = await sb.from("telemetry_events").upsert(rows, { onConflict: "id", ignoreDuplicates: true });
      if (error) break;
      const sentIds = new Set(batch.map((e) => e.id));
      writeQueue(readQueue().filter((e) => !sentIds.has(e.id)));
      sent += batch.length;
      if (batch.length < BATCH) break;
    }
    // the balance queue (castle falls, boss tries) rides along to the same table
    const balance = pendingBalanceEvents().slice(0, BATCH);
    if (balance.length) {
      const user = getCloudUser();
      const rows = balance.map((e) => ({
        id: balanceEventKey(e),
        anon_id: e.device,
        user_id: user?.id ?? null,
        kind: "BALANCE",
        props: e as unknown as Record<string, unknown>,
        occurred_at: new Date(e.at).toISOString(),
      }));
      const { error } = await sb.from("telemetry_events").upsert(rows, { onConflict: "id", ignoreDuplicates: true });
      if (!error) {
        removeBalanceEvents(balance);
        sent += balance.length;
      }
    }
  } finally {
    flushing = false;
  }
  return sent;
}
