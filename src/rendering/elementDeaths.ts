import type { Vector2 } from "@/utils/geometry";
import { upright } from "./mapOrientation";
import { RENDER_PROFILE } from "./performanceProfile";
import type { DamageElement } from "./vfx";

/**
 * MORTES POR ELEMENTO (Dec 2026) — how a creature dies depends on what killed it:
 *
 *  - Inferno: it goes up in flames — a flare, tongues of fire licking up,
 *    embers rising, ash drifting down and a wisp of smoke;
 *  - Frostborn: it shatters — a white flash, ice shards flung out and
 *    falling, a puff of frost mist and a few glints;
 *  - Stormcaller: it is electrocuted — arcs crackling out of the body,
 *    sparks scattering, a violet flash and dark smoke;
 *  - Ironwood: the blow knocks it down — a dust puff, debris and impact
 *    streaks thrown the way the shot was travelling.
 *
 * Drawn on the air layer (above the 3D bodies), sized by the creature's
 * rank, capped and short-lived. Render-only: CanvasRenderer remembers the
 * element of the last hit each enemy took (CombatVfxEvent.towerType) and
 * calls `spawn` when it dies.
 */

export type DeathRank = "REGULAR" | "ELITE" | "MINIBOSS" | "BOSS";

interface Death {
  x: number;
  y: number;
  element: DamageElement;
  born: number;
  scale: number;
  /** Unit vector the killing shot travelled (Ironwood debris flies this way). */
  dx: number;
  dy: number;
  seed: number;
}

const DURATION: Record<DamageElement, number> = { INFERNO: 1100, FROSTBORN: 900, STORMCALLER: 800, IRONWOOD: 650 };
const RANK_SCALE: Record<DeathRank, number> = { REGULAR: 1, ELITE: 1.35, MINIBOSS: 1.8, BOSS: 2.5 };
const MAX_DEATHS = 26;

