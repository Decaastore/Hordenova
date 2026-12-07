import { useSyncExternalStore } from "react";

/**
 * JOGO ATUALIZADO — when a new version of the game is published while
 * someone is playing, the player is told (and can reload with one tap)
 * instead of the game breaking later: after a deploy the old version's
 * files are gone, so the first screen or battle the open tab tries to load
 * would fail.
 *
 * Each build writes /version.json with its own id (vite.config.ts); the
 * running game asks for it every few minutes and whenever its tab comes back
 * into view. A screen that fails to load because its file belongs to an old
 * version raises the same notice instead of crashing.
 */
declare const __APP_BUILD_ID__: string;

export const BUILD_ID: string = typeof __APP_BUILD_ID__ !== "undefined" ? __APP_BUILD_ID__ : "dev";

/** How often an open game asks whether a new version is out. */
export const CHECK_EVERY_MS = 3 * 60_000;
/** "Later" hides the notice for this long; then it comes back. */
export const SNOOZE_MS = 5 * 60_000;

export type UpdateState = { available: boolean; snoozedUntil: number };

let state: UpdateState = { available: false, snoozedUntil: 0 };
const listeners = new Set<() => void>();

function set(next: Partial<UpdateState>): void {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export function markUpdateAvailable(): void {
  if (!state.available) set({ available: true });
}

export function snoozeUpdate(now = Date.now()): void {
  set({ snoozedUntil: now + SNOOZE_MS });
  // bring it back on its own when the snooze ends
  window.setTimeout(() => set({}), SNOOZE_MS + 50);
}

export function applyUpdate(): void {
  window.location.reload();
}

export function getUpdateState(): UpdateState {
  return state;
}

export function useUpdateState(): UpdateState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}

/** Whether the build published now differs from the one running. */
export async function checkForUpdate(fetchImpl: typeof fetch = fetch, runningBuild = BUILD_ID): Promise<boolean> {
  try {
    const r = await fetchImpl(`/version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!r.ok) return false;
    const body = (await r.json()) as { build?: unknown };
    const changed = typeof body.build === "string" && body.build.length > 0 && body.build !== runningBuild;
    if (changed) markUpdateAvailable();
    return changed;
  } catch {
    return false; // offline or blocked: try again later
  }
}

/** Starts watching for new versions (production builds only). Returns a stop function. */
export function startUpdateWatch(): () => void {
  if (import.meta.env.DEV || BUILD_ID === "dev" || typeof window === "undefined") return () => {};
  const check = () => {
    if (!state.available) void checkForUpdate();
  };
  const onVisible = () => {
    if (document.visibilityState === "visible") check();
  };
  // a lazy screen's file from an old version is gone: say so instead of a broken screen
  const onPreloadError = (e: Event) => {
    e.preventDefault();
    markUpdateAvailable();
  };
  const id = window.setInterval(check, CHECK_EVERY_MS);
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("vite:preloadError", onPreloadError);
  return () => {
    window.clearInterval(id);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("vite:preloadError", onPreloadError);
  };
}

/** For tests. */
export function resetUpdateState(): void {
  state = { available: false, snoozedUntil: 0 };
}
