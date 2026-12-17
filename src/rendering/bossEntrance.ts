import type { Vector2 } from "@/utils/geometry";
import { upright } from "./mapOrientation";
import { RENDER_PROFILE } from "./performanceProfile";
import { drawFlame } from "./flameShape";

/**
 * ENTRADA DO CHEFE (Dec 2026) — the moment a region boss arrives used to be
 * a small burst and a ring. Now, where it steps onto the map:
 *
 *  - the ground splits: glowing cracks race out from its feet and cool over
 *    a few seconds (ground layer);
 *  - lightning crashes down onto the spot, fire and embers are thrown up out
 *    of the cracks, a dust plume billows and rocks fly (air layer);
 *
 * while the HUD plays a letterboxed title card with its name (ui/BossTitleCard).
 * Render-only: CanvasRenderer calls `start` when the phase turns BOSS_INTRO.
 */

interface Entrance {
  x: number;
  y: number;
  rgb: string;
  born: number;
  seed: number;
  cracks: { ang: number; len: number; pts: [number, number][] }[];
}

const CRACK_MS = 7000;
const BURST_MS = 2200;

function rand(seed: number, i: number): number {
  const x = Math.sin(seed * 91.17 + i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function hexToRgb(hex: string): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

class BossEntranceLayer {
  private list: Entrance[] = [];

  start(position: Vector2, color: string, now: number): void {
    const seed = (position.x * 3.1 + position.y * 7.7 + now) % 997;
    const count = RENDER_PROFILE.lowPower ? 7 : 11;
    const cracks = Array.from({ length: count }, (_, i) => {
      const ang = (i / count) * Math.PI * 2 + (rand(seed, i) - 0.5) * 0.5;
      const len = 34 + rand(seed, i + 20) * 46;
      // a jagged path, with a little fork two thirds out
      const pts: [number, number][] = [[0, 0]];
      const steps = 7;
      for (let k = 1; k <= steps; k++) {
        const f = k / steps;
        const wob = (rand(seed, i * 13 + k) - 0.5) * 12;
        pts.push([Math.cos(ang) * len * f - Math.sin(ang) * wob, (Math.sin(ang) * len * f + Math.cos(ang) * wob) * 0.6]);
      }
      return { ang, len, pts };
    });
    this.list.push({ x: position.x, y: position.y, rgb: hexToRgb(color), born: now, seed, cracks });
    if (this.list.length > 3) this.list.shift();
  }

  /** The cracks in the ground — before the creatures, so the boss stands on them. */
  drawGround(ctx: CanvasRenderingContext2D, now: number): void {
    this.list = this.list.filter((e) => now - e.born < CRACK_MS);
    for (const e of this.list) {
      const age = now - e.born;
      const grow = Math.min(1, age / 450); // they race out in under half a second
      const cool = 1 - age / CRACK_MS;
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const c of e.cracks) {
        const n = Math.max(2, Math.ceil(c.pts.length * grow));
        // each split tapers from wide at the feet to a hairline at its tip, and glows only near the centre
        for (let k = 1; k < n; k++) {
          const f = k / (c.pts.length - 1);
          const [ax, ay] = c.pts[k - 1]!;
          const [bx, by] = c.pts[k]!;
          ctx.strokeStyle = `rgba(14,9,6,${0.8 * cool})`;
          ctx.lineWidth = 4.5 * (1 - f) + 0.6;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
          if (f < 0.55) {
            ctx.globalCompositeOperation = "lighter";
            const hot = Math.max(0, 1 - age / 1500);
            const a = (1 - f / 0.55) * cool;
            ctx.strokeStyle = hot > 0 ? `rgba(255,${170 + Math.round(70 * hot)},${80 + Math.round(90 * hot)},${0.85 * a})` : `rgba(${e.rgb},${0.6 * a})`;
            ctx.lineWidth = 1.8 * (1 - f) + 0.4;
            ctx.stroke();
            ctx.globalCompositeOperation = "source-over";
          }
        }
      }
      // the scorched ground under its feet
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 46);
      g.addColorStop(0, `rgba(16,10,6,${0.6 * cool})`);
      g.addColorStop(1, "rgba(16,10,6,0)");
      ctx.fillStyle = g;
      ctx.scale(1, 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /** Lightning striking down, embers, a dust plume and flying rock — above everything. No drawn rings: only real-looking matter and light. */
  drawAir(ctx: CanvasRenderingContext2D, now: number): void {
    const lite = RENDER_PROFILE.lowPower;
    for (const e of this.list) {
      const age = now - e.born;
      if (age > BURST_MS) continue;
      const t = age / BURST_MS;
      ctx.save();
      upright(ctx, e.x, e.y);
      const { x, y } = e;

      // 1. dust plume — irregular soft puffs that billow out and rise, fading (drawn first, under the fire)
      const puffs = lite ? 7 : 14;
      for (let i = 0; i < puffs; i++) {
        const ang = rand(e.seed, i + 100) * Math.PI * 2;
        const k = Math.min(1, t * 1.5);
        const ease = 1 - (1 - k) * (1 - k);
        const dist = (18 + rand(e.seed, i + 110) * 60) * ease;
        const px = x + Math.cos(ang) * dist;
        const py = y + Math.sin(ang) * dist * 0.5 - ease * (8 + rand(e.seed, i + 120) * 26);
        const r = (12 + rand(e.seed, i + 130) * 14) * (0.5 + ease);
        const a = 0.42 * Math.min(1, t * 8) * (1 - t);
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(92,78,64,${a})`);
        g.addColorStop(0.6, `rgba(70,60,50,${a * 0.5})`);
        g.addColorStop(1, "rgba(70,60,50,0)");
        ctx.fillStyle = g;
        ctx.fillRect(px - r, py - r, r * 2, r * 2);
      }

      ctx.globalCompositeOperation = "lighter";
      // 2. the light of the impact on the ground — soft, brief, no edge
      const flash = Math.max(0, 1 - t * 3.5);
      if (flash > 0) {
        const g = ctx.createRadialGradient(x, y - 6, 0, x, y - 6, 90);
        g.addColorStop(0, `rgba(255,240,215,${0.55 * flash})`);
        g.addColorStop(0.4, `rgba(${e.rgb},${0.25 * flash})`);
        g.addColorStop(1, `rgba(${e.rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - 90, y - 96, 180, 180);
      }

      // 3. lightning — forked bolts crash down from the sky onto the spot and crackle, like the Stormcaller's
      const boltLife = Math.max(0, 1 - t * 2.6);
      if (boltLife > 0) {
        const flick = Math.floor(now / 55);
        const bolts = lite ? 2 : 3;
        for (let b = 0; b < bolts; b++) {
          const sx = x + (rand(e.seed + flick, b + 200) - 0.5) * 70;
          const sy = y - 240;
          const tx = x + (rand(e.seed + flick, b + 210) - 0.5) * 16;
          const pts: [number, number][] = [[sx, sy]];
          const steps = 9;
          for (let k = 1; k <= steps; k++) {
            const f = k / steps;
            const jit = k === steps ? 0 : (rand(e.seed + flick, b * 20 + k) - 0.5) * 22;
            pts.push([sx + (tx - sx) * f + jit, sy + (y - sy) * f]);
          }
          const path = () => {
            ctx.beginPath();
            pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
          };
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          path();
          ctx.strokeStyle = `rgba(${e.rgb},${0.28 * boltLife})`;
          ctx.lineWidth = 9;
          ctx.stroke();
          path();
          ctx.strokeStyle = `rgba(235,225,255,${0.95 * boltLife})`;
          ctx.lineWidth = 2;
          ctx.stroke();
          // a side fork off the middle of the bolt
          const [fx, fy] = pts[4]!;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          for (let k = 1; k <= 3; k++) ctx.lineTo(fx + k * 9 * (b % 2 ? 1 : -1) + (rand(e.seed + flick, b + k + 300) - 0.5) * 8, fy + k * 12);
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // 4. fire — embers and flame tongues thrown up out of the cracks, flickering as they cool
      const embers = lite ? 14 : 30;
      for (let i = 0; i < embers; i++) {
        const delay = rand(e.seed, i + 400) * 0.35;
        const k = (t - delay) / (1 - delay);
        if (k <= 0 || k >= 1) continue;
        const ang = rand(e.seed, i + 410) * Math.PI * 2;
        const out = (10 + rand(e.seed, i + 420) * 50) * k;
        const rise = (40 + rand(e.seed, i + 430) * 90) * k - k * k * 30;
        const px = x + Math.cos(ang) * out + Math.sin(now / 90 + i) * 2;
        const py = y + Math.sin(ang) * out * 0.5 - rise;
        const heat = 1 - k;
        const flickA = 0.65 + 0.35 * Math.sin(now / 37 + i * 2.1);
        const sz = 1 + rand(e.seed, i + 440) * 1.8;
        ctx.fillStyle = `rgba(255,${Math.round(120 + 110 * heat)},${Math.round(40 + 60 * heat)},${heat * flickA})`;
        ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
      }
      // flame tongues licking up from the split ground for the first moment
      const flameLife = Math.max(0, 1 - t * 1.8);
      if (flameLife > 0 && !lite) {
        for (let i = 0; i < 5; i++) {
          const fx = x + (rand(e.seed, i + 500) - 0.5) * 50;
          const fy = y + (rand(e.seed, i + 510) - 0.5) * 18;
          const h = (20 + rand(e.seed, i + 520) * 24) * flameLife * (0.85 + 0.15 * Math.sin(now / 45 + i));
          drawFlame(ctx, fx, fy, 3.5 + rand(e.seed, i + 530) * 2.5, h, Math.sin(now / 70 + i * 2) * 3, flameLife);
        }
      }
      ctx.globalCompositeOperation = "source-over";

      // 5. rocks flung up by the impact, falling back with their shadow
      const rocks = lite ? 6 : 14;
      for (let i = 0; i < rocks; i++) {
        const ang = rand(e.seed, i + 40) * Math.PI * 2;
        const sp = 40 + rand(e.seed, i + 50) * 70;
        const k = Math.min(1, t * 2);
        const gx = x + Math.cos(ang) * sp * k;
        const gy = y + Math.sin(ang) * sp * k * 0.55;
        const hgt = Math.max(0, 4 * k * (1 - k)) * (30 + rand(e.seed, i + 60) * 30);
        const a = t < 0.8 ? 1 : (1 - t) / 0.2;
        const sz = 2 + rand(e.seed, i + 70) * 3;
        ctx.fillStyle = `rgba(0,0,0,${0.3 * a})`;
        ctx.fillRect(gx - sz / 2, gy - sz / 4, sz, sz / 2);
        ctx.fillStyle = `rgba(${70 + Math.round(rand(e.seed, i + 80) * 30)},58,46,${a})`;
        ctx.save();
        ctx.translate(gx, gy - hgt);
        ctx.rotate(now / 120 + i);
        ctx.fillRect(-sz / 2, -sz / 2, sz, sz * 0.8);
        ctx.restore();
      }
      ctx.restore();
    }
  }
}

export const bossEntrance = new BossEntranceLayer();
