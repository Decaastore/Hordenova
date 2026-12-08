import * as THREE from "three";
import type { Vector2 } from "@/utils/geometry";
import { WORLD_SIZE } from "@/config/gameBalance";
import { getViewTransform, isRotatedView, worldToScreen } from "@/rendering/viewCamera";

/**
 * INIMIGOS 3D — the same tilted-orthographic alignment technique already
 * validated in `src/hybrid/hybridProjection.ts`, but generalized to the
 * REAL game's own coordinate transform (`CanvasRenderer.tsx`'s `resize()`:
 * `scale = Math.min(w/1000, h/600)`, centered, recomputed on every resize)
 * instead of the hybrid demo's fixed crop + fixed DISPLAY_SCALE. Read-only
 * reuse of `WORLD_SIZE` — nothing here reads or writes gameplay state.
 */

export const TILT_DEG = 32;
const TILT_RAD = THREE.MathUtils.degToRad(TILT_DEG);
export const TILT_COS = Math.cos(TILT_RAD);
export const TILT_SIN = Math.sin(TILT_RAD);

export interface ScreenTransform {
  /** CSS pixels per world unit — same value CanvasRenderer's resize() computes (pre-DPR). */
  scale: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  /** CELULAR EM PÉ — the map is turned (rendering/viewCamera.ts). */
  rotated?: boolean;
}

/** The 2D canvas's own world→screen transform (the shared view camera, zoom included), in CSS pixels (no DPR — r3f/Three already handles DPR internally). */
export function computeScreenTransform(width: number, height: number): ScreenTransform {
  const { scale, offsetX, offsetY, rotated } = getViewTransform(width, height);
  return { scale, offsetX, offsetY, width, height, rotated };
}

/**
 * ZOOM — where to put a group whose children are authored in unit ground space
 * (`worldToLocalGround`): scale it by `scale` and move it by (x, 0, z). At zoom 1
 * the move is zero (the letterbox identity); zoomed or panned it carries the offset.
 */
export function groundGroupPlacement(width: number, height: number): { scale: number; x: number; z: number } {
  const t = getViewTransform(width, height);
  // where the world's centre lands on screen, relative to the screen centre (turned or not)
  const c = worldToScreen(t, WORLD_SIZE.width / 2, WORLD_SIZE.height / 2);
  return {
    scale: t.scale,
    x: -(c.x - width / 2),
    z: -(c.y - height / 2) / TILT_COS,
  };
}

/**
 * World position -> Three ground position (y=0), aligned so it lands on
 * the exact same screen pixel the 2D canvas would draw that world point
 * at. Same derivation as hybridProjection.ts's `footprintToThree`: convert
 * to a canvas-center-relative pixel offset, then apply the camera tilt.
 */
export function worldToThreeGround(p: Vector2, t: ScreenTransform): [number, number, number] {
  const sp = worldToScreen(t, p.x, p.y);
  const px = sp.x - t.width / 2;
  const py = sp.y - t.height / 2;
  return [-px, 0, -py / TILT_COS];
}

/** A world-space unit direction (e.g. EnemyInstance.direction) -> yaw (radians) around Three's Y axis. Scale cancels out of atan2, so only the sign/cos(tilt) asymmetry between the X and Y axes matters. */
export function worldDirectionToThreeYaw(dir: Vector2): number {
  const d = screenDir(dir);
  return Math.atan2(-d.x, -d.y / TILT_COS);
}

export function cameraPosition(distance: number): [number, number, number] {
  return [0, TILT_COS * distance, -TILT_SIN * distance];
}

/**
 * MUNDO 3D — a static mesh (terrain, road) can't be rebuilt every resize
 * the way a per-enemy group is repositioned every frame. Instead it's
 * built ONCE in this "unit" ground space (as if scale=1, offset=0, and the
 * screen were exactly WORLD_SIZE big) and the whole mesh/group is then
 * scaled by the real `transform.scale` at render time — nothing else.
 * This works because of the letterbox centering identity offsetX = (width
 * - WORLD_SIZE.width*scale)/2 (same for Y): substituting into
 * `worldToThreeGround` shows the real screen position of any world point
 * equals exactly `transform.scale` times its position in this unit space,
 * with the offset term canceling out perfectly — so a mesh built here and
 * then given `group.scale.setScalar(transform.scale)` lands pixel-perfect
 * with zero position term needed, exactly like the enemy layer's own
 * per-instance scale (`Enemy3DLayer.tsx`), just without the per-frame
 * position write since the terrain never moves in world space.
 */
export function worldToLocalGround(p: Vector2): [number, number, number] {
  // unit space: scale 1, the world's centre at the screen centre — turned the same way as the live map
  const dx = p.x - WORLD_SIZE.width / 2;
  const dy = p.y - WORLD_SIZE.height / 2;
  const px = isRotatedView() ? -dy : dx;
  const py = isRotatedView() ? dx : dy;
  return [-px, 0, -py / TILT_COS];
}

/** The inverse of worldToLocalGround (ground x/z in unit space → world point). */
export function localGroundToWorld(x: number, z: number): Vector2 {
  const px = -x;
  const py = -z * TILT_COS;
  return isRotatedView() ? { x: WORLD_SIZE.width / 2 + py, y: WORLD_SIZE.height / 2 - px } : { x: WORLD_SIZE.width / 2 + px, y: WORLD_SIZE.height / 2 + py };
}

/** A world direction as it shows on screen (turned with the map). */
function screenDir(dir: Vector2): Vector2 {
  return isRotatedView() ? { x: -dir.y, y: dir.x } : dir;
}
