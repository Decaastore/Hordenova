import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { useLandscapeFullscreen } from "./useLandscapeFullscreen";

function Probe({ on }: { on: boolean }) {
  useLandscapeFullscreen(on);
  return null;
}
const roots: Array<ReturnType<typeof createRoot>> = [];
function mount(on: boolean) {
  const root = createRoot(document.createElement("div"));
  roots.push(root);
  act(() => root.render(<Probe on={on} />));
  return root;
}

function setup(landscapeAtStart: boolean) {
  let landscape = landscapeAtStart;
  const listeners: Array<() => void> = [];
  vi.stubGlobal("matchMedia", (q: string) => ({
    get matches() {
      return q.includes("landscape") ? landscape : false;
    },
    addEventListener: (_: string, cb: () => void) => listeners.push(cb),
    removeEventListener: () => {},
  }));
  let fsEl: Element | null = null;
  Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => fsEl });
  const request = vi.fn(async () => {
    fsEl = document.documentElement;
    document.dispatchEvent(new Event("fullscreenchange"));
  });
  const exit = vi.fn(async () => {
    fsEl = null;
    document.dispatchEvent(new Event("fullscreenchange"));
  });
  document.documentElement.requestFullscreen = request as never;
  document.exitFullscreen = exit as never;
  return {
    request,
    exit,
    turn: (l: boolean) => {
      landscape = l;
      listeners.forEach((cb) => cb());
    },
    tap: () => window.dispatchEvent(new Event("pointerup")),
    leaveByHand: () => {
      fsEl = null;
      document.dispatchEvent(new Event("fullscreenchange"));
    },
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("CELULAR DEITADO — full screen when the phone turns sideways", () => {
  afterEach(() => {
    for (const r of roots.splice(0)) act(() => r.unmount());
    vi.unstubAllGlobals();
  });

  it("goes full screen on the first tap while sideways, and leaves it when turned upright", async () => {
    const env = setup(false);
    mount(true);
    env.tap();
    expect(env.request).not.toHaveBeenCalled(); // upright: nothing
    env.turn(true);
    env.tap();
    await flush();
    expect(env.request).toHaveBeenCalledTimes(1);
    env.turn(false);
    await flush();
    expect(env.exit).toHaveBeenCalledTimes(1);
  });

  it("respects a player who leaves full screen on purpose, until the phone turns again", async () => {
    const env = setup(true);
    mount(true);
    env.tap();
    await flush();
    env.leaveByHand();
    env.tap();
    await flush();
    expect(env.request).toHaveBeenCalledTimes(1);
    env.turn(false);
    env.turn(true);
    env.tap();
    await flush();
    expect(env.request).toHaveBeenCalledTimes(2);
  });

  it("does nothing on a computer", async () => {
    const env = setup(true);
    mount(false);
    env.tap();
    await flush();
    expect(env.request).not.toHaveBeenCalled();
  });
});
