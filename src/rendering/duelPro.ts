/**
 * DUELO — ACABAMENTO PROFISSIONAL (Dec 2026, owner's call: "more professional,
 * reminding of Clash, with our own identity").
 *
 * Clash's readability and polish — a clean paved road with curbs, chunky
 * tower pads, clear team colours, soft shadows, bright warm light — dressed
 * in HORDE NOVA's identity: dark stone with gold trim, engraved runes and a
 * faint energy vein along the road.
 *
 * Everything that doesn't move is drawn ONCE into the board cache
 * (duelRenderer.board → paintProLane); per frame only the cheap bits run:
 * shadows, team rings, the empty-pad crystal glow and the health bars.
 */
import { LANE_SLOTS, LANE_W, lanePath, slotPos, type Pt, type Side } from "@/engine/DuelEngine";

export interface ProLook {
  /** Dark curb stones, their bevel highlight, the paving and an overlay tint that lifts the ground's colour. */
  curb: string;
  curbHi: string;
  pave: [number, number, number];
  tint: string;
  /** Rune / vein colour (r,g,b). */
  rune: string;
}

export const PRO_LOOK: Record<string, ProLook> = {
  ARENA_FOREST: { curb: "#2f2820", curbHi: "#76664e", pave: [168, 148, 112], tint: "rgba(120,190,70,0.22)", rune: "255,206,110" },
  ARENA_VOLCANO: { curb: "#221510", curbHi: "#5e3c2a", pave: [112, 80, 62], tint: "rgba(255,110,40,0.16)", rune: "255,140,60" },
  ARENA_TUNDRA: { curb: "#2c3640", curbHi: "#8a98a6", pave: [180, 192, 204], tint: "rgba(150,210,255,0.16)", rune: "160,220,255" },
  ARENA_ABYSS: { curb: "#1c1426", curbHi: "#4e3e60", pave: [104, 90, 126], tint: "rgba(170,90,255,0.16)", rune: "200,140,255" },
  ARENA_CRYSTAL: { curb: "#14262a", curbHi: "#3e7078", pave: [110, 150, 156], tint: "rgba(90,230,220,0.16)", rune: "120,255,235" },
};

/** Team colours: yours gold, the foe's crimson (r,g,b). */
export const TEAM_RGB = { you: "255,205,90", foe: "255,72,60" } as const;

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function strokeRoad(ctx: CanvasRenderingContext2D, path: readonly Pt[], width: number, style: string, dy = 0): void {
  ctx.beginPath();
  ctx.moveTo(path[0]!.x, path[0]!.y + dy);
  for (const p of path.slice(1)) ctx.lineTo(p.x, p.y + dy);
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

/** Walks the road polyline every `step` units, giving position and heading. */
function along(path: readonly Pt[], step: number, fn: (p: Pt, angle: number, i: number) => void): void {
  let carry = 0;
  let i = 0;
  for (let k = 0; k < path.length - 1; k++) {
    const a = path[k]!;
    const b = path[k + 1]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 0.001) continue;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    for (let d = carry; d < len; d += step) {
      const t = d / len;
      fn({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, ang, i++);
    }
    carry = (carry - len) % step;
    if (carry < 0) carry += step;
  }
}

const ROAD = 70;

/** Paints one lane's static finish into the board cache: light, the paved road and the tower pads. */
export function paintProLane(ctx: CanvasRenderingContext2D, side: Side, arenaId: string, laneH: number): void {
  const look = PRO_LOOK[arenaId] ?? PRO_LOOK.ARENA_FOREST!;
  const x0 = side * LANE_W;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, 0, LANE_W, laneH);
  ctx.clip();

  // 1) light and colour: a lifted, warmer ground (Clash-bright, still ours)
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = look.tint;
  ctx.fillRect(x0, 0, LANE_W, laneH);
  ctx.globalCompositeOperation = "soft-light";
  const sun = ctx.createRadialGradient(x0 + LANE_W * 0.2, laneH * 0.1, 30, x0 + LANE_W * 0.3, laneH * 0.2, LANE_W * 1.2);
  sun.addColorStop(0, "rgba(255,232,180,0.55)");
  sun.addColorStop(1, "rgba(255,232,180,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(x0, 0, LANE_W, laneH);
  ctx.globalCompositeOperation = "source-over";

  // 2) the paved road: shadow, curb, bevel, paving, cobbles, curb blocks and a faint rune vein
  const path = lanePath(side);
  strokeRoad(ctx, path, ROAD + 10, "rgba(0,0,0,0.38)", 5);
  strokeRoad(ctx, path, ROAD, look.curb);
  strokeRoad(ctx, path, ROAD - 8, look.curbHi);
  const [r, g, b] = look.pave;
  strokeRoad(ctx, path, ROAD - 14, `rgb(${r * 0.72},${g * 0.72},${b * 0.72})`);
  const lanes = [-21, -7, 7, 21];
  along(path, 13, (p, ang, i) => {
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    lanes.forEach((off, row) => {
      const shift = row % 2 ? 6.5 : 0;
      const px = p.x + nx * off + Math.cos(ang) * shift;
      const py = p.y + ny * off + Math.sin(ang) * shift;
      const v = 0.86 + hash(i * 7 + row + side * 991) * 0.24;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = `rgb(${Math.min(255, r * v)},${Math.min(255, g * v)},${Math.min(255, b * v)})`;
      ctx.beginPath();
      ctx.roundRect(-5.6, -5.2, 11.2, 10.4, 3);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.10)";
      ctx.fillRect(-4.4, -4.6, 8.8, 2);
      ctx.restore();
    });
    // curb blocks on both edges
    for (const s of [-1, 1]) {
      const px = p.x + nx * s * (ROAD / 2 - 3);
      const py = p.y + ny * s * (ROAD / 2 - 3);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = look.curb;
      ctx.fillRect(-5.5, -3.5, 11, 7);
      ctx.fillStyle = look.curbHi;
      ctx.fillRect(-5.5, -3.5, 11, 1.6);
      ctx.restore();
    }
  });
  // the energy vein down the middle of the road
  ctx.globalCompositeOperation = "lighter";
  strokeRoad(ctx, path, 6, `rgba(${look.rune},0.07)`);
  strokeRoad(ctx, path, 2, `rgba(${look.rune},0.16)`);
  ctx.globalCompositeOperation = "source-over";

  // 3) tower pads: carved hex stone, gold rim, engraved rune ring
  LANE_SLOTS.forEach((_, i) => drawPad(ctx, slotPos(side, i), look));
  ctx.restore();
}

