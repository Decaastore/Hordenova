import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { checkForUpdate, getUpdateState, markUpdateAvailable, resetUpdateState, snoozeUpdate, SNOOZE_MS } from "./updateWatch";
import { lazyScreen } from "./lazyScreen";
import { Suspense } from "react";

const fakeFetch = (body: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => body })) as unknown as typeof fetch;

describe("JOGO ATUALIZADO — telling an open game a new version is out", () => {
  afterEach(() => resetUpdateState());

  it("a different build on the server means an update; the same build, a failure or junk does not", async () => {
    expect(await checkForUpdate(fakeFetch({ build: "b1" }), "b1")).toBe(false);
    expect(getUpdateState().available).toBe(false);
    expect(await checkForUpdate(fakeFetch({ build: "b1" }, false), "b0")).toBe(false);
    expect(await checkForUpdate(fakeFetch({ nope: 1 }), "b0")).toBe(false);
    expect(await checkForUpdate((async () => { throw new Error("offline"); }) as unknown as typeof fetch, "b0")).toBe(false);
    expect(getUpdateState().available).toBe(false);
    expect(await checkForUpdate(fakeFetch({ build: "b2" }), "b1")).toBe(true);
    expect(getUpdateState().available).toBe(true);
  });

  it("asks the server without the cache, every time", async () => {
    const f = fakeFetch({ build: "x" });
    await checkForUpdate(f, "x");
    const [url, init] = (f as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0]!;
    expect(url).toMatch(/^\/version\.json\?t=\d+$/);
    expect(init.cache).toBe("no-store");
  });

  it("'Later' hides the notice for a few minutes, then it is back", () => {
    vi.useFakeTimers();
    markUpdateAvailable();
    const now = Date.now();
    snoozeUpdate(now);
    expect(getUpdateState().snoozedUntil).toBe(now + SNOOZE_MS);
    expect(getUpdateState().available).toBe(true);
    vi.useRealTimers();
  });

  it("a screen whose file is gone (old version) raises the notice instead of crashing", async () => {
    const Broken = lazyScreen(() => Promise.reject(new Error("Failed to fetch dynamically imported module")));
    const el = document.createElement("div");
    const root = createRoot(el);
    await act(async () => {
      root.render(
        <Suspense fallback={null}>
          <Broken />
        </Suspense>,
      );
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(getUpdateState().available).toBe(true);
    expect(el.querySelector(".screen-loading")).not.toBeNull();
    act(() => root.unmount());
  });
});
