import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
import { InventoryPanel } from "./InventoryPanel";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { createItemInstance, type ItemInstance } from "@/entities/Item";
import type { FusionEligibility, FusionOutcome } from "@/engine/ItemFusion";

function makeItem(itemDefinitionId: string): ItemInstance {
  return createItemInstance(itemDefinitionId, "player-1", { type: "BOSS_DROP", refId: "hollow-warden" });
}

function renderPanel(props: {
  inventory: ItemInstance[];
  getFusionEligibility?: (ids: string[]) => FusionEligibility;
  onAttemptFusion?: (ids: string[]) => FusionOutcome;
}): { container: HTMLDivElement; root: Root } {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(
      <LanguageProvider>
        <InventoryPanel
          inventory={props.inventory}
          localEconomyTotals={{ bossesDefeatedTotal: 0, miniBossesDefeatedTotal: 0 }}
          onClose={() => {}}
          inventoryCapacity={20}
          overflowInventory={[]}
          onClaimOverflowItem={() => {}}
          gemShards={0}
          onConvertGemShards={() => {}}
          freeGems={0}
          purchasedGems={0}
          prestigeLevel={0}
          bestWave={0}
          onUpgradePrestige={() => {}}
          getFusionEligibility={props.getFusionEligibility ?? (() => ({ ok: false, reason: "WRONG_COUNT" }))}
          onAttemptFusion={props.onAttemptFusion ?? (() => ({ status: "BLOCKED", reason: "WRONG_COUNT" }))}
        />
      </LanguageProvider>,
    );
  });
  return { container, root };
}

function enterFusion(container: HTMLDivElement): void {
  const toggle = container.querySelector("[data-testid=inventory-fusion-toggle]") as HTMLButtonElement;
  act(() => toggle.dispatchEvent(new MouseEvent("click", { bubbles: true })));
}

function fusionTiles(container: HTMLDivElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>(".hordenova-item-tile"));
}

