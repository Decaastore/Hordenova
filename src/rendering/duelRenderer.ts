import { activeKillFx, drawKillFx } from "./duelLooks";
import { drawBackground, drawDecoration, drawPath, drawSlot } from "./MapRenderer";
import { drawRiftPortal } from "./riftPortal";
import { getBiome } from "./biomes";
import type { Decoration, DecorationKind } from "./mapDecorations";
import type { TowerSlotDefinition } from "@/data/mapWhisperingWoods";
import { drawFrozenOverlay, drawJammed, drawRageAura, drawShieldBubble, drawSpellAir, drawSpellGround } from "./duelSpells";
import { CASTLE_AT, LANE_H, LANE_SLOTS, LANE_W, lanePath, slotPos, type DuelSnapshot, type Pt, type Side } from "@/engine/DuelEngine";
import { MAX_DUEL_TOWER_LEVEL } from "@/config/duel";
import { drawEnemy, drawTower } from "./EntityRenderer";
import { getCastleSprite } from "./castleSprites";
import { drawPadCore, drawTeamBase, drawTeamHpBar, paintProLane } from "./duelPro";

/**
 * DUELO — the board: two lanes on the arena's own ground, a paved road with
 * its stones, stone plinths for towers, a portal where creatures come in,
 * a carved wall with torches between the lanes, travelling projectiles,
 * death puffs and castle hits. Purely visual; reads only the snapshot.
 */

export const DUEL_W = LANE_W * 2;
export const DUEL_H = LANE_H;

interface ArenaLook {
  ground: [string, string];
  road: [string, string, string];
  stone: [string, string];
  portal: string;
  mote: string;
  moteKind: "leaf" | "ember" | "snow" | "wisp";
}

const LOOK: Record<string, ArenaLook> = {
  ARENA_FOREST: { ground: ["#1d2a15", "#0d1409"], road: ["#3b2a1a", "#7a5a38", "#8f6c46"], stone: ["#9a8462", "#5e4c34"], portal: "150,90,255", mote: "170,220,110", moteKind: "leaf" },
  ARENA_VOLCANO: { ground: ["#2e1810", "#120806"], road: ["#2a1810", "#5e3a26", "#734a30"], stone: ["#7a5a48", "#3e2a20"], portal: "255,110,40", mote: "255,150,60", moteKind: "ember" },
  ARENA_TUNDRA: { ground: ["#1a2632", "#0b1218"], road: ["#2a3038", "#5e6874", "#76828e"], stone: ["#a8b4c0", "#5a6470"], portal: "120,200,255", mote: "235,245,255", moteKind: "snow" },
  ARENA_ABYSS: { ground: ["#1e1729", "#0b0812"], road: ["#1e1626", "#4a3a58", "#5c4a6c"], stone: ["#7a6a8c", "#3a2e48"], portal: "200,80,255", mote: "200,140,255", moteKind: "wisp" },
};

const SHOT: Record<string, { rgb: string; speed: number }> = {
  IRONWOOD: { rgb: "255,226,160", speed: 1 },
  INFERNO: { rgb: "255,120,40", speed: 0.8 },
  FROSTBORN: { rgb: "150,225,255", speed: 0.9 },
  STORMCALLER: { rgb: "196,150,255", speed: 1 },
};

