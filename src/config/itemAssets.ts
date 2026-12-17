/**
 * IDENTIDADE VISUAL DEFINITIVA — the single registry mapping an item's
 * `visualAssetId` (declared on its ItemDefinition, see itemDefinitions.ts)
 * to its real artwork. `ui/ItemGlyph.tsx` is the ONLY component that reads
 * this file, and every screen that shows an item's picture — Inventory,
 * hover tooltip, item details modal, boss-drop reward banner, tower
 * equipment slots/picker, and every Marketplace surface (cards, detail
 * modal, create-listing flow, My Market) — renders through ItemGlyph. That
 * means dropping a real image in here is the ONE change ever needed to
 * make it appear correctly everywhere at once; no per-screen wiring, no
 * hardcoded paths anywhere else in the app.
 *
 * WHAT `imageSrc` MUST BE: a real, standalone picture of the item alone —
 * transparent background, no rarity border/glow/background baked in, no
 * text, no letters, no numbers, no watermark. Rarity presentation (border,
 * glow, background wash, tooltip color) is entirely the UI's job, applied
 * by the wrapper `ItemGlyph` already draws around whatever it renders —
 * the same wrapper for a real image as for the fallback icon below. This
 * keeps one asset usable at every rarity treatment without ever burning a
 * color into the art.
 *
 * FILE CONVENTION: static image files (once supplied) belong in
 * `public/items/<category-lowercase>/<visualAssetId>.<ext>` — e.g.
 * `public/items/amulets/mosswood_charm.png` served at
 * `/items/amulets/mosswood_charm.png`. This mirrors the one binary-asset
 * convention this project already has (`public/audio/...`) and needs zero
 * bundler configuration: Vite serves anything under `public/` verbatim at
 * the site root.
 *
 * AN ENTRY WITH NO `imageSrc` IS NOT A BUG. It means real art hasn't been
 * supplied yet for that item — this repo has no image-generation tool
 * available, so no entry below is ever faked with a placeholder or stock
 * image standing in as "real art". `ItemGlyph` falls back to a generic,
 * hand-drawn category icon in that case (see icons.tsx), so nothing ever
 * renders broken or blank — the fallback is a graceful placeholder, never
 * the intended final look. See this feature's delivery report for the
 * exact art brief per item still needed.
 *
 * NEW ITEM RULE: every future item (weapon, armor, boss trophy, resource,
 * rare relic, whatever comes next) declares its own `visualAssetId` on its
 * ItemDefinition and gets its own entry here — never a shared
 * "category -> one generic icon" mapping as the real design. The generic
 * icon only ever exists as ItemGlyph's own fallback for an item whose real
 * art hasn't shipped yet.
 */
export interface ItemVisualAsset {
  /** Public path to the item's real artwork. Undefined = not supplied yet; ItemGlyph falls back to a generic category icon. */
  imageSrc?: string;
}

export const ITEM_VISUAL_ASSETS: Record<string, ItemVisualAsset> = {
  warden_fragment: { imageSrc: "/items/materials/warden_fragment.webp" },
  // AMULETOS + MÍTICO — IDENTIDADE VISUAL DEFINITIVA. All 3 confirmed
  // amulets and the game's single MYTHIC item now have their own real
  // artwork, supplied by the user and matted to a transparent background
  // (every source render had an opaque near-black backdrop baked in, not
  // real alpha) before landing here. ancient_core (a RUNE) and warden_fragment
  // (a MATERIAL) have painted art made in Canva (public/items/runes, /materials) —
  // a painted render can replace either one by changing its path here.
  mosswood_charm: { imageSrc: "/items/amulets/mosswood_charm.webp" },
  ancient_core: { imageSrc: "/items/runes/ancient_core.webp" },
  hollow_sigil: { imageSrc: "/items/amulets/hollow_sigil.webp" },
  wardens_eye: { imageSrc: "/items/amulets/wardens_eye.webp" },
  crown_of_the_hollow_king: { imageSrc: "/items/artifacts/crown_of_the_hollow_king.webp" },
  // RANKING · ETERNO relics — painted art made in Canva, matted to transparency (public/items/relics)
  immortal_hourglass: { imageSrc: "/items/relics/immortal_hourglass.webp" },
  eternal_sand: { imageSrc: "/items/relics/eternal_sand.webp" },
};

export function getItemVisualAsset(visualAssetId: string): ItemVisualAsset {
  return ITEM_VISUAL_ASSETS[visualAssetId] ?? {};
}
