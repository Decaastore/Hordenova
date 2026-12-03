import { afterEach, describe, expect, it } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ItemGlyph } from "./ItemGlyph";
import { ITEM_VISUAL_ASSETS } from "@/config/itemAssets";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function render(itemDefinitionId: string, size?: number): { container: HTMLDivElement; root: Root } {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(<ItemGlyph itemDefinitionId={itemDefinitionId} size={size} />);
  });
  return { container, root };
}

/**
 * IDENTIDADE VISUAL DEFINITIVA — ItemGlyph is the single component every
 * item touchpoint (Inventory, tooltip, item modal, boss-drop banner, tower
 * equipment, Marketplace) renders through. This locks in its two-mode
 * contract: real art from the registry wins when supplied, and a generic
 * hand-drawn category icon is the graceful fallback when it isn't (or the
 * file fails to load) — nothing ever renders broken or blank.
 *
 * Every item now has art registered (see itemAssets.ts). The scenarios
 * below change ancient_core's registry entry by hand — and put it back
 * after each test — so they stay independent of which items have art.
 */
const ANCIENT_CORE_ART = ITEM_VISUAL_ASSETS.ancient_core!.imageSrc;
describe("ui/ItemGlyph — real-art vs fallback-icon contract", () => {
  afterEach(() => {
    // Never leak a test-only imageSrc into another test — the registry is a shared module singleton.
    ITEM_VISUAL_ASSETS.ancient_core!.imageSrc = ANCIENT_CORE_ART;
  });

  it("renders the fallback hand-drawn icon (no <img>) for an item with no real art registered", () => {
    delete ITEM_VISUAL_ASSETS.ancient_core!.imageSrc;
    const { container } = render("ancient_core");
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("renders mosswood_charm's real supplied artwork via <img>, not the fallback icon", () => {
    const { container } = render("mosswood_charm");
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img!.getAttribute("src")).toBe("/items/amulets/mosswood_charm.webp");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("renders hollow_sigil's real supplied artwork via <img>, not the fallback icon", () => {
    const { container } = render("hollow_sigil");
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img!.getAttribute("src")).toBe("/items/amulets/hollow_sigil.webp");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("renders wardens_eye's real supplied artwork via <img>, not the fallback icon", () => {
    const { container } = render("wardens_eye");
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img!.getAttribute("src")).toBe("/items/amulets/wardens_eye.webp");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("renders crown_of_the_hollow_king's real supplied artwork via <img>, not the fallback icon", () => {
    const { container } = render("crown_of_the_hollow_king");
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img!.getAttribute("src")).toBe("/items/artifacts/crown_of_the_hollow_king.webp");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("renders real artwork via <img> once one is registered for any item's visualAssetId", () => {
    ITEM_VISUAL_ASSETS.ancient_core!.imageSrc = "/items/runes/ancient_core.png";
    const { container } = render("ancient_core");
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img!.getAttribute("src")).toBe("/items/runes/ancient_core.png");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("falls back to the hand-drawn icon if the registered image fails to load (404), never leaving a broken image", () => {
    ITEM_VISUAL_ASSETS.ancient_core!.imageSrc = "/items/runes/does-not-exist.png";
    const { container } = render("ancient_core");
    const img = container.querySelector("img")!;
    act(() => img.dispatchEvent(new Event("error")));
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("returns null for an unknown item id instead of throwing", () => {
    const { container } = render("not-a-real-item");
    expect(container.innerHTML).toBe("");
  });

  it("real art never bakes in a rarity color — the wrapper's rarity border/glow applies identically with or without registered art", () => {
    const withoutArt = render("ancient_core", 48);
    const wrapperNoArt = withoutArt.container.firstElementChild as HTMLElement;
    const borderNoArt = wrapperNoArt.style.border;

    ITEM_VISUAL_ASSETS.ancient_core!.imageSrc = "/items/runes/ancient_core.png";
    const withArt = render("ancient_core", 48);
    const wrapperWithArt = withArt.container.firstElementChild as HTMLElement;
    expect(wrapperWithArt.style.border).toBe(borderNoArt);
  });
});
