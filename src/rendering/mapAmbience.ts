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
const LAVA_POOLS: readonly (readonly [number, number, number])[] = [[824, 32, 36], [354, 237, 16], [31, 280, 32], [700, 588, 30], [800, 590, 26], [90, 590, 28], [218, 587, 26]];
/** The small volcano's crater (as it shows on screen) and the lava river running from it down to the pool below. */
const CRATER: readonly [number, number] = [972, 26.5];
const LAVA_RIVER: readonly (readonly [number, number])[] = [[972, 26.5], [966.9, 29.6], [961.2, 29.7], [954.6, 28.9], [947.1, 30.3], [938.6, 34.3], [929.4, 38.6], [919.7, 42.1], [909.8, 44.5], [900, 45.6], [890.4, 44.2], [881.4, 41.7], [872.9, 39.4], [864.9, 37.4], [857.3, 35.6], [850.1, 34.2], [842.9, 33.1], [835.6, 32.4], [828, 32.1], [820.2, 32], [812, 32]];
/** Where the volcano's lava bombs come down: the pools in reach, and the slopes around it. */
const BOMB_TARGETS: readonly (readonly [number, number])[] = [[824, 32], [800, 20], [870, 100], [1010, 140], [930, 120], [1060, 60]];

/**
 * LAVA DE VERDADE — the lava on the ground is a photographed molten surface (ShareTextures Lava 01 and
 * Lava 07, CC0) that keeps moving: the crust drifts slowly over the molten rock, a brighter flow slides
 * underneath it the other way and the heat pulses. Drawn into each pool through the pool's own shape
 * (a mask rendered with the map), so it fills the pools exactly and nothing else.
 */