// ── cached images ───────────────────────────────────────────────────────
const duelGroundCache = new Map<string, HTMLImageElement>();
/** The Duel arena's baked ground (public/sprites/duel/<biome>.webp), once loaded. */
export function duelGround(biome: string): HTMLImageElement | null {
  const key = biome.toLowerCase();
  let img = duelGroundCache.get(key);
  if (!img) {
    img = new Image();
    img.src = `${(import.meta.env?.BASE_URL ?? "/").replace(/\/?$/, "/")}sprites/duel/${key}.webp`;
    duelGroundCache.set(key, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

const groundCache = new Map<string, HTMLImageElement>();
function groundImage(biome: string): HTMLImageElement | null {
  const key = biome.toLowerCase();
  let img = groundCache.get(key);
  if (!img) {
    img = new Image();
    img.src = `${(import.meta.env?.BASE_URL ?? "/").replace(/\/?$/, "/")}sprites/ground/${key}.webp`;
    groundCache.set(key, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/**
 * The static part of the board, drawn once per arena into an offscreen
 * canvas with the main game's own map pieces: the biome's ground, its
 * organic road, and scenery (trees, rocks, grass…) kept clear of the roads,
 * the tower spots and the castles.
 */
const boardCache = new Map<string, HTMLCanvasElement>();
function board(arenaId: string, biomeId: string): HTMLCanvasElement | null {
  const baked = duelGround(biomeId);
  const key = `${arenaId}:${biomeId}:${baked ? "baked" : "drawn"}:pro`;
  const hit = boardCache.get(key);
  if (hit) return hit;
  const biome = getBiome(biomeId);
  const cv = document.createElement("canvas");
  cv.width = DUEL_W;
  cv.height = DUEL_H;
  const ctx = cv.getContext("2d")!;
  // the arena's baked ground (same 3D-lit terrain, road, platforms and portal rim as the main game's maps)
  if (baked) {
    for (const side of [0, 1] as Side[]) ctx.drawImage(baked, side * LANE_W, 0, LANE_W, DUEL_H);
    for (const side of [0, 1] as Side[]) {
      const x0 = side * LANE_W;
      const v = ctx.createRadialGradient(x0 + LANE_W / 2, DUEL_H * 0.55, 200, x0 + LANE_W / 2, DUEL_H * 0.55, 560);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.22)");
      ctx.fillStyle = v;
      ctx.fillRect(x0, 0, LANE_W, DUEL_H);
    }
    // the professional finish: light, paved road, carved tower pads (duelPro.ts)
    for (const side of [0, 1] as Side[]) paintProLane(ctx, side, arenaId, DUEL_H);
    drawWall(ctx);
    boardCache.set(key, cv);
    return cv;
  }
  drawBackground(ctx, biome, { x0: 0, y0: 0, x1: DUEL_W, y1: DUEL_H });
  const ground = groundImage(biomeId);
  if (ground) {
    // a light wash of the biome's painted ground for texture
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.globalCompositeOperation = "overlay";
    ctx.drawImage(ground, 0, 0, ground.naturalWidth, ground.naturalWidth * (DUEL_H / DUEL_W), 0, 0, DUEL_W, DUEL_H);
    ctx.restore();
  }
  for (const side of [0, 1] as Side[]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(side * LANE_W, 0, LANE_W, DUEL_H);
    ctx.clip();
    drawPath(ctx, lanePath(side), biome);
    ctx.restore();
  }
  for (const d of duelDecorations(biomeId)) drawDecoration(ctx, d, biome, 0);
  // soft vignette per lane
  for (const side of [0, 1] as Side[]) {
    const x0 = side * LANE_W;
    const v = ctx.createRadialGradient(x0 + LANE_W / 2, DUEL_H * 0.55, 160, x0 + LANE_W / 2, DUEL_H * 0.55, 560);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.fillStyle = v;
    ctx.fillRect(x0, 0, LANE_W, DUEL_H);
  }
  drawWall(ctx);
  if (ground) boardCache.set(key, cv);
  return cv;
}

function distToPath(p: Pt, path: readonly Pt[]): number {
  let best = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]!;
    const b = path[i + 1]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t)));
  }
  return best;
}

