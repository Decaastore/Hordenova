/**
 * One tongue of fire: a teardrop with a round base and a tip that sways,
 * filled hot-yellow at the bottom fading through orange to nothing at the
 * tip, with a smaller white-hot core inside. Shared by element deaths and
 * the boss entrance so every fire in the game reads the same, and real.
 */
export function drawFlame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, sway: number, alpha: number, core = true): void {
  if (alpha <= 0 || h <= 0 || w <= 0) return;
  for (const [wm, hm, inner] of core ? ([[1, 1, false], [0.5, 0.62, true]] as const) : ([[1, 1, false]] as const)) {
    const ww = w * wm;
    const hh = h * hm;
    const by = y - ww * 0.6; // centre of the round base
    const tx = x + sway * hm;
    const ty = y - hh;
    const g = ctx.createLinearGradient(0, y, 0, ty);
    if (inner) {
      g.addColorStop(0, `rgba(255,252,225,${0.9 * alpha})`);
      g.addColorStop(0.6, `rgba(255,225,130,${0.5 * alpha})`);
      g.addColorStop(1, "rgba(255,200,90,0)");
    } else {
      g.addColorStop(0, `rgba(255,190,80,${0.85 * alpha})`);
      g.addColorStop(0.35, `rgba(255,110,25,${0.75 * alpha})`);
      g.addColorStop(0.75, `rgba(220,50,10,${0.35 * alpha})`);
      g.addColorStop(1, "rgba(160,30,5,0)");
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.bezierCurveTo(x + sway * 0.6 * hm + ww * 0.15, y - hh * 0.6, x + ww, y - hh * 0.3, x + ww, by);
    ctx.arc(x, by, ww, 0, Math.PI);
    ctx.bezierCurveTo(x - ww, y - hh * 0.3, x + sway * 0.6 * hm - ww * 0.15, y - hh * 0.6, tx, ty);
    ctx.closePath();
    ctx.fill();
  }
}