const LAVA_BOXES: readonly (readonly [number, number, number, number])[] = [[754, -31, 171, 121], [927, -2, 68, 62], [329, 210, 54, 61], [-22, 216, 111, 123], [603, 534, 292, 105], [13, 551, 147, 73], [158, 557, 124, 61]];
const LAVA_PX = 2; // detail of the moving surface, pixels per map unit
const lavaImgs: { crust?: HTMLImageElement; flow?: HTMLImageElement; mask?: HTMLImageElement } = {};
let lavaOff: HTMLCanvasElement | null = null;
function lavaImage(key: "crust" | "flow" | "mask", url: string): HTMLImageElement | null {
  if (typeof document === "undefined") return null;
  let im = lavaImgs[key];
  if (!im) {
    im = new Image();
    im.src = `${(import.meta.env?.BASE_URL as string | undefined) ?? "/"}${url}`;
    lavaImgs[key] = im;
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
function drawLavaSurface(ctx: CanvasRenderingContext2D, t: number): void {
  const crust = lavaImage("crust", "textures/lava/lava_crust.webp");
  const flow = lavaImage("flow", "textures/lava/lava_flow.webp");
  const mask = lavaImage("mask", "sprites/ground/volcanic_wastes_lava.webp");
  if (!crust || !flow || !mask) return;
  if (!lavaOff) lavaOff = document.createElement("canvas");
  const off = lavaOff;
  const g = off.getContext("2d")!;
  const pc = g.createPattern(crust, "repeat");
  const pf = g.createPattern(flow, "repeat");
  if (!pc || !pf) return;
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.3);
  for (const [bx, by, bw, bh] of LAVA_BOXES) {
    const w = Math.ceil(bw * LAVA_PX);
    const h = Math.ceil(bh * LAVA_PX);
    if (off.width < w) off.width = w;
    if (off.height < h) off.height = h;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "copy";
    g.globalAlpha = 1;
    // crust: 512px covers ~36 map units, drifting slowly
    const sc = (36 * LAVA_PX) / 512;
    pc.setTransform(new DOMMatrix().translate(-bx * LAVA_PX + t * 3.2, -by * LAVA_PX + t * 1.4).scale(sc));
    g.fillStyle = pc;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    // the molten flow underneath, sliding the other way, breathing
    const sf = (60 * LAVA_PX) / 512;
    pf.setTransform(new DOMMatrix().translate(-bx * LAVA_PX - t * 7, -by * LAVA_PX + t * 4.5).scale(sf));
    g.fillStyle = pf;
    g.globalAlpha = 0.55 + 0.3 * pulse;
    g.fillRect(0, 0, w, h);
    pf.setTransform(new DOMMatrix().translate(-bx * LAVA_PX + t * 5, -by * LAVA_PX - t * 6).scale(sf * 1.7).rotate(40));
    g.globalAlpha = 0.3 + 0.2 * (1 - pulse);
    g.fillRect(0, 0, w, h);
    // only inside the pool
    g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-in";
    g.drawImage(mask, bx + 200, by + 120, bw, bh, 0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.drawImage(off, 0, 0, w, h, bx, by, bw, bh);
  }
}

function riverPoint(f: number): readonly [number, number] {
  const n = LAVA_RIVER.length - 1;
  const i = Math.min(n - 1, Math.floor(f * n));
  const k = f * n - i;
  const a = LAVA_RIVER[i]!;
  const b = LAVA_RIVER[i + 1]!;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

/**
 * O VULCÃO — the small volcano in the corner is alive: a thick plume of smoke and ash leaning with the
 * wind, the crater breathing light, molten lava pulsing down its river into the pool, and every few
 * seconds an eruption — a flash in the crater and lava bombs thrown in high arcs that crash down into
 * the pools and on the slopes, splashing on landing.
 */
function drawVolcano(ctx: CanvasRenderingContext2D, t: number, lite: boolean): void {
  const [cx, cy] = CRATER;
  const smoke = tintedPuff(70, 64, 62);
  const hot = tintedPuff(255, 150, 40);
  const white = tintedPuff(255, 225, 140);
  const ERUPT = 9; // seconds between eruptions
  const since = t % ERUPT;
  const erupting = since < 3.2;
  const surge = erupting ? Math.max(0, 1 - since / 3.2) : 0;
  // plume
  if (smoke) {
    ctx.globalCompositeOperation = "source-over";
    const n = lite ? 6 : 12;
    for (let i = 0; i < n; i++) {
      const life = 7;
      const k = ((t + (i / n) * life) % life) / life;
      const r = 6 + k * 34 + surge * 8;
      // the wind takes the plume away over the map, rising as it goes
      const x = cx - k * 90 + Math.sin(t * 0.5 + i) * 4 * k;
      const y = cy - 4 - k * 26 + k * k * 30 - surge * k * 12;
      ctx.globalAlpha = 0.5 * Math.sin(Math.PI * Math.min(1, k * 1.15)) * (1 - k * 0.45);
      ctx.drawImage(smoke, x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.globalCompositeOperation = "lighter";
  // the crater breathes: a soft glow kept inside the rim, a touch brighter while it erupts
  if (hot) {
    const r = 10 + 1.2 * Math.sin(t * 2.1) + surge * 3;
    ctx.globalAlpha = 0.22 + 0.08 * Math.sin(t * 3.3) + surge * 0.18;
    ctx.drawImage(hot, cx - r, cy - r * 0.75, r * 2, r * 1.5);
  }
  // lava fountain: during an eruption molten droplets are thrown up out of the crater and rain back
  // down into it — thin streaks that start white-yellow and cool to deep red as they fall
  if (erupting) {
    const drops = lite ? 14 : 34;
    const cycle = Math.floor(t / ERUPT);
    ctx.lineCap = "round";
    for (let i = 0; i < drops; i++) {
      const life = 0.7 + hash(cycle * 1.7 + i * 3.3) * 0.6;
      const born = hash(cycle * 4.1 + i * 7.9) * (3.2 - life);
      const f = (since - born) / life;
      if (f < 0 || f > 1) continue;
      const vx = (hash(cycle * 2.3 + i * 5.1) - 0.5) * 18 * (0.4 + surge);
      const up = (14 + hash(cycle * 6.7 + i * 2.9) * 30) * (0.5 + surge * 0.8);
      const x0 = cx + (hash(i * 11.3 + cycle) - 0.5) * 10;
      const pos = (g: number) => [x0 + vx * g, cy - up * 4 * g * (1 - g)] as const;
      const [x, y] = pos(f);
      const [px, py] = pos(Math.max(0, f - 0.12));
      const heat = 1 - f;
      ctx.globalAlpha = 0.55 + 0.4 * heat;
      ctx.strokeStyle = `rgb(255,${Math.round(90 + 140 * heat)},${Math.round(20 + 90 * heat * heat)})`;
      ctx.lineWidth = 1.1 + heat * 0.6;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
  // molten pulses running down the river
  if (white) {
    const pulses = lite ? 4 : 9;
    for (let i = 0; i < pulses; i++) {
      const f = ((t * 0.09 + i / pulses) % 1);
      const [x, y] = riverPoint(f);
      const r = 3.2 - f * 1.2;
      ctx.globalAlpha = 0.55 * (1 - f * 0.5);
      ctx.drawImage(white, x - r, y - r * 0.8, r * 2, r * 1.6);
    }
  }
  // lava bombs
  if (erupting && white) {
    const bombs = lite ? 4 : 9;
    for (let i = 0; i < bombs; i++) {
      const slot = Math.floor(t / ERUPT);
      const delay = hash(slot * 3.1 + i) * 0.9;
      const dur = 1.5 + hash(slot * 5.3 + i) * 0.8;
      const f = (since - delay) / dur;
      if (f < 0) continue;
      const tgt = BOMB_TARGETS[Math.floor(hash(slot * 7.7 + i * 1.3) * BOMB_TARGETS.length)]!;
      const ex = tgt[0] + (hash(slot + i * 9) - 0.5) * 24;
      const ey = tgt[1] + (hash(slot * 2 + i * 4) - 0.5) * 16;
      const apex = 28 + hash(slot * 9.1 + i) * 34;
      const pos = (g: number) => [cx + (ex - cx) * g, cy + (ey - cy) * g - apex * 4 * g * (1 - g)] as const;
      if (f < 1) {
        const [x, y] = pos(f);
        const [px, py] = pos(Math.max(0, f - 0.07));
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = "rgb(255,120,30)";
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.drawImage(white, x - 2, y - 2, 4, 4);
      } else if (f < 1.6) {
        // impact: a flash and a burst of droplets
        const k = (f - 1) / 0.6;
        // a small bright splash where it hits, no more than the drop itself
        ctx.globalAlpha = 0.6 * (1 - k);
        const r = 2.5 + k * 3;
        ctx.drawImage(white, ex - r, ey - r * 0.7, r * 2, r * 1.4);
        for (let d = 0; d < 6; d++) {
          const a = (d / 6) * Math.PI * 2 + i;
          const fl = Math.min(1, k * 1.6);
          const x = ex + Math.cos(a) * 7 * fl;
          const y = ey + Math.sin(a) * 5 * fl - 10 * 4 * fl * (1 - fl) * 0.5;
          ctx.globalAlpha = 0.9 * (1 - k);
          ctx.fillStyle = "rgb(255,190,80)";
          ctx.fillRect(x - 1, y - 1, 2, 2);
        }
      }
    }
  }
}

/**
 * CINZA VIVA — over the still ash-plain picture: heat smoke curling off each lava pool and leaning
 * with the wind, and sparks spat up from the molten seams that arc and die out.
 */
export function drawVolcanicAmbience(ctx: CanvasRenderingContext2D, timeMs: number, lite: boolean): void {
  const t = timeMs / 1000;
  const sprite = puffSprite();
  ctx.save();
  if (!lite) drawLavaSurface(ctx, t);
  drawVolcano(ctx, t, lite);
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
    ctx.globalCompositeOperation = "lighter";
    // the molten surface churns: slow bright patches drifting across the pool
    const glow = tintedPuff(255, 150, 40);
    if (glow) {
      for (let k = 0; k < (lite ? 2 : 4); k++) {
        const ang = t * (0.15 + 0.07 * k) + k * 1.9 + l;
        const px = cx + Math.cos(ang) * R * 0.45;
        const py = cy + Math.sin(ang * 1.3) * R * 0.3;
        const r = R * (0.35 + 0.08 * Math.sin(t * 0.9 + k));
        ctx.globalAlpha = 0.16 + 0.08 * Math.sin(t * 1.7 + k * 2 + l);
        ctx.drawImage(glow, px - r, py - r * 0.75, r * 2, r * 1.5);
      }
    }
    // splashes: a bubble swells and bursts, throwing glowing droplets that arc, land and cool
    const hotDot = tintedPuff(255, 215, 120);
    const emitters = lite ? 2 : Math.max(3, Math.round(R / 9));
    for (let e = 0; e < emitters; e++) {
      const cycle = 2.4 + hash(l * 11 + e) * 2.2;
      const tt = t / cycle + hash(l * 5 + e * 3);
      const ph = tt % 1;
      const slot = Math.floor(tt);
      const ang = hash(slot * 1.3 + e + l * 7) * Math.PI * 2;
      const dd = Math.sqrt(hash(slot * 2.9 + e * 5 + l)) * R * 0.7;
      const bx = cx + Math.cos(ang) * dd;
      const by = cy + Math.sin(ang) * dd * 0.78;
      // 0–0.3: the bubble swells; 0.3–1: the burst
      if (ph < 0.3 && hotDot) {
        const k = ph / 0.3;
        const r = 2 + k * 4.5;
        ctx.globalAlpha = 0.35 + 0.5 * k;
        ctx.drawImage(hotDot, bx - r, by - r * 0.8, r * 2, r * 1.6);
        continue;
      }
      const k = (ph - 0.3) / 0.7; // 0 → 1 after the burst
      if (k < 0.15 && hotDot) {
        // the flash of the burst itself
        ctx.globalAlpha = 0.9 * (1 - k / 0.15);
        const r = 7 + k * 20;
        ctx.drawImage(hotDot, bx - r, by - r * 0.7, r * 2, r * 1.4);
      }
      const drops = lite ? 4 : 7;
      for (let i = 0; i < drops; i++) {
        const da = (i / drops) * Math.PI * 2 + hash(slot * 3.7 + i + e) * 0.8;
        const sp = 9 + hash(slot * 4.1 + i * 2 + e) * 14; // outward reach
        const up = 16 + hash(slot * 6.3 + i + e * 2) * 22; // how high it is thrown
        const flight = Math.min(1, k / 0.55);
        const ox = Math.cos(da) * sp * flight;
        const oy = Math.sin(da) * sp * flight * 0.75;
        const lift = up * 4 * flight * (1 - flight); // a parabola: up, then down
        const x = bx + ox;
        const y = by + oy - lift;
        if (flight < 1) {
          // the drop and its short glowing trail
          const px = bx + Math.cos(da) * sp * Math.max(0, flight - 0.08);
          const py = by + Math.sin(da) * sp * Math.max(0, flight - 0.08) * 0.75 - up * 4 * Math.max(0, flight - 0.08) * (1 - Math.max(0, flight - 0.08));
          ctx.globalAlpha = 0.95;
          ctx.strokeStyle = "rgb(255,140,30)";
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.fillStyle = "rgb(255,225,140)";
          ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
        } else if (hotDot) {
          // landed: a small glowing spatter that cools from yellow to dull red and fades
          const cool = (k - 0.55) / 0.45;
          ctx.globalAlpha = 0.7 * (1 - cool);
          const r = 1.6 + (1 - cool) * 1.2;
          ctx.drawImage(hotDot, x - r, y - r * 0.7, r * 2, r * 1.4);
        }
      }
    }
    // loose sparks riding the heat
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