/** Scenery for the Duel board — the biome's own kinds of props, placed off the roads and tower spots. */
function duelDecorations(biomeId: string): Decoration[] {
  const r = seeded(biomeId.length * 31 + 7);
  const kinds: DecorationKind[] =
    biomeId === "VOLCANIC_WASTES"
      ? ["ROCK", "ROCK", "FISSURE", "ROCK", "TORCH", "GRASS"]
      : biomeId === "FROZEN_TUNDRA"
        ? ["TREE", "ROCK", "CRYSTAL", "TREE", "GRASS", "ROCK"]
        : biomeId === "ABYSS"
          ? ["CRYSTAL", "ROCK", "RUIN", "CRYSTAL", "ROOT", "TORCH"]
          : ["TREE", "TREE", "ROCK", "GRASS", "FLOWER", "TREE", "ROOT", "GRASS"];
  const out: Decoration[] = [];
  for (const side of [0, 1] as Side[]) {
    const path = lanePath(side);
    let tries = 0;
    let placed = 0;
    while (placed < 46 && tries < 2400) {
      tries++;
      const p = { x: side * LANE_W + 18 + r() * (LANE_W - 36), y: 56 + r() * (DUEL_H - 70) };
      if (Math.abs(p.x - LANE_W) < 34) continue;
      if (distToPath(p, path) < 46) continue;
      if (LANE_SLOTS.some((_, i) => Math.hypot(slotPos(side, i).x - p.x, slotPos(side, i).y - p.y) < 50)) continue;
      if (Math.hypot(CASTLE_AT.x + side * LANE_W - p.x, CASTLE_AT.y - p.y) < 120) continue;
      if (out.some((d) => Math.hypot(d.position.x - p.x, d.position.y - p.y) < 24)) continue;
      // big trees frame the outer edges; small props fill between the roads
      const edge = Math.min(p.x - side * LANE_W, (side + 1) * LANE_W - p.x) < 90 || p.y < 90;
      const kind = edge && kinds.includes("TREE") && r() < 0.7 ? "TREE" : kinds[Math.floor(r() * kinds.length)]!;
      if (kind === "TREE" && distToPath(p, path) < 62) continue;
      out.push({ kind, position: p, scale: kind === "TREE" ? 1.05 + r() * 0.65 : 0.9 + r() * 0.6, rotation: r() * Math.PI * 2, variant: Math.floor(r() * 4) });
      placed++;
    }
  }
  return out.sort((a, b) => a.position.y - b.position.y);
}

function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}



function drawWall(ctx: CanvasRenderingContext2D): void {
  const x = LANE_W;
  const g = ctx.createLinearGradient(x - 14, 0, x + 14, 0);
  g.addColorStop(0, "#1a140e");
  g.addColorStop(0.3, "#4a3c2c");
  g.addColorStop(0.5, "#6a5840");
  g.addColorStop(0.7, "#4a3c2c");
  g.addColorStop(1, "#1a140e");
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(x - 20, 0, 40, DUEL_H);
  ctx.fillStyle = g;
  ctx.fillRect(x - 13, 0, 26, DUEL_H);
  // block joints
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = 1.5;
  for (let y = 0; y < DUEL_H; y += 22) {
    ctx.beginPath();
    ctx.moveTo(x - 13, y);
    ctx.lineTo(x + 13, y);
    ctx.stroke();
    const jx = (y / 22) % 2 ? x - 3 : x + 4;
    ctx.beginPath();
    ctx.moveTo(jx, y);
    ctx.lineTo(jx, y + 22);
    ctx.stroke();
  }
}

const TORCH_YS = [90, 250, 410, 560];

