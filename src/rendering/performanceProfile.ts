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
  /** Frames per second cap for the battle at full quality (phones 30, computers 60). */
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
  /** Size of the sun's shadow map (px per side). */
  shadowMapSize: number;
  /** A computer with a modest (integrated) graphics chip — most notebooks. */
  modestGpu: boolean;
}

/**
 * NOTEBOOKS — most notebooks draw with the processor's own graphics chip
 * (Intel UHD/Iris, AMD Radeon Graphics…), several times weaker than a gaming
 * card. Recognised by the name the browser reports for the graphics chip,
 * they start on a lighter setting instead of waiting for automatic quality
 * to notice the stutter.
 */
const MODEST_GPU = /intel|uhd|iris|hd graphics|radeon\(tm\) graphics|radeon graphics|vega \d|mali|adreno|powervr|swiftshader|llvmpipe|basic render|software/i;

function detectModestGpu(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const forced = new URLSearchParams(window.location.search).get("perf");
    if (forced === "full") return false;
    if (forced === "modest") return true;
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return false; // no WebGL: the 3D layer does not run at all
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return MODEST_GPU.test(name);
  } catch {
    return false;
  }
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

export function makeRenderProfile(lowPower: boolean, modestGpu = false): RenderProfile {
  if (lowPower)
    return { lowPower, modestGpu, canvasMaxDpr: 1.25, glDpr: [1, 1], antialias: false, softShadows: false, maxFps: 30, extraWebglLayers: false, shadows: false, max3dCreatures: 24, shadowMapSize: 512 };
  if (modestGpu)
    // notebook: plain (not soft) shadows on a smaller map, 1.5x at most, fewer 3D creatures at once
    return { lowPower, modestGpu, canvasMaxDpr: 1.5, glDpr: [1, 1.5], antialias: true, softShadows: false, maxFps: 60, extraWebglLayers: true, shadows: true, max3dCreatures: 60, shadowMapSize: 1024 };
  return { lowPower, modestGpu, canvasMaxDpr: 2, glDpr: [1, 2], antialias: true, softShadows: true, maxFps: 60, extraWebglLayers: true, shadows: true, max3dCreatures: 90, shadowMapSize: 2048 };
}

const LOW_POWER = detectLowPower();
export const RENDER_PROFILE: RenderProfile = makeRenderProfile(LOW_POWER, !LOW_POWER && detectModestGpu());

/**
 * QUALIDADE AUTOMÁTICA — on any device that can't keep up (a phone, or a
 * notebook with a modest graphics chip), the battle steps its quality down
 * until it runs smoothly: first the pixel density of the map and the 3D,
 * then the live 3D terrain, and last (computers) the frame rate. It only ever
 * steps down during a session, so it never flickers back and forth.
 */
export interface QualityStep {
  /** Highest pixel density for the 2D map canvas. */
  canvasDpr: number;
  /** Pixel density range for the 3D layer. */
  glDpr: [number, number];
  /** Frames per second cap (0 = none). */
  maxFps: number;
  /** The live 3D terrain layer (the baked ground image shows the same ground). */
  extraLayers: boolean;
}

export const LITE_STEPS: readonly QualityStep[] = [
  // Dec 2026 (phones still ran hot): the map starts at 1.25× instead of 1.5× — ~30% fewer pixels to fill every frame.
  { canvasDpr: 1.25, glDpr: [1, 1], maxFps: 30, extraLayers: false },
  { canvasDpr: 1.1, glDpr: [1, 1], maxFps: 30, extraLayers: false },
  { canvasDpr: 1, glDpr: [1, 1], maxFps: 30, extraLayers: false },
];

/** Computers: 60 fps at most (a 120–144 Hz screen no longer draws twice as often), then lighter steps. */
export const FULL_STEPS: readonly QualityStep[] = [
  { canvasDpr: 2, glDpr: [1, 2], maxFps: 60, extraLayers: true },
  { canvasDpr: 1.5, glDpr: [1, 1.5], maxFps: 60, extraLayers: true },
  { canvasDpr: 1.25, glDpr: [1, 1.25], maxFps: 60, extraLayers: false },
  { canvasDpr: 1, glDpr: [1, 1], maxFps: 30, extraLayers: false },
];

/** @deprecated kept for older call sites/tests: the phone steps' map densities. */
export const LITE_DPR_STEPS: readonly number[] = LITE_STEPS.map((q) => q.canvasDpr);

let level = 0;
const qualityListeners = new Set<() => void>();

function stepsFor(profile: RenderProfile): readonly QualityStep[] {
  return profile.lowPower ? LITE_STEPS : FULL_STEPS;
}

export function qualityStep(profile: RenderProfile = RENDER_PROFILE): QualityStep {
  const steps = stepsFor(profile);
  const step = steps[Math.min(level, steps.length - 1)]!;
  // a profile's own ceiling (a notebook starts at 1.5x) always applies
  return {
    ...step,
    canvasDpr: Math.min(step.canvasDpr, profile.canvasMaxDpr),
    glDpr: [step.glDpr[0], Math.min(step.glDpr[1], profile.glDpr[1])],
  };
}

export function qualityLevel(): number {
  return level;
}

export function subscribeQuality(cb: () => void): () => void {
  qualityListeners.add(cb);
  return () => qualityListeners.delete(cb);
}

/** @deprecated use qualityLevel(). */
export function liteQualityStep(): number {
  return level;
}

