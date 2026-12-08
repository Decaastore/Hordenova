/**
 * CELULAR EM PÉ — on a tall screen the map is drawn turned a quarter
 * clockwise (rendering/viewCamera.ts). Words, numbers and bars drawn on the
 * map must still read upright, so anything that has a "screen up" turns
 * back around its own anchor with `upright` before drawing.
 */
let turned = false;

/** Set once per frame by the map renderer. */
export function setMapTurned(value: boolean): void {
  turned = value;
}

export function isMapTurned(): boolean {
  return turned;
}

/** Turns the canvas back around world point (x, y) so what follows draws upright on screen (no-op when the map isn't turned). Wrap in save/restore. */
export function upright(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  if (!turned) return;
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.translate(-x, -y);
}