function drawTorches(ctx: CanvasRenderingContext2D, timeMs: number): void {
  for (const [i, y] of TORCH_YS.entries()) {
    const f = 0.75 + 0.25 * Math.sin(timeMs / 90 + i * 2.1) * Math.sin(timeMs / 37 + i);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(LANE_W, y, 2, LANE_W, y, 70 * f);
    g.addColorStop(0, `rgba(255,190,90,${0.45 * f})`);
    g.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(LANE_W, y, 70 * f, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#2a1c10";
    ctx.fillRect(LANE_W - 3, y, 6, 14);
    ctx.fillStyle = `rgba(255,${180 + 40 * f},90,1)`;
    ctx.beginPath();
    ctx.ellipse(LANE_W, y - 3, 4 * f, 8 * f, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,250,210,0.9)";
    ctx.beginPath();
    ctx.ellipse(LANE_W, y - 1, 2, 4 * f, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}


function drawPlinth(ctx: CanvasRenderingContext2D, p: Pt, empty: boolean, highlight: number): void {
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 10, 33, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(0, p.y - 6, 0, p.y + 16);
  g.addColorStop(0, "#8a8070");
  g.addColorStop(1, "#3c362e");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 8, 31, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6e665a";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 5, 29, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.stroke();
  if (empty) {
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 5, 18, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (highlight > 0) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = `rgba(255,214,120,${highlight})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 5, 29, 11.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,214,120,${highlight * 0.25})`;
    ctx.fill();
    ctx.restore();
  }
}

function drawMotes(ctx: CanvasRenderingContext2D, look: ArenaLook, timeMs: number): void {
  ctx.save();
  ctx.globalCompositeOperation = look.moteKind === "snow" ? "source-over" : "lighter";
  for (let i = 0; i < 46; i++) {
    const period = 9000 + (i % 7) * 1300;
    const t = ((timeMs + i * 1777) % period) / period;
    const baseX = (i * 263) % DUEL_W;
    const fall = look.moteKind === "ember" || look.moteKind === "wisp" ? -1 : 1;
    const y = fall > 0 ? t * (DUEL_H + 40) - 20 : DUEL_H + 20 - t * (DUEL_H + 40);
    const x = baseX + Math.sin(t * Math.PI * 4 + i) * 22;
    const a = Math.sin(t * Math.PI) * (look.moteKind === "snow" ? 0.7 : 0.55);
    ctx.fillStyle = `rgba(${look.mote},${a})`;
    ctx.beginPath();
    if (look.moteKind === "leaf") ctx.ellipse(x, y, 3, 1.5, t * 12 + i, 0, Math.PI * 2);
    else ctx.arc(x, y, look.moteKind === "snow" ? 1.8 : 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function lerp(a: Pt, b: Pt, t: number): Pt {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function drawShots(ctx: CanvasRenderingContext2D, snap: DuelSnapshot): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const s of snap.shots) {
    const age = (snap.timeMs - s.at) / 400;
    const look = SHOT[s.type] ?? SHOT.IRONWOOD!;
    const from = { x: s.from.x, y: s.from.y - 40 };
    const to = { x: s.to.x, y: s.to.y - 10 };
    if (s.type === "STORMCALLER") {
      // jagged bolt that fades
      const pts = [from, to, ...(s.hops ?? []).map((h) => ({ x: h.x, y: h.y - 10 }))];
      ctx.strokeStyle = `rgba(${look.rgb},${0.95 * (1 - age)})`;
      ctx.lineWidth = 3;
      ctx.shadowColor = `rgba(${look.rgb},1)`;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(pts[0]!.x, pts[0]!.y);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]!;
        const b = pts[i]!;
        for (let k = 1; k <= 5; k++) {
          const m = lerp(a, b, k / 5);
          const j = k === 5 ? 0 : (Math.sin(s.at * 0.013 + k * 7.1 + i) * 9);
          ctx.lineTo(m.x + j, m.y - j * 0.6);
        }
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      continue;
    }
    const travel = Math.min(1, age / (0.45 / look.speed));
    const head = lerp(from, to, travel);
    const tail = lerp(from, to, Math.max(0, travel - 0.25));
    if (travel < 1) {
      const g = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
      g.addColorStop(0, `rgba(${look.rgb},0)`);
      g.addColorStop(1, `rgba(${look.rgb},0.95)`);
      ctx.strokeStyle = g;
      ctx.lineWidth = s.type === "INFERNO" ? 7 : s.type === "FROSTBORN" ? 4 : 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(head.x, head.y);
      ctx.stroke();
      ctx.fillStyle = `rgba(${look.rgb},1)`;
      ctx.beginPath();
      ctx.arc(head.x, head.y, s.type === "INFERNO" ? 6 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // impact
      const k = (age - 0.45 / look.speed) / (1 - 0.45 / look.speed);
      const rad = s.type === "INFERNO" ? 16 + 34 * k : 6 + 14 * k;
      const g = ctx.createRadialGradient(to.x, to.y, 0, to.x, to.y, rad);
      g.addColorStop(0, `rgba(${look.rgb},${0.8 * (1 - k)})`);
      g.addColorStop(1, `rgba(${look.rgb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(to.x, to.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDeaths(ctx: CanvasRenderingContext2D, snap: DuelSnapshot): void {
  ctx.save();
  const fx = activeKillFx();
  for (const d of snap.deaths) {
    const k = (snap.timeMs - d.at) / 900;
    if (fx) drawKillFx(ctx, fx, d.x, d.y, k, d.at % 997, d.big);
    const r = (d.big ? 26 : 14) * (0.6 + k);
    ctx.fillStyle = `rgba(30,24,20,${0.55 * (1 - k)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y - 4 - k * 10, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = `rgba(255,200,140,${0.5 * (1 - k)})`;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + d.at;
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(a) * r * 1.1, d.y - 6 + Math.sin(a) * r * 0.6 - k * 18, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.restore();
}

function drawCastle(ctx: CanvasRenderingContext2D, side: Side, biome: string, snap: DuelSnapshot, timeMs: number): void {
  const cx = CASTLE_AT.x + side * LANE_W;
  const cy = CASTLE_AT.y;
  const img = getCastleSprite(biome, 3) ?? getCastleSprite(biome, 2);
  const last = snap.breaches.filter((b) => b.side === side).pop();
  const k = last ? (snap.timeMs - last.at) / 1200 : 1;
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 22, 92, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  if (img) {
    const size = 210;
    const shake = k < 0.25 ? Math.sin(timeMs / 18) * 3 * (1 - k * 4) : 0;
    ctx.save();
    if (k < 0.3) ctx.filter = `brightness(${1 + 1.2 * (1 - k / 0.3)}) saturate(0.6)`;
    ctx.drawImage(img, cx - size / 2 + shake, cy - size * 0.66, size, size);
    ctx.restore();
  }
  if (k < 1) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = `rgba(255,80,60,${0.8 * (1 - k)})`;
    ctx.lineWidth = 4 * (1 - k) + 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 10, 40 + 90 * k, 14 + 30 * k, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.font = "bold 26px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = `rgba(255,110,90,${1 - k})`;
    ctx.strokeStyle = `rgba(0,0,0,${0.8 * (1 - k)})`;
    ctx.lineWidth = 4;
    ctx.strokeText(`−${last!.dmg}`, cx, cy - 120 - k * 30);
    ctx.fillText(`−${last!.dmg}`, cx, cy - 120 - k * 30);
  }
}

function drawBanner(ctx: CanvasRenderingContext2D, b: { color: string; color2: string }, timeMs: number): void {
  for (const dx of [-62, 62]) {
    const x = CASTLE_AT.x + dx;
    const top = CASTLE_AT.y - 150;
    ctx.fillStyle = "#3a2a1a";
    ctx.fillRect(x - 1.5, top, 3, 70);
    ctx.fillStyle = "#e8c06a";
    ctx.beginPath();
    ctx.arc(x, top, 3.5, 0, Math.PI * 2);
    ctx.fill();
    const w = 26;
    const h = 40;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + 1.5, top + 4);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      ctx.lineTo(x + 1.5 + t * w, top + 4 + Math.sin(timeMs / 260 + t * 4 + dx) * 2.5 * t);
    }
    for (let i = 8; i >= 0; i--) {
      const t = i / 8;
      const notch = t > 0.85 ? -6 * ((t - 0.85) / 0.15) : 0;
      ctx.lineTo(x + 1.5 + t * w, top + 4 + h + notch + Math.sin(timeMs / 260 + t * 4 + dx) * 2.5 * t);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(x, top, x + w, top + h);
    g.addColorStop(0, b.color);
    g.addColorStop(1, b.color2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}

/** Draws one frame of the Duel. */
export function drawDuelFrame(
  ctx: CanvasRenderingContext2D,
  snap: DuelSnapshot,
  arenaId: string,
  biome: string,
  timeMs: number,
  pickingSlot: boolean,
  hoverSlot: number | null,
  /** The player's Duel banner (Duel shop cosmetic), flown over their castle. */
  banner: { color: string; color2: string } | null = null,
  /** Aiming a spell: where it would land (null when not aiming or off your road). */
  aim: { x: number; y: number; radius: number; ok: boolean } | null = null,
): void {
  const look = LOOK[arenaId] ?? LOOK.ARENA_FOREST!;
  const b = board(arenaId, biome);
  if (b) ctx.drawImage(b, 0, 0);
  else {
    ctx.fillStyle = look.ground[1];
    ctx.fillRect(0, 0, DUEL_W, DUEL_H);
  }
  for (const side of [0, 1] as Side[]) {
    const biomeDef = getBiome(biome);
    const emerging = snap.units.filter((u) => u.side === side && u.dist >= 0 && u.dist < 6).map((u) => `${u.id}`);
    const baked = !!duelGround(biome);
    drawRiftPortal(ctx, lanePath(side)[0]!, biomeDef, timeMs, emerging, baked);
    LANE_SLOTS.forEach((_, i) => {
      const taken = snap.towers.some((t) => t.side === side && t.slot === i);
      const hl = side === 0 && pickingSlot && !taken;
      if (baked) {
        // the carved pads are in the board cache; an empty pad of yours breathes a small crystal
        if (!taken && side === 0) drawPadCore(ctx, slotPos(side, i), arenaId, timeMs, hl);
      } else drawSlot(ctx, { id: `d${side}-${i}`, position: slotPos(side, i) } as unknown as TowerSlotDefinition, i, taken, hl, biomeDef, timeMs, baked);
      if (side === 0 && pickingSlot && hoverSlot === i) drawPlinth(ctx, slotPos(side, i), false, 1);
    });
  }
  drawTorches(ctx, timeMs);
  drawSpellGround(ctx, snap);
  if (aim) {
    ctx.save();
    ctx.fillStyle = aim.ok ? "rgba(255,230,160,0.16)" : "rgba(255,60,60,0.12)";
    ctx.strokeStyle = aim.ok ? "rgba(255,230,160,0.9)" : "rgba(255,90,90,0.8)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -timeMs / 40;
    ctx.beginPath();
    ctx.ellipse(aim.x, aim.y, aim.radius, aim.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // depth-sorted towers, units and castles
  const items: { y: number; draw: () => void }[] = [];
  for (const side of [0, 1] as Side[])
    items.push({
      y: CASTLE_AT.y,
      draw: () => {
        drawTeamBase(ctx, CASTLE_AT.x + side * LANE_W, CASTLE_AT.y + 8, 66, side === 0 ? "you" : "foe", true);
        drawCastle(ctx, side, biome, snap, timeMs);
        if (side === 0 && banner) drawBanner(ctx, banner, timeMs);
      },
    });
  for (const t of snap.towers) {
    items.push({
      y: t.inst.position.y,
      draw: () => {
        const { x, y } = t.inst.position;
        drawTeamBase(ctx, x, y + 14, 30, t.side === 0 ? "you" : "foe");
        if (snap.players[t.side]?.raging) drawRageAura(ctx, x, y, timeMs);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1.6, 1.6);
        ctx.translate(-x, -y);
        drawTower(ctx, t.inst, false, timeMs, snap.timeMs - t.lastShotAt, true);
        ctx.restore();
        if (t.stunnedUntil > snap.timeMs) drawJammed(ctx, x, y, timeMs);
        for (let k = 0; k < MAX_DUEL_TOWER_LEVEL; k++) {
          const px = x - 14 + k * 14;
          const py = y + 26;
          ctx.fillStyle = "rgba(0,0,0,0.6)";
          ctx.beginPath();
          ctx.moveTo(px, py - 6);
          ctx.lineTo(px + 6, py);
          ctx.lineTo(px, py + 6);
          ctx.lineTo(px - 6, py);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = k < t.level ? "#ffd56a" : "rgba(255,255,255,0.12)";
          ctx.beginPath();
          ctx.moveTo(px, py - 4);
          ctx.lineTo(px + 4, py);
          ctx.lineTo(px, py + 4);
          ctx.lineTo(px - 4, py);
          ctx.closePath();
          ctx.fill();
        }
      },
    });
  }
  for (const u of snap.units) {
    if (u.dist < 0) continue;
    items.push({
      y: u.inst.position.y,
      draw: () => {
        // a creature walks the lane it attacks: on your lane (side 0) it's the foe's, on theirs it's yours
        const team = u.side === 0 ? "foe" : "you";
        const big = u.card.breach >= 3;
        drawTeamBase(ctx, u.inst.position.x, u.inst.position.y + (big ? 12 : 7), big ? 26 : 15, team);
        drawEnemy(ctx, u.inst, timeMs, Infinity, 2, undefined, u.angle, 0);
        if (u.shield > 0) drawShieldBubble(ctx, u.inst.position.x, u.inst.position.y, u.card.breach >= 3 ? 34 : 20, timeMs);
        if (u.frozenUntil > snap.timeMs) drawFrozenOverlay(ctx, u.inst.position.x, u.inst.position.y, u.card.breach >= 3 ? 34 : 20, u.frozenUntil - snap.timeMs);
        drawTeamHpBar(ctx, u.inst.position.x, u.inst.position.y - (big ? 52 : 34), u.hp / u.maxHp, team, big ? 46 : 30);
      },
    });
  }
  items.sort((a, b2) => a.y - b2.y).forEach((i) => i.draw());
  drawDeaths(ctx, snap);
  drawShots(ctx, snap);
  drawSpellAir(ctx, snap);
  drawMotes(ctx, look, timeMs);
}
