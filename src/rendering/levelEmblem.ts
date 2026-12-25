/**
 * NÍVEL DAS TORRES — the forged emblem beside each tower's base.
 *
 * A heraldic shield in real metal: a bevelled rim (bronze → silver → gold, and a glowing gold with a
 * crown at the max level), riveted, an enamelled plate in the tower's element colour with its sigil
 * engraved at the top, the level struck in metal in the middle and four notches at the bottom that
 * fill every 5 levels inside the current metal. Drawn once per (tower type, level) and cached; both
 * the 3D overlay (as a sprite texture) and the plain 2D renderer draw the same picture.
 */
import { MAX_TOWER_LEVEL } from "../config/towerStats";

export type EmblemTower = "IRONWOOD" | "INFERNO" | "FROSTBORN" | "STORMCALLER";

export const EMBLEM_W = 160;
export const EMBLEM_H = 200;

interface Metal {
  /** light → mid → dark stops of the metal */
  hi: string;
  mid: string;
  lo: string;
  /** colour of the engraved lines */
  line: string;
  tierStart: number;
}
function metalFor(level: number): Metal & { max: boolean } {
  if (level >= MAX_TOWER_LEVEL) return { hi: "#fff6c8", mid: "#f1c350", lo: "#8a5a12", line: "#fff0b0", tierStart: MAX_TOWER_LEVEL, max: true };
  if (level >= 40) return { hi: "#fff0b8", mid: "#d9a63a", lo: "#6e4710", line: "#ffe08a", tierStart: 40, max: false };
  if (level >= 20) return { hi: "#ffffff", mid: "#aab4bf", lo: "#4b535c", line: "#e9eef3", tierStart: 20, max: false };
  return { hi: "#f6cf9c", mid: "#a8683a", lo: "#4a2814", line: "#f0c08a", tierStart: 1, max: false };
}

/** enamel colours per element: bright core, deep edge */
const ENAMEL: Record<EmblemTower, [string, string]> = {
  IRONWOOD: ["#4f7a2c", "#0f1a08"],
  INFERNO: ["#a8381a", "#240703"],
  FROSTBORN: ["#2f6f9c", "#06131f"],
  STORMCALLER: ["#5e3ca6", "#110822"],
};

function shieldPath(g: CanvasRenderingContext2D, inset: number): void {
  const l = 14 + inset;
  const r = EMBLEM_W - 14 - inset;
  const t = 26 + inset;
  const cx = EMBLEM_W / 2;
  const bottom = EMBLEM_H - 10 - inset * 1.25;
  g.beginPath();
  // a slightly peaked top with notched shoulders
  g.moveTo(l, t + 10);
  g.lineTo(l + 10, t);
  g.quadraticCurveTo(cx - 22, t + 4, cx, t - 6 + inset * 0.3);
  g.quadraticCurveTo(cx + 22, t + 4, r - 10, t);
  g.lineTo(r, t + 10);
  g.lineTo(r, t + 70 - inset * 0.3);
  g.bezierCurveTo(r, bottom - 48, cx + 30, bottom - 14, cx, bottom);
  g.bezierCurveTo(cx - 30, bottom - 14, l, bottom - 48, l, t + 70 - inset * 0.3);
  g.closePath();
}

function sigil(g: CanvasRenderingContext2D, type: EmblemTower, x: number, y: number, s: number): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  switch (type) {
    case "IRONWOOD": // an arrowhead with fletching
      g.moveTo(0, -12);
      g.lineTo(6, -3);
      g.lineTo(2, -3);
      g.lineTo(2, 7);
      g.lineTo(6, 12);
      g.lineTo(0, 9);
      g.lineTo(-6, 12);
      g.lineTo(-2, 7);
      g.lineTo(-2, -3);
      g.lineTo(-6, -3);
      g.closePath();
      break;
    case "INFERNO": // a flame
      g.moveTo(0, -13);
      g.bezierCurveTo(4, -6, 10, -2, 9, 5);
      g.bezierCurveTo(8, 11, 3, 13, 0, 13);
      g.bezierCurveTo(-3, 13, -8, 11, -9, 5);
      g.bezierCurveTo(-10, 0, -5, -3, -4, -8);
      g.bezierCurveTo(-2, -4, -1, -2, 0, 0);
      g.bezierCurveTo(2, -4, 1, -8, 0, -13);
      g.closePath();
      break;
    case "FROSTBORN": // a snow crystal: three bars with barbs
      for (let i = 0; i < 3; i++) {
        g.save();
        g.rotate((i * Math.PI) / 3);
        g.rect(-1.4, -12, 2.8, 24);
        for (const sgn of [-1, 1]) {
          g.moveTo(0, sgn * 7);
          g.lineTo(4, sgn * 10);
          g.lineTo(3, sgn * 11.5);
          g.lineTo(0, sgn * 9);
          g.lineTo(-3, sgn * 11.5);
          g.lineTo(-4, sgn * 10);
          g.closePath();
        }
        g.restore();
      }
      break;
    case "STORMCALLER": // a lightning bolt
      g.moveTo(3, -13);
      g.lineTo(-7, 2);
      g.lineTo(-1, 2);
      g.lineTo(-4, 13);
      g.lineTo(7, -3);
      g.lineTo(1, -3);
      g.closePath();
      break;
  }
  g.restore();
}

