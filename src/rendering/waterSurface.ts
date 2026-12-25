/**
 * ÁGUA QUE SE MEXE (Dec 2026) — the pools, moats and coasts of the realistic maps are baked into a
 * still picture, so on top of them we lay a moving surface: two layers of caustic ripples sliding
 * across each other, tinted per map, clipped to the exact shape of the water (a mask rendered from
 * the same scene). Lava pools get the volcano's crust and molten flow instead. Only light moves —
 * no outlines, no rings.
 */
import { AMBIENCE_DATA } from "./ambienceData";

type Mode = "water" | "lava";
interface Style {
  mode: Mode;
  /** tint of the ripple highlights */
  rgb: readonly [number, number, number];
  /** strength of the highlights */
  a: number;
  /** map units one ripple tile covers (bigger = slower, wider swells) */
  span: number;
  /** drift speed, map units per second */
  speed: number;
}
const STYLES: Readonly<Record<string, Style>> = {
  ANCIENT_FOREST: { mode: "water", rgb: [190, 225, 215], a: 0.2, span: 150, speed: 3 },
  // frozen ponds: no waves, only a slow cold sheen gliding over the ice
  FROZEN_TUNDRA: { mode: "water", rgb: [210, 235, 255], a: 0.12, span: 320, speed: 1.2 },
  DARK_RUINS: { mode: "water", rgb: [150, 170, 160], a: 0.13, span: 154, speed: 3 },
  ABYSS: { mode: "water", rgb: [170, 90, 255], a: 0.25, span: 242, speed: 2.2 },
  DWARVEN_UNDERCITY: { mode: "lava", rgb: [255, 140, 40], a: 1, span: 80, speed: 3 },
  FLOATING_ISLES: { mode: "water", rgb: [255, 255, 255], a: 0.12, span: 484, speed: 7 },
  LOST_SUN_TEMPLE: { mode: "water", rgb: [190, 240, 225], a: 0.18, span: 154, speed: 3 },
  CRYSTAL_SEA: { mode: "water", rgb: [120, 235, 255], a: 0.27, span: 176, speed: 2.6 },
  ABYSSAL_FORTRESS: { mode: "water", rgb: [90, 150, 255], a: 0.24, span: 242, speed: 2.2 },
  ASHEN_VALLEY: { mode: "water", rgb: [200, 190, 180], a: 0.11, span: 154, speed: 2.5 },
  MOON_GARDENS: { mode: "water", rgb: [170, 200, 255], a: 0.18, span: 154, speed: 2.5 },
  DEFILED_CATHEDRAL: { mode: "water", rgb: [255, 70, 55], a: 0.18, span: 176, speed: 1.8 },
  LEVIATHAN_COAST: { mode: "water", rgb: [210, 245, 245], a: 0.19, span: 198, speed: 4.5 },
};

export function hasWaterSurface(biomeId: string): boolean {
  return biomeId in STYLES && !!AMBIENCE_DATA[biomeId]?.boxes?.length;
}

const imgs = new Map<string, HTMLImageElement>();
function img(url: string): HTMLImageElement | null {
  if (typeof document === "undefined") return null;
  let im = imgs.get(url);
  if (!im) {
    im = new Image();
    im.src = `${(import.meta.env?.BASE_URL as string | undefined) ?? "/"}${url}`;
    imgs.set(url, im);
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

let off: HTMLCanvasElement | null = null;
const PX = 1.5; // detail of the moving surface, pixels per map unit

export function drawWaterSurface(ctx: CanvasRenderingContext2D, timeMs: number, lite: boolean, biomeId: string): void {
  const st = STYLES[biomeId];
  const boxes = AMBIENCE_DATA[biomeId]?.boxes;
  if (!st || !boxes) return;
  const mask = img(`sprites/ground/${biomeId.toLowerCase()}_water.webp`);
  const a = st.mode === "lava" ? img("textures/lava/lava_crust.webp") : img("textures/water/ripple.webp");
  const b = st.mode === "lava" ? img("textures/lava/lava_flow.webp") : a;
  if (!mask || !a || !b) return;
  if (!off) off = document.createElement("canvas");
  const g = off.getContext("2d");
  if (!g) return;
  const pa = g.createPattern(a, "repeat");
  const pb = g.createPattern(b, "repeat");
  if (!pa || !pb) return;
  const t = timeMs / 1000;
  const v = st.speed * PX;
  const [r, gg, bb] = st.rgb;
  ctx.save();
  for (const [bx, by, bw, bh] of boxes) {
    const w = Math.ceil(bw * PX);
    const h = Math.ceil(bh * PX);
    if (w <= 0 || h <= 0) continue;
    if (off.width < w) off.width = w;
    if (off.height < h) off.height = h;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "copy";
    if (st.mode === "lava") {
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.3);
      pa.setTransform(new DOMMatrix().translate(-bx * PX + t * v, -by * PX + t * v * 0.45).scale((st.span * PX) / 512));
      g.fillStyle = pa;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";
      pb.setTransform(new DOMMatrix().translate(-bx * PX - t * v * 2, -by * PX + t * v * 1.4).scale((120 * PX) / 512));
      g.fillStyle = pb;
      g.globalAlpha = 0.55 + 0.3 * pulse;
      g.fillRect(0, 0, w, h);
    } else {
      // two ripple sheets crossing at different scales and directions: the crossing makes the
      // caustics shift shape instead of just sliding, which is what reads as water moving
      const s1 = (st.span * PX) / 512;
      pa.setTransform(new DOMMatrix().translate(-bx * PX + t * v, -by * PX + t * v * 0.6).scale(s1));
      g.fillStyle = pa;
      g.fillRect(0, 0, w, h);
      if (!lite) {
        g.globalCompositeOperation = "lighter";
        pb.setTransform(new DOMMatrix().translate(-bx * PX - t * v * 0.8, -by * PX + t * v * 0.9).scale(s1 * 1.37).rotate(53));
        g.fillStyle = pb;
        g.globalAlpha = 0.7;
        g.fillRect(0, 0, w, h);
        g.globalAlpha = 1;
      }
      // tint the grey ripples
      g.globalCompositeOperation = "multiply";
      g.fillStyle = `rgb(${r},${gg},${bb})`;
      g.fillRect(0, 0, w, h);
    }
    // keep only the water
    g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-in";
    g.drawImage(mask, bx + 200, by + 120, bw, bh, 0, 0, w, h);
    ctx.globalCompositeOperation = st.mode === "lava" ? "source-over" : "lighter";
    ctx.globalAlpha = st.mode === "lava" ? 1 : st.a * (0.85 + 0.15 * Math.sin(t * 0.7 + bx));
    ctx.drawImage(off, 0, 0, w, h, bx, by, bw, bh);
  }
  ctx.restore();
}
