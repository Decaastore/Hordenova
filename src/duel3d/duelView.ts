/**
 * DUELO — how the match's two roads are laid out on screen.
 *
 * TALL (phones, narrow windows), like Clash: the foe's road on top (turned half a turn, its castle
 * at the far end), a river with a bridge across the middle, your road below, your castle nearest you.
 * WIDE (computers): side by side across the whole screen — your road on the left, the river standing
 * up in the middle, the foe's road on the right (mirrored), a bridge over the river at the top
 * between the two gates the creatures come in by.
 *
 * The match itself is unchanged (DuelEngine's two 640×660 lanes); a layout only maps its points onto
 * a board and back. The board is seen through a tilted orthographic camera (TILT below) — the same
 * one each arena's ground was rendered with in Blender — so a point on the ground lands on the same
 * pixel in the picture and in the 3D layer, and a tap maps back to the ground with plain arithmetic.
 */
import { LANE_H, LANE_W, type Pt, type Side } from "@/engine/DuelEngine";

export const TILT_DEG = 40;
const T = (TILT_DEG * Math.PI) / 180;
export const TILT_COS = Math.cos(T);
export const TILT_SIN = Math.sin(T);

/** The river's width between the two roads. */
export const RIVER = 120;

interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
export interface DuelLayout {
  id: "tall" | "wide";
  /** suffix of the arena picture: sprites/duel3d/<biome><suffix>.webp */
  suffix: string;
  /** what the arena picture covers, in board units (drawn 1:1 with the board's ground) */
  picture: Rect;
  /** what the camera keeps in view */
  view: Rect;
  /** the river, in board units */
  river: Rect;
  /** the bridge over it (the water is not drawn there) */
  bridge: Rect;
  toBoard(p: Pt): Pt;
  fromBoard(b: Pt): Pt;
  dirToBoard(side: Side, d: Pt): Pt;
  /** where a castle's gate looks (back up its road) */
  castleFace(side: Side): Pt;
  /** where a tower stands facing (toward the river) */
  towerFace(side: Side): Pt;
}

const sideOf = (p: Pt): Side => (p.x >= LANE_W ? 1 : 0);

export const TALL: DuelLayout = {
  id: "tall",
  suffix: "",
  picture: { x0: -150, x1: 790, y0: -150, y1: 1580 },
  view: { x0: -20, x1: 660, y0: -120, y1: 1560 },
  river: { x0: -150, x1: 790, y0: LANE_H, y1: LANE_H + RIVER },
  bridge: { x0: 320 - 30, x1: 320 + 30, y0: LANE_H - 40, y1: LANE_H + RIVER + 40 },
  toBoard(p) {
    const side = sideOf(p);
    const lx = p.x - side * LANE_W;
    return side === 1 ? { x: LANE_W - lx, y: LANE_H - p.y } : { x: lx, y: LANE_H + RIVER + p.y };
  },
  fromBoard(b) {
    if (b.y < LANE_H + RIVER / 2) return { x: LANE_W + (LANE_W - b.x), y: LANE_H - b.y };
    return { x: b.x, y: b.y - LANE_H - RIVER };
  },
  dirToBoard: (side, d) => (side === 1 ? { x: -d.x, y: -d.y } : d),
  castleFace: (side) => (side === 0 ? { x: 0, y: -1 } : { x: 0, y: 1 }),
  towerFace: (side) => (side === 0 ? { x: 0, y: -1 } : { x: 0, y: 1 }),
};

const WIDE_W = LANE_W * 2 + RIVER;
export const WIDE: DuelLayout = {
  id: "wide",
  suffix: "_wide",
  picture: { x0: -420, x1: WIDE_W + 420, y0: -150, y1: LANE_H + 140 },
  view: { x0: -30, x1: WIDE_W + 30, y0: -90, y1: LANE_H + 110 },
  river: { x0: LANE_W, x1: LANE_W + RIVER, y0: -150, y1: LANE_H + 140 },
  bridge: { x0: LANE_W - 40, x1: LANE_W + RIVER + 40, y0: -30 - 30, y1: -30 + 30 },
  toBoard(p) {
    const side = sideOf(p);
    const lx = p.x - side * LANE_W;
    return side === 1 ? { x: WIDE_W - lx, y: p.y } : { x: lx, y: p.y };
  },
  fromBoard(b) {
    if (b.x > WIDE_W / 2) return { x: LANE_W + (WIDE_W - b.x), y: b.y };
    return { x: b.x, y: b.y };
  },
  dirToBoard: (side, d) => (side === 1 ? { x: -d.x, y: d.y } : d),
  castleFace: () => ({ x: 0, y: -1 }),
  towerFace: (side) => (side === 0 ? { x: 1, y: 0 } : { x: -1, y: 0 }),
};

/** Computers (a wide window) get the side-by-side arena; phones and narrow windows the tall one. */
export function pickLayout(w: number, h: number): DuelLayout {
  return w >= 900 && w / Math.max(1, h) >= 1.25 ? WIDE : TALL;
}

export interface BoardView {
  /** CSS pixels per board unit. */
  s: number;
  /** The board point at the centre of the view. */
  cx: number;
  cy: number;
  w: number;
  h: number;
}

/** Fits the arena into a w×h box: as big as it can be with both castles in view. */
export function fitBoard(L: DuelLayout, w: number, h: number): BoardView {
  const v = L.view;
  const s = Math.min(w / (v.x1 - v.x0), h / (v.y1 - v.y0));
  return { s, cx: (v.x0 + v.x1) / 2, cy: (v.y0 + v.y1) / 2, w, h };
}

/** A pixel in the view → the board point on the ground under it. */
export function screenToBoard(v: BoardView, px: number, py: number): Pt {
  return { x: v.cx + (px - v.w / 2) / v.s, y: v.cy + (py - v.h / 2) / v.s };
}

/** Board point → 3D ground position in the layer's own units (scaled by `s` at draw time). */
export function boardToGround(b: Pt, cx: number, cy: number): [number, number, number] {
  return [-(b.x - cx), 0, -(b.y - cy) / TILT_COS];
}

/** A board direction → yaw round 3D's Y axis (a model's +Z turned to face it). */
export function boardDirToYaw(d: Pt): number {
  return Math.atan2(-d.x, -d.y / TILT_COS);
}

export function cameraPos(distance: number): [number, number, number] {
  return [0, TILT_COS * distance, -TILT_SIN * distance];
}
