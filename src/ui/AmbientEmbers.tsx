import { useEffect, useRef } from "react";

/**
 * AMBIENT EMBERS — the site's "life in the background": golden energy motes
 * drifting up out of the dark, the same floating-energy layer the towers and
 * the castle carry in the game. One small 2D canvas per hero, never WebGL.
 *
 * Kept cheap on purpose (the site already fought freezes on iPhone/Mac):
 *  - one pre-drawn glow sprite, drawn with drawImage (no per-frame gradients);
 *  - ~30 fps, fewer motes and 20 fps on low-end devices;
 *  - stops completely while off-screen or while the tab is hidden;
 *  - nothing at all for people who ask the OS for reduced motion.
 */

const REDUCED_MOTION = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const LOW_END =
  typeof navigator !== "undefined" &&
  ((navigator.hardwareConcurrency ?? 8) <= 4 || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4);
const MAX_DPR = 1.5;

interface Mote {
  x: number;
  y: number;
  r: number;
  vy: number;
  sway: number;
  phase: number;
  freq: number;
  life: number;
  maxLife: number;
  hot: boolean;
}

interface AmbientEmbersProps {
  /** Motes per 10 000 px² of area (before the cap). */
  density?: number;
  /** Hard cap on motes. */
  max?: number;
  className?: string;
}

function makeSprite(core: string, glow: string): HTMLCanvasElement {
  const s = document.createElement("canvas");
  s.width = s.height = 32;
  const g = s.getContext("2d");
  if (!g) return s;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, core);
  grad.addColorStop(0.18, core);
  grad.addColorStop(0.4, glow);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return s;
}

export function AmbientEmbers({ density = 0.5, max = 60, className }: AmbientEmbersProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || REDUCED_MOTION) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const host = canvas.parentElement ?? canvas;

    const gold = makeSprite("rgba(255,244,214,1)", "rgba(232,176,75,0.45)");
    const ember = makeSprite("rgba(255,214,150,1)", "rgba(214,110,40,0.42)");
    const frameMs = LOW_END ? 50 : 33;
    const cap = LOW_END ? Math.round(max / 2) : max;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let motes: Mote[] = [];
    let raf = 0;
    let last = 0;
    let visible = false;

    const spawn = (anywhere: boolean): Mote => {
      const maxLife = 6 + Math.random() * 8;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : h + 10,
        r: 1.1 + Math.random() * Math.random() * 4.2,
        vy: 10 + Math.random() * 26,
        sway: 6 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        freq: 0.3 + Math.random() * 0.7,
        life: anywhere ? Math.random() * maxLife : 0,
        maxLife,
        hot: Math.random() < 0.35,
      };
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const want = Math.min(cap, Math.round(((w * h) / 10_000) * density));
      while (motes.length < want) motes.push(spawn(true));
      if (motes.length > want) motes = motes.slice(0, want);
    };

    const draw = (dt: number, t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < motes.length; i++) {
        let m = motes[i]!;
        m.life += dt;
        m.y -= m.vy * dt;
        if (m.life >= m.maxLife || m.y < -12) {
          m = motes[i] = spawn(false);
        }
        const k = m.life / m.maxLife;
        // fade in, hold, fade out — and a soft flicker like a live spark
        const fade = Math.min(1, k * 5) * Math.min(1, (1 - k) * 2.5);
        const flicker = 0.75 + 0.25 * Math.sin(t * 0.006 * m.freq * 6 + m.phase);
        const alpha = fade * flicker;
        if (alpha <= 0.01) continue;
        const x = m.x + Math.sin(t * 0.001 * m.freq + m.phase) * m.sway;
        const size = m.r * 7.5;
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.drawImage(m.hot ? ember : gold, x - size / 2, m.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const tick = (t: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      raf = requestAnimationFrame(tick);
      if (t - last < frameMs) return;
      const dt = last ? Math.min(0.1, (t - last) / 1000) : frameMs / 1000;
      last = t;
      draw(dt, t);
    };
    const start = () => {
      if (!raf && visible && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(host);
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver((entries) => {
            visible = entries.some((e) => e.isIntersecting);
            start();
          })
        : null;
    if (io) io.observe(host);
    else visible = true;
    const onVis = () => start();
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.width = canvas.height = 0; // give the memory back right away (Safari)
    };
  }, [density, max]);

  if (REDUCED_MOTION) return null;
  return <canvas ref={ref} className={`amb-embers${className ? ` ${className}` : ""}`} aria-hidden="true" />;
}

/** Hero background life for the content pages: slow haze + rising motes, clipped to the hero. */
export function PageAmbience() {
  return (
    <div className="amb-wrap" aria-hidden="true">
      <div className="amb-haze" />
      <AmbientEmbers density={0.75} max={60} />
    </div>
  );
}