function hexPath(ctx: CanvasRenderingContext2D, c: Pt, r: number, squash = 0.78): void {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI / 3) * k + Math.PI / 6;
    const x = c.x + Math.cos(a) * r;
    const y = c.y + Math.sin(a) * r * squash;
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawPad(ctx: CanvasRenderingContext2D, c: Pt, look: ProLook): void {
  // drop shadow
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  hexPath(ctx, { x: c.x + 3, y: c.y + 7 }, 40);
  ctx.fill();
  // side wall (thickness)
  ctx.fillStyle = look.curb;
  hexPath(ctx, { x: c.x, y: c.y + 6 }, 40);
  ctx.fill();
  // top
  const g = ctx.createLinearGradient(c.x - 30, c.y - 30, c.x + 30, c.y + 30);
  g.addColorStop(0, "#6c6256");
  g.addColorStop(1, "#3a332b");
  ctx.fillStyle = g;
  hexPath(ctx, c, 40);
  ctx.fill();
  // gold rim
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = "#d8a84a";
  hexPath(ctx, c, 38.5);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255,240,190,0.55)";
  hexPath(ctx, { x: c.x, y: c.y - 1 }, 36.5);
  ctx.stroke();
  // engraved rune ring
  ctx.strokeStyle = `rgba(${look.rune},0.55)`;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, 24, 24 * 0.78, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI / 3) * k;
    ctx.fillStyle = `rgba(${look.rune},0.75)`;
    ctx.fillRect(c.x + Math.cos(a) * 30 - 1.2, c.y + Math.sin(a) * 30 * 0.78 - 1.2, 2.4, 2.4);
  }
}

/** Per frame on an empty pad you can build on: a small crystal core breathing in the middle. */
export function drawPadCore(ctx: CanvasRenderingContext2D, c: Pt, arenaId: string, timeMs: number, bright: boolean): void {
  const look = PRO_LOOK[arenaId] ?? PRO_LOOK.ARENA_FOREST!;
  const k = 0.55 + 0.45 * Math.sin(timeMs / 420 + c.x * 0.01);
  const glow = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, 20);
  glow.addColorStop(0, `rgba(${look.rune},${(bright ? 0.55 : 0.28) * k})`);
  glow.addColorStop(1, `rgba(${look.rune},0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, 20, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255,250,230,${0.5 + 0.4 * k})`;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - 7);
  ctx.lineTo(c.x + 4, c.y);
  ctx.lineTo(c.x, c.y + 5);
  ctx.lineTo(c.x - 4, c.y);
  ctx.closePath();
  ctx.fill();
}

/** A soft contact shadow and the team ring under a unit, tower or castle. */
export function drawTeamBase(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, team: "you" | "foe", strong = false): void {
  ctx.fillStyle = "rgba(0,0,0,0.38)";
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 3, r, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(${TEAM_RGB[team]},${strong ? 0.95 : 0.75})`;
  ctx.lineWidth = strong ? 3 : 2;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** Clash-style health bar: a dark rounded pill with the team colour. */
export function drawTeamHpBar(ctx: CanvasRenderingContext2D, x: number, y: number, frac: number, team: "you" | "foe", wide = 34): void {
  const w = wide;
  const h = 6;
  ctx.fillStyle = "rgba(10,6,4,0.85)";
  ctx.beginPath();
  ctx.roundRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3, 4);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 0) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    if (team === "you") {
      g.addColorStop(0, "#ffe9a0");
      g.addColorStop(1, "#d08a1c");
    } else {
      g.addColorStop(0, "#ff8a76");
      g.addColorStop(1, "#b01c14");
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y, fw, h, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(x - w / 2 + 1, y + 1, Math.max(0, fw - 2), 1.4);
  }
}
