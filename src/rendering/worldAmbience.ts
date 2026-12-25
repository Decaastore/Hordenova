/**
 * VIDA NOS 12 MAPAS (Dec 2026) — what moves on the realistic ground of the later maps: fire pits that
 * flicker, smoke and throw sparks; mist creeping low; light rising out of the abyss; clouds drifting
 * through the gaps between the floating islands; ash falling over the burnt valley; fireflies in the
 * moon gardens; crystals catching the light; the sun glinting on water. Positions come from the same
 * scenes the pictures were rendered from (ambienceData.ts). Nothing here is a drawn outline: every
 * effect is soft light, particles or smoke.
 */
import { AMBIENCE_DATA } from "./ambienceData";
import { drawEmbers, drawFire } from "./fireFx";

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const puffs = new Map<string, HTMLCanvasElement>();
/** A soft lumpy cloud in any colour, drawn once. */
function puff(r: number, g: number, b: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const k = `${r},${g},${b}`;
  let c = puffs.get(k);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    for (let i = 0; i < 6; i++) {
      const cx = 32 + (hash(i * 3.1) - 0.5) * 20, cy = 32 + (hash(i * 5.7) - 0.5) * 14, rr = 13 + hash(i * 9.3) * 12;
      const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
      gr.addColorStop(0, `rgba(${k},0.5)`);
      gr.addColorStop(0.6, `rgba(${k},0.2)`);
      gr.addColorStop(1, `rgba(${k},0)`);
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
    }
    puffs.set(k, c);
  }
  return c;
}
const dots = new Map<string, HTMLCanvasElement>();
/** A small glowing point (soft core and halo), drawn once — drawn with "lighter" it reads as light. */
function glowDot(r: number, g: number, b: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const k = `${r},${g},${b}`;
  let c = dots.get(k);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = 32;
    const x = c.getContext("2d")!;
    const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.15, `rgba(${k},0.9)`);
    gr.addColorStop(0.45, `rgba(${k},0.25)`);
    gr.addColorStop(1, `rgba(${k},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, 32, 32);
    dots.set(k, c);
  }
  return c;
}

type RGB = readonly [number, number, number];
interface Recipe {
  fires?: boolean;
  mist?: RGB;
  /** Light rising out of the pools (abyss, void moats, blood pools). */
  poolMotes?: RGB;
  /** Sparks of light scattered around the crystal clusters. */
  crystalGlints?: RGB;
  glints?: boolean;
  clouds?: boolean;
  ash?: boolean;
  fireflies?: RGB;
  dust?: boolean;
  lavaHeat?: boolean;
}
const RECIPES: Readonly<Record<string, Recipe>> = {
  DARK_RUINS: { fires: true, mist: [150, 160, 160], glints: true },
  ABYSS: { poolMotes: [180, 110, 255], crystalGlints: [200, 140, 255] },
  DWARVEN_UNDERCITY: { fires: true, lavaHeat: true },
  COLOSSUS_GRAVEYARD: { dust: true },
  FLOATING_ISLES: { clouds: true },
  LOST_SUN_TEMPLE: { dust: true, glints: true },
  CRYSTAL_SEA: { crystalGlints: [120, 230, 255], poolMotes: [120, 230, 255], glints: true },
  ABYSSAL_FORTRESS: { fires: true, poolMotes: [110, 170, 255], mist: [110, 120, 150] },
  ASHEN_VALLEY: { ash: true },
  MOON_GARDENS: { fireflies: [200, 255, 150], mist: [150, 170, 210], glints: true },
  DEFILED_CATHEDRAL: { fires: true, poolMotes: [255, 70, 60], mist: [120, 100, 120] },
  LEVIATHAN_COAST: { glints: true },
};

export function hasWorldAmbience(biomeId: string): boolean {
  return biomeId in RECIPES;
}

export function drawWorldAmbience(ctx: CanvasRenderingContext2D, timeMs: number, daylight: number, lite: boolean, biomeId: string): void {
  const rec = RECIPES[biomeId];
  const data = AMBIENCE_DATA[biomeId];
  if (!rec || !data) return;
  const t = timeMs / 1000;
  ctx.save();

  // low mist: wide faint banks drifting slowly across the map
  if (rec.mist) {
    const m = puff(rec.mist[0], rec.mist[1], rec.mist[2]);
    const banks = lite ? 4 : 8;
    for (let i = 0; m && i < banks; i++) {
      const sp = 6 + hash(i * 2.7) * 8;
      const x = ((hash(i * 1.3) * 1500 + t * sp) % 1500) - 250;
      const y = 40 + hash(i * 7.1) * 540 + Math.sin(t * 0.1 + i) * 10;
      const w = 160 + hash(i * 4.4) * 160;
      ctx.globalAlpha = 0.13 + 0.06 * Math.sin(t * 0.2 + i * 1.9);
      ctx.drawImage(m, x - w / 2, y - w * 0.18, w, w * 0.36);
    }
    ctx.globalAlpha = 1;
  }

  // clouds drifting under the islands, inside the gaps
  if (rec.clouds) {
    const c = puff(246, 248, 252);
    if (c) {
      data.lakes.forEach(([cx, cy, R], l) => {
        const n = lite ? 3 : 6;
        for (let i = 0; i < n; i++) {
          const sp = 5 + hash(l * 9 + i) * 6;
          const span = R * 2.4;
          const x = cx - R * 1.2 + ((hash(l * 3 + i * 7) * span + t * sp) % span);
          const y = cy + (hash(l * 5 + i * 3) - 0.5) * R * 0.9;
          const w = R * (0.5 + hash(l + i * 11) * 0.5);
          const edge = 1 - Math.abs((x - cx) / (R * 1.2));
          ctx.globalAlpha = 0.5 * Math.max(0, edge);
          ctx.drawImage(c, x - w / 2, y - w * 0.22, w, w * 0.44);
        }
      });
      ctx.globalAlpha = 1;
    }
  }

  // ash falling slowly over everything, drifting with the wind, a few still glowing
  if (rec.ash) {
    const n = lite ? 40 : 90;
    for (let i = 0; i < n; i++) {
      const fall = 14 + hash(i * 1.9) * 14;
      const y = ((hash(i * 3.7) * 760 + t * fall) % 760) - 80;
      const x = ((hash(i * 5.3) * 1300 + t * 9 + Math.sin(t * 0.7 + i) * 12) % 1300) - 150;
      const hot = hash(i * 8.1) < 0.12;
      ctx.globalAlpha = hot ? 0.8 : 0.45;
      ctx.fillStyle = hot ? "rgb(255,140,60)" : "rgb(170,166,160)";
      const s = 0.8 + hash(i * 6.6) * 1.1;
      ctx.fillRect(x, y, s, s * 0.8);
    }
    ctx.globalAlpha = 1;
  }

  // dust lifted by the wind into slow whirls
  if (rec.dust) {
    const d = puff(205, 180, 140);
    if (d) {
      for (let k = 0; k < (lite ? 1 : 3); k++) {
        const life = 15 + k * 4;
        const ph = ((t + k * 6.1) % life) / life;
        const slot = Math.floor((t + k * 6.1) / life);
        const x = hash(slot * 3.1 + k) * 1000 + ph * 120 - 60;
        const y = 40 + hash(slot * 5.7 + k * 2) * 520;
        const st = Math.sin(Math.PI * ph);
        for (let i = 0; i < (lite ? 5 : 9); i++) {
          const h = i / 8;
          const sp = t * 6 + i * 0.9 + k;
          const r = 4 + h * 10;
          ctx.globalAlpha = 0.15 * st * (1 - h * 0.5);
          ctx.drawImage(d, x + Math.cos(sp) * (2 + h * 9) + h * 10 - r, y - h * 44 - r * 0.7, r * 2, r * 1.4);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  ctx.globalCompositeOperation = "lighter";

  // light rising out of the pools: motes lifting off the surface, swaying, fading as they climb
  if (rec.poolMotes) {
    const g = glowDot(rec.poolMotes[0], rec.poolMotes[1], rec.poolMotes[2]);
    if (g) {
      data.lakes.forEach(([cx, cy, R], l) => {
        const n = lite ? 5 : 11;
        for (let i = 0; i < n; i++) {
          const life = 3.5 + hash(l * 7 + i) * 3;
          const k = ((t + hash(l * 13 + i * 3) * life) % life) / life;
          const slot = Math.floor((t + hash(l * 13 + i * 3) * life) / life);
          const a = hash(slot * 2.3 + i + l) * Math.PI * 2;
          const d = Math.sqrt(hash(slot * 4.1 + i * 2 + l)) * R * 0.75;
          const x = cx + Math.cos(a) * d + Math.sin(t * 1.3 + i) * 3 * k;
          const y = cy + Math.sin(a) * d * 0.7 - k * 34;
          const s = 3 + (1 - k) * 3;
          ctx.globalAlpha = 0.85 * Math.sin(Math.PI * k);
          ctx.drawImage(g, x - s, y - s, s * 2, s * 2);
        }
      });
      ctx.globalAlpha = 1;
    }
  }

  // crystals catching the light: brief sparks and a slow pulse of their glow
  if (rec.crystalGlints) {
    const g = glowDot(rec.crystalGlints[0], rec.crystalGlints[1], rec.crystalGlints[2]);
    if (g) {
      data.crystals.forEach(([x, y], c) => {
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.1 + c * 1.7);
        ctx.globalAlpha = 0.18 + 0.2 * pulse;
        ctx.drawImage(g, x - 9, y - 12, 18, 18);
        const cycle = 1.8 + hash(c * 5.1) * 2.6;
        const ph = (t / cycle + hash(c * 3.3)) % 1;
        if (ph < 0.18) {
          const s = Math.sin((ph / 0.18) * Math.PI);
          const slot = Math.floor(t / cycle + hash(c * 3.3));
          const gx = x + (hash(slot + c) - 0.5) * 10, gy = y - 6 - hash(slot * 2 + c) * 10;
          ctx.globalAlpha = s;
          ctx.drawImage(g, gx - 4, gy - 4, 8, 8);
          ctx.strokeStyle = `rgba(255,255,255,${0.7 * s})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(gx - 5 * s, gy);
          ctx.lineTo(gx + 5 * s, gy);
          ctx.moveTo(gx, gy - 4 * s);
          ctx.lineTo(gx, gy + 4 * s);
          ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;
    }
  }

  // fireflies: points of light wandering low over the gardens, blinking on and off
  if (rec.fireflies) {
    const g = glowDot(rec.fireflies[0], rec.fireflies[1], rec.fireflies[2]);
    if (g) {
      const n = lite ? 22 : 48;
      for (let i = 0; i < n; i++) {
        const bx = hash(i * 1.7) * 1100 - 50, by = hash(i * 2.9) * 640 - 20;
        const x = bx + Math.sin(t * 0.4 + i) * 22 + Math.sin(t * 1.1 + i * 2) * 6;
        const y = by + Math.cos(t * 0.33 + i * 1.3) * 14;
        const blink = Math.max(0, Math.sin(t * (0.9 + hash(i * 4.2)) + i * 3));
        ctx.globalAlpha = blink * blink * (0.55 + 0.45 * (1 - daylight));
        ctx.drawImage(g, x - 4, y - 4, 8, 8);
      }
      ctx.globalAlpha = 1;
    }
  }

  // sun glints on water: brief cross-shaped sparkles
  if (rec.glints && daylight > 0.05) {
    ctx.lineCap = "round";
    data.lakes.forEach(([cx, cy, R], l) => {
      const per = lite ? 3 : 6;
      for (let i = 0; i < per; i++) {
        const cycle = 2.6 + hash(l * 31 + i) * 2.4;
        const phase = (t / cycle + hash(l * 7 + i * 13)) % 1;
        if (phase > 0.22) continue;
        const slot = Math.floor(t / cycle + hash(l * 7 + i * 13));
        const ang = hash(slot * 3.1 + i + l * 9) * Math.PI * 2;
        const dist = Math.sqrt(hash(slot * 5.7 + i * 2 + l)) * R * 0.6;
        const x = cx + Math.cos(ang) * dist, y = cy + Math.sin(ang) * dist * 0.75;
        const s = Math.sin((phase / 0.22) * Math.PI);
        const a = 0.7 * s * daylight;
        const len = 2 + 3.5 * s;
        ctx.strokeStyle = `rgba(240,248,255,${a})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(x - len, y);
        ctx.lineTo(x + len, y);
        ctx.moveTo(x, y - len * 0.8);
        ctx.lineTo(x, y + len * 0.8);
        ctx.stroke();
      }
    });
  }

  // heat over the forge channels: sparks spat up out of the molten rock
  if (rec.lavaHeat) {
    data.lakes.forEach(([cx, cy, R], l) => drawEmbers(ctx, cx, cy, timeMs, lite ? 4 : 9, l * 17 + 3 + R));
  }
  ctx.restore();

  // fire pits: flames, a smoke column leaning with the wind, sparks
  if (rec.fires) {
    data.fires.forEach(([x, y], i) => {
      drawFire(ctx, x, y - 1, timeMs, 0.42, i * 13 + 7);
      if (!lite) drawEmbers(ctx, x, y - 4, timeMs, 5, i * 7 + 1);
      const sm = puff(70, 66, 62);
      if (sm) {
        for (let k = 0; k < (lite ? 3 : 6); k++) {
          const life = 4.5;
          const ph = ((t + k * (life / 6) + i * 1.3) % life) / life;
          const r = 2.5 + ph * 9;
          ctx.globalAlpha = 0.32 * Math.sin(Math.PI * Math.min(1, ph * 1.2)) * (1 - ph * 0.5);
          ctx.drawImage(sm, x + ph * 18 - r, y - 8 - ph * 34 - r, r * 2, r * 2);
        }
        ctx.globalAlpha = 1;
      }
    });
  }
}
