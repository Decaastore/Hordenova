/**
 * EFEITOS DOS CHEFES (Dec 2026) — the bosses' abilities drawn as physical things instead of
 * outlined circles: dust and grit thrown off the ground, chips of rock flying and falling back,
 * the ground splitting open with heat glowing in the cracks, electric arcs crawling over a
 * shield, smoke curling off an enraged body, sparks spitting from a stunned tower.
 * Every effect here is particles, cracks and light — no stroked rings.
 */

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const puffs = new Map<string, HTMLCanvasElement>();
/** A lumpy soft cloud (several overlapping blobs, so it never reads as a perfect circle). */
function cloud(r: number, g: number, b: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const k = `${r},${g},${b}`;
  let c = puffs.get(k);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d");
    if (!x) return null;
    for (let i = 0; i < 7; i++) {
      const cx = 32 + (hash(i * 3.1) - 0.5) * 22;
      const cy = 32 + (hash(i * 5.7) - 0.5) * 16;
      const rr = 12 + hash(i * 9.3) * 12;
      const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
      gr.addColorStop(0, `rgba(${k},0.55)`);
      gr.addColorStop(0.6, `rgba(${k},0.22)`);
      gr.addColorStop(1, `rgba(${k},0)`);
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
    }
    puffs.set(k, c);
  }
  return c;
}

/** Earth tones for dust and debris. */
const DUST: [number, number, number] = [150, 132, 110];

/**
 * Dust thrown out along the ground from (x, y) — `t` runs 0→1 over the burst. Puffs roll outward
 * and lift a little as they thin; chips of rock arc out and drop. `reach` is the ground radius.
 */
export function dustBurst(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, reach: number, count: number, seed: number, flatten = 0.45, tint: [number, number, number] = DUST): void {
  if (t < 0 || t >= 1) return;
  const sprite = cloud(tint[0], tint[1], tint[2]);
  const ease = 1 - (1 - t) * (1 - t);
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  if (sprite) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + hash(seed + i) * 0.6;
      const d = reach * (0.35 + 0.65 * ease) * (0.75 + hash(seed * 2 + i) * 0.4);
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d * flatten - t * reach * 0.12;
      const r = reach * (0.12 + 0.22 * ease) * (0.7 + hash(seed * 3 + i) * 0.6);
      ctx.globalAlpha = (1 - t) * (1 - t) * 0.75;
      ctx.drawImage(sprite, px - r, py - r * 0.75, r * 2, r * 1.5);
    }
  }
  // chips of rock: thrown up and out, falling back under gravity
  const chips = Math.round(count * 0.9);
  ctx.fillStyle = "rgb(62,54,46)";
  for (let i = 0; i < chips; i++) {
    const a = hash(seed * 7 + i) * Math.PI * 2;
    const sp = reach * (0.5 + hash(seed * 11 + i) * 0.6);
    const up = reach * (0.25 + hash(seed * 13 + i) * 0.45);
    const px = x + Math.cos(a) * sp * t;
    const py = y + Math.sin(a) * sp * t * flatten - up * 4 * t * (1 - t);
    const s = 1 + hash(seed * 17 + i) * 1.8;
    ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
    ctx.fillRect(px - s / 2, py - s / 2, s, s * 0.8);
  }
  ctx.restore();
}

/**
 * The ground splitting open around (x, y): jagged cracks reaching out to `k`·R, dark in the
 * middle with molten light inside. `heat` 0..1 sets how brightly they glow.
 */
