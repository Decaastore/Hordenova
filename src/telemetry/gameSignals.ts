/**
 * GAME SIGNALS — the rest of what the full admin panel counts, on top of
 * telemetry/gameTelemetry.ts:
 *
 *   MILESTONE  the entry funnel, once per device: first battle, tutorial
 *              finished, account created (wave 10 comes from WAVE_BEST,
 *              the first purchase from the server's purchases table)
 *   LOADOUT    the defence a battle opens with: towers, levels, skins
 *   DIRECTOR   the Horde Director's Investida going up or down
 *   FEATURE    Forge, Rift, Expeditions, Talents… being opened or cleared
 *   DUEL       each Duel match (result, trophies, league)
 *   PASS       Season Pass levels reached
 *   COLOSSUS   Global Boss attempts
 *   VIP        a VIP period starting
 *   STORE      each try to buy in the Store, and whether it worked
 *   ERROR      script errors and the 3D view being lost (capped per visit)
 *   PERF       how long the site took to load, and the battle's frame rate
 *   GEO        country and region (from Vercel's own request headers, see
 *              api/geo.ts — no IP address is kept) and the time zone
 *
 * Most of it is read from the save as it changes, so no game screen has to
 * know about the panel. Nothing here is personal.
 */
import { loadSave, onSaveWritten, type SaveData } from "@/engine/SaveSystem";
import { SAVE_STORAGE_KEY } from "@/config/gameBalance";
import { passLevelFromXp } from "@/config/seasonPass";
import { rankFor } from "@/config/duel";
import { getCloudUser, subscribeCloud } from "@/net/cloud";
import { currentView, setEnterGameHook, track } from "./gameTelemetry";

export type Milestone = "FIRST_RUN" | "TUTORIAL_DONE" | "ACCOUNT";
const MILESTONES_KEY = "hordenova.milestones.v1";
/** At most this many errors per visit (a crash loop must not flood the queue). */
export const ERRORS_PER_VISIT = 15;
/** The battle's frame rate is sampled for 3 s once a minute. */
const FPS_EVERY_MS = 60_000;
const FPS_SAMPLE_MS = 3_000;

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Records a funnel step the first time this device reaches it. Returns whether it was new. */
export function trackMilestone(step: Milestone): boolean {
  const s = storage();
  let done: string[] = [];
  try {
    done = JSON.parse(s?.getItem(MILESTONES_KEY) ?? "[]") as string[];
  } catch {
    done = [];
  }
  if (done.includes(step)) return false;
  done.push(step);
  try {
    s?.setItem(MILESTONES_KEY, JSON.stringify(done));
  } catch {
    /* storage full */
  }
  track("MILESTONE", { step });
  return true;
}

/** The defence a battle opens with, flattened for the panel: towers per type, average level, skins worn. */
export function loadoutProps(save: Pick<SaveData, "towerLoadout" | "equippedTowerSkinByType" | "equippedCastleSkinId">): Record<string, string | number | null> {
  const props: Record<string, string | number | null> = {};
  let levels = 0;
  for (const t of save.towerLoadout) {
    props[`t_${t.type}`] = ((props[`t_${t.type}`] as number | undefined) ?? 0) + 1;
    levels += t.level;
  }
  const skins = new Set<string>();
  for (const t of save.towerLoadout) if (t.equippedSkinId) skins.add(t.equippedSkinId);
  for (const id of Object.values(save.equippedTowerSkinByType ?? {})) if (id) skins.add(id);
  props.towers = save.towerLoadout.length;
  props.avgLevel = save.towerLoadout.length ? Math.round((levels / save.towerLoadout.length) * 10) / 10 : 0;
  props.skins = [...skins].sort().join(",") || null;
  props.castleSkin = save.equippedCastleSkinId ?? null;
  return props;
}

/** What changed in the save that the panel counts (pure — tested on its own). */
export function saveSignals(prev: SaveData, next: SaveData): { kind: "DUEL" | "PASS" | "COLOSSUS" | "VIP" | "DIRECTOR" | "FEATURE"; props: Record<string, string | number | boolean | null> }[] {
  const out: ReturnType<typeof saveSignals> = [];
  const dw = next.duel.wins - prev.duel.wins;
  const dl = next.duel.losses - prev.duel.losses;
  if (dw > 0 || dl > 0) out.push({ kind: "DUEL", props: { result: dw > 0 ? "WIN" : "LOSS", trophies: next.duel.trophies, league: rankFor(next.duel.trophies).league, division: rankFor(next.duel.trophies).division } });
  const lp = passLevelFromXp(prev.seasonPass?.xp ?? 0);
  const ln = passLevelFromXp(next.seasonPass?.xp ?? 0);
  if (ln > lp && (next.seasonPass?.seasonNumber ?? 0) === (prev.seasonPass?.seasonNumber ?? 0)) out.push({ kind: "PASS", props: { level: ln, season: next.seasonPass?.seasonNumber ?? 0 } });
  if ((next.colossus?.weekAttempts ?? 0) > (prev.colossus?.weekAttempts ?? 0)) out.push({ kind: "COLOSSUS", props: { weekAttempts: next.colossus.weekAttempts, weekDamage: next.colossus.weekDamage } });
  if ((next.vip?.until ?? 0) > (prev.vip?.until ?? 0)) out.push({ kind: "VIP", props: { days: Math.round(((next.vip.until - Math.max(prev.vip?.until ?? 0, Date.now())) / 86_400_000) * 10) / 10 } });
  const pp = prev.hordeDirector?.pressure ?? 0;
  const pn = next.hordeDirector?.pressure ?? 0;
  if (pn !== pp) out.push({ kind: "DIRECTOR", props: { pressure: pn, change: pn > pp ? "UP" : "DOWN", wave: next.currentWave } });
  if ((next.riftsCleared ?? 0) > (prev.riftsCleared ?? 0)) out.push({ kind: "FEATURE", props: { feature: "RIFT_CLEARED" } });
  return out;
}

