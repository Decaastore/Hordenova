import { useState, type CSSProperties } from "react";
import { getItemDefinition, type ItemCategory } from "@/config/itemDefinitions";
import { getItemVisualAsset } from "@/config/itemAssets";
import { getRarityDefinition } from "@/config/rarity";
import { AmuletIcon, GemIcon } from "./icons";

/**
 * IDENTIDADE VISUAL DEFINITIVA — the ONE component that renders an item's
 * picture anywhere in the app (Inventory tiles, item details, the boss-drop
 * reward banner, tower equipment slots, and every Marketplace surface).
 * This is the single source of truth the item-asset pipeline funnels into:
 *
 *   ItemDefinition.visualAssetId -> itemAssets.ts registry -> ItemGlyph
 *
 * Real per-item art (see itemAssets.ts's header for the file convention and
 * exact contract) always wins when supplied. When it isn't — or the file
 * 404s at runtime — this falls back to a generic, hand-drawn category icon
 * (AmuletIcon for AMULET, GemIcon otherwise) so nothing ever renders
 * broken or blank. That fallback is a placeholder, never the intended
 * final look for a shipped item — see itemAssets.ts.
 *
 * The rarity-colored frame/glow/background below is drawn by THIS
 * wrapper, identically whether it's showing real art or the fallback icon
 * — real artwork must never bake its own rarity color in (see
 * itemAssets.ts), so the exact same image reads correctly at whatever
 * rarity treatment the UI applies around it.
 */
function iconForCategory(category: ItemCategory) {
  switch (category) {
    case "AMULET":
      return AmuletIcon;
    default:
      return GemIcon;
  }
}

interface ItemGlyphProps {
  /** The item's definition id (ItemDefinition.id) — everything else (art, rarity, fallback icon) is derived from it. */
  itemDefinitionId: string;
  size?: number;
  /**
   * "framed" (default): the item sits in its own little display case — dark velvet, a light of its rarity's
   * colour behind it, a shadow under it and a bevelled rarity-coloured edge.
   * "bare": the same lighting and shadow with no case, for when the surrounding card is already the frame
   * (the inventory tiles, the item showcase).
   */
  variant?: "framed" | "bare";
}

/**
 * VITRINE DOS ITENS (Dec 2026) — the items used to sit small inside a flat coloured box, like app icons.
 * Now the art is big and lit like a real object on display: a spotlight of its rarity behind it, a soft
 * contact shadow on the "floor" under it, a drop shadow on the art itself, and a bevelled edge.
 */
export function ItemGlyph({ itemDefinitionId, size = 56, variant = "framed" }: ItemGlyphProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const def = getItemDefinition(itemDefinitionId);
  if (!def) return null;

  const rarity = getRarityDefinition(def.rarity);
  const asset = getItemVisualAsset(def.visualAssetId);
  const showRealArt = !!asset.imageSrc && !imageFailed;
  const Icon = iconForCategory(def.category);
  const framed = variant === "framed";
  const tiny = size < 32;

  const wrapperStyle: CSSProperties = {
    position: "relative",
    width: size,
    height: size,
    borderRadius: Math.max(4, Math.round(size * 0.16)),
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: framed ? "hidden" : "visible",
    background: framed
      ? `radial-gradient(ellipse 58% 52% at 50% 44%, ${rarity.color}40, transparent 70%), radial-gradient(ellipse 80% 40% at 50% 104%, rgba(0,0,0,.75), transparent 70%), linear-gradient(160deg, #221a12, #0b0806 75%)`
      : `radial-gradient(ellipse 52% 48% at 50% 46%, ${rarity.color}38, transparent 72%)`,
    border: framed ? `1px solid ${rarity.color}cc` : undefined,
    boxShadow: framed
      ? `inset 0 1px 0 rgba(255,255,255,.10), inset 0 0 0 1px rgba(0,0,0,.55), inset 0 0 ${Math.round(size * 0.28)}px rgba(0,0,0,.75)${rarity.order >= 3 ? `, 0 0 ${Math.round(size * 0.22)}px ${rarity.glow}` : ""}`
      : undefined,
  };
  const artSize = Math.round(size * (framed ? (tiny ? 0.92 : 0.86) : 1));

  // the item breathes in its frame; the rarest ones also catch a passing glint
  const shines = def.rarity === "LEGENDARY" || def.rarity === "MYTHIC";
  return (
    <div style={wrapperStyle} className={shines && framed ? "hn-sheen" : undefined}>
      {!tiny && (
        // contact shadow: the object rests on something
        <span
          aria-hidden
          style={{ position: "absolute", left: "22%", right: "22%", bottom: framed ? "9%" : "2%", height: "12%", borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(0,0,0,.7), transparent 70%)", pointerEvents: "none" }}
        />
      )}
      {showRealArt ? (
        <img
          src={asset.imageSrc}
          alt=""
          draggable={false}
          onError={() => setImageFailed(true)}
          className={tiny ? undefined : "hn-float"}
          style={{ position: "relative", width: artSize, height: artSize, objectFit: "contain", filter: tiny ? undefined : `drop-shadow(0 ${Math.max(1, Math.round(size * 0.05))}px ${Math.max(1, Math.round(size * 0.05))}px rgba(0,0,0,.85))` }}
        />
      ) : (
        <Icon size={size * 0.55} color={rarity.color} />
      )}
    </div>
  );
}
