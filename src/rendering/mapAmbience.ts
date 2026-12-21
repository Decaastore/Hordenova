/**
 * VIDA NOS MAPAS — the realistic maps' ground is a still picture (rendering/groundBakes.ts), so what moves
 * on it is drawn live here: smoke curling out of the cabin chimneys and drifting with the wind,
 * and the sun glinting off the frozen lakes. Positions come from the same scene the picture was
 * rendered from (chimney tops already lifted the way the tilted view shows them).
 */

/** Chimney tops, in map coordinates as they show on screen. */
const CHIMNEYS: Readonly<Record<string, readonly (readonly [number, number])[]>> = {
  FROZEN_TUNDRA: [[292.6, 51.4], [842.5, -1.8], [247.5, 339.6], [46.1, 408.6], [-14.2, 371.8]],
  ANCIENT_FOREST: [[37.7, 263.1], [392.1, 48.8], [221.7, 236.5]],
};
/** Frozen lakes: centre and the radius the glints stay inside (the lakes are a little flatter than wide). */
const LAKES: Readonly<Record<string, readonly (readonly [number, number, number])[]>> = {
  FROZEN_TUNDRA: [[871, 590, 44], [980, 30, 44], [698, 366, 42], [447, 590, 40], [30, 359, 34], [515, 187, 34]],
  ANCIENT_FOREST: [[273, 590, 44], [475, 590, 44], [30, 528, 40], [96, 30, 36]],
};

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

const tinted = new Map<string, HTMLCanvasElement>();
/** A soft round puff in any colour, drawn once. */
function tintedPuff(r: number, g: number, b: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const k = `${r},${g},${b}`;
  let c = tinted.get(k);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${k},1)`);
    gr.addColorStop(0.55, `rgba(${k},0.45)`);
    gr.addColorStop(1, `rgba(${k},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    tinted.set(k, c);
  }
  return c;
}

