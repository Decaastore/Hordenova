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
    ? { lowPower, canvasMaxDpr: 1.5, glDpr: [1, 1.25], antialias: false, softShadows: false, maxFps: 30 }
    : { lowPower, canvasMaxDpr: 2, glDpr: [1, 2], antialias: true, softShadows: true, maxFps: 0 };
}

export const RENDER_PROFILE: RenderProfile = makeRenderProfile(detectLowPower());

/** The pixel density the 2D battle canvas should use right now. */
export function canvasDpr(profile: RenderProfile = RENDER_PROFILE): number {
  const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
  return Math.min(dpr, profile.canvasMaxDpr);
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
