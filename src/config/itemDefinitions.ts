import type { Rarity } from "./rarity";

/**
 * Item System spec sections 8/13/17/26 — real item identity instead of
 * `inventory = ["sword", "sword"]`. This file holds DEFINITIONS (the
 * template every dropped copy is stamped from); entities/Item.ts holds the
 * per-copy INSTANCE (unique id, owner, history).
 *
 * Effects are declarative data only in this pass — nothing in CombatSystem
 * reads `ItemEffect` yet (spec section 26: "crie a base de categorias/
 * effects para permitir isso" — build the base, not the full integration).
 * That's a deliberate scope cut, not an oversight: wiring live combat
 * math to a MYTHIC drop is exactly the kind of change that could blow up
 * the ~wave 450-460 balance wall (spec section 27), and doing it without a
 * dedicated balance pass would be irresponsible. The shape below is what a
 * future CombatSystem hook would read.
 */
/**
 * AMULETOS COMO ITENS REAIS — "AMULET" joins the category union as its own
 * first-class type rather than staying folded into the generic "RELIC"
 * bucket. This is a RECLASSIFICATION of the one real amulet this catalog
 * already has (mosswood_charm, below) — its id/name/description/lore/
 * rarity/effects/source/tradable are all untouched, only the category value
 * changes. The union stays extensible on purpose (spec: "quero que o
 * sistema fique preparado para... AMULETOS, ARMAS, ARMADURAS, RECURSOS,
 * ITENS DE BOSS, ITENS RAROS") — a future WEAPON/ARMOR category is exactly
 * this same one-line addition, not a parallel item system.
 */
export type ItemCategory = "MATERIAL" | "AMULET" | "RELIC" | "RUNE" | "ARTIFACT" | "COSMETIC";

export type ItemEffectKind =
  | "TOWER_DAMAGE_PERCENT"
  | "TOWER_ATTACK_SPEED_PERCENT"
  | "BOSS_DAMAGE_PERCENT"
  | "CRIT_CHANCE_PERCENT"
  /** LENDÁRIO — every MARK_EVERY_HITS hits, this tower marks its target: for MARK_DURATION_MS it takes +value% damage from EVERY tower (config/itemRolls.ts). */
  | "MARK_PERCENT"
  /** MÍTICO — every OTHER tower within AURA_RADIUS of this one deals +value% damage (the strongest aura wins, auras don't stack). */
  | "AURA_DAMAGE_PERCENT"
  | "COSMETIC_ONLY";

export interface ItemEffect {
  kind: ItemEffectKind;
  /** Percentage points (2 = +2%). Not yet read by CombatSystem — see file header. */
  value: number;
}

/** Where an item's definition can be obtained — descriptive metadata; the DropTable in dropTables.ts is what actually rolls it. */
export interface ItemSource {
  type: "BOSS_DROP" | "MINI_BOSS_DROP" | "PHASE_MILESTONE" | "RANKED";
  /** BossDefinition.id or a phase milestone id. */
  refId: string;
}

export interface ItemDefinition {
  id: string;
  /** i18n keys: items.<id>.name / .description / .lore */
  i18nKey: string;
  rarity: Rarity;
  category: ItemCategory;
  effects: ItemEffect[];
  source: ItemSource;
  /** Soulbound items (spec section 17) bind to the owner at acquisition and can never enter a trade. */
  tradable: boolean;
  /**
   * IDENTIDADE VISUAL DEFINITIVA — the item's own visual identity, looked up
   * in config/itemAssets.ts's ITEM_VISUAL_ASSETS registry by ItemGlyph (the
   * ONE component that renders an item's picture anywhere in the app — see
   * ItemGlyph.tsx). Every item declares its own asset id on purpose, even
   * though it equals `id` for every item today: this is the hook a future
   * item could reuse another's art through (a recolor/variant) without ever
   * inventing a second "category -> generic icon" fallback system as the
   * real design. Never a category-level default going forward — see the
   * registry file's own header for the exact contract.
   */
  visualAssetId: string;
}

