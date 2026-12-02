/**
 * CONTROLE (gamepad) — the pure part: reading sticks and buttons from the
 * browser's standard gamepad layout (Xbox / PlayStation / generic, wired or
 * Bluetooth). The component in ui/GamepadCursor.tsx turns this into a
 * cursor that plays the whole game and site the same way a mouse does.
 *
 * Standard mapping (https://w3c.github.io/gamepad/#remapping):
 *   0 A / Cross     1 B / Circle    2 X / Square    3 Y / Triangle
 *   4 LB / L1       5 RB / R1       6 LT / L2       7 RT / R2
 *   8 View / Share  9 Menu / Options
 *   12–15 D-pad up / down / left / right
 *   axes 0,1 left stick · 2,3 right stick
 */

export const BTN = {
  A: 0,
  B: 1,
  X: 2,
  Y: 3,
  LB: 4,
  RB: 5,
  LT: 6,
  RT: 7,
  VIEW: 8,
  MENU: 9,
  UP: 12,
  DOWN: 13,
  LEFT: 14,
  RIGHT: 15,
} as const;

/** Stick travel ignored around the center (worn sticks drift). */
export const DEADZONE = 0.18;
/** Cursor speed at full stick, in CSS px per second. */
export const CURSOR_MAX_SPEED = 1300;
/** One D-pad tap nudges the cursor this many px (fine aiming). */
export const DPAD_NUDGE = 14;

/** A stick axis with the deadzone removed and rescaled back to 0..1, keeping its sign. */
export function deadzone(v: number, dz = DEADZONE): number {
  const a = Math.abs(v);
  if (!Number.isFinite(v) || a <= dz) return 0;
  return (Math.sign(v) * (Math.min(1, a) - dz)) / (1 - dz);
}

/**
 * Cursor movement for one frame from a stick: a curve (squared) so small
 * tilts aim precisely and a full tilt crosses the screen in about a second.
 */
export function stickDelta(x: number, y: number, dtSec: number, maxSpeed = CURSOR_MAX_SPEED): { dx: number; dy: number } {
  const ax = deadzone(x);
  const ay = deadzone(y);
  const mag = Math.min(1, Math.hypot(ax, ay));
  if (mag === 0) return { dx: 0, dy: 0 };
  const speed = maxSpeed * mag * mag * dtSec;
  return { dx: (ax / mag) * speed, dy: (ay / mag) * speed };
}

/** Pressed state of every button, tolerant of pads that report fewer buttons. */
export function readButtons(pad: Pick<Gamepad, "buttons">): boolean[] {
  return Array.from(pad.buttons, (b) => !!b && (b.pressed || b.value > 0.5));
}

/** Buttons that went down / up between two frames. */
export function buttonEdges(prev: readonly boolean[], now: readonly boolean[]): { down: number[]; up: number[] } {
  const down: number[] = [];
  const up: number[] = [];
  const n = Math.max(prev.length, now.length);
  for (let i = 0; i < n; i++) {
    const a = !!prev[i];
    const b = !!now[i];
    if (b && !a) down.push(i);
    else if (a && !b) up.push(i);
  }
  return { down, up };
}

/** The first connected pad that reports the standard layout (or any pad when none does). */
export function pickGamepad(pads: readonly (Gamepad | null)[]): Gamepad | null {
  const live = pads.filter((p): p is Gamepad => !!p && p.connected);
  return live.find((p) => p.mapping === "standard") ?? live[0] ?? null;
}

/** Clamp a point inside the viewport. */
export function clampToView(x: number, y: number, w: number, h: number): { x: number; y: number } {
  return { x: Math.max(0, Math.min(w - 1, x)), y: Math.max(0, Math.min(h - 1, y)) };
}