/** Called by the Store on every buy button: what was tried, and whether it went through (and why not). */
export function trackStore(item: string, kind: string, ok: boolean, reason?: string | null): void {
  track("STORE", { item, kind, ok, reason: reason ?? null });
}

/** Called by the battle screen when a panel opens (Forge, Rift, Talents…). */
export function trackFeature(feature: string): void {
  track("FEATURE", { feature });
}

let errorsThisVisit = 0;
const seenErrors = new Set<string>();

/** One script error (deduplicated and capped per visit). */
export function trackError(type: string, message: string, where?: string | null, device?: string): void {
  const msg = message.replace(/\s+/g, " ").slice(0, 160);
  const key = `${type}|${msg}`;
  if (seenErrors.has(key) || errorsThisVisit >= ERRORS_PER_VISIT) return;
  seenErrors.add(key);
  errorsThisVisit++;
  track("ERROR", { type, message: msg, where: where ? where.replace(/^https?:\/\/[^/]+/, "").slice(0, 120) : null, view: currentView, device: device ?? null });
}

export function startGameSignals(device: string): () => void {
  if (typeof window === "undefined") return () => {};
  const offs: (() => void)[] = [];

  // battles: the first one is a funnel step; each one records the defence it opens with
  setEnterGameHook(() => {
    trackMilestone("FIRST_RUN");
    track("LOADOUT", loadoutProps(loadSave()));
  });
  offs.push(() => setEnterGameHook(() => {}));

  // the save as it changes: Duel, Pass, Global Boss, VIP, Director, Rift
  let prev = loadSave();
  offs.push(
    onSaveWritten((key) => {
      if (key !== SAVE_STORAGE_KEY) return;
      const next = loadSave();
      for (const sig of saveSignals(prev, next)) track(sig.kind, sig.props);
      prev = next;
    }),
  );

  // an account on this device
  const checkAccount = () => {
    if (getCloudUser()) trackMilestone("ACCOUNT");
  };
  checkAccount();
  offs.push(subscribeCloud(checkAccount));

  // errors
  const onError = (e: ErrorEvent) => trackError("error", e.message || String(e.error ?? "erro"), e.filename ? `${e.filename}:${e.lineno}` : null, device);
  const onRejection = (e: PromiseRejectionEvent) => {
    const r = e.reason as { message?: string } | string | undefined;
    trackError("promise", typeof r === "string" ? r : r?.message ?? "rejeição sem mensagem", null, device);
  };
  const onWebglLost = () => trackError("webgl_lost", "a visão 3D foi perdida pelo navegador", null, device);
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  document.addEventListener("webglcontextlost", onWebglLost, true);
  offs.push(() => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
    document.removeEventListener("webglcontextlost", onWebglLost, true);
  });

  // load time, once the page has loaded
  const reportLoad = () => {
    const nav = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
    const ms = nav ? Math.round(nav.loadEventEnd > 0 ? nav.loadEventEnd : nav.domContentLoadedEventEnd) : Math.round(performance.now());
    if (ms > 0) track("PERF", { metric: "LOAD", ms, device });
  };
  if (document.readyState === "complete") window.setTimeout(reportLoad, 0);
  else window.addEventListener("load", () => window.setTimeout(reportLoad, 0), { once: true });

  // the battle's frame rate: a 3-second sample once a minute, only while a battle is on screen
  const fpsTimer = window.setInterval(() => {
    if (document.hidden || currentView !== "GAME") return;
    let frames = 0;
    const start = performance.now();
    const step = (t: number) => {
      frames++;
      if (t - start < FPS_SAMPLE_MS) requestAnimationFrame(step);
      else if (!document.hidden) track("PERF", { metric: "FPS", fps: Math.round((frames * 1000) / (t - start)), device });
    };
    requestAnimationFrame(step);
  }, FPS_EVERY_MS);
  offs.push(() => window.clearInterval(fpsTimer));

  // where in the world: country and region from the site's own server, plus the time zone
  void fetchGeo().then((g) => track("GEO", { country: g.country, region: g.region, tz: Intl.DateTimeFormat().resolvedOptions().timeZone ?? null }));

  return () => offs.forEach((f) => f());
}

const GEO_KEY = "hordenova.geo.v1";

/** Country/region, asked once a day at most (the answer comes from api/geo.ts on Vercel; nothing elsewhere). */
async function fetchGeo(): Promise<{ country: string | null; region: string | null }> {
  const s = storage();
  try {
    const cached = JSON.parse(s?.getItem(GEO_KEY) ?? "null") as { at: number; country: string | null; region: string | null } | null;
    if (cached && Date.now() - cached.at < 86_400_000) return cached;
  } catch {
    /* ignore */
  }
  let geo = { country: null as string | null, region: null as string | null };
  try {
    const r = await fetch("/api/geo", { cache: "no-store" });
    if (r.ok && (r.headers.get("content-type") ?? "").includes("json")) {
      const j = (await r.json()) as { country?: string | null; region?: string | null };
      geo = { country: j.country ?? null, region: j.region ?? null };
    }
  } catch {
    /* offline or not on Vercel */
  }
  try {
    s?.setItem(GEO_KEY, JSON.stringify({ at: Date.now(), ...geo }));
  } catch {
    /* ignore */
  }
  return geo;
}
