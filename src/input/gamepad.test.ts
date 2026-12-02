import { describe, expect, it } from "vitest";
import { BTN, CURSOR_MAX_SPEED, DEADZONE, buttonEdges, clampToView, deadzone, pickGamepad, readButtons, stickDelta } from "./gamepad";

const button = (pressed: boolean, value = pressed ? 1 : 0) => ({ pressed, value, touched: pressed }) as GamepadButton;
const pad = (over: Partial<Gamepad> = {}): Gamepad =>
  ({ id: "pad", index: 0, connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => button(false)), timestamp: 0, ...over }) as unknown as Gamepad;

describe("Controle: sticks", () => {
  it("ignores the drift around the center and rescales the rest to 0..1", () => {
    expect(deadzone(0)).toBe(0);
    expect(deadzone(DEADZONE * 0.9)).toBe(0);
    expect(deadzone(-0.05)).toBe(0);
    expect(deadzone(1)).toBeCloseTo(1);
    expect(deadzone(-1)).toBeCloseTo(-1);
    expect(deadzone(1.4)).toBeCloseTo(1);
    expect(deadzone(Number.NaN)).toBe(0);
  });

  it("small tilts aim slowly, a full tilt moves at full speed, and a resting stick doesn't move", () => {
    expect(stickDelta(0.1, -0.1, 1)).toEqual({ dx: 0, dy: 0 });
    const full = stickDelta(1, 0, 1);
    expect(full.dx).toBeCloseTo(CURSOR_MAX_SPEED);
    expect(full.dy).toBeCloseTo(0);
    const half = stickDelta(0.59, 0, 1);
    expect(half.dx).toBeGreaterThan(0);
    expect(half.dx).toBeLessThan(CURSOR_MAX_SPEED * 0.35);
    const up = stickDelta(0, -1, 0.5);
    expect(up.dy).toBeCloseTo(-CURSOR_MAX_SPEED / 2);
  });
});

describe("Controle: buttons", () => {
  it("reads pressed buttons and analog triggers past half-way", () => {
    const p = pad();
    (p.buttons as GamepadButton[])[BTN.A] = button(true);
    (p.buttons as GamepadButton[])[BTN.RT] = button(false, 0.8);
    (p.buttons as GamepadButton[])[BTN.LT] = button(false, 0.2);
    const b = readButtons(p);
    expect(b[BTN.A]).toBe(true);
    expect(b[BTN.RT]).toBe(true);
    expect(b[BTN.LT]).toBe(false);
    expect(b[BTN.B]).toBe(false);
  });

  it("reports only what changed between two frames", () => {
    const prev = [false, true, false];
    const now = [true, false, false, true];
    expect(buttonEdges(prev, now)).toEqual({ down: [0, 3], up: [1] });
    expect(buttonEdges(now, now)).toEqual({ down: [], up: [] });
  });

  it("prefers a standard-layout pad, skips disconnected ones, and copes with none", () => {
    const odd = pad({ index: 0, mapping: "" as GamepadMappingType });
    const std = pad({ index: 1 });
    const gone = pad({ index: 2, connected: false });
    expect(pickGamepad([odd, std])).toBe(std);
    expect(pickGamepad([odd, null])).toBe(odd);
    expect(pickGamepad([gone, null])).toBeNull();
    expect(pickGamepad([])).toBeNull();
  });

  it("keeps the cursor on screen", () => {
    expect(clampToView(-20, 50, 800, 600)).toEqual({ x: 0, y: 50 });
    expect(clampToView(900, 700, 800, 600)).toEqual({ x: 799, y: 599 });
  });
});