function click(el: Element): void {
  act(() => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
}

function findExactButton(container: HTMLDivElement, text: string): HTMLButtonElement | null {
  return Array.from(container.querySelectorAll("button")).find((b) => b.textContent === text) ?? null;
}

/**
 * SISTEMA DE FUSÃO DE ITENS — the "FUSÃO DE ITENS" section inside the
 * existing Inventory screen. Confirmation must be impossible with fewer
 * than 3 items selected, and onAttemptFusion (the only place Gems/items are
 * ever actually spent) must never fire before the explicit CONFIRMAR click.
 */
describe("InventoryPanel — Item Fusion mode (SISTEMA DE FUSÃO DE ITENS)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("fusion is a mode: off by default, and turning it on shows the bench with an empty pick", () => {
    const item = makeItem("warden_fragment");
    const { container } = renderPanel({ inventory: [item] });
    expect(container.textContent).not.toContain("0/3 selected");
    enterFusion(container);
    expect(container.textContent).toContain("ITEM FUSION");
    expect(container.textContent).toContain("0/3 selected");
  });

  it("picking fewer than 3 items keeps CONFIRM FUSION disabled", () => {
    const items = [makeItem("warden_fragment"), makeItem("warden_fragment")];
    const { container } = renderPanel({ inventory: items });
    enterFusion(container);
    const tiles = fusionTiles(container);
    expect(tiles).toHaveLength(2);
    expect(tiles[0]!.title).toBe("Select for fusion");
    click(tiles[0]!);

    expect(container.textContent).toContain("1/3 selected");
    expect(findExactButton(container, "CONFIRM FUSION")!.disabled).toBe(true);
  });

  it("picking exactly 3 eligible items enables CONFIRM FUSION and shows the success chance", () => {
    const items = [makeItem("warden_fragment"), makeItem("warden_fragment"), makeItem("warden_fragment")];
    const { container } = renderPanel({ inventory: items, getFusionEligibility: () => ({ ok: true, rarity: "COMMON", nextRarity: "UNCOMMON" }) });
    enterFusion(container);
    for (const tile of fusionTiles(container)) click(tile);

    expect(container.textContent).toContain("3/3 selected");
    expect(container.textContent).toContain("40.00%"); // COMMON's chance
    expect(container.textContent).toContain("destroyed");
    expect(findExactButton(container, "CONFIRM FUSION")!.disabled).toBe(false);
  });

  it("the quick pick fills the bench with 3 copies of that rarity", () => {
    const items = [makeItem("warden_fragment"), makeItem("warden_fragment"), makeItem("warden_fragment"), makeItem("mosswood_charm")];
    const { container } = renderPanel({ inventory: items });
    enterFusion(container);
    expect(findExactButton(container, "3× Uncommon")).toBeNull();
    click(findExactButton(container, "3× Common")!);
    expect(container.textContent).toContain("3/3 selected");
  });

  it("clicking CONFIRM FUSION only arms a confirmation step — onAttemptFusion is NOT called from the first click", () => {
    const items = [makeItem("warden_fragment"), makeItem("warden_fragment"), makeItem("warden_fragment")];
    const onAttemptFusion = vi.fn();
    const { container } = renderPanel({ inventory: items, getFusionEligibility: () => ({ ok: true, rarity: "COMMON", nextRarity: "UNCOMMON" }), onAttemptFusion });
    enterFusion(container);
    for (const tile of fusionTiles(container)) click(tile);
    click(findExactButton(container, "CONFIRM FUSION")!);

    expect(onAttemptFusion).not.toHaveBeenCalled();
    expect(findExactButton(container, "CONFIRM")).not.toBeNull();
    expect(findExactButton(container, "CANCEL")).not.toBeNull();
  });

  it("confirming calls onAttemptFusion exactly once with the 3 picked instanceIds", () => {
    const items = [makeItem("warden_fragment"), makeItem("warden_fragment"), makeItem("warden_fragment")];
    const onAttemptFusion = vi.fn((_ids: string[]) => ({ status: "FAILURE", rarity: "COMMON", nextRarity: "UNCOMMON" }) as FusionOutcome);
    const { container } = renderPanel({ inventory: items, getFusionEligibility: () => ({ ok: true, rarity: "COMMON", nextRarity: "UNCOMMON" }), onAttemptFusion });
    enterFusion(container);
    const tiles = fusionTiles(container);
    for (const tile of tiles) click(tile);
    click(findExactButton(container, "CONFIRM FUSION")!);
    click(findExactButton(container, "CONFIRM")!);

    expect(onAttemptFusion).toHaveBeenCalledTimes(1);
    expect([...onAttemptFusion.mock.calls[0]![0]].sort()).toEqual(items.map((i) => i.instanceId).sort());
    expect(container.textContent).toContain("Fusion failed");
  });

  it("shows the success message with the new item's name after a successful fusion", () => {
    const items = [makeItem("warden_fragment"), makeItem("warden_fragment"), makeItem("warden_fragment")];
    const resultItem = createItemInstance("mosswood_charm", "player-1", { type: "FUSION", refId: "fusion" });
    const onAttemptFusion = vi.fn(() => ({ status: "SUCCESS", rarity: "COMMON", nextRarity: "UNCOMMON", resultItem }) as FusionOutcome);
    const { container } = renderPanel({ inventory: items, getFusionEligibility: () => ({ ok: true, rarity: "COMMON", nextRarity: "UNCOMMON" }), onAttemptFusion });
    enterFusion(container);
    for (const tile of fusionTiles(container)) click(tile);
    click(findExactButton(container, "CONFIRM FUSION")!);
    click(findExactButton(container, "CONFIRM")!);

    expect(container.textContent).toContain("Fusion complete");
    expect(container.textContent).toContain("Mosswood Charm");
  });

  it("after the first pick, items of another rarity can't be picked", () => {
    const items = [makeItem("warden_fragment"), makeItem("warden_fragment"), makeItem("mosswood_charm")];
    const { container } = renderPanel({ inventory: items });
    enterFusion(container);
    const fragment = fusionTiles(container).find((tile) => tile.textContent?.includes("Warden Fragment"))!;
    click(fragment);
    const charm = fusionTiles(container).find((tile) => tile.textContent?.includes("Mosswood Charm"))!;
    expect(charm.disabled).toBe(true);
  });

  it("an engine block reason is shown instead of the odds", () => {
    const items = [makeItem("warden_fragment"), makeItem("warden_fragment"), makeItem("warden_fragment")];
    const { container } = renderPanel({ inventory: items, getFusionEligibility: () => ({ ok: false, reason: "MIXED_RARITY" }) });
    enterFusion(container);
    for (const tile of fusionTiles(container)) click(tile);
    expect(container.textContent).toContain("same rarity");
    expect(findExactButton(container, "CONFIRM FUSION")!.disabled).toBe(true);
  });

  it("a 4th pick is a no-op — the count never exceeds 3", () => {
    const items = [makeItem("warden_fragment"), makeItem("warden_fragment"), makeItem("warden_fragment"), makeItem("warden_fragment")];
    const { container } = renderPanel({ inventory: items });
    enterFusion(container);
    for (const tile of fusionTiles(container)) click(tile);
    expect(container.textContent).toContain("3/3 selected");
  });
});