function rand(seed: number, i: number): number {
  const x = Math.sin(seed * 91.17 + i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

class ElementDeathLayer {
  private list: Death[] = [];

  spawn(position: Vector2, element: DamageElement, rank: DeathRank, now: number, direction?: Vector2): void {
    const len = direction ? Math.hypot(direction.x, direction.y) : 0;
    this.list.push({
      x: position.x,
      y: position.y,
      element,
      born: now,
      scale: RANK_SCALE[rank],
      dx: len > 0 ? direction!.x / len : 1,
      dy: len > 0 ? direction!.y / len : 0,
      seed: (position.x * 7.13 + position.y * 3.71 + now) % 1000,
    });
    if (this.list.length > MAX_DEATHS) this.list.splice(0, this.list.length - MAX_DEATHS);
  }

  get active(): number {
    return this.list.length;
  }

  draw(ctx: CanvasRenderingContext2D, now: number): void {
    if (this.list.length === 0) return;
    this.list = this.list.filter((d) => now - d.born < DURATION[d.element]);
    const lite = RENDER_PROFILE.lowPower;
    for (const d of this.list) {
      const t = (now - d.born) / DURATION[d.element];
      ctx.save();
      upright(ctx, d.x, d.y);
      if (d.element === "INFERNO") drawFire(ctx, d, t, lite);
      else if (d.element === "FROSTBORN") drawIce(ctx, d, t, lite);
      else if (d.element === "STORMCALLER") drawStorm(ctx, d, t, now, lite);
      else drawImpact(ctx, d, t, lite);
      ctx.restore();
    }
  }

  clear(): void {
    this.list = [];
  }
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number): void {
  if (a <= 0.01 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Inferno — flare, flame tongues, rising embers, falling ash, smoke. */
function drawFire(ctx: CanvasRenderingContext2D, d: Death, t: number, lite: boolean): void {
  const s = d.scale;
  const { x, y } = d;
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, x, y - 6 * s, 22 * s, "255,150,40", 0.7 * Math.max(0, 1 - t * 3));
  // tongues of fire licking up out of the body
  const tongues = lite ? 3 : 5;
  for (let i = 0; i < tongues; i++) {
    const life = Math.max(0, 1 - t * 1.7 - rand(d.seed, i) * 0.2);
    if (life <= 0) continue;
    const ox = (rand(d.seed, i + 10) - 0.5) * 14 * s;
    const h = (10 + rand(d.seed, i + 20) * 12) * s * (0.6 + life * 0.6);
    const w = (3 + rand(d.seed, i + 30) * 3) * s * life;
    const sway = Math.sin(t * 22 + i) * 2 * s;
    const g = ctx.createLinearGradient(0, y, 0, y - h);
    g.addColorStop(0, `rgba(255,90,20,${0.75 * life})`);
    g.addColorStop(0.5, `rgba(255,170,50,${0.7 * life})`);
    g.addColorStop(1, "rgba(255,240,180,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + ox - w, y);
    ctx.quadraticCurveTo(x + ox - w * 0.6 + sway, y - h * 0.6, x + ox + sway * 1.5, y - h);
    ctx.quadraticCurveTo(x + ox + w * 0.6 + sway, y - h * 0.6, x + ox + w, y);
    ctx.closePath();
    ctx.fill();
  }
  // embers rising and swaying
  const embers = lite ? 7 : 14;
  for (let i = 0; i < embers; i++) {
    const delay = rand(d.seed, i + 40) * 0.25;
    const k = (t - delay) / (1 - delay);
    if (k <= 0) continue;
    const ex = x + (rand(d.seed, i + 50) - 0.5) * 16 * s + Math.sin(k * 8 + i) * 4 * s;
    const ey = y - 4 * s - k * (26 + rand(d.seed, i + 60) * 22) * s;
    const a = (1 - k) * 0.95;
    ctx.fillStyle = k < 0.5 ? `rgba(255,230,140,${a})` : `rgba(255,110,30,${a})`;
    ctx.beginPath();
    ctx.arc(ex, ey, (1 + rand(d.seed, i + 70) * 1.2) * Math.min(1.4, s), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  // smoke rising and spreading
  if (!lite)
    for (let i = 0; i < 3; i++) {
      const k = Math.max(0, t - 0.2 - i * 0.08) / 0.8;
      if (k <= 0) continue;
      glow(ctx, x + (i - 1) * 5 * s, y - 10 * s - k * 24 * s, (6 + k * 12) * s, "40,34,30", 0.32 * (1 - k));
    }
  // ash flakes drifting down
  const ash = lite ? 4 : 8;
  for (let i = 0; i < ash; i++) {
    const k = Math.max(0, t - 0.25) / 0.75;
    if (k <= 0) continue;
    const ax = x + (rand(d.seed, i + 80) - 0.5) * 22 * s + Math.sin(k * 6 + i * 2) * 3 * s;
    const ay = y - 18 * s + k * (14 + rand(d.seed, i + 90) * 10) * s;
    ctx.fillStyle = `rgba(70,62,56,${0.8 * (1 - k)})`;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(k * 6 + i);
    ctx.fillRect(-1.2 * s, -0.7 * s, 2.4 * s, 1.4 * s);
    ctx.restore();
  }
}

/** Frostborn — flash, flying ice shards with gravity, frost mist, glints. */
function drawIce(ctx: CanvasRenderingContext2D, d: Death, t: number, lite: boolean): void {
  const s = d.scale;
  const { x, y } = d;
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, x, y - 5 * s, 20 * s, "200,240,255", 0.85 * Math.max(0, 1 - t * 5));
  ctx.globalCompositeOperation = "source-over";
  // frost mist ring spreading on the ground
  glow(ctx, x, y, (10 + t * 22) * s, "170,225,255", 0.35 * (1 - t));
  const shards = lite ? 6 : 11;
  for (let i = 0; i < shards; i++) {
    const ang = (i / shards) * Math.PI * 2 + rand(d.seed, i) * 0.6;
    const sp = (28 + rand(d.seed, i + 10) * 30) * s;
    const sx = x + Math.cos(ang) * sp * t;
    const sy = y - 6 * s + Math.sin(ang) * sp * t * 0.6 - (1 - t) * t * 30 * s + t * t * 26 * s; // up then falling
    const size = (2.2 + rand(d.seed, i + 20) * 2.6) * s;
    const a = t < 0.7 ? 1 : (1 - t) / 0.3;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang + t * (4 + rand(d.seed, i + 30) * 6));
    const g = ctx.createLinearGradient(-size, -size, size, size);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(1, `rgba(90,190,255,${a * 0.85})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.4);
    ctx.lineTo(size * 0.6, size * 0.5);
    ctx.lineTo(-size * 0.5, size * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = `rgba(230,250,255,${a * 0.9})`;
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.restore();
  }
  if (!lite) {
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) {
      const k = (t * 3 + rand(d.seed, i + 40)) % 1;
      const gx = x + (rand(d.seed, i + 50) - 0.5) * 26 * s;
      const gy = y - 4 * s - rand(d.seed, i + 60) * 18 * s;
      const r = Math.sin(k * Math.PI) * 3.2 * s * (1 - t);
      if (r <= 0.1) continue;
      ctx.strokeStyle = `rgba(240,252,255,${0.9 * (1 - t)})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(gx - r, gy);
      ctx.lineTo(gx + r, gy);
      ctx.moveTo(gx, gy - r);
      ctx.lineTo(gx, gy + r);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
  }
}

/** Stormcaller — arcs crackling out of the body, sparks, a violet flash, dark smoke. */
function drawStorm(ctx: CanvasRenderingContext2D, d: Death, t: number, now: number, lite: boolean): void {
  const s = d.scale;
  const { x, y } = d;
  const cy = y - 7 * s;
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, x, cy, 24 * s, "190,130,255", 0.75 * Math.max(0, 1 - t * 2.5));
  // the arcs re-jag every ~50ms so they crackle
  const flick = Math.floor(now / 50);
  const arcs = lite ? 3 : 5;
  const arcLife = Math.max(0, 1 - t * 1.6);
  if (arcLife > 0) {
    for (let i = 0; i < arcs; i++) {
      const ang = rand(d.seed + flick, i) * Math.PI * 2;
      const len = (12 + rand(d.seed + flick, i + 10) * 16) * s;
      ctx.strokeStyle = `rgba(225,200,255,${0.95 * arcLife})`;
      ctx.lineWidth = 1.4 * Math.min(1.5, s);
      ctx.beginPath();
      ctx.moveTo(x, cy);
      const steps = 5;
      for (let k = 1; k <= steps; k++) {
        const f = k / steps;
        const jx = (rand(d.seed + flick, i * 10 + k) - 0.5) * 7 * s;
        const jy = (rand(d.seed + flick, i * 10 + k + 5) - 0.5) * 7 * s;
        ctx.lineTo(x + Math.cos(ang) * len * f + jx, cy + Math.sin(ang) * len * f * 0.7 + jy);
      }
      ctx.stroke();
    }
  }
  // sparks scattering with gravity
  const sparks = lite ? 6 : 12;
  for (let i = 0; i < sparks; i++) {
    const ang = rand(d.seed, i + 30) * Math.PI * 2;
    const sp = (30 + rand(d.seed, i + 40) * 36) * s;
    const px = x + Math.cos(ang) * sp * t;
    const py = cy + Math.sin(ang) * sp * t * 0.6 + t * t * 30 * s;
    const a = 1 - t;
    ctx.fillStyle = `rgba(240,220,255,${a})`;
    ctx.fillRect(px - 0.8, py - 0.8, 1.6, 1.6);
  }
  ctx.globalCompositeOperation = "source-over";
  // dark smoke after the shock
  if (!lite) {
    const k = Math.max(0, t - 0.3) / 0.7;
    if (k > 0) glow(ctx, x, cy - k * 16 * s, (6 + k * 12) * s, "46,38,58", 0.35 * (1 - k));
  }
}

/** Ironwood — the blow knocks it down: dust, debris and streaks along the shot. */
function drawImpact(ctx: CanvasRenderingContext2D, d: Death, t: number, lite: boolean): void {
  const s = d.scale;
  const { x, y, dx, dy } = d;
  // dust puffs low on the ground, spreading
  for (let i = 0; i < (lite ? 2 : 3); i++) {
    const ox = (i - 1) * 6 * s + dx * t * 10 * s;
    glow(ctx, x + ox, y - 2 * s, (5 + t * 14) * s, "150,128,98", 0.42 * (1 - t));
  }
  // impact streaks thrown along the shot
  const a = Math.max(0, 1 - t * 2.2);
  if (a > 0) {
    ctx.strokeStyle = `rgba(255,240,210,${a * 0.9})`;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const off = (i - 1) * 3 * s;
      const sx = x + dx * (4 + t * 20) * s - dy * off;
      const sy = y - 6 * s + dy * (4 + t * 20) * s + dx * off;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + dx * 8 * s, sy + dy * 8 * s);
      ctx.stroke();
    }
  }
  // debris chunks flung the way the shot went, falling
  const chunks = lite ? 3 : 6;
  for (let i = 0; i < chunks; i++) {
    const spread = (rand(d.seed, i) - 0.5) * 1.6;
    const ca = Math.atan2(dy, dx) + spread;
    const sp = (18 + rand(d.seed, i + 10) * 22) * s;
    const px = x + Math.cos(ca) * sp * t;
    const py = y - 6 * s + Math.sin(ca) * sp * t * 0.6 - (1 - t) * t * 18 * s + t * t * 16 * s;
    ctx.fillStyle = `rgba(60,46,34,${1 - t})`;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(t * 8 + i);
    const r = (1.2 + rand(d.seed, i + 20) * 1.4) * s;
    ctx.fillRect(-r, -r * 0.7, r * 2, r * 1.4);
    ctx.restore();
  }
}

/** One shared layer for the map (like `deathImpact`). */
export const elementDeaths = new ElementDeathLayer();