export function groundFissures(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, k: number, heat: number, seed: number, flatten = 0.6, color = "255,120,40"): void {
  if (k <= 0) return;
  const n = 9;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const paths: Array<Array<[number, number]>> = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 + hash(seed + i) * 0.5;
    const len = R * k * (0.55 + hash(seed * 2 + i) * 0.45);
    const pts: Array<[number, number]> = [[x + Math.cos(a0) * 6, y + Math.sin(a0) * 6 * flatten]];
    let a = a0;
    const steps = 7;
    for (let s = 1; s <= steps; s++) {
      a += (hash(seed * 3 + i * 13 + s) - 0.5) * 0.7;
      const d = (len * s) / steps;
      pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d * flatten]);
    }
    paths.push(pts);
    // a short branch off the middle
    const m = pts[3]!;
    const ba = a0 + (hash(seed * 5 + i) > 0.5 ? 0.9 : -0.9);
    const bl = len * 0.28;
    paths.push([m, [m[0] + Math.cos(ba) * bl * 0.5, m[1] + Math.sin(ba) * bl * 0.5 * flatten], [m[0] + Math.cos(ba + 0.3) * bl, m[1] + Math.sin(ba + 0.3) * bl * flatten]]);
  }
  const stroke = (w: number, style: string) => {
    ctx.strokeStyle = style;
    for (const p of paths) {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(p[0]![0], p[0]![1]);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i]![0], p[i]![1]);
      ctx.stroke();
    }
  };
  ctx.globalAlpha = 0.85;
  stroke(3.2, "rgba(22,14,10,0.9)");
  if (heat > 0.02) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = heat * 0.55;
    stroke(4.5, `rgba(${color},0.35)`);
    ctx.globalAlpha = heat;
    stroke(1.3, `rgba(${color},1)`);
  }
  ctx.restore();
}

/**
 * Electric arcs crawling over a shell of radius `r` around (cx, cy): a few jagged bolts that
 * flicker to a new shape many times a second, with a faint light where they touch.
 */
export function energyArcs(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, timeMs: number, seed: number, color: string, bolts = 4): void {
  const frame = Math.floor(timeMs / 70);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let b = 0; b < bolts; b++) {
    if (hash(frame * 1.3 + b * 7 + seed) < 0.25) continue; // bolts blink in and out
    const a0 = hash(frame * 2.1 + b * 3 + seed) * Math.PI * 2;
    const span = 0.6 + hash(frame * 3.7 + b + seed) * 0.9;
    const pts: Array<[number, number]> = [];
    const segs = 8;
    for (let s = 0; s <= segs; s++) {
      const a = a0 + (span * s) / segs;
      const rr = r * (0.92 + (hash(frame * 5.3 + b * 17 + s + seed) - 0.5) * 0.22);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.92]);
    }
    for (const [w, al] of [[3.6, 0.22], [1.1, 0.95]] as const) {
      ctx.globalAlpha = al;
      ctx.strokeStyle = w > 2 ? color : "rgba(255,255,255,1)";
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(pts[0]![0], pts[0]![1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]![0], pts[i]![1]);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Smoke curling up and around a body (x, foot y), drifting and thinning as it rises. */
export function risingWisps(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, timeMs: number, seed: number, tint: [number, number, number], count = 8, alpha = 0.5): void {
  const sprite = cloud(tint[0], tint[1], tint[2]);
  if (!sprite) return;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const life = 1600 + hash(seed + i) * 900;
    const k = ((timeMs + hash(seed * 2 + i) * life) % life) / life;
    const side = hash(seed * 3 + i) - 0.5;
    const px = x + side * width + Math.sin(k * 5 + i) * width * 0.25;
    const py = y - k * height;
    const r = width * (0.25 + k * 0.45);
    ctx.globalAlpha = alpha * Math.sin(Math.PI * k);
    ctx.drawImage(sprite, px - r, py - r, r * 2, r * 2);
  }
  ctx.restore();
}

/** Points of light drifting upward around a body — a ward of light rather than an outline. */
export function lightMotes(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, timeMs: number, seed: number, color: string, count = 14): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const life = 1200 + hash(seed + i) * 1000;
    const k = ((timeMs + hash(seed * 2 + i) * life) % life) / life;
    const a = hash(seed * 3 + i) * Math.PI * 2 + k * 1.5;
    const px = x + Math.cos(a) * width * (0.6 + 0.4 * hash(seed * 4 + i));
    const py = y - k * height + Math.sin(a) * width * 0.2;
    const s = 1 + hash(seed * 5 + i) * 1.4;
    ctx.globalAlpha = Math.sin(Math.PI * k) * 0.9;
    ctx.fillRect(px - s / 2, py - s * 1.5, s, s * 3);
  }
  ctx.restore();
}
