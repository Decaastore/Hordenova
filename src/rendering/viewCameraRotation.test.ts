import { afterEach, describe, expect, it } from "vitest";
import { getViewTransform, isRotatedViewport, MAP_TURNS_ON_TALL_SCREENS, panBy, resetView, screenToWorld, viewMatrix, worldToScreen, zoomAt } from "./viewCamera";
import { WORLD_SIZE } from "@/config/gameBalance";

describe.skipIf(!MAP_TURNS_ON_TALL_SCREENS)("CELULAR EM PÉ — the map turns on a tall screen (switched off)", () => {
  afterEach(() => resetView());

  it("turns only when the screen is clearly taller than wide", () => {
    expect(isRotatedViewport(1400, 800)).toBe(false);
    expect(isRotatedViewport(400, 420)).toBe(false);
    expect(isRotatedViewport(390, 600)).toBe(true);
  });

  it("puts the portal side (world left) on top and the castle side (world right) at the bottom, filling the screen", () => {
    const v = getViewTransform(390, 600);
    expect(v.rotated).toBe(true);
    const left = worldToScreen(v, 0, WORLD_SIZE.height / 2);
    const right = worldToScreen(v, WORLD_SIZE.width, WORLD_SIZE.height / 2);
    expect(left.y).toBeLessThan(right.y);
    expect(Math.max(right.y - left.y, Math.abs(worldToScreen(v, 0, 0).x - worldToScreen(v, 0, WORLD_SIZE.height).x))).toBeCloseTo(Math.min(600, (390 / WORLD_SIZE.height) * WORLD_SIZE.width), 0);
  });

  it("screen ↔ world round-trips, and the canvas matrix agrees with worldToScreen", () => {
    for (const [w, h] of [[390, 600], [1200, 700]] as const) {
      const v = getViewTransform(w, h);
      const p = { x: 321, y: 123 };
      const s = worldToScreen(v, p.x, p.y);
      const back = screenToWorld(v, s.x, s.y);
      expect(back.x).toBeCloseTo(p.x, 6);
      expect(back.y).toBeCloseTo(p.y, 6);
      const [a, b, c, d, e, f] = viewMatrix(v);
      expect(a * p.x + c * p.y + e).toBeCloseTo(s.x, 6);
      expect(b * p.x + d * p.y + f).toBeCloseTo(s.y, 6);
    }
  });

  it("zooming keeps the point under the finger, and dragging moves the map with the finger, on a turned map too", () => {
    const v0 = getViewTransform(390, 600);
    const under = screenToWorld(v0, 100, 200);
    zoomAt(100, 200, 1.5, 390, 600);
    const v1 = getViewTransform(390, 600);
    const s = worldToScreen(v1, under.x, under.y);
    expect(s.x).toBeCloseTo(100, 4);
    expect(s.y).toBeCloseTo(200, 4);
    const before = worldToScreen(v1, 500, 300);
    panBy(10, 15, 390, 600);
    const after = worldToScreen(getViewTransform(390, 600), 500, 300);
    expect(after.x - before.x).toBeCloseTo(10, 4);
    expect(after.y - before.y).toBeCloseTo(15, 4);
  });
});

describe("the map never turns while the switch is off", () => {
  it("keeps the normal orientation on any screen", () => {
    expect(isRotatedViewport(390, 844)).toBe(MAP_TURNS_ON_TALL_SCREENS);
    expect(getViewTransform(390, 844).rotated).toBeFalsy();
  });
});
