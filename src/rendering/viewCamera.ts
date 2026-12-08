import { WORLD_SIZE } from "@/config/gameBalance";

/**
 * ZOOM — the one camera every map layer follows: the 2D canvas, the 3D
 * creature/castle layers and the click/hover mapping all turn world units
 * into screen pixels through `getViewTransform`, so zooming or panning moves
 * everything together. At zoom 1 it is exactly the old fit-the-whole-map
 * transform (centred, letterboxed), so nothing changes until the player zooms.
 */

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 2.6;

const state = { zoom: 1, cx: WORLD_SIZE.width / 2, cy: WORLD_SIZE.height / 2 };
const listeners = new Set<() => void>();

export interface ViewTransform {
  /** CSS pixels per world unit. */
  scale: number;
  offsetX: number;
  offsetY: number;
  /**
   * CELULAR EM PÉ — the map is turned a quarter clockwise on a tall screen: the
   * portal (left of the world) sits at the top and the castle at the bottom.
   * screen = (offsetX − scale·y, offsetY + scale·x) instead of
   * (offsetX + scale·x, offsetY + scale·y). Always use worldToScreen /
   * screenToWorld / viewMatrix rather than the raw fields.
   */
  rotated?: boolean;
}

/** A viewport this much taller than wide shows the map turned (portal on top, castle at the bottom). */
export const ROTATE_ASPECT = 1.15;
/** Owner's call (Dec 2026): the turned map was tried and rejected — kept switchable, off. */
export const MAP_TURNS_ON_TALL_SCREENS = false;
export function isRotatedViewport(width: number, height: number): boolean {
  return MAP_TURNS_ON_TALL_SCREENS && height > width * ROTATE_ASPECT;
}

let lastRotated = false;
/** Whether the map was last laid out turned — for layers that build geometry once (they rebuild when it flips). */
export function isRotatedView(): boolean {
  return lastRotated;
}

/** World point → screen pixel (CSS px, or canvas px if the transform was scaled by the DPR). */
export function worldToScreen(t: ViewTransform, x: number, y: number): { x: number; y: number } {
  return t.rotated ? { x: t.offsetX - t.scale * y, y: t.offsetY + t.scale * x } : { x: t.offsetX + t.scale * x, y: t.offsetY + t.scale * y };
}
export function screenToWorld(t: ViewTransform, sx: number, sy: number): { x: number; y: number } {
  return t.rotated ? { x: (sy - t.offsetY) / t.scale, y: (t.offsetX - sx) / t.scale } : { x: (sx - t.offsetX) / t.scale, y: (sy - t.offsetY) / t.scale };
}
/** The canvas setTransform arguments (a, b, c, d, e, f) for this view. */
export function viewMatrix(t: ViewTransform): [number, number, number, number, number, number] {
  return t.rotated ? [0, t.scale, -t.scale, 0, t.offsetX, t.offsetY] : [t.scale, 0, 0, t.scale, t.offsetX, t.offsetY];
}
/** A screen-space direction turned into the world (for drags): what world delta moves content by (dx, dy) pixels. */
function screenDeltaToWorld(rotated: boolean, dx: number, dy: number, s: number): { x: number; y: number } {
  return rotated ? { x: dy / s, y: -dx / s } : { x: dx / s, y: dy / s };
}

function baseScale(width: number, height: number, rotated: boolean): number {
  return rotated ? Math.min(width / WORLD_SIZE.height, height / WORLD_SIZE.width) : Math.min(width / WORLD_SIZE.width, height / WORLD_SIZE.height);
}

function clampCenter(width: number, height: number, s: number, rotated = false) {
  // half of what the screen shows, measured along the world's own x and y
  const halfW = (rotated ? height : width) / 2 / s;
  const halfH = (rotated ? width : height) / 2 / s;
  const W = WORLD_SIZE.width;
  const H = WORLD_SIZE.height;
  state.cx = halfW >= W / 2 ? W / 2 : Math.min(W - halfW, Math.max(halfW, state.cx));
  state.cy = halfH >= H / 2 ? H / 2 : Math.min(H - halfH, Math.max(halfH, state.cy));
}

/** World → CSS-pixel transform for a viewport of this size. */
export function getViewTransform(width: number, height: number): ViewTransform {
  const rotated = isRotatedViewport(width, height);
  if (rotated !== lastRotated) {
    lastRotated = rotated;
    queueMicrotask(changed);
  }
  const s = baseScale(width, height, rotated) * state.zoom;
  clampCenter(width, height, s, rotated);
  if (rotated) return { scale: s, offsetX: width / 2 + state.cy * s, offsetY: height / 2 - state.cx * s, rotated: true };
  return { scale: s, offsetX: width / 2 - state.cx * s, offsetY: height / 2 - state.cy * s };
}

export function getZoom() {
  return state.zoom;
}

function changed() {
  for (const l of listeners) l();
}

/** Zoom by `factor`, keeping the world point under (screenX, screenY) where it is. */
export function zoomAt(screenX: number, screenY: number, factor: number, width: number, height: number) {
  const before = getViewTransform(width, height);
  const w = screenToWorld(before, screenX, screenY);
  const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, state.zoom * factor));
  if (z === state.zoom) return;
  state.zoom = z;
  const rotated = !!before.rotated;
  const s = baseScale(width, height, rotated) * z;
  const d = screenDeltaToWorld(rotated, screenX - width / 2, screenY - height / 2, s);
  state.cx = w.x - d.x;
  state.cy = w.y - d.y;
  clampCenter(width, height, s, rotated);
  changed();
}

/** Drag the map by a screen-pixel delta. */
export function panBy(dx: number, dy: number, width: number, height: number) {
  if (state.zoom <= 1) return;
  const t = getViewTransform(width, height);
  const d = screenDeltaToWorld(!!t.rotated, dx, dy, t.scale);
  state.cx -= d.x;
  state.cy -= d.y;
  clampCenter(width, height, t.scale, !!t.rotated);
  changed();
}

export function resetView() {
  state.zoom = 1;
  state.cx = WORLD_SIZE.width / 2;
  state.cy = WORLD_SIZE.height / 2;
  changed();
}

export function onViewChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
