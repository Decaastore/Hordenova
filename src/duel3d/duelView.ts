/**
 * DUELO EM PÉ (Dec 2026) — the arena laid out like Clash: the foe's road on top (turned half a turn,
 * so its castle is at the far end), a river with a bridge across the middle, your road below with
 * your castle nearest you. The match itself is unchanged (DuelEngine's two 640×660 lanes); this file
 * only maps its points onto that portrait board and back.
 *
 * The board is seen through a tilted orthographic camera (TILT below) — the same one the arena's
 * ground was rendered with in Blender — so a point on the ground lands on the same pixel in the
 * picture and in the 3D layer, and a tap maps back to the ground with plain arithmetic.
 */
import { LANE_H, LANE_W, type Pt, type Side } from "@/engine/DuelEngine";

export const TILT_DEG = 40;
const T = (TILT_DEG * Math.PI) / 180;
export const TILT_COS = Math.cos(T);
export const TILT_SIN = Math.sin(T);

/** The river's width between the two roads. */
export const RIVER = 120;
/** The board (both roads and the river). */
export const BOARD_W = LANE_W;
export const BOARD_H = LANE_H * 2 + RIVER;
/** What the arena picture covers, in board units (it is drawn 1:1 with the board's ground). */
export const PICTURE = { x0: -150, x1: 790, y0: -150, y1: 1580 } as const;
/** What the camera keeps in view (the two castles whole, a little scenery each side). */
export const VIEW = { x0: -20, x1: 660, y0: -120, y1: 1560 } as const;

/** A DuelEngine point (lane coordinates, side 1 shifted right by LANE_W) → the portrait board. */
export function toBoard(p: Pt): Pt {
  const side: Side = p.x >= LANE_W ? 1 : 0;
  const lx = p.x - side * LANE_W;
  return side === 1 ? { x: LANE_W - lx, y: LANE_H - p.y } : { x: lx, y: LANE_H + RIVER + p.y };
}

/** A point on the portrait board → a DuelEngine point (whichever road it is on). */
export function fromBoard(b: Pt): Pt {
  if (b.y < LANE_H + RIVER / 2) return { x: LANE_W + (LANE_W - b.x), y: LANE_H - b.y };
  return { x: b.x, y: b.y - LANE_H - RIVER };
}

/** A lane direction (dx, dy) on side `side` → the same direction on the board. */
export function dirToBoard(side: Side, d: Pt): Pt {
  return side === 1 ? { x: -d.x, y: -d.y } : d;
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
export function fitBoard(w: number, h: number): BoardView {
  const s = Math.min(w / (VIEW.x1 - VIEW.x0), h / (VIEW.y1 - VIEW.y0));
  return { s, cx: (VIEW.x0 + VIEW.x1) / 2, cy: (VIEW.y0 + VIEW.y1) / 2, w, h };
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