export const ITEM_TYPES = [
  "warden_fragment",
  "mosswood_charm",
  "ancient_core",
  "hollow_sigil",
  "wardens_eye",
  "crown_of_the_hollow_king",
  "immortal_hourglass",
  "eternal_sand",
] as const;

export type ItemId = (typeof ITEM_TYPES)[number];

/**
 * Ancient Forest's own small, curated collection (spec section 25: "não
 * criar dezenas de itens agora... prefiro uma pequena coleção inicial
 * realmente boa"). All six drop from the Hollow Warden — see
 * dropTables.ts's HOLLOW_WARDEN_DROP_TABLE, whose weights are the exact
 * real numbers these items drop at (spec section 12: if the UI shows a
 * chance, the chance IS the logic).
 */
/*
 * ITENS DE TOPO COM PESO — the rarer the item, the bigger the bonus, and the
 * top rarities carry more than one effect: Uncommon/Rare give a small single
 * stat, Epic and Legendary two, the Mythic three. Their chance of dropping is
 * what keeps them rare (dropTables.ts), never a hidden rule.
 */
/*
 * TOP ITEMS WORTH IT (owner's call, Dec 2026: "o épico e o mítico têm que
 * valer a pena"). Each rarity is a clear step over the one below on the tower
 * that wears it (crit counted at ITEM_CRIT_MULTIPLIER):
 *   Rare core       +7%
 *   Epic sigil      +10%, +37% vs bosses
 *   Legendary eye   ~+26%, and its MARK makes the target take +25% from every tower
 *   Mythic crown    ~+51%, +89% vs bosses, and its AURA lifts every tower nearby +10%
 * Legendary and Mythic roll in a tighter band (itemRolls.ts ROLL_FACTORS), so
 * the worst Mythic still beats the best Legendary, which beats the best Epic.
 */