export function drawFrozenAmbience(ctx: CanvasRenderingContext2D, timeMs: number, daylight: number, lite: boolean, biomeId = "FROZEN_TUNDRA"): void {
  const t = timeMs / 1000;
  ctx.save();
  // chimney smoke: soft puffs that rise, swell, thin out and lean away with the wind
  const puffs = lite ? 4 : 7;
  (CHIMNEYS[biomeId] ?? []).forEach(([x, y], c) => {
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
  // tundra: loose snow blown low across the ground in gusts — long soft streaks drifting with the wind
  if (biomeId === "FROZEN_TUNDRA") {
    const gust = 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.23) * Math.sin(t * 0.61 + 1));
    const streaks = lite ? 10 : 22;
    ctx.lineCap = "round";
    for (let i = 0; i < streaks; i++) {
      const sp = 70 + hash(i * 3.3) * 60;
      const x = ((hash(i * 1.7) * 1300 + t * sp) % 1300) - 150;
      const y = hash(i * 9.1) * 640 - 20 + Math.sin(t * 0.8 + i) * 4;
      const len = (18 + hash(i * 5.5) * 30) * (0.6 + gust);
      const a = 0.16 * gust * (0.5 + hash(i * 2.2) * 0.5);
      const g = ctx.createLinearGradient(x - len, y, x, y);
      g.addColorStop(0, "rgba(240,246,255,0)");
      g.addColorStop(1, `rgba(240,246,255,${a})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.6 + hash(i * 4.4) * 1.6;
      ctx.beginPath();
      ctx.moveTo(x - len, y + len * 0.06);
      ctx.quadraticCurveTo(x - len * 0.5, y - 1.5, x, y);
      ctx.stroke();
    }
  }
  // sun glints on the ice: brief star-shaped sparkles, more of them by day
  if (daylight > 0.05) {
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    const per = lite ? 3 : 6;
    (LAKES[biomeId] ?? []).forEach(([cx, cy, R], l) => {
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

/** Lava pools of the ash plain (centre and the radius the effects stay inside), from the same scene as its picture. */
const LAVA_POOLS: readonly (readonly [number, number, number])[] = [[980, 30, 55], [821, 590, 34], [30, 289, 30], [94, 590, 28], [782, 30, 25]];

/**
 * CINZA VIVA — over the still ash-plain picture: heat smoke curling off each lava pool and leaning
 * with the wind, and sparks spat up from the molten seams that arc and die out.
 */
export function drawVolcanicAmbience(ctx: CanvasRenderingContext2D, timeMs: number, lite: boolean): void {
  const t = timeMs / 1000;
  const sprite = puffSprite();
  ctx.save();
  LAVA_POOLS.forEach(([cx, cy, R], l) => {
    // smoke: dark grey puffs, a few per pool
    if (sprite) {
      const puffs = lite ? 3 : 5;
      for (let i = 0; i < puffs; i++) {
        const life = 6.5;
        const k = ((t + (i / puffs) * life + l * 2.3) % life) / life;
        const ox = (hash(l * 13 + i) - 0.5) * R * 1.2;
        const px = cx + ox + k * 30;
        const py = cy - k * 46;
        const r = R * 0.25 + k * R * 0.55;
        const a = 0.2 * Math.sin(Math.PI * Math.min(1, k * 1.3)) * (1 - k * 0.5);
        if (a <= 0.01) continue;
        ctx.globalAlpha = a;
        ctx.globalCompositeOperation = "source-over";
        ctx.drawImage(sprite, px - r, py - r, r * 2, r * 2);
      }
    }
    // heat: a faint warm glow wavering over the molten surface
    const heat = tintedPuff(255, 120, 40);
    if (heat) {
      ctx.globalCompositeOperation = "lighter";
      for (let k = 0; k < 2; k++) {
        const w = Math.sin(t * (1.3 + k * 0.7) + l * 2 + k);
        const r = R * (0.75 + 0.1 * w);
        ctx.globalAlpha = 0.07 + 0.04 * w;
        ctx.drawImage(heat, cx - r + w * 3, cy - r * 0.8 - 6 - k * 8, r * 2, r * 1.6);
      }
    }
    // sparks
    ctx.globalCompositeOperation = "lighter";
    const sparks = lite ? 3 : 7;
    for (let i = 0; i < sparks; i++) {
      const life = 1.6 + hash(l * 7 + i) * 1.4;
      const ph = (t / life + hash(l * 3 + i * 5)) % 1;
      const slot = Math.floor(t / life + hash(l * 3 + i * 5));
      const ang = hash(slot * 1.7 + i + l) * Math.PI * 2;
      const d = Math.sqrt(hash(slot * 2.3 + i * 3 + l)) * R * 0.85;
      const sx = cx + Math.cos(ang) * d + ph * (hash(slot + i) - 0.3) * 16;
      const sy = cy + Math.sin(ang) * d * 0.8 - (ph * 34 - ph * ph * 22);
      const a = (1 - ph) * 0.9;
      ctx.globalAlpha = a;
      ctx.fillStyle = `rgb(255,${Math.round(140 + 90 * (1 - ph))},60)`;
      ctx.fillRect(sx - 0.7, sy - 0.7, 1.4, 1.4);
    }
  });
  ctx.restore();
}

/**
 * AREIA VIVA — dust devils wandering over the desert: a narrow twisting column of sand puffs that
 * drifts across the map, leans with the wind, grows and fades out, then forms again elsewhere.
 */
export function drawDesertAmbience(ctx: CanvasRenderingContext2D, timeMs: number, lite: boolean): void {
  const t = timeMs / 1000;
  const sand = tintedPuff(214, 182, 132);
  if (!sand) return;
  ctx.save();
  const devils = lite ? 1 : 3;
  for (let d = 0; d < devils; d++) {
    const life = 16 + d * 3;
    const ph = ((t + d * 7.3) % life) / life;
    const slot = Math.floor((t + d * 7.3) / life);
    const x0 = hash(slot * 3.1 + d) * 1000;
    const y0 = 40 + hash(slot * 5.7 + d * 2) * 520;
    const x = x0 + ph * 140 - 70;
    const y = y0 + Math.sin(ph * 6 + d) * 12;
    const strength = Math.sin(Math.PI * ph);
    const layers = lite ? 6 : 11;
    for (let i = 0; i < layers; i++) {
      const h = i / (layers - 1);
      const spin = t * 6 + i * 0.9 + d;
      const px = x + Math.cos(spin) * (2 + h * 9) + h * 10;
      const py = y - h * 46;
      const r = 4 + h * 10;
      ctx.globalAlpha = 0.16 * strength * (1 - h * 0.55);
      ctx.drawImage(sand, px - r, py - r * 0.7, r * 2, r * 1.4);
    }
    // the base: sand dragged off the ground
    ctx.globalAlpha = 0.18 * strength;
    ctx.drawImage(sand, x - 14, y - 5, 28, 10);
  }
  ctx.restore();
}
