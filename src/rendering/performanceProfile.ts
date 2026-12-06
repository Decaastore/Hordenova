/**
 * DESEMPENHO NO CELULAR — how hard the battle drawing works on this device.
 *
 * Phones and tablets were drawing the map at the screen's full pixel density
 * (3x on most phones) plus two 3D layers at 2x with antialiasing and soft
 * shadows, at 60–120 frames a second: enough to heat any phone. On a touch
 * device the battle now draws at 1.5x (map) / 1.25x (3D), without
 * antialiasing or soft shadows, at up to 30 frames a second. The game itself
 * plays the same: the engine still advances by real elapsed time.
 *
 * `?perf=full` or `?perf=lite` in the address forces one profile (for testing).
 */
export interface RenderProfile {
  /** true on phones/tablets (touch-first screens) — the light profile. */
  lowPower: boolean;
  /** Highest pixel density the 2D map canvas is drawn at. */
  canvasMaxDpr: number;
  /** Pixel density range for the 3D layers (react-three-fiber `dpr`). */
  glDpr: [number, number];
  antialias: boolean;
  /** Soft (PCF soft) shadows; plain shadows when false. */
  softShadows: boolean;
  /** Frames per second cap for the battle (0 = the screen's own rate). */
  maxFps: number;
  /**
   * The extra 3D layers that a phone can do without: the live 3D terrain
   * (the baked ground image already shows it) and the 3D-enemies pilot layer
   * (it currently draws nothing but still costs a full transparent WebGL
   * canvas every frame). The main 3D layer — castle, towers, creatures —
   * always stays.
   */
  extraWebglLayers: boolean;
  /** Real-time shadows in the 3D layer (a second render pass every frame). */
  shadows: boolean;
  /** Most creatures drawn in 3D at once; the rest of a huge wave stays in 2D. */
  max3dCreatures: number;
}

function detectLowPower(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const forced = new URLSearchParams(window.location.search).get("perf");
    if (forced === "full") return false;
    if (forced === "lite") return true;
  } catch {
    /* ignore */
  }
  const coarse = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  const touch = (navigator.maxTouchPoints ?? 0) > 0;
  return coarse && touch;
}

export function makeRenderProfile(lowPower: boolean): RenderProfile {
  return lowPower
    ? { lowPower, canvasMaxDpr: 1.5, glDpr: [1, 1], antialias: false, softShadows: false, maxFps: 30, extraWebglLayers: false, shadows: false, max3dCreatures: 40 }
    : { lowPower, canvasMaxDpr: 2, glDpr: [1, 2], antialias: true, softShadows: true, maxFps: 0, extraWebglLayers: true, shadows: true, max3dCreatures: 90 };
}

export const RENDER_PROFILE: RenderProfile = makeRenderProfile(detectLowPower());

/**
 * QUALIDADE AUTOMÁTICA — on a phone that can't keep up, the map's pixel
 * density steps down (1.5x → 1.25x → 1x) until the battle runs smoothly.
 * It only ever steps down during a session, so it never flickers back and forth.
 */
export const LITE_DPR_STEPS: readonly number[] = [1.5, 1.25, 1];
let liteStep = 0;

export function liteQualityStep(): number {
  return liteStep;
}

/** For tests. */
export function resetLiteQuality(): void {
  liteStep = 0;
}

/** The pixel density the 2D battle canvas should use right now. */
export function canvasDpr(profile: RenderProfile = RENDER_PROFILE): number {
  const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
  const cap = profile.lowPower ? Math.min(profile.canvasMaxDpr, LITE_DPR_STEPS[liteStep]!) : profile.canvasMaxDpr;
  return Math.min(dpr, cap);
}

/**
 * Watches the gaps between drawn frames; when they stay long (below ~22 fps
 * for a couple of seconds) it lowers the quality one step and calls `onLower`
 * so the canvas can resize. Long pauses (a hidden tab, a pause menu) don't count.
 */
export function createFrameGovernor(onLower: () => void, profile: RenderProfile = RENDER_PROFILE) {
  const WINDOW_MS = 2500;
  const SLOW_GAP_MS = 1000 / 22;
  const COOLDOWN_MS = 3000;
  let last: number | null = null;
  let sum = 0;
  let n = 0;
  let quietUntil = 0;
  return {
    sample(now: number): void {
      if (!profile.lowPower || liteStep >= LITE_DPR_STEPS.length - 1) return;
      if (last === null || now - last > 250) {
        last = now;
        return;
      }
      sum += now - last;
      n += 1;
      last = now;
      if (now < quietUntil) {
        sum = 0;
        n = 0;
        return;
      }
      if (sum < WINDOW_MS) return;
      const avg = sum / n;
      sum = 0;
      n = 0;
      if (avg > SLOW_GAP_MS) {
        liteStep += 1;
        quietUntil = now + COOLDOWN_MS;
        onLower();
      }
    },
  };
}

/** Minimum time between two battle frames, in ms (0 = no cap). */
export function minFrameMs(profile: RenderProfile = RENDER_PROFILE): number {
  return profile.maxFps > 0 ? 1000 / profile.maxFps : 0;
}

/**
 * Whether a frame at `now` should be drawn, given the last drawn one —
 * with a little slack so a 60 Hz screen lands steadily on every 2nd frame.
 */
export function frameDue(now: number, lastDrawn: number | null, minMs: number): boolean {
  return minMs <= 0 || lastDrawn === null || now - lastDrawn >= minMs - 4;
}