function crown(g: CanvasRenderingContext2D, m: Metal): void {
  const cx = EMBLEM_W / 2;
  g.save();
  g.beginPath();
  g.moveTo(cx - 26, 26);
  g.lineTo(cx - 30, 6);
  g.lineTo(cx - 15, 16);
  g.lineTo(cx, 0);
  g.lineTo(cx + 15, 16);
  g.lineTo(cx + 30, 6);
  g.lineTo(cx + 26, 26);
  g.closePath();
  const cg = g.createLinearGradient(0, 0, 0, 26);
  cg.addColorStop(0, m.hi);
  cg.addColorStop(0.6, m.mid);
  cg.addColorStop(1, m.lo);
  g.fillStyle = cg;
  g.shadowColor = "rgba(255,200,80,0.9)";
  g.shadowBlur = 10;
  g.fill();
  g.shadowBlur = 0;
  g.lineWidth = 1.5;
  g.strokeStyle = "rgba(40,22,4,0.9)";
  g.stroke();
  // three gems on the crown
  for (const [x, y, c] of [
    [cx, 11, "#ff3b5c"],
    [cx - 18, 17, "#4fd1ff"],
    [cx + 18, 17, "#4fd1ff"],
  ] as const) {
    const gg = g.createRadialGradient(x - 1, y - 1, 0.5, x, y, 4);
    gg.addColorStop(0, "#ffffff");
    gg.addColorStop(0.35, c);
    gg.addColorStop(1, "#200010");
    g.fillStyle = gg;
    g.beginPath();
    g.arc(x, y, 3.6, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

const cache = new Map<string, HTMLCanvasElement>();

/** The emblem for a tower type at a level, as a canvas (EMBLEM_W × EMBLEM_H), cached. */
export function levelEmblem(level: number, type: EmblemTower): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const key = `${type}:${level}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = EMBLEM_W;
  c.height = EMBLEM_H;
  const g = c.getContext("2d");
  if (!g) return null;
  const m = metalFor(level);
  const cx = EMBLEM_W / 2;

  // shadow under the whole emblem (and a warm halo at the max level)
  g.save();
  shieldPath(g, 0);
  g.shadowColor = m.max ? "rgba(255,196,70,0.95)" : "rgba(0,0,0,0.7)";
  g.shadowBlur = m.max ? 18 : 8;
  g.shadowOffsetY = m.max ? 0 : 3;
  g.fillStyle = m.lo;
  g.fill();
  g.restore();

  // the metal rim: a diagonal light, then a bevel (light upper-left edge, dark lower-right edge)
  shieldPath(g, 0);
  const rim = g.createLinearGradient(0, 16, EMBLEM_W * 0.6, EMBLEM_H);
  rim.addColorStop(0, m.hi);
  rim.addColorStop(0.35, m.mid);
  rim.addColorStop(0.7, m.lo);
  rim.addColorStop(1, m.mid);
  g.fillStyle = rim;
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = "rgba(15,8,2,0.95)";
  g.stroke();
  g.save();
  shieldPath(g, 0);
  g.clip();
  g.lineWidth = 3;
  g.strokeStyle = "rgba(255,255,255,0.35)";
  g.translate(1.5, 1.5);
  shieldPath(g, 1);
  g.stroke();
  g.restore();

  // rivets on the rim
  const rivets: [number, number][] = [
    [26, 38],
    [EMBLEM_W - 26, 38],
    [20, 104],
    [EMBLEM_W - 20, 104],
    [cx, EMBLEM_H - 22],
  ];
  for (const [x, y] of rivets) {
    const rg = g.createRadialGradient(x - 1.2, y - 1.2, 0.3, x, y, 4);
    rg.addColorStop(0, m.hi);
    rg.addColorStop(0.6, m.mid);
    rg.addColorStop(1, "#140a02");
    g.fillStyle = rg;
    g.beginPath();
    g.arc(x, y, 3.6, 0, Math.PI * 2);
    g.fill();
  }

  // the enamelled plate
  shieldPath(g, 11);
  g.fillStyle = "#0b0604";
  g.fill();
  shieldPath(g, 13);
  const [core, edge] = ENAMEL[type];
  const pg = g.createRadialGradient(cx, 70, 6, cx, 96, 92);
  pg.addColorStop(0, core);
  pg.addColorStop(1, edge);
  g.fillStyle = pg;
  g.fill();
  // a faint brushed grain on the enamel
  g.save();
  shieldPath(g, 13);
  g.clip();
  g.globalAlpha = 0.07;
  g.strokeStyle = "#ffffff";
  g.lineWidth = 1;
  for (let y = 30; y < EMBLEM_H; y += 3) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(EMBLEM_W, y - 10);
    g.stroke();
  }
  g.globalAlpha = 1;
  // inner shadow along the top of the plate
  const ish = g.createLinearGradient(0, 36, 0, 70);
  ish.addColorStop(0, "rgba(0,0,0,0.55)");
  ish.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = ish;
  g.fillRect(0, 30, EMBLEM_W, 40);
  g.restore();
  // engraved line inside the plate
  shieldPath(g, 19);
  g.lineWidth = 1.2;
  g.strokeStyle = m.line;
  g.globalAlpha = 0.45;
  g.stroke();
  g.globalAlpha = 1;

  // the element's sigil, struck in the metal
  sigil(g, type, cx, 58, 1.05);
  const sg = g.createLinearGradient(0, 44, 0, 72);
  sg.addColorStop(0, m.hi);
  sg.addColorStop(1, m.lo);
  g.fillStyle = sg;
  g.shadowColor = "rgba(0,0,0,0.8)";
  g.shadowBlur = 3;
  g.shadowOffsetY = 1.5;
  g.fill();
  g.shadowColor = "transparent";

  // the level, struck in metal
  const text = String(level);
  g.font = `900 ${text.length > 1 ? 60 : 68}px Georgia, "Times New Roman", serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const ty = 110;
  g.lineJoin = "round";
  g.lineWidth = 10;
  g.strokeStyle = "rgba(10,5,2,0.95)";
  g.strokeText(text, cx, ty + 1);
  const ng = g.createLinearGradient(0, ty - 26, 0, ty + 26);
  ng.addColorStop(0, "#ffffff");
  ng.addColorStop(0.45, m.hi);
  ng.addColorStop(0.55, m.mid);
  ng.addColorStop(1, m.hi);
  g.fillStyle = ng;
  g.fillText(text, cx, ty);
  g.lineWidth = 1;
  g.strokeStyle = "rgba(255,255,255,0.45)";
  g.strokeText(text, cx - 0.6, ty - 0.8);

  // four notches: one more every 5 levels inside this metal (all lit at the max level)
  const filled = m.max ? 4 : Math.min(4, Math.floor((level - m.tierStart) / 5) + 1);
  for (let i = 0; i < 4; i++) {
    const x = cx - 27 + i * 18;
    const y = 152;
    g.beginPath();
    g.moveTo(x, y - 6);
    g.lineTo(x + 5, y);
    g.lineTo(x, y + 6);
    g.lineTo(x - 5, y);
    g.closePath();
    if (i < filled) {
      const dg = g.createLinearGradient(0, y - 6, 0, y + 6);
      dg.addColorStop(0, m.hi);
      dg.addColorStop(1, m.mid);
      g.fillStyle = dg;
      if (m.max) {
        g.shadowColor = "rgba(255,210,90,0.95)";
        g.shadowBlur = 6;
      }
      g.fill();
      g.shadowColor = "transparent";
    } else {
      g.fillStyle = "rgba(0,0,0,0.55)";
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = "rgba(255,255,255,0.18)";
      g.stroke();
    }
  }

  // a sheen across the whole face
  g.save();
  shieldPath(g, 0);
  g.clip();
  const sh = g.createLinearGradient(0, 0, EMBLEM_W, EMBLEM_H * 0.7);
  sh.addColorStop(0.25, "rgba(255,255,255,0)");
  sh.addColorStop(0.4, "rgba(255,255,255,0.16)");
  sh.addColorStop(0.5, "rgba(255,255,255,0)");
  g.fillStyle = sh;
  g.fillRect(0, 0, EMBLEM_W, EMBLEM_H);
  g.restore();

  if (m.max) crown(g, m);
  cache.set(key, c);
  return c;
}