describe("InventoryPanel — layout", () => {
  it("shows empty slots up to the capacity, and the first item's details in the side panel", () => {
    const items = [makeItem("warden_fragment"), makeItem("wardens_eye")];
    const { container } = renderPanel({ inventory: items });
    expect(container.querySelectorAll(".inv-slot-empty").length).toBe(18);
    // sorted by rarity, so the Legendary sits first and is the one described
    expect(container.querySelector(".inv-aside")!.textContent).toContain("Warden's Eye");
  });

  it("marks equipped items and names the tower in the details", () => {
    const eye = makeItem("wardens_eye");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    act(() => {
      root.render(
        <LanguageProvider>
          <InventoryPanel
            inventory={[eye]}
            localEconomyTotals={{ bossesDefeatedTotal: 0, miniBossesDefeatedTotal: 0 }}
            onClose={() => {}}
            inventoryCapacity={20}
            overflowInventory={[]}
            onClaimOverflowItem={() => {}}
            gemShards={0}
            onConvertGemShards={() => {}}
            freeGems={0}
            purchasedGems={0}
            prestigeLevel={0}
            bestWave={0}
            onUpgradePrestige={() => {}}
            getFusionEligibility={() => ({ ok: false, reason: "WRONG_COUNT" })}
            onAttemptFusion={() => ({ status: "BLOCKED", reason: "WRONG_COUNT" })}
            equippedTowers={{ [eye.instanceId]: "IRONWOOD" }}
          />
        </LanguageProvider>,
      );
    });
    expect(container.querySelector(".inv-tile-eq")).not.toBeNull();
    expect(container.querySelector("[data-testid=item-equipped-on]")!.textContent).toBe("Equipped on Ironwood");
  });
});

/**
 * AMULETOS COMO ITENS REAIS — the 3 confirmed real amulets (mosswood_charm/
 * hollow_sigil/wardens_eye) must show up as real inventory items: a
 * category filter chip, the AMULET tag, a rarity-colored icon, and a hover
 * tooltip with real effect/origin data — never flat text.
 */
describe("InventoryPanel — AMULET category (AMULETOS COMO ITENS REAIS)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows no category filter row when every owned item is the same category (single-category inventory)", () => {
    const items = [makeItem("mosswood_charm"), makeItem("hollow_sigil")];
    const { container } = renderPanel({ inventory: items });
    expect(findExactButton(container, "Amulet")).toBeNull();
  });

  it("shows an ALL + AMULET filter chip row once the inventory mixes an amulet with a non-amulet item", () => {
    const items = [makeItem("warden_fragment"), makeItem("mosswood_charm")];
    const { container } = renderPanel({ inventory: items });
    const allChip = findExactButton(container, "All");
    const amuletChip = findExactButton(container, "Amulet");
    expect(allChip).not.toBeNull();
    expect(amuletChip).not.toBeNull();
  });

  it("clicking the AMULET chip filters the grid down to only the amulet items", () => {
    const items = [makeItem("warden_fragment"), makeItem("mosswood_charm"), makeItem("hollow_sigil")];
    const { container } = renderPanel({ inventory: items });

    expect(container.textContent).toContain("Warden Fragment");
    expect(container.textContent).toContain("Mosswood Charm");

    act(() => findExactButton(container, "Amulet")!.dispatchEvent(new MouseEvent("click", { bubbles: true })));

    expect(container.textContent).not.toContain("Warden Fragment");
    expect(container.textContent).toContain("Mosswood Charm");
    expect(container.textContent).toContain("Hollow Sigil");
  });

  it("each of the 3 confirmed amulets renders its real name and rarity badge as a tile — not flat text", () => {
    const items = [makeItem("mosswood_charm"), makeItem("hollow_sigil"), makeItem("wardens_eye"), makeItem("warden_fragment")];
    const { container } = renderPanel({ inventory: items });

    expect(container.textContent).toContain("Mosswood Charm");
    expect(container.textContent).toContain("Hollow Sigil");
    expect(container.textContent).toContain("Warden's Eye");
    // Each tile renders its item as a real ItemGlyph (real artwork <img> where
    // registered — mosswood_charm today — or the fallback SVG icon otherwise)
    // inside a bordered tile, never a plain text row.
    const tiles = container.querySelectorAll(".hordenova-item-tile");
    expect(tiles.length).toBe(4);
    for (const tile of tiles) {
      expect(tile.querySelector("svg, img")).not.toBeNull();
    }
  });

  it("clicking an amulet tile shows its real data in the side panel (large icon, name, category, effect)", () => {
    const items = [{ ...makeItem("wardens_eye"), rolls: [22, 14, 26] }];
    const { container } = renderPanel({ inventory: items });

    // The tile's clickable content button wraps the icon, name, AND rarity
    // badge together, so its textContent isn't the name alone.
    const nameButton = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.includes("Warden's Eye"));
    expect(nameButton).not.toBeUndefined();
    act(() => nameButton!.dispatchEvent(new MouseEvent("click", { bubbles: true })));

    expect(container.textContent).toContain("Amulet");
    expect(container.textContent).toContain("+22% Crit Chance");
    expect(container.textContent).toContain("range 17–25");
  });
});