/** For tests. */
export function resetLiteQuality(): void {
  level = 0;
}

/** The pixel density the 2D battle canvas should use right now. */
export function canvasDpr(profile: RenderProfile = RENDER_PROFILE): number {
  const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
  return Math.min(dpr, qualityStep(profile).canvasDpr);
}

/**
 * Watches the gaps between drawn frames; when the TYPICAL frame (the median,
 * so one stall — a shader warming up, a save — can't sway it) stays slow
 * for two windows in a row (below ~22 fps on a phone, which aims for 30;
 * below ~40 fps on a computer, which aims for 60) it lowers the quality one
 * step and calls `onLower` so the canvas can resize. Long pauses (a hidden
 * tab, a pause menu) don't count. (Dec 2026: a single hiccup used to drop the
 * resolution for good, and the resize itself was another visible hitch.)
 */
export function createFrameGovernor(onLower: () => void, profile: RenderProfile = RENDER_PROFILE) {
  const WINDOW_MS = 2500;
  const COOLDOWN_MS = 3000;
  const steps = stepsFor(profile);
  let last: number | null = null;
  let sum = 0;
  let gaps: number[] = [];
  let slowWindows = 0;
  let quietUntil = 0;
  return {
    sample(now: number): void {
      if (level >= steps.length - 1) return;
      if (last === null || now - last > 250) {
        last = now;
        return;
      }
      const gap = now - last;
      sum += gap;
      gaps.push(gap);
      last = now;
      if (now < quietUntil) {
        sum = 0;
        gaps = [];
        return;
      }
      if (sum < WINDOW_MS) return;
      const sorted = gaps.sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)]!;
      sum = 0;
      gaps = [];
      const target = qualityStep(profile).maxFps || 60;
      const slowGap = target >= 60 ? 1000 / 40 : 1000 / 22;
      slowWindows = median > slowGap ? slowWindows + 1 : 0;
      if (slowWindows >= 2) {
        slowWindows = 0;
        level += 1;
        quietUntil = now + COOLDOWN_MS;
        onLower();
        qualityListeners.forEach((l) => l());
      }
    },
  };
}

/** Minimum time between two battle frames right now, in ms (0 = no cap). */
/**
 * CALMA (Dec 2026 — phones ran hot left open like an idle game): between
 * waves, with nothing moving on the map, the map and the 3D layer draw far
 * less often (10 fps on phones, 30 on computers). Any touch, click or key
 * brings the full rate back at once, for a few seconds.
 */
let sceneCalm = false;
let lastInteractionAt = -Infinity;
const CALM_AFTER_INPUT_MS = 3000;
export const CALM_FRAME_MS = { phone: 100, computer: 1000 / 30 } as const;

// any touch, click, key or scroll anywhere on the page wakes the renderers up
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  const wake = () => noteUserInteraction();
  for (const ev of ["pointerdown", "keydown", "wheel"]) window.addEventListener(ev, wake, { capture: true, passive: true });
}

export function setSceneCalm(calm: boolean): void {
  sceneCalm = calm;
}
export function noteUserInteraction(nowMs: number = performance.now()): void {
  lastInteractionAt = nowMs;
}
/** The frame gap the renderers use: minFrameMs, stretched while the scene is calm. */
export function renderFrameMs(nowMs: number = performance.now(), profile: RenderProfile = RENDER_PROFILE): number {
  const base = minFrameMs(profile);
  // computers stay smooth: the calm rate is for phones (heat), never a sluggish cursor on a PC
  if (!profile.lowPower) return base;
  if (!sceneCalm || nowMs - lastInteractionAt < CALM_AFTER_INPUT_MS) return base;
  return Math.max(base, profile.lowPower ? CALM_FRAME_MS.phone : CALM_FRAME_MS.computer);
}

export function minFrameMs(profile: RenderProfile = RENDER_PROFILE): number {
  const fps = qualityStep(profile).maxFps;
  return fps > 0 ? 1000 / fps : 0;
}

/**
 * ONE FRAME RHYTHM (Dec 2026 — "travadas" on fast PCs): the game tick, the 2D map and the 3D layer
 * each decided on their own which screen refreshes to use under the 60 fps cap. On a 120–165 Hz
 * monitor they could settle on different refreshes — the 3D drawn on one, the map on the next, the
 * game state advanced on a third — and moving things judder against each other. They now all ask
 * this shared slot, decided once per refresh (every callback of a refresh gets the same timestamp):
 * either everybody moves on this refresh or nobody does.
 */
let slotTs = -1;
let slotDue = false;
let slotLast: number | null = null;
export function frameSlot(now: number, profile: RenderProfile = RENDER_PROFILE): boolean {
  if (now === slotTs) return slotDue;
  // a refresh far from the last one (a hidden tab, a pause) starts the rhythm over
  if (slotLast !== null && now < slotLast) slotLast = null;
  slotTs = now;
  slotDue = frameDue(now, slotLast, minFrameMs(profile));
  if (slotDue) slotLast = now;
  return slotDue;
}

/**
 * Whether a frame at `now` should be drawn, given the last drawn one —
 * with a little slack so a 60 Hz screen lands steadily on every 2nd frame.
 */
export function frameDue(now: number, lastDrawn: number | null, minMs: number): boolean {
  return minMs <= 0 || lastDrawn === null || now - lastDrawn >= minMs - 4;
}
