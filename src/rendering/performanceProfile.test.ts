import { afterEach, describe, expect, it, vi } from "vitest";
import { canvasDpr, createFrameGovernor, frameDue, liteQualityStep, makeRenderProfile, minFrameMs, qualityStep, resetLiteQuality } from "./performanceProfile";

const lite = makeRenderProfile(true);
const full = makeRenderProfile(false);

describe("DESEMPENHO NO CELULAR — render profile", () => {
  afterEach(() => resetLiteQuality());

  it("phones keep the 3D but light: one 3D layer, no real-time shadows, 30 fps, lighter pixels; computers keep everything", () => {
    expect(lite).toMatchObject({ extraWebglLayers: false, shadows: false, maxFps: 30, antialias: false, canvasMaxDpr: 1.25, glDpr: [1, 1], max3dCreatures: 24 });
    expect(full).toMatchObject({ extraWebglLayers: true, shadows: true, maxFps: 60, antialias: true, max3dCreatures: 90 });
  });

  it("frames at 30 fps land on every 2nd frame of a 60 Hz screen", () => {
    expect(frameDue(1016.7, 1000, 1000 / 30)).toBe(false);
    expect(frameDue(1033.4, 1000, 1000 / 30)).toBe(true);
    expect(frameDue(5, null, 1000 / 30)).toBe(true);
    expect(frameDue(1001, 1000, 0)).toBe(true);
  });

  it("a phone that can't keep up steps its map quality down, one step at a time, never below 1x", () => {
    vi.stubGlobal("devicePixelRatio", 3);
    const lowered = vi.fn();
    const gov = createFrameGovernor(lowered, lite);
    expect(canvasDpr(lite)).toBe(1.25);
    let t = 0;
    for (let i = 0; i < 90; i++) gov.sample((t += 60)); // ~16 fps for ~5.4 s (two slow windows)
    expect(lowered).toHaveBeenCalledTimes(1);
    expect(liteQualityStep()).toBe(1);
    expect(canvasDpr(lite)).toBe(1.1);
    for (let i = 0; i < 200; i++) gov.sample((t += 60));
    expect(canvasDpr(lite)).toBe(1);
    for (let i = 0; i < 200; i++) gov.sample((t += 60));
    expect(lowered).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });

  it("a notebook that can't hold 40 fps steps down too: density, then the 3D terrain, last the frame rate", () => {
    vi.stubGlobal("devicePixelRatio", 2);
    const lowered = vi.fn();
    const gov = createFrameGovernor(lowered, full);
    expect(canvasDpr(full)).toBe(2);
    expect(qualityStep(full)).toMatchObject({ maxFps: 60, extraLayers: true });
    let t = 0;
    for (let i = 0; i < 170; i++) gov.sample((t += 33)); // ~30 fps on a computer for ~5.6 s: too slow
    expect(canvasDpr(full)).toBe(1.5);
    for (let i = 0; i < 600; i++) gov.sample((t += 33));
    expect(qualityStep(full)).toMatchObject({ canvasDpr: 1, maxFps: 30, extraLayers: false });
    expect(minFrameMs(full)).toBeCloseTo(1000 / 30);
    vi.unstubAllGlobals();
  });

  it("a notebook graphics chip starts lighter: 1.5x at most, plain shadows on a smaller map", () => {
    const nb = makeRenderProfile(false, true);
    expect(nb).toMatchObject({ modestGpu: true, canvasMaxDpr: 1.5, softShadows: false, shadows: true, shadowMapSize: 1024, max3dCreatures: 60 });
    expect(qualityStep(nb)).toMatchObject({ canvasDpr: 1.5, glDpr: [1, 1.5], maxFps: 60 });
    expect(full.shadowMapSize).toBe(2048);
  });

  it("a computer at a steady 60 fps keeps full quality", () => {
    const lowered = vi.fn();
    const gov = createFrameGovernor(lowered, full);
    let t = 0;
    for (let i = 0; i < 600; i++) gov.sample((t += 16.7));
    expect(lowered).not.toHaveBeenCalled();
    expect(minFrameMs(full)).toBeCloseTo(1000 / 60);
  });

  it("one stall (a shader warming up, a save) never drops the quality: only a slow typical frame, twice in a row", () => {
    const lowered = vi.fn();
    const gov = createFrameGovernor(lowered, full);
    let t = 0;
    for (let k = 0; k < 6; k++) {
      for (let i = 0; i < 140; i++) gov.sample((t += 16.7));
      gov.sample((t += 240)); // a hitch every ~2.5 s
    }
    expect(lowered).not.toHaveBeenCalled();
  });

  it("a phone running smoothly, or one coming back from a pause, keeps its quality", () => {
    const lowered = vi.fn();
    const gov = createFrameGovernor(lowered, lite);
    let t = 0;
    for (let i = 0; i < 300; i++) gov.sample((t += 33.4)); // a steady 30 fps
    gov.sample((t += 5000)); // hidden tab / pause
    for (let i = 0; i < 100; i++) gov.sample((t += 33.4));
    expect(lowered).not.toHaveBeenCalled();
    expect(createFrameGovernor(lowered, full)).toBeTruthy();
  });
});

describe("CALMA — nothing moving, draw less", () => {
  it("stretches the frame gap while the scene is calm, and any input brings the full rate back", async () => {
    const m = await import("./performanceProfile");
    const lite = m.makeRenderProfile(true);
    m.setSceneCalm(false);
    expect(m.renderFrameMs(100_000, lite)).toBe(m.minFrameMs(lite));
    m.setSceneCalm(true);
    expect(m.renderFrameMs(100_000, lite)).toBe(m.CALM_FRAME_MS.phone);
    m.noteUserInteraction(99_000);
    expect(m.renderFrameMs(100_000, lite)).toBe(m.minFrameMs(lite));
    expect(m.renderFrameMs(103_500, lite)).toBe(m.CALM_FRAME_MS.phone);
    m.setSceneCalm(false);
  });

  it("computers never slow down for calm: the cursor and the tower preview stay smooth", async () => {
    const m = await import("./performanceProfile");
    const pc = m.makeRenderProfile(false);
    m.setSceneCalm(true);
    expect(m.renderFrameMs(500_000, pc)).toBe(m.minFrameMs(pc));
    m.setSceneCalm(false);
  });
});
