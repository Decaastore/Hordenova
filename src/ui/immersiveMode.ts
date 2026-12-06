import { useSyncExternalStore } from "react";

/**
 * TELA CHEIA DO JOGO — the player's choice to play big: on a phone held
 * sideways the map takes the whole screen (controls float over its top edge,
 * the towers shrink to a slim column) and, where the browser allows it, the
 * browser bars disappear (Fullscreen API: Android, iPad, computers; iPhone
 * Safari doesn't allow it for pages, only when the game is opened from the
 * home screen). On by default; the button on the map turns it off and on,
 * and the choice is remembered on this device.
 */
const KEY = "hordenova.immersive.v1";
const TIP_KEY = "hordenova.immersiveTipSeen.v1";

function load(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

let on = load();
const listeners = new Set<() => void>();

function set(next: boolean): void {
  if (next === on) return;
  on = next;
  try {
    localStorage.setItem(KEY, next ? "on" : "off");
  } catch {
    /* best-effort */
  }
  listeners.forEach((l) => l());
}

export function isImmersive(): boolean {
  return on;
}

export function useImmersive(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => on,
    () => on,
  );
}

/** The browser lets this page hide its own bars (false on iPhone Safari). */
export function fullscreenSupported(): boolean {
  if (typeof document === "undefined") return false;
  const root = document.documentElement as HTMLElement & { requestFullscreen?: unknown };
  return typeof root.requestFullscreen === "function" && document.fullscreenEnabled !== false;
}

/** Must run inside a tap/click: browsers only allow full screen right after one. */
export function enterImmersive(): void {
  set(true);
  if (fullscreenSupported() && !document.fullscreenElement) {
    document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
  }
}

export function exitImmersive(): void {
  set(false);
  if (typeof document !== "undefined" && document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

/** iPhone-style devices: the "add to home screen" tip is the only way to lose Safari's bars. */
export function shouldShowHomeScreenTip(): boolean {
  if (typeof window === "undefined" || fullscreenSupported()) return false;
  const standalone = window.matchMedia?.("(display-mode: standalone), (display-mode: fullscreen)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return false;
  try {
    return localStorage.getItem(TIP_KEY) !== "seen";
  } catch {
    return false;
  }
}

export function markHomeScreenTipSeen(): void {
  try {
    localStorage.setItem(TIP_KEY, "seen");
  } catch {
    /* ignore */
  }
}

/** For tests. */
export function resetImmersiveForTests(value = true): void {
  on = value;
}
