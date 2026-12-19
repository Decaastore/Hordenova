/**
 * NEVE VIVA — the frozen map's ground is a still picture (rendering/groundBakes.ts), so what moves
 * on it is drawn live here: smoke curling out of the cabin chimneys and drifting with the wind,
 * and the sun glinting off the frozen lakes. Positions come from the same scene the picture was
 * rendered from (chimney tops already lifted the way the tilted view shows them).
 */

/** Chimney tops, in map coordinates as they show on screen. */
const CHIMNEYS: readonly (readonly [number, number])[] = [[984.2, 579.0], [246.9, 168.7], [899.8, 463.0], [238.7, 330.6], [-15.5, -33.8]];
/** Frozen lakes: centre and the radius the glints stay inside (the lakes are a little flatter than wide). */
const LAKES: readonly (readonly [number, number, number])[] = [[872, 590, 45], [980, 434, 44], [980, 30, 44], [447, 590, 40], [498, 408, 33], [30, 352, 30]];

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

let puff: HTMLCanvasElement | null = null;
function puffSprite(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  if (!puff) {
    puff = document.createElement("canvas");
    puff.width = puff.height = 64;
    const g = puff.getContext("2d")!;
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(214,218,226,1)");
    gr.addColorStop(0.6, "rgba(196,201,212,0.5)");
    gr.addColorStop(1, "rgba(190,196,208,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  }
  return puff;
}

export function drawFrozenAmbience(ctx: CanvasRenderingContext2D, timeMs: number, daylight: number, lite: boolean): void {
  const t = timeMs / 1000;
  ctx.save();
  // chimney smoke: soft puffs that rise, swell, thin out and lean away with the wind
  const puffs = lite ? 4 : 7;
  CHIMNEYS.forEach(([x, y], c) => {
    for (let i = 0; i < puffs; i++) {
      const life = 5.5;
      const k = ((t + (i / puffs) * life + c * 1.7) % life) / life; // 0 → 1 over a puff's life
      const px = x + k * 26 + Math.sin(t * 0.7 + i + c) * 2.2 * k;
      const py = y - k * 34;
      const r = 3 + k * 11;
      const a = 0.36 * Math.sin(Math.PI * Math.min(1, k * 1.25)) * (1 - k * 0.4);
      if (a <= 0.01) continue;
      const sprite = puffSprite();
      if (!sprite) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(sprite, px - r, py - r, r * 2, r * 2);
    }
  });
  ctx.globalAlpha = 1;
  // sun glints on the ice: brief star-shaped sparkles, more of them by day
  if (daylight > 0.05) {
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    const per = lite ? 3 : 6;
    LAKES.forEach(([cx, cy, R], l) => {
      for (let i = 0; i < per; i++) {
        const cycle = 2.6 + hash(l * 31 + i) * 2.4;
        const phase = (t / cycle + hash(l * 7 + i * 13)) % 1;
        if (phase > 0.22) continue;
        const slot = Math.floor(t / cycle + hash(l * 7 + i * 13));
        const ang = hash(slot * 3.1 + i + l * 9) * Math.PI * 2;
        const dist = Math.sqrt(hash(slot * 5.7 + i * 2 + l)) * R;
        const x = cx + Math.cos(ang) * dist;
        const y = cy + Math.sin(ang) * dist * 0.8;
        const s = Math.sin((phase / 0.22) * Math.PI);
        const a = 0.75 * s * daylight;
        const len = 2 + 3.5 * s;
        ctx.strokeStyle = `rgba(235,246,255,${a})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(x - len, y);
        ctx.lineTo(x + len, y);
        ctx.moveTo(x, y - len * 0.8);
        ctx.lineTo(x, y + len * 0.8);
        ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.beginPath();
        ctx.arc(x, y, 0.8 + s * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
  ctx.restore();
}