export const ITEM_DEFINITIONS: Record<ItemId, ItemDefinition> = {
  // A common trophy of having faced the Warden and lived — soulbound on
  // purpose (spec section 17 asks for at least one real example): a
  // "proof of the hunt" token isn't the kind of thing you'd hand someone
  // else, however common it is.
  warden_fragment: {
    id: "warden_fragment",
    i18nKey: "warden_fragment",
    rarity: "COMMON",
    category: "MATERIAL",
    effects: [],
    source: { type: "BOSS_DROP", refId: "hollow-warden" },
    tradable: false,
    visualAssetId: "warden_fragment",
  },
  // AMULETOS COMO ITENS REAIS — the game's one existing amulet (its own
  // en/ptBR name is literally "Charm"/"Amuleto", see i18n/locales/*.ts's
  // items.mosswood_charm.name). Previously filed under the generic RELIC
  // category; now correctly its own AMULET type. Nothing else about this
  // definition changed.
  mosswood_charm: {
    id: "mosswood_charm",
    i18nKey: "mosswood_charm",
    rarity: "UNCOMMON",
    category: "AMULET",
    effects: [{ kind: "TOWER_DAMAGE_PERCENT", value: 4 }],
    source: { type: "BOSS_DROP", refId: "hollow-warden" },
    tradable: true,
    visualAssetId: "mosswood_charm",
  },
  ancient_core: {
    id: "ancient_core",
    i18nKey: "ancient_core",
    rarity: "RARE",
    category: "RUNE",
    effects: [{ kind: "TOWER_ATTACK_SPEED_PERCENT", value: 7 }],
    source: { type: "BOSS_DROP", refId: "hollow-warden" },
    tradable: true,
    visualAssetId: "ancient_core",
  },
  // AMULETOS COMO ITENS REAIS — confirmed as an amulet (a sigil worn as a
  // pendant). Previously ARTIFACT; only the category changed.
  hollow_sigil: {
    id: "hollow_sigil",
    i18nKey: "hollow_sigil",
    rarity: "EPIC",
    category: "AMULET",
    effects: [
      { kind: "BOSS_DAMAGE_PERCENT", value: 25 },
      { kind: "TOWER_DAMAGE_PERCENT", value: 10 },
    ],
    source: { type: "BOSS_DROP", refId: "hollow-warden" },
    tradable: true,
    visualAssetId: "hollow_sigil",
  },
  // AMULETOS COMO ITENS REAIS — confirmed as an amulet (an eye pendant).
  // Previously ARTIFACT; only the category changed.
  wardens_eye: {
    id: "wardens_eye",
    i18nKey: "wardens_eye",
    rarity: "LEGENDARY",
    category: "AMULET",
    effects: [
      { kind: "CRIT_CHANCE_PERCENT", value: 20 },
      { kind: "TOWER_ATTACK_SPEED_PERCENT", value: 15 },
      { kind: "MARK_PERCENT", value: 25 },
    ],
    source: { type: "BOSS_DROP", refId: "hollow-warden" },
    tradable: true,
    visualAssetId: "wardens_eye",
  },
  // The Mythic. Extremely low weight in the drop table (0.02%) is the
  // ENTIRE reason this feels rare — no hidden pity, no separate "guaranteed
  // after N kills" system quietly boosting the real number (spec sections
  // 10/12/33 are explicit that would be a lie).
  crown_of_the_hollow_king: {
    id: "crown_of_the_hollow_king",
    i18nKey: "crown_of_the_hollow_king",
    rarity: "MYTHIC",
    category: "ARTIFACT",
    effects: [
      { kind: "TOWER_DAMAGE_PERCENT", value: 35 },
      { kind: "BOSS_DAMAGE_PERCENT", value: 25 },
      { kind: "TOWER_ATTACK_SPEED_PERCENT", value: 12 },
      { kind: "AURA_DAMAGE_PERCENT", value: 10 },
    ],
    source: { type: "BOSS_DROP", refId: "hollow-warden" },
    tradable: true,
    visualAssetId: "crown_of_the_hollow_king",
  },
  // RANKING · ETERNO (config/rankedRewards.ts) — relics that exist ONLY as the
  // yearly Eternal ranking's prize: account-bound (never sold or traded),
  // never a fusion or reward result (getItemDefinitionsByRarity skips them),
  // and never stronger than a regular item of the same rarity (itemDefinitions
  // test) so the winner gets a one-of-a-kind trophy, not a power gap.
  immortal_hourglass: {
    id: "immortal_hourglass",
    i18nKey: "immortal_hourglass",
    rarity: "LEGENDARY",
    category: "ARTIFACT",
    effects: [
      { kind: "TOWER_DAMAGE_PERCENT", value: 14 },
      { kind: "BOSS_DAMAGE_PERCENT", value: 15 },
      { kind: "TOWER_ATTACK_SPEED_PERCENT", value: 10 },
    ],
    source: { type: "RANKED", refId: "ETERNAL:1" },
    tradable: false,
    visualAssetId: "immortal_hourglass",
  },
  eternal_sand: {
    id: "eternal_sand",
    i18nKey: "eternal_sand",
    rarity: "EPIC",
    category: "RELIC",
    effects: [
      { kind: "TOWER_DAMAGE_PERCENT", value: 9 },
      { kind: "CRIT_CHANCE_PERCENT", value: 10 },
    ],
    source: { type: "RANKED", refId: "ETERNAL:2-3" },
    tradable: false,
    visualAssetId: "eternal_sand",
  },
};

/** A ranking-prize relic — never dropped, fused, sold or handed out by any other reward. */
export function isRankedItemDefinition(def: Pick<ItemDefinition, "source">): boolean {
  return def.source.type === "RANKED";
}

export function getItemDefinition(id: string): ItemDefinition | null {
  return (ITEM_DEFINITIONS as Record<string, ItemDefinition>)[id] ?? null;
}

/** Every real item definition at `rarity` — SISTEMA DE FUSÃO DE ITENS reads this to pick the superior item a successful fusion creates. Today exactly 1 per rarity (see file header); if a future catalog expansion adds more than one, the caller picks among these rather than this file inventing a tie-break rule. */
export function getItemDefinitionsByRarity(rarity: Rarity): ItemDefinition[] {
  return Object.values(ITEM_DEFINITIONS).filter((def) => def.rarity === rarity && !isRankedItemDefinition(def));
}
