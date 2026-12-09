import { bundleForSkin } from "@/config/store";
import { Tower3DPortrait } from "./Tower3DPortrait";
import { ELEMENT_COLOR, FUSION_COLORS, FUSION_CRIT_SHARE, FUSION_DAMAGE_MULT, FUSION_MIN_LEVEL, getFusionId, type FusionPayment } from "@/config/towerFusion";
import { getManaUpgradeCost, MANA_MAX, MANA_OVERCHARGE_MAX, MANA_UPGRADE_GAIN_PER_LEVEL, MANA_UPGRADE_MAX_LEVEL, manaGainMultiplier, SKIN_MANA_GAIN_BONUS } from "@/config/towerMana";
import { useState, type CSSProperties, type ReactNode } from "react";
import type { TowerInstance } from "@/entities/Tower";
import {
  canChooseSpecialization,
  canUpgradeMastery,
  canUpgradeSpecialization,
  getEquippedSkinGameplayEffect,
  getMasteryUpgradeCostFor,
  getSpecializationUpgradeCostFor,
  getTowerStats,
  getTowerUpgradeCost,
} from "@/entities/Tower";
import { getMasteryBonuses, getMasteryCosmeticTier, getMasteryUnlockGoldCost, getNextMasteryCosmeticTier, MASTERY_MILESTONE_BONUS } from "@/config/towerMastery";
import { getTowerSurvivalDefinition } from "@/config/towerSurvival";
import {
  getMilestoneUnlockForLevel,
  getTowerLevelStats,
  getTowerSpecialAtLevel,
  MAX_TOWER_LEVEL,
  type TowerType,
} from "@/config/towerStats";
import {
  getSpecializationsForTower,
  SPECIALIZATION_CHANGE_GEM_PRICE,
  SPECIALIZATION_UNLOCK_GEM_PRICE,
  SPECIALIZATION_UNLOCK_TOWER_LEVEL,
  type SpecializationId,
} from "@/config/specializations";
import { rankedBoardForSkin } from "@/config/rankedRewards";
import { getPackSkinsForTower, getPrestigeSkinsForTower, getRankedSkinsForTower, getSkinsForTower, getTowerSkinDualPrice, isPaidTowerSkin, skinRewardBonus, type SkinGameplayEffect, type TowerSkinDefinition } from "@/config/towerSkins";
import { REPOSITION_GEM_PRICE } from "@/config/repositioning";
import { TOWER_ITEM_SLOT_COUNT } from "@/config/towerItemSlots";
import { getItemDefinition } from "@/config/itemDefinitions";
import { getRarityDefinition } from "@/config/rarity";
import type { ItemInstance } from "@/entities/Item";
import { PALETTE, TOWER_THEME } from "@/rendering/theme";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/translate";
import { CoinIcon } from "./icons";
import { ItemGlyph } from "./ItemGlyph";
import { DualGemPriceButtons } from "./DualGemPriceButtons";
import type { DualGemPrice, GemCurrency } from "@/config/gemsEconomy";

/** TORRES DE FUSÃO — what the panel needs to offer a fusion or a split. */
export interface FusionPanelData {
  /** `blocker` is checked as if paying gold; "GOLD" alone still leaves the gem option open. */
  candidates: readonly { tower: TowerInstance; blocker: string | null; cost: number; gemPrice: DualGemPrice }[];
  onFuse: (partnerId: string, pay: FusionPayment) => void;
  onSplit: () => void;
}

interface TowerInfoPanelProps {
  tower: TowerInstance;
  /** Optional so older test fixtures still render. */
  fusion?: FusionPanelData;
  gold: number;
  freeGems: number;
  purchasedGems: number;
  onUpgrade: () => void;
  onClose: () => void;
  onChooseSpecialization: (id: SpecializationId, currency: GemCurrency) => void;
  onUpgradeSpecialization: () => void;
  onEquipSkin: (skinId: string | null) => void;
  /** CORREÇÃO DE REQUISITOS — Gems-only permanent purchase, separate from equip. GEMS ECONOMY v2 — caller chooses which currency pays. */
  onPurchaseSkin: (skinId: string, currency: GemCurrency) => void;
  /** Whether `skinId` is already permanently owned — reused so this component never needs its own copy of the ownership set. */
  isSkinOwned: (skinId: string) => boolean;
  /** HORDENOVA Season/Progression v1.0 — one-time, PERMANENT Gems unlock, mirroring onChooseSpecialization. Never touches the current (Season-scoped) Mastery level. */
  onUnlockMastery: () => void;
  /** Gold-funded, uncapped upgrade (0 -> 1 -> 2 -> ... forever, resetting to 0 every Season), mirroring onUpgradeSpecialization. */
  onUpgradeMastery: () => void;
  /** TOWER MANA — Gold upgrade of the selected tower TYPE's mana gain (config/towerMana.ts). Optional so older test fixtures still render. */
  onUpgradeMana?: () => void;
  /** Every SpecializationId this account has ever purchased for the selected tower's TYPE — permanent, never reset. A path in this list is free to (re-)choose or switch to. */
  unlockedSpecializationIdsForType: readonly SpecializationId[];
  /** "Trocar Especialização" — dual-priced, switches to a DIFFERENT path already in `unlockedSpecializationIdsForType`. */
  onSwitchSpecialization: (id: SpecializationId, currency: GemCurrency) => void;
  /** BALANCEAMENTO DEFINITIVO spec section 6 — whether the account's one free Tower Repositioning for today is still unused. */
  repositionFreeAvailable: boolean;
  /** Enters "pick a destination on the map" mode for this tower — see screens/GameScreen.tsx and ui/RepositioningOverlay.tsx for the map-click + confirmation flow. */
  onStartReposition: () => void;
  /** BALANCEAMENTO DEFINITIVO spec section 7/8 — the selected tower's equipment slots, one entry per slot (null = empty). */
  itemSlots: readonly (ItemInstance | null)[];
  /** Every item this account owns, for the equip picker — includes items already equipped elsewhere (filtered out via canEquipToSlot instead, so the reason an item is unavailable can be shown rather than just hidden). */
  inventory: readonly ItemInstance[];
  canEquipToSlot: (instanceId: string, slotIndex: number) => boolean;
  onEquipItem: (instanceId: string, slotIndex: number) => void;
  onUnequipItem: (slotIndex: number) => void;
  /** SISTEMA DE SLOTS DE EQUIPAMENTO — the selected tower's per-slot unlocked state (index 0 always true). */
  unlockedSlots: readonly boolean[];
  /** GEMS ECONOMY v2 — dual price to unlock `slotIndex`, or null out of range. Slot 0 always reads a price but is never shown as purchasable — already unlocked. */
  getSlotUnlockPrice: (slotIndex: number) => DualGemPrice | null;
  /** Whether `slotIndex` is purchasable right now with `currency` (not already unlocked AND this account can afford that currency's price). */
  canUnlockSlot: (slotIndex: number, currency: GemCurrency) => boolean;
  /** Pays the one-time, PERMANENT Gems price (in the caller's chosen currency) to unlock `slotIndex`. Caller (this component) owns the mandatory confirmation step beforehand — Gems must never be spent without it. */
  onUnlockSlot: (slotIndex: number, currency: GemCurrency) => void;
  /** ATAQUES CONTRA AS TORRES — Gold to fully repair this tower (0 = nothing to repair) and the action that pays it. Optional so older fixtures still render. */
  repairCost?: number;
  onRepair?: () => void;
}

type Translate = ReturnType<typeof useLanguage>["t"];

/**
 * Upgrade UX — spec section 7. Beyond the current stats, this shows a real
 * "what do I actually get" comparison (current -> next Damage/Attack Speed)
 * and, when the next level is a named unlock (see towerStats.ts
 * MILESTONE_UNLOCKS), a highlighted banner instead of just another number —
 * that's the moment meant to create expectation.
 */
export function TowerInfoPanel({
  tower,
  fusion,
  gold,
  freeGems,
  purchasedGems,
  onUpgrade,
  onClose,
  repairCost = 0,
  onRepair,
  onChooseSpecialization,
  onUpgradeSpecialization,
  onEquipSkin,
  onPurchaseSkin,
  isSkinOwned,
  onUnlockMastery,
  onUpgradeMastery,
  onUpgradeMana,
  unlockedSpecializationIdsForType,
  onSwitchSpecialization,
  repositionFreeAvailable,
  onStartReposition,
  itemSlots,
  inventory,
  canEquipToSlot,
  onEquipItem,
  onUnequipItem,
  unlockedSlots,
  getSlotUnlockPrice,
  canUnlockSlot,
  onUnlockSlot,
}: TowerInfoPanelProps) {
  const { t } = useLanguage();
  const theme = TOWER_THEME[tower.type];
  const stats = getTowerStats(tower);
  const survival = getTowerSurvivalDefinition(tower.type);
  const upgradeCost = getTowerUpgradeCost(tower);
  const canAfford = upgradeCost !== null && gold >= upgradeCost;
  const nextLevel = upgradeCost !== null ? tower.level + 1 : null;
  const rawNext = nextLevel !== null ? getTowerLevelStats(tower.type, nextLevel) : null;
  // a fused tower keeps its fusion bonus at the next level too
  const nextStats = rawNext && tower.fusedWith ? { ...rawNext, damage: rawNext.damage * FUSION_DAMAGE_MULT } : rawNext;
  const unlock = nextLevel !== null ? getMilestoneUnlockForLevel(tower.type, nextLevel) : null;

  return (
    <div className="hn-pop" role="dialog" aria-label={t(`towers.${tower.type}.name`)} data-testid="tower-info-panel" style={{ ...panelStyle, borderColor: theme.primary, boxShadow: `0 0 22px ${theme.glow}, 0 8px 24px rgba(0,0,0,0.5)` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ ...dotStyle, background: theme.primary, boxShadow: `0 0 8px ${theme.glow}` }} />
          <strong style={{ fontSize: 14, color: PALETTE.uiText, letterSpacing: 0.5 }}>
            {tower.fusedWith ? t(`towerInfo.fusion.names.${getFusionId(tower.type, tower.fusedWith.type)}` as TranslationKey) : t(`towers.${tower.type}.name`)}
          </strong>
        </div>
        <button onClick={onClose} style={closeButtonStyle}>
          ×
        </button>
      </div>
      <div style={{ fontSize: 11, color: PALETTE.uiTextDim }}>
        {t("towerInfo.level", { level: stats.level, max: MAX_TOWER_LEVEL })}
      </div>
      <div style={{ fontSize: 10.5, color: theme.accent, marginTop: 1 }}>{t(`towers.${tower.type}.role`)}</div>

      <div style={dividerStyle} />
      <Row label={t("towerInfo.damage")} value={stats.damage.toFixed(1)} />
      <Row label={t("towerInfo.attackSpeed")} value={`${stats.attackSpeed.toFixed(2)}/s`} />
      <Row label={t("towerInfo.range")} value={stats.range.toFixed(0)} />
      <Row label={t("towerInfo.hp")} value={`${Math.ceil(tower.hp)} / ${tower.maxHp}`} />
      {survival.maxShield > 0 && <Row label={t("towerInfo.shield")} value={`${Math.ceil(tower.shieldHp)} / ${survival.maxShield}`} />}
      {(tower.siegeBurn?.remainingMs ?? 0) > 0 && <div style={{ fontSize: 10.5, color: "#ff9a4a", marginTop: 2 }}>{t("towerInfo.burning")}</div>}
      {(tower.cursedRemainingMs ?? 0) > 0 && <div style={{ fontSize: 10.5, color: "#c79bff", marginTop: 2 }}>{t("towerInfo.cursed")}</div>}
      {(tower.itemBonus?.auraDamagePct ?? 0) > 0 && <div style={{ fontSize: 10.5, color: "#ffd36a", marginTop: 2 }} data-testid="tower-aura-giver">{t("towerInfo.auraGiver", { n: tower.itemBonus!.auraDamagePct! })}</div>}
      {(tower.itemBonus?.auraReceivedPct ?? 0) > 0 && <div style={{ fontSize: 10.5, color: "#ffd36a", marginTop: 2 }}>{t("towerInfo.auraReceived", { n: tower.itemBonus!.auraReceivedPct! })}</div>}
      {(tower.itemBonus?.markPct ?? 0) > 0 && <div style={{ fontSize: 10.5, color: "#c79bff", marginTop: 2 }}>{t("towerInfo.marker", { n: tower.itemBonus!.markPct! })}</div>}
      {tower.disabledRemainingMs > 0 && tower.lastSiegeStyle === "FREEZE" && <div style={{ fontSize: 10.5, color: "#9fdcff", marginTop: 2 }}>{t("towerInfo.frozen")}</div>}
      {onRepair && repairCost > 0 && (
        <button
          data-testid="tower-repair"
          onClick={onRepair}
          disabled={gold < repairCost}
          style={{ ...upgradeButtonStyle, borderColor: "#e8b04b", marginTop: 6, opacity: gold < repairCost ? 0.5 : 1 }}
        >
          {t("towerInfo.repair", { cost: repairCost })}
        </button>
      )}

      <div style={{ ...sectionLabelStyle, marginTop: 4 }}>{t("towerInfo.special")}</div>
      {renderSpecialLines(tower.type, tower.level, t, getEquippedSkinGameplayEffect(tower)).map((line) => (
        <div key={line.label}>
          <Row label={line.label} value={line.value} dim={line.locked} />
          {line.note && <div style={{ fontSize: 9.5, color: PALETTE.uiTextDim, marginTop: 1, fontStyle: "italic" }}>{line.note}</div>}
        </div>
      ))}

      {nextStats && upgradeCost !== null ? (
        <>
          <div style={dividerStyle} />
          <div style={sectionLabelStyle}>{t("towerInfo.nextLevel")}</div>
          <ComparisonRow label={t("towerInfo.damage")} from={stats.damage.toFixed(1)} to={nextStats.damage.toFixed(1)} />
          <ComparisonRow
            label={t("towerInfo.attackSpeed")}
            from={`${stats.attackSpeed.toFixed(2)}/s`}
            to={`${nextStats.attackSpeed.toFixed(2)}/s`}
          />

          {unlock && (
            <div style={{ ...unlockBannerStyle, borderColor: theme.primary }}>
              <div style={{ fontSize: 9, letterSpacing: 1, color: theme.accent, fontWeight: 700 }}>
                {t("towerInfo.unlockBanner", { level: unlock.level })}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: PALETTE.uiText, marginTop: 2 }}>
                {t(`towerInfo.unlocks.${unlock.key}.name`)}
              </div>
              <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim, marginTop: 2, lineHeight: 1.35 }}>
                {t(`towerInfo.unlocks.${unlock.key}.description`)}
              </div>
            </div>
          )}

          <button
            data-tutorial="upgrade"
            onClick={onUpgrade}
            disabled={!canAfford}
            style={{
              ...upgradeButtonStyle,
              borderColor: theme.primary,
              opacity: canAfford ? 1 : 0.5,
            }}
          >
            <CostLabel
              label={t("towerInfo.upgrade")}
              cost={<><CoinIcon size={11} color={PALETTE.gold} /> {upgradeCost}</>}
            />
          </button>
        </>
      ) : (
        <button disabled style={{ ...upgradeButtonStyle, borderColor: theme.primary, opacity: 0.5, marginTop: 10 }}>
          {t("towerInfo.maxLevel")}
        </button>
      )}

      <MasterySection
        tower={tower}
        gold={gold}
        theme={theme}
        t={t}
        onUnlock={onUnlockMastery}
        onUpgrade={onUpgradeMastery}
      />

      {onUpgradeMana && <ManaSection tower={tower} gold={gold} theme={theme} t={t} onUpgrade={onUpgradeMana} />}

      <SpecializationSection
        key={`specialization-${tower.id}`}
        tower={tower}
        gold={gold}
        freeGems={freeGems}
        purchasedGems={purchasedGems}
        theme={theme}
        t={t}
        onChoose={onChooseSpecialization}
        onUpgrade={onUpgradeSpecialization}
        unlockedSpecializationIdsForType={unlockedSpecializationIdsForType}
        onSwitch={onSwitchSpecialization}
      />

      <SkinSection
        tower={tower}
        freeGems={freeGems}
        purchasedGems={purchasedGems}
        theme={theme}
        t={t}
        onEquip={onEquipSkin}
        onPurchase={onPurchaseSkin}
        isSkinOwned={isSkinOwned}
      />

      <EquipmentSection
        key={`equipment-${tower.id}`}
        theme={theme}
        t={t}
        freeGems={freeGems}
        purchasedGems={purchasedGems}
        itemSlots={itemSlots}
        inventory={inventory}
        canEquipToSlot={canEquipToSlot}
        onEquip={onEquipItem}
        onUnequip={onUnequipItem}
        unlockedSlots={unlockedSlots}
        getSlotUnlockPrice={getSlotUnlockPrice}
        canUnlockSlot={canUnlockSlot}
        onUnlockSlot={onUnlockSlot}
      />

      {fusion && <FusionSection tower={tower} gold={gold} freeGems={freeGems} purchasedGems={purchasedGems} theme={theme} t={t} fusion={fusion} />}

      <RepositionSection theme={theme} t={t} freeAvailable={repositionFreeAvailable} onStart={onStartReposition} />
    </div>
  );
}

/**
 * BALANCEAMENTO DEFINITIVO spec section 7/8 — "Torre > Equipamento >
 * [Slot 1] [Slot 2] [Slot 3]". Each slot shows empty/equipped clearly, with
 * its own equip/remove action; equipping opens an inline picker of the
 * account's compatible, not-equipped-elsewhere items rather than a
 * separate modal, keeping the panel from growing another overlay layer.
 * No final art — plain rarity-colored tiles, matching ui/InventoryPanel.tsx's
 * own existing tile treatment so it doesn't look like a bolted-on system.
 */
function EquipmentSection({
  theme,
  t,
  freeGems,
  purchasedGems,
  itemSlots,
  inventory,
  canEquipToSlot,
  onEquip,
  onUnequip,
  unlockedSlots,
  getSlotUnlockPrice,
  canUnlockSlot,
  onUnlockSlot,
}: {
  theme: (typeof TOWER_THEME)[TowerType];
  t: Translate;
  freeGems: number;
  purchasedGems: number;
  itemSlots: readonly (ItemInstance | null)[];
  inventory: readonly ItemInstance[];
  canEquipToSlot: (instanceId: string, slotIndex: number) => boolean;
  onEquip: (instanceId: string, slotIndex: number) => void;
  onUnequip: (slotIndex: number) => void;
  unlockedSlots: readonly boolean[];
  getSlotUnlockPrice: (slotIndex: number) => DualGemPrice | null;
  canUnlockSlot: (slotIndex: number, currency: GemCurrency) => boolean;
  onUnlockSlot: (slotIndex: number, currency: GemCurrency) => void;
}) {
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);
  // SISTEMA DE SLOTS DE EQUIPAMENTO — "confirmação obrigatória antes de
  // QUALQUER gasto de Gemas": clicking DESBLOQUEAR only arms this
  // confirmation step below, mirroring SpecializationSection's own
  // "Trocar Especialização" confirm box — Gems are only ever spent from the
  // explicit CONFIRMAR click, never from the initial click.
  const [confirmingUnlockSlot, setConfirmingUnlockSlot] = useState<number | null>(null);

  return (
    <>
      <div style={dividerStyle} />
      <div style={sectionLabelStyle}>{t("towerInfo.equipment.title")}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
        {Array.from({ length: TOWER_ITEM_SLOT_COUNT }, (_, slotIndex) => {
          const equipped = itemSlots[slotIndex] ?? null;
          const equippedDef = equipped ? getItemDefinition(equipped.itemDefinitionId) : null;
          const isUnlocked = unlockedSlots[slotIndex] === true;
          const unlockPrice = getSlotUnlockPrice(slotIndex);
          const slotAffordableSomehow = !!unlockPrice && (canUnlockSlot(slotIndex, "FREE") || canUnlockSlot(slotIndex, "PURCHASED"));

          return (
            <div key={slotIndex}>
              <div style={equipmentSlotRowStyle}>
                <span style={equipmentSlotLabelStyle}>{t("towerInfo.equipment.slot", { index: slotIndex + 1 })}</span>
                {!isUnlocked && unlockPrice !== null ? (
                  <>
                    <span style={equipmentEmptyLabelStyle}>🔒 {unlockPrice.free} / 💎 {unlockPrice.purchased}</span>
                    <button
                      onClick={() => setConfirmingUnlockSlot(slotIndex)}
                      disabled={!slotAffordableSomehow}
                      style={{
                        ...equipmentActionButtonStyle,
                        borderColor: theme.primary,
                        opacity: slotAffordableSomehow ? 1 : 0.5,
                      }}
                    >
                      {t("towerInfo.equipment.unlock")}
                    </button>
                  </>
                ) : equipped && equippedDef ? (
                  <>
                    <span style={equippedItemRowStyle}>
                      <ItemGlyph itemDefinitionId={equippedDef.id} size={18} />
                      <span style={{ ...equipmentItemNameStyle, color: getRarityDefinition(equippedDef.rarity).color }}>
                        {t(`items.${equippedDef.i18nKey}.name` as TranslationKey)}
                      </span>
                    </span>
                    <button onClick={() => onUnequip(slotIndex)} style={equipmentActionButtonStyle}>
                      {t("towerInfo.equipment.remove")}
                    </button>
                  </>
                ) : (
                  <>
                    <span style={equipmentEmptyLabelStyle}>{t("towerInfo.equipment.unlocked")}</span>
                    <button
                      onClick={() => setPickingSlot(pickingSlot === slotIndex ? null : slotIndex)}
                      style={{ ...equipmentActionButtonStyle, borderColor: theme.primary }}
                    >
                      {t("towerInfo.equipment.equip")}
                    </button>
                  </>
                )}
              </div>

              {confirmingUnlockSlot === slotIndex && unlockPrice !== null && (
                <div style={switchConfirmBoxStyle}>
                  <div style={{ fontSize: 10.5, color: PALETTE.uiText, marginBottom: 6 }}>
                    {t("towerInfo.equipment.unlockConfirm", { index: slotIndex + 1 })}
                  </div>
                  <DualGemPriceButtons
                    price={unlockPrice}
                    freeBalance={freeGems}
                    purchasedBalance={purchasedGems}
                    onPay={(currency) => {
                      onUnlockSlot(slotIndex, currency);
                      setConfirmingUnlockSlot(null);
                    }}
                  />
                  <button
                    onClick={() => setConfirmingUnlockSlot(null)}
                    style={{ ...switchButtonStyle, width: "100%", marginTop: 6, textAlign: "center" }}
                  >
                    {t("towerInfo.equipment.unlockConfirmNo")}
                  </button>
                </div>
              )}

              {pickingSlot === slotIndex && (
                <EquipmentPicker
                  t={t}
                  inventory={inventory}
                  slotIndex={slotIndex}
                  canEquipToSlot={canEquipToSlot}
                  onPick={(instanceId) => {
                    onEquip(instanceId, slotIndex);
                    setPickingSlot(null);
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function EquipmentPicker({
  t,
  inventory,
  slotIndex,
  canEquipToSlot,
  onPick,
}: {
  t: Translate;
  inventory: readonly ItemInstance[];
  slotIndex: number;
  canEquipToSlot: (instanceId: string, slotIndex: number) => boolean;
  onPick: (instanceId: string) => void;
}) {
  const eligible = inventory.filter((item) => canEquipToSlot(item.instanceId, slotIndex));

  if (eligible.length === 0) {
    return <div style={equipmentPickerEmptyStyle}>{t("towerInfo.equipment.noItems")}</div>;
  }

  return (
    <div style={equipmentPickerStyle}>
      {eligible.map((item) => {
        const def = getItemDefinition(item.itemDefinitionId);
        if (!def) return null;
        const rarityDef = getRarityDefinition(def.rarity);
        return (
          <button
            key={item.instanceId}
            onClick={() => onPick(item.instanceId)}
            style={{ ...equipmentPickerItemStyle, borderColor: rarityDef.color }}
          >
            <ItemGlyph itemDefinitionId={def.id} size={18} />
            {t(`items.${def.i18nKey}.name` as TranslationKey)}
          </button>
        );
      })}
    </div>
  );
}

/**
 * BALANCEAMENTO DEFINITIVO spec section 6/8 — "Tower > Equipamento >
 * Reposicionar" reads as its own small section, matching the existing
 * Mastery/Specialization/Skin sections' shape. The destination itself is
 * picked on the MAP (not inside this panel — a slot is a map position, not
 * a list), so this only ever starts the flow; screens/GameScreen.tsx +
 * ui/RepositioningOverlay.tsx own the click-a-slot + confirm/insufficient-
 * Gems steps that follow.
 */
/** What the absorbed element adds to every hit, in words. */
function fusionEffectLine(type: TowerType, level: number, t: Translate): string {
  const sp = getTowerSpecialAtLevel(type, level);
  const pct = sp.type === "IRONWOOD" ? Math.round(sp.critChance * FUSION_CRIT_SHARE * 100) : 0;
  return t(`towerInfo.fusion.effect.${type}` as TranslationKey, { pct });
}

/**
 * TORRES DE FUSÃO — fuse a nearby tower of another element into this one,
 * or split a fused tower back into two. Each candidate shows what the
 * fusion becomes, what the other element adds, its gold cost, and what
 * still stands in the way.
 */
function FusionSection({
  tower,
  gold,
  freeGems,
  purchasedGems,
  theme,
  t,
  fusion,
}: {
  tower: TowerInstance;
  gold: number;
  freeGems: number;
  purchasedGems: number;
  theme: (typeof TOWER_THEME)[TowerType];
  t: Translate;
  fusion: FusionPanelData;
}) {
  const fused = tower.fusedWith;
  return (
    <>
      <div style={dividerStyle} />
      <div style={sectionLabelStyle}>{t("towerInfo.fusion.title")}</div>
      {fused ? (
        <>
          <div style={{ fontSize: 11, color: PALETTE.uiText, marginTop: 4 }}>
            {t("towerInfo.fusion.fusedWith", { name: t(`towers.${fused.type}.name`), level: fused.level })}
          </div>
          <div style={{ fontSize: 10.5, color: ELEMENT_COLOR[fused.type], marginTop: 2 }}>+ {fusionEffectLine(fused.type, fused.level, t)}</div>
          <div style={{ fontSize: 9.5, color: PALETTE.uiTextDim, marginTop: 3, lineHeight: 1.35 }}>{t("towerInfo.fusion.splitHint", { name: t(`towers.${fused.type}.name`) })}</div>
          <button onClick={fusion.onSplit} style={{ ...upgradeButtonStyle, borderColor: theme.primary, marginTop: 6 }}>
            {t("towerInfo.fusion.split")}
          </button>
        </>
      ) : (
        <>
          <div style={{ fontSize: 9.5, color: PALETTE.uiTextDim, marginTop: 3, lineHeight: 1.35 }}>{t("towerInfo.fusion.lead")}</div>
          {fusion.candidates.length === 0 && <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim, marginTop: 6 }}>{t("towerInfo.fusion.none")}</div>}
          {fusion.candidates.map(({ tower: other, blocker, cost, gemPrice }) => {
            const id = getFusionId(tower.type, other.type)!;
            const [c1, c2] = FUSION_COLORS[id];
            const ok = blocker === null && gold >= cost;
            // gold short is not a dead end: the same fusion can be paid in gems
            const gemsOpen = blocker === null || blocker === "GOLD";
            return (
              <div key={other.id} style={{ marginTop: 6, padding: "6px 8px", borderRadius: 6, border: `1px solid ${c2}`, background: `linear-gradient(90deg, ${c1}22, ${c2}22)` }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: PALETTE.uiText }}>{t("towerInfo.fusion.result", { name: t(`towerInfo.fusion.names.${id}` as TranslationKey) })}</div>
                <div style={{ fontSize: 10, color: PALETTE.uiTextDim, marginTop: 1 }}>
                  {t(`towers.${other.type}.name`)} · {t("towerInfo.level", { level: other.level, max: MAX_TOWER_LEVEL })}
                </div>
                <div style={{ fontSize: 10.5, color: ELEMENT_COLOR[other.type], marginTop: 2 }}>+ {fusionEffectLine(other.type, other.level, t)}</div>
                {blocker && blocker !== "GOLD" && (
                  <div style={{ fontSize: 10, color: "#ff8a7a", marginTop: 2 }}>{t(`towerInfo.fusion.blocked.${blocker}` as TranslationKey, { level: FUSION_MIN_LEVEL })}</div>
                )}
                <button onClick={() => fusion.onFuse(other.id, "GOLD")} disabled={!ok} style={{ ...upgradeButtonStyle, borderColor: c2, marginTop: 5, opacity: ok ? 1 : 0.5 }}>
                  <CostLabel label={t("towerInfo.fusion.fuse")} cost={<><CoinIcon size={11} color={PALETTE.gold} /> {cost}</>} />
                </button>
                <div style={{ fontSize: 9.5, color: PALETTE.uiTextDim, marginTop: 5, marginBottom: 3 }}>{t("towerInfo.fusion.orGems")}</div>
                <DualGemPriceButtons
                  price={gemPrice}
                  freeBalance={freeGems}
                  purchasedBalance={purchasedGems}
                  disabled={!gemsOpen}
                  compact
                  onPay={(currency) => fusion.onFuse(other.id, currency)}
                />
              </div>
            );
          })}
        </>
      )}
    </>
  );
}

function RepositionSection({
  theme,
  t,
  freeAvailable,
  onStart,
}: {
  theme: (typeof TOWER_THEME)[TowerType];
  t: Translate;
  freeAvailable: boolean;
  onStart: () => void;
}) {
  return (
    <>
      <div style={dividerStyle} />
      <div style={sectionLabelStyle}>{t("towerInfo.reposition.title")}</div>
      <button onClick={onStart} style={{ ...upgradeButtonStyle, borderColor: theme.primary, marginTop: 6 }}>
        <CostLabel
          label={t("towerInfo.reposition.action")}
          cost={freeAvailable ? t("towerInfo.reposition.free") : <>🔒 {REPOSITION_GEM_PRICE.free} / 💎 {REPOSITION_GEM_PRICE.purchased}</>}
        />
      </button>
    </>
  );
}

/**
 * Master Implementation Pass spec sections 3-6 — TOWER MASTERY: the
 * uncapped sink past MAX_TOWER_LEVEL. Always shown (not gated behind level
 * 30) — a player is free to start investing early if they'd rather spread
 * spending out, exactly like Specialization already allows once its own
 * level gate passes.
 *
 * HORDENOVA Season/Progression v1.0 — Ownership (`tower.masteryUnlocked`,
 * permanent, a one-time Gems purchase) and progression (`tower.
 * masteryLevel`, Season-scoped, Gold-funded, resets to 0 every Season) are
 * fully separate. Unlocking grants ownership FOREVER without touching the
 * level at all — the Gold-upgrade track below then works starting from
 * whatever the level currently is, 0 at the start of every Season, owned or
 * not. Mastery grants real, small, bounded-weighted combat bonuses (see
 * config/towerMastery.ts's getMasteryBonuses — range/gold-efficiency/
 * siege-resistance lead, damage is deliberately the smallest), on top of
 * the cosmetic-tier rewards below.
 */
function MasterySection({
  tower,
  gold,
  theme,
  t,
  onUnlock,
  onUpgrade,
}: {
  tower: TowerInstance;
  gold: number;
  theme: (typeof TOWER_THEME)[TowerType];
  t: Translate;
  onUnlock: () => void;
  onUpgrade: () => void;
}) {
  const currentTier = getMasteryCosmeticTier(tower.masteryLevel);
  const nextTier = getNextMasteryCosmeticTier(tower.masteryLevel);

  if (!tower.masteryUnlocked) {
    const unlockCost = getMasteryUnlockGoldCost(tower.type);
    const affordable = gold >= unlockCost;
    return (
      <>
        <div style={dividerStyle} />
        <div style={sectionLabelStyle}>{t("towerInfo.masterySection")}</div>
        <div style={{ fontSize: 9.5, color: PALETTE.uiTextDim, marginTop: 1, fontStyle: "italic" }}>{t("towerInfo.masteryPrestigeNote")}</div>
        <button
          onClick={onUnlock}
          disabled={!affordable}
          style={{ ...upgradeButtonStyle, borderColor: theme.primary, opacity: affordable ? 1 : 0.5 }}
        >
          <CostLabel
            label={t("towerInfo.masteryUnlock")}
            cost={<><CoinIcon size={11} color={PALETTE.gold} /> {unlockCost}</>}
          />
        </button>
      </>
    );
  }

  const cost = getMasteryUpgradeCostFor(tower);
  const affordable = gold >= cost;
  const canUpgrade = canUpgradeMastery(tower);

  return (
    <>
      <div style={dividerStyle} />
      <div style={sectionLabelStyle}>{t("towerInfo.masterySection")}</div>
      <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim }}>{t("towerInfo.masteryLevel", { level: tower.masteryLevel })}</div>
      <MasteryBonusLines level={tower.masteryLevel} accent={theme.accent} t={t} />
      {currentTier && (
        <div style={{ fontSize: 10, color: theme.accent, marginTop: 1 }}>
          {t("towerInfo.masteryCosmeticActive", { name: t(`towerInfo.masteryCosmetic.${currentTier.nameKey}` as TranslationKey) })}
        </div>
      )}
      {nextTier && (
        <div style={{ fontSize: 9.5, color: PALETTE.uiTextDim, marginTop: 1 }}>
          {t("towerInfo.masteryCosmeticNext", {
            name: t(`towerInfo.masteryCosmetic.${nextTier.nameKey}` as TranslationKey),
            level: nextTier.level,
            bonus: Math.round(MASTERY_MILESTONE_BONUS * 100),
          })}
        </div>
      )}
      {canUpgrade && (
        <button
          onClick={onUpgrade}
          disabled={!affordable}
          style={{ ...upgradeButtonStyle, borderColor: theme.primary, opacity: affordable ? 1 : 0.5 }}
        >
          <CostLabel
            label={t("towerInfo.masteryUpgrade")}
            cost={<><CoinIcon size={11} color={PALETTE.gold} /> {cost}</>}
          />
        </button>
      )}
    </>
  );
}

/** MAESTRIA — what the current level gives right now, and exactly what the next one adds. */
function MasteryBonusLines({ level, accent, t }: { level: number; accent: string; t: Translate }) {
  const pct = (x: number) => (x * 100).toFixed(1).replace(/\.0$/, "");
  const now = getMasteryBonuses(level);
  const next = getMasteryBonuses(level + 1);
  return (
    <div data-testid="mastery-bonus" style={{ fontSize: 9.5, lineHeight: 1.35, marginTop: 2 }}>
      <div style={{ color: level > 0 ? accent : PALETTE.uiTextDim }}>
        {level > 0
          ? t("towerInfo.masteryBonusNow", {
              dmg: pct(now.damageMultiplier - 1),
              spd: pct(now.attackSpeedMultiplier - 1),
              rng: pct(now.rangeMultiplier - 1),
              gold: pct(now.goldCostReduction),
            })
          : t("towerInfo.masteryBonusNone")}
      </div>
      <div style={{ color: PALETTE.uiTextDim }}>
        {t("towerInfo.masteryBonusNext", {
          dmg: pct(next.damageMultiplier - now.damageMultiplier),
          spd: pct(next.attackSpeedMultiplier - now.attackSpeedMultiplier),
          rng: pct(next.rangeMultiplier - now.rangeMultiplier),
        })}
      </div>
    </div>
  );
}

/**
 * TOWER MANA (config/towerMana.ts) — the tower's live mana bar and the
 * per-type Gold upgrade that makes it fill faster.
 */
function ManaSection({
  tower,
  gold,
  theme,
  t,
  onUpgrade,
}: {
  tower: TowerInstance;
  gold: number;
  theme: (typeof TOWER_THEME)[TowerType];
  t: Translate;
  onUpgrade: () => void;
}) {
  const cost = getManaUpgradeCost(tower.type, tower.manaLevel);
  const affordable = cost !== null && gold >= cost;
  const fill = Math.min(1, tower.mana / MANA_MAX);
  const over = tower.overcharged ? Math.max(0, Math.min(1, (tower.mana - MANA_MAX) / (MANA_OVERCHARGE_MAX - MANA_MAX))) : 0;
  const bonusPct = Math.round((manaGainMultiplier(tower.manaLevel, tower.equippedSkinId) - 1) * 100);
  return (
    <>
      <div style={dividerStyle} />
      <div style={sectionLabelStyle}>{t("towerInfo.manaSection")}</div>
      <div style={{ position: "relative", height: 6, borderRadius: 3, background: "rgba(0,0,0,0.45)", overflow: "hidden", marginTop: 2 }} data-testid="tower-mana-bar">
        <div style={{ position: "absolute", inset: 0, width: `${fill * 100}%`, background: "linear-gradient(90deg,#4f7dff,#9d7bff)" }} />
        {over > 0 && <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: `${over * 100}%`, background: "linear-gradient(90deg,#ffd257,#fff1b8)" }} />}
      </div>
      <div style={{ fontSize: 9.5, color: PALETTE.uiTextDim, marginTop: 3, lineHeight: 1.35 }}>{t("towerInfo.manaHint")}</div>
      <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim, marginTop: 2 }}>
        {t("towerInfo.manaLevel", { level: tower.manaLevel, max: MANA_UPGRADE_MAX_LEVEL, pct: bonusPct })}
      </div>
      {isPaidTowerSkin(tower.equippedSkinId) && (
        <div style={{ fontSize: 9.5, color: PALETTE.gold, marginTop: 1 }}>{t("towerInfo.manaSkinBonus", { pct: Math.round(SKIN_MANA_GAIN_BONUS * 100) })}</div>
      )}
      {cost !== null ? (
        <button onClick={onUpgrade} disabled={!affordable} style={{ ...upgradeButtonStyle, borderColor: theme.primary, opacity: affordable ? 1 : 0.5 }} data-testid="mana-upgrade">
          <CostLabel
            label={t("towerInfo.manaUpgrade", { pct: Math.round(MANA_UPGRADE_GAIN_PER_LEVEL * 100) })}
            cost={<><CoinIcon size={11} color={PALETTE.gold} /> {cost}</>}
          />
        </button>
      ) : (
        <button disabled style={{ ...upgradeButtonStyle, borderColor: theme.primary, opacity: 0.5 }}>
          {t("towerInfo.manaMax")}
        </button>
      )}
    </>
  );
}

/**
 * HORDENOVA Season/Progression v1.0 — the CHOICE of a path (this section's
 * top half) is free the moment this account already OWNS that path
 * (`unlockedSpecializationIdsForType`, permanent — most commonly true at
 * the start of a new Season, when `specializationId` just reset to null but
 * ownership didn't); choosing a path never owned before still costs
 * SPECIALIZATION_UNLOCK_GEM_COST Gems and grants permanent ownership from
 * then on. Everything past the choice — the specialization's own levels
 * (bottom half) — is unchanged: an independent Gold sink from the tower's
 * own level, well past MAX_TOWER_LEVEL. "Trocar Especialização" (200 Gems)
 * switches between two paths already owned, replacing the old Respec Token
 * system entirely.
 */
function SpecializationSection({
  tower,
  gold,
  freeGems,
  purchasedGems,
  theme,
  t,
  onChoose,
  onUpgrade,
  unlockedSpecializationIdsForType,
  onSwitch,
}: {
  tower: TowerInstance;
  gold: number;
  freeGems: number;
  purchasedGems: number;
  theme: (typeof TOWER_THEME)[TowerType];
  t: Translate;
  onChoose: (id: SpecializationId, currency: GemCurrency) => void;
  onUpgrade: () => void;
  unlockedSpecializationIdsForType: readonly SpecializationId[];
  onSwitch: (id: SpecializationId, currency: GemCurrency) => void;
}) {
  // Confirm-before-spend step for "Trocar Especialização" — declared here,
  // before any early return, per the Rules of Hooks. Reset whenever a
  // DIFFERENT tower is selected (see this component's `key={tower.id}` at
  // its call site); a completed switch clears it explicitly instead.
  const [confirmingSwitchId, setConfirmingSwitchId] = useState<SpecializationId | null>(null);

  if (!tower.specializationId) {
    if (!canChooseSpecialization(tower)) {
      if (tower.level >= SPECIALIZATION_UNLOCK_TOWER_LEVEL) return null; // already chosen elsewhere / shouldn't happen
      return (
        <>
          <div style={dividerStyle} />
          <div style={sectionLabelStyle}>{t("towerInfo.specializationSection")}</div>
          <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim, fontStyle: "italic" }}>
            {t("towerInfo.specializationLocked", { level: SPECIALIZATION_UNLOCK_TOWER_LEVEL })}
          </div>
        </>
      );
    }

    const options = getSpecializationsForTower(tower.type);
    return (
      <>
        <div style={dividerStyle} />
        <div style={sectionLabelStyle}>{t("towerInfo.specializationSection")}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {options.map((option) => {
            const owned = unlockedSpecializationIdsForType.includes(option.id);
            return (
              <div key={option.id} style={{ ...specOptionButtonStyle, borderColor: theme.primary, cursor: "default" }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: PALETTE.uiText }}>{t(`specializations.${option.id}.name`)}</div>
                <div style={{ fontSize: 9.5, color: PALETTE.uiTextDim, marginTop: 1, lineHeight: 1.3 }}>
                  {t(`specializations.${option.id}.description`)}
                </div>
                {owned ? (
                  <button
                    onClick={() => onChoose(option.id, "PURCHASED")}
                    style={{ ...specOptionButtonStyle, marginTop: 4, padding: "5px 8px", borderColor: theme.accent }}
                  >
                    {t("towerInfo.specializationReactivate")}
                  </button>
                ) : (
                  <div style={{ marginTop: 4 }}>
                    <DualGemPriceButtons
                      price={SPECIALIZATION_UNLOCK_GEM_PRICE}
                      freeBalance={freeGems}
                      purchasedBalance={purchasedGems}
                      onPay={(currency) => onChoose(option.id, currency)}
                      compact
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </>
    );
  }

  const specCost = getSpecializationUpgradeCostFor(tower);
  const specAffordable = specCost !== null && gold >= specCost;
  const canUpgrade = canUpgradeSpecialization(tower);
  const switchTargets = unlockedSpecializationIdsForType.filter((id) => id !== tower.specializationId);
  const switchAffordable = freeGems >= SPECIALIZATION_CHANGE_GEM_PRICE.free || purchasedGems >= SPECIALIZATION_CHANGE_GEM_PRICE.purchased;

  return (
    <>
      <div style={dividerStyle} />
      <div style={sectionLabelStyle}>{t("towerInfo.specializationSection")}</div>
      <div style={{ fontSize: 12, fontWeight: 700, color: theme.accent }}>{t(`specializations.${tower.specializationId}.name`)}</div>
      <div style={{ fontSize: 10, color: PALETTE.uiTextDim, marginTop: 1, lineHeight: 1.3 }}>
        {t(`specializations.${tower.specializationId}.description`)}
      </div>
      <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim, marginTop: 2 }}>
        {t("towerInfo.specializationLevel", { level: tower.specializationLevel })}
      </div>
      {canUpgrade && (
        <button
          onClick={onUpgrade}
          disabled={!specAffordable}
          style={{ ...upgradeButtonStyle, borderColor: theme.primary, opacity: specAffordable ? 1 : 0.5 }}
        >
          <CostLabel
            label={t("towerInfo.specializationUpgrade")}
            cost={<><CoinIcon size={11} color={PALETTE.gold} /> {specCost}</>}
          />
        </button>
      )}

      {/* "Trocar Especialização" — HORDENOVA. Only rendered when this account
          owns at least one OTHER path for this tower's type (switchTargets
          non-empty); a tower with just one specialization ever unlocked
          correctly shows nothing here — there is nothing useful to switch
          to. Clicking a target arms a confirmation step (below) instead of
          spending Gems immediately. */}
      {switchTargets.length > 0 && (
        <>
          <div style={{ ...sectionLabelStyle, marginTop: 8 }}>{t("towerInfo.specializationSwitchSection")}</div>
          {confirmingSwitchId ? (
            <div style={switchConfirmBoxStyle}>
              <div style={{ fontSize: 10.5, color: PALETTE.uiText, marginBottom: 6 }}>
                {t("towerInfo.specializationSwitchConfirm", { name: t(`specializations.${confirmingSwitchId}.name`) })}
              </div>
              <DualGemPriceButtons
                price={SPECIALIZATION_CHANGE_GEM_PRICE}
                freeBalance={freeGems}
                purchasedBalance={purchasedGems}
                onPay={(currency) => {
                  onSwitch(confirmingSwitchId, currency);
                  setConfirmingSwitchId(null);
                }}
              />
              <button
                onClick={() => setConfirmingSwitchId(null)}
                style={{ ...switchButtonStyle, width: "100%", marginTop: 6, textAlign: "center" }}
              >
                {t("towerInfo.specializationSwitchConfirmNo")}
              </button>
            </div>
          ) : (
            switchTargets.map((id) => (
              <button
                key={id}
                onClick={() => setConfirmingSwitchId(id)}
                disabled={!switchAffordable}
                style={{ ...switchButtonStyle, borderColor: theme.accent, opacity: switchAffordable ? 1 : 0.5 }}
              >
                <CostLabel
                  label={t("towerInfo.specializationSwitch", { name: t(`specializations.${id}.name`) })}
                  cost={<>🔒 {SPECIALIZATION_CHANGE_GEM_PRICE.free} / 💎 {SPECIALIZATION_CHANGE_GEM_PRICE.purchased}</>}
                />
              </button>
            ))
          )}
        </>
      )}
    </>
  );
}

/**
 * TOWER SKIN SYSTEM v2 — a small live-rendered preview using the EXACT
 * same drawTower the real game uses (never a separate illustration that
 * could drift out of sync), so a player never buys a skin without seeing
 * precisely what they're getting: body, material, core, weapon detail,
 * and idle particles, at the tower's own current level.
 */
/** L1/L20/L40/L60 — the fixed evolution checkpoints the preview scrubber lets a player jump to, matching the tower's real visual-stage milestones without ever touching the tower's actual (Season-scoped) level. */
const SKIN_PREVIEW_LEVELS: readonly number[] = [1, 20, 40, 60];

const PREVIEW_PX = 150;

function SkinPreviewCanvas({ tower, skinId, previewLevel }: { tower: TowerInstance; skinId: string | null; previewLevel: number }) {
  // PREVIEW-ONLY — the 3D model the battlefield itself uses, built for the
  // previewed skin and level. It never touches the real tower: the level
  // only picks which visual stage is drawn, and equipping for real is the
  // only path to a skin's gameplay effect (entities/Tower.ts getTowerStats).
  return (
    <div style={{ width: PREVIEW_PX, height: PREVIEW_PX, borderRadius: 8, background: "radial-gradient(circle at 50% 72%, rgba(90,72,52,0.6), rgba(0,0,0,0.38))", border: `1px solid ${PALETTE.uiPanelBorder}` }}>
      <Tower3DPortrait type={tower.type} level={previewLevel} skinId={skinId} width={PREVIEW_PX} height={PREVIEW_PX} />
    </div>
  );
}

/** Formats a SkinGameplayEffect into short, explicit "+X% Stat" / "-X% Stat" lines — never a vague blurb, so the player always knows exactly what they're buying (spec: "nunca esconder o efeito"). Empty array = purely cosmetic (Default, and every PRESTIGE skin). */
export function formatGameplayEffectLines(effect: SkinGameplayEffect, t: Translate): string[] {
  const lines: string[] = [];
  const pctMult = (mult: number) => `${mult >= 1 ? "+" : ""}${Math.round((mult - 1) * 100)}%`;
  const pctAdd = (add: number) => `${add >= 0 ? "+" : ""}${Math.round(add * 100)}%`;
  if (effect.damageMult) lines.push(`${pctMult(effect.damageMult)} ${t("towerInfo.gameplayEffects.damage")}`);
  if (effect.attackSpeedMult) lines.push(`${pctMult(effect.attackSpeedMult)} ${t("towerInfo.gameplayEffects.attackSpeed")}`);
  if (effect.rangeMult) lines.push(`${pctMult(effect.rangeMult)} ${t("towerInfo.gameplayEffects.range")}`);
  if (effect.critChanceAdd) lines.push(`${pctAdd(effect.critChanceAdd)} ${t("towerInfo.gameplayEffects.critChance")}`);
  if (effect.bossDamageMultAdd) lines.push(`${pctAdd(effect.bossDamageMultAdd)} ${t("towerInfo.gameplayEffects.bossDamage")}`);
  if (effect.aoeRadiusMult) lines.push(`${pctMult(effect.aoeRadiusMult)} ${t("towerInfo.gameplayEffects.aoeRadius")}`);
  if (effect.burnDamageMult) lines.push(`${pctMult(effect.burnDamageMult)} ${t("towerInfo.gameplayEffects.burnDamage")}`);
  if (effect.burnDurationMsAdd) lines.push(`+${(effect.burnDurationMsAdd / 1000).toFixed(1)}s ${t("towerInfo.gameplayEffects.burnDuration")}`);
  if (effect.slowPercentAdd) lines.push(`${pctAdd(effect.slowPercentAdd)} ${t("towerInfo.gameplayEffects.slowPercent")}`);
  if (effect.freezeChanceAdd) lines.push(`${pctAdd(effect.freezeChanceAdd)} ${t("towerInfo.gameplayEffects.freezeChance")}`);
  if (effect.armorPenetrationAdd) lines.push(`${pctAdd(effect.armorPenetrationAdd)} ${t("towerInfo.gameplayEffects.armorPenetration")}`);
  // chainFalloffAdd: LOWER is the buff (less damage lost per chain jump) —
  // shown negated so the player always reads a positive number as "better".
  if (effect.chainFalloffAdd) lines.push(`${pctAdd(-effect.chainFalloffAdd)} ${t("towerInfo.gameplayEffects.chainRetention")}`);
  return lines;
}

/**
 * TOWER SKIN SYSTEM v3 — every skin (Default, every owned/locked commercial
 * skin, and any owned Prestige skin) is ALWAYS shown, regardless of
 * ownership or level — a locked skin never disappears, it shows its real
 * price, its real gameplay effects, and stays fully PREVIEWABLE (spec:
 * "skins bloqueadas devem ser visíveis... o jogador deve conseguir clicar
 * na skin mesmo sem possuir"). PREVIEW is purely visual: clicking any skin
 * (owned or not) only changes `previewSkinId`/`previewLevel` — local
 * component state that SkinPreviewCanvas renders from a disposable copy of
 * the tower — and never calls onEquip, so the real gameplay effect only
 * ever activates through an explicit EQUIP click on an OWNED skin.
 */
function SkinSection({
  tower,
  freeGems,
  purchasedGems,
  theme,
  t,
  onEquip,
  onPurchase,
  isSkinOwned,
}: {
  tower: TowerInstance;
  freeGems: number;
  purchasedGems: number;
  theme: (typeof TOWER_THEME)[TowerType];
  t: Translate;
  onEquip: (skinId: string | null) => void;
  onPurchase: (skinId: string, currency: GemCurrency) => void;
  isSkinOwned: (skinId: string) => boolean;
}) {
  // FASE 6 — Prestige-exclusive skins (never sold, see towerSkins.ts's
  // PRESTIGE_TOWER_SKINS doc comment) only ever join the list once actually
  // owned (granted at Prestige level 50), so an unreached one never shows up
  // as a permanently-locked commercial card.
  // PACOTES — bundle-exclusive skins always show (with their preview), but only a Store bundle grants them.
  const skins = [...getSkinsForTower(tower.type), ...getPackSkinsForTower(tower.type), ...getRankedSkinsForTower(tower.type), ...getPrestigeSkinsForTower(tower.type).filter((s) => isSkinOwned(s.id))];
  const [previewSkinId, setPreviewSkinId] = useState<string | null>(tower.equippedSkinId);
  const [previewLevel, setPreviewLevel] = useState<number>(() => nearestPreviewLevel(tower.level));
  if (skins.length === 0) return null;

  const previewSkin: TowerSkinDefinition | null = previewSkinId ? (skins.find((s) => s.id === previewSkinId) ?? null) : null;
  const previewEffectLines = previewSkin ? formatGameplayEffectLines(previewSkin.gameplayEffect, t) : [];

  // The preview opens right under the skin you clicked (an accordion), so the
  // picture, its effects and its price all sit next to the name you picked.
  const detail = (
    <div className="ti-skin-detail" data-testid="skin-preview-detail">
      {/* Stacked, not side by side: the panel is only ~200px wide, so a text column next to the 150px preview was squeezed to one word per line. */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <SkinPreviewCanvas tower={tower} skinId={previewSkinId} previewLevel={previewLevel} />
          <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0, width: "100%", overflowWrap: "anywhere" }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: PALETTE.uiText }}>
              {previewSkin ? t(`towerSkins.${previewSkin.id}.name` as TranslationKey) : t("towerInfo.skinDefault")}
            </div>
            <div style={{ fontSize: 9.5, color: PALETTE.uiTextDim, lineHeight: 1.35 }}>
              {previewSkin ? t(`towerSkins.${previewSkin.id}.description` as TranslationKey) : t("towerInfo.skinDefaultDescription")}
            </div>
            {previewSkin && (
              <div style={{ fontSize: 9, color: theme.accent, fontWeight: 600 }}>
                {t("towerInfo.skinCosmeticAttributeLabel")}: {t(`towerSkins.${previewSkin.cosmeticAttribute.i18nKey}.attributeName` as TranslationKey)}
                <span style={{ display: "block", color: PALETTE.uiTextDim, fontWeight: 400, fontStyle: "italic" }}>
                  {t(`towerSkins.${previewSkin.cosmeticAttribute.i18nKey}.attributeDescription` as TranslationKey)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* L1/L20/L40/L60 evolution scrubber — same footprint at every level (Absolute Rule #1), only the preview's own level number changes, never the real tower's. */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
          <span style={{ fontSize: 9, color: PALETTE.uiTextDim }}>{t("towerInfo.skinPreviewLevel")}</span>
          <div style={{ display: "flex", gap: 3 }}>
            {SKIN_PREVIEW_LEVELS.map((lvl) => (
              <button
                key={lvl}
                onClick={() => setPreviewLevel(lvl)}
                style={{
                  ...previewLevelChipStyle,
                  borderColor: previewLevel === lvl ? theme.accent : PALETTE.uiPanelBorder,
                  color: previewLevel === lvl ? theme.accent : PALETTE.uiTextDim,
                }}
              >
                L{lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Real, transparent gameplay numbers for whatever is currently PREVIEWED — never applied until actually equipped (see the component doc comment above). */}
        <div style={{ fontSize: 9, color: PALETTE.uiTextDim, fontWeight: 700, letterSpacing: 0.4, marginBottom: 2 }}>
          {t("towerInfo.skinGameplayEffectsLabel")}
        </div>
        <div style={{ marginBottom: 8 }}>
          {previewEffectLines.length === 0 ? (
            <div style={{ fontSize: 9.5, color: PALETTE.uiTextDim, fontStyle: "italic" }}>{t("towerInfo.skinGameplayEffectsNone")}</div>
          ) : (
            previewEffectLines.map((line) => (
              <div key={line} style={{ fontSize: 10, color: PALETTE.uiText }}>
                {line}
              </div>
            ))
          )}
          {previewSkin && isPaidTowerSkin(previewSkin.id) && (
            <div style={{ fontSize: 10, color: PALETTE.gold, marginTop: 2 }}>{t("towerInfo.skinRewardBonus", { pct: Math.round(skinRewardBonus(previewSkin.id) * 100), mana: Math.round(SKIN_MANA_GAIN_BONUS * 100) })}</div>
          )}
        </div>

    </div>
  );

  return (
    <>
      <div style={dividerStyle} />
      <div style={sectionLabelStyle}>{t("towerInfo.skinSection")}</div>
      <div style={{ fontSize: 9, color: PALETTE.uiTextDim, marginBottom: 5 }}>{t("towerInfo.skinTapHint")}</div>
      <style>{SKIN_ROW_CSS}</style>
      <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        <SkinRow
          name={t("towerInfo.skinDefault")}
          selected={previewSkinId === null}
          badge={tower.equippedSkinId === null ? { text: t("towerInfo.skinEquipped"), tone: "equipped" } : null}
          theme={theme}
          onPreview={() => setPreviewSkinId(null)}
          detail={previewSkinId === null ? detail : null}
          action={
            tower.equippedSkinId !== null ? (
              <button onClick={() => onEquip(null)} style={{ ...skinActionButtonStyle, borderColor: theme.primary }}>
                {t("towerInfo.skinEquipAction")}
              </button>
            ) : null
          }
        />
        {skins.map((skin) => {
          const owned = isSkinOwned(skin.id);
          const equipped = tower.equippedSkinId === skin.id;
          const reachedLevel = tower.level >= skin.unlockLevel;
          const dualPrice = getTowerSkinDualPrice(skin);
          const selected = previewSkinId === skin.id;

          let badge: { text: string; tone: "equipped" | "owned" | "locked" } | null = null;
          let action: ReactNode = null;
          if (owned) {
            badge = equipped ? { text: t("towerInfo.skinEquipped"), tone: "equipped" } : { text: t("towerInfo.skinOwned"), tone: "owned" };
            action = equipped ? (
              <button onClick={() => onEquip(null)} style={{ ...skinActionButtonStyle, borderColor: PALETTE.uiPanelBorder }}>
                {t("towerInfo.skinUnequipAction")}
              </button>
            ) : (
              <button onClick={() => onEquip(skin.id)} style={{ ...skinActionButtonStyle, borderColor: theme.primary }}>
                {t("towerInfo.skinEquipAction")}
              </button>
            );
          } else if (skin.tier === "RANKED") {
            // a ranking prize: never sold, shown so the player knows what the top places win
            const board = rankedBoardForSkin(skin.id);
            badge = { text: t("towerInfo.skinRankedOnly"), tone: "locked" };
            action = board ? (
              <span style={{ fontSize: 9, color: PALETTE.gold, fontWeight: 700, textAlign: "right", lineHeight: 1.25, maxWidth: 110 }}>
                {t(`ranked.board.${board}` as TranslationKey)}
                <span style={{ display: "block", color: PALETTE.uiTextDim, fontWeight: 600 }}>{t("ranked.topN", { n: board === "SEASON" ? 5 : 10 })}</span>
              </span>
            ) : null;
          } else if (skin.tier === "PACK") {
            const bundle = bundleForSkin(skin.id);
            badge = { text: t("towerInfo.skinPackOnly"), tone: "locked" };
            action = bundle ? (
              <span style={{ fontSize: 9, color: PALETTE.gold, fontWeight: 700, textAlign: "right", lineHeight: 1.25 }}>
                {t(`store.bundles.${bundle.id}.name` as TranslationKey)}
                <span style={{ display: "block", color: PALETTE.uiTextDim, fontWeight: 600 }}>{formatBrl(bundle.priceBrl)}</span>
              </span>
            ) : null;
          } else {
            badge = { text: t("towerInfo.skinLocked"), tone: "locked" };
            action = reachedLevel ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 3, alignItems: "flex-end" }}>
                <span style={{ fontSize: 8.5, color: PALETTE.uiTextDim, fontWeight: 700, letterSpacing: 0.3 }}>{t("towerInfo.skinBuy")}</span>
                <DualGemPriceButtons
                  price={dualPrice}
                  freeBalance={freeGems}
                  purchasedBalance={purchasedGems}
                  onPay={(currency) => onPurchase(skin.id, currency)}
                  compact
                />
              </div>
            ) : (
              <span style={{ fontSize: 9, color: PALETTE.uiTextDim, opacity: 0.8 }}>{t("towerInfo.skinLockedUntil", { level: skin.unlockLevel })}</span>
            );
          }

          return (
            <SkinRow
              key={skin.id}
              name={t(`towerSkins.${skin.id}.name` as TranslationKey)}
              selected={selected}
              badge={badge}
              theme={theme}
              onPreview={() => setPreviewSkinId(skin.id)}
              action={action}
              detail={selected ? detail : null}
            />
          );
        })}
      </div>
    </>
  );
}

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
function formatBrl(v: number): string {
  return BRL.format(v);
}

/** Nearest scrubber checkpoint at or below `level`, so opening the panel previews a level the player has actually reached rather than always jumping to L1. */
function nearestPreviewLevel(level: number): number {
  let best = SKIN_PREVIEW_LEVELS[0]!;
  for (const lvl of SKIN_PREVIEW_LEVELS) if (lvl <= level) best = lvl;
  return best;
}

/**
 * One skin's row — ALWAYS clickable for preview (the whole row, not just an
 * enabled purchase button) regardless of ownership/level, per the mandatory
 * "locked skins stay visible and previewable" rule. The row itself never
 * equips or purchases anything; `action` (passed in) is the only element
 * that can.
 */
function SkinRow({
  name,
  selected,
  badge,
  theme,
  onPreview,
  action,
  detail,
}: {
  name: string;
  selected: boolean;
  badge: { text: string; tone: "equipped" | "owned" | "locked" } | null;
  theme: (typeof TOWER_THEME)[TowerType];
  onPreview: () => void;
  action: ReactNode;
  /** The preview, shown inside this row (under its name) while it is the one picked. */
  detail?: ReactNode;
}) {
  const badgeColor =
    badge?.tone === "equipped" ? theme.accent : badge?.tone === "owned" ? PALETTE.uiTextDim : PALETTE.uiTextDim;
  return (
    <div className={`ti-skin-row${selected ? " is-open" : ""}`} style={{ borderColor: selected ? theme.accent : PALETTE.uiPanelBorder, ["--skin-accent" as string]: theme.accent } as CSSProperties}>
      <div style={skinRowStyle}>
        <button onClick={onPreview} style={skinRowNameButtonStyle} title={name} aria-expanded={selected}>
          <span style={{ fontSize: 10.5, fontWeight: 600, color: PALETTE.uiText, display: "flex", alignItems: "center", gap: 5 }}>
            <span className="ti-skin-caret" aria-hidden="true">▸</span>
            {name}
          </span>
          {badge && (
            <span style={{ fontSize: 8.5, fontWeight: 700, color: badgeColor, letterSpacing: 0.3, paddingLeft: 13 }}>{badge.text}</span>
          )}
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>{action}</div>
      </div>
      {selected && detail}
    </div>
  );
}

interface SpecialLine {
  label: string;
  value: string;
  locked?: boolean;
  /** Optional short, non-prescriptive context line shown under this stat (e.g. why Boss Damage matters) — never a "you must build N of these" instruction. */
  note?: string;
}

/** Per-type dynamic specialization readout — real current values, not just the static role blurb. `skinEffect` (the tower's currently EQUIPPED skin only, never a preview) makes this panel's numbers match exactly what CombatSystem.ts actually uses. */
function renderSpecialLines(type: TowerType, level: number, t: Translate, skinEffect?: SkinGameplayEffect): SpecialLine[] {
  const special = getTowerSpecialAtLevel(type, level, skinEffect);

  switch (special.type) {
    case "IRONWOOD":
      return [
        { label: t("towerInfo.specialLines.IRONWOOD.critChance"), value: `${Math.round(special.critChance * 100)}%` },
        { label: t("towerInfo.specialLines.IRONWOOD.critMultiplier"), value: `${special.critMultiplier.toFixed(2)}x` },
        special.bossDamageMultiplier > 1
          ? {
              label: t("towerInfo.specialLines.IRONWOOD.bossDamageMultiplier"),
              value: `+${Math.round((special.bossDamageMultiplier - 1) * 100)}%`,
              note: t("towerInfo.specialLines.IRONWOOD.bossDamageNote"),
            }
          : {
              label: t("towerInfo.specialLines.IRONWOOD.bossDamageMultiplier"),
              value: t("towerInfo.specialLines.IRONWOOD.locked", { level: 15 }),
              locked: true,
              note: t("towerInfo.specialLines.IRONWOOD.bossDamageNote"),
            },
      ];
    case "INFERNO":
      return [
        { label: t("towerInfo.specialLines.INFERNO.burnDamagePerSecond"), value: special.burnDamagePerSecond.toFixed(1) },
        { label: t("towerInfo.specialLines.INFERNO.aoeRadius"), value: special.aoeRadius.toFixed(0) },
        { label: t("towerInfo.specialLines.INFERNO.burnMaxStacks"), value: `x${special.burnMaxStacks}` },
      ];
    case "FROSTBORN":
      return [
        { label: t("towerInfo.specialLines.FROSTBORN.slowPercent"), value: `${Math.round(special.slowPercent * 100)}%` },
        special.freezeChance > 0
          ? { label: t("towerInfo.specialLines.FROSTBORN.freezeChance"), value: `${Math.round(special.freezeChance * 100)}%` }
          : { label: t("towerInfo.specialLines.FROSTBORN.freezeChance"), value: t("towerInfo.specialLines.IRONWOOD.locked", { level: 10 }), locked: true },
      ];
    case "STORMCALLER":
      return [
        { label: t("towerInfo.specialLines.STORMCALLER.chainTargets"), value: String(special.chainTargets) },
        special.armorPenetration > 0
          ? { label: t("towerInfo.specialLines.STORMCALLER.armorPenetration"), value: `${Math.round(special.armorPenetration * 100)}%` }
          : { label: t("towerInfo.specialLines.STORMCALLER.armorPenetration"), value: t("towerInfo.specialLines.IRONWOOD.locked", { level: 10 }), locked: true },
      ];
  }
}

/**
 * A cost button's content: the action on the left (allowed to wrap onto two
 * lines) and its price on the right, never wrapped. The panel is narrow, so
 * one long "ACTION · Cost X" line used to run past the panel's edge.
 */
function CostLabel({ label, cost }: { label: ReactNode; cost: ReactNode }) {
  return (
    <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, width: "100%", textAlign: "left" }}>
      <span style={{ minWidth: 0, lineHeight: 1.25 }}>{label}</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, flexShrink: 0, whiteSpace: "nowrap", fontSize: 11, color: PALETTE.gold }}>{cost}</span>
    </span>
  );
}

function Row({ label, value, dim }: { label: string; value: string; dim?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
      <span style={{ color: PALETTE.uiTextDim }}>{label}</span>
      <span style={{ color: dim ? PALETTE.uiTextDim : PALETTE.uiText, fontWeight: dim ? 500 : 600, fontStyle: dim ? "italic" : "normal" }}>
        {value}
      </span>
    </div>
  );
}

function ComparisonRow({ label, from, to }: { label: string; from: string; to: string }): ReactNode {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
      <span style={{ color: PALETTE.uiTextDim }}>{label}</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
        <span style={{ color: PALETTE.uiTextDim }}>{from}</span>
        <span style={{ color: PALETTE.uiTextDim }}>→</span>
        <span style={{ color: PALETTE.success, fontWeight: 700 }}>{to}</span>
      </span>
    </div>
  );
}

const panelStyle: CSSProperties = {
  position: "absolute",
  top: 16,
  right: 16,
  width: 232,
  padding: 14,
  borderRadius: 10,
  border: "1px solid",
  background: `linear-gradient(160deg, rgba(52,37,22,0.97), rgba(30,20,10,0.97))`,
  color: PALETTE.uiText,
  display: "flex",
  flexDirection: "column",
  gap: 6,
  maxHeight: "calc(100% - 32px)",
  overflowY: "auto",
};

const dotStyle: CSSProperties = {
  width: 10,
  height: 10,
  borderRadius: "50%",
  flexShrink: 0,
};

const dividerStyle: CSSProperties = {
  height: 1,
  background: PALETTE.uiPanelBorder,
  margin: "4px 0 2px",
};

const sectionLabelStyle: CSSProperties = {
  fontSize: 9,
  letterSpacing: 1.2,
  color: PALETTE.uiTextDim,
  textTransform: "uppercase",
  fontWeight: 700,
  marginBottom: 2,
};

const closeButtonStyle: CSSProperties = {
  background: "transparent",
  border: "none",
  color: PALETTE.uiTextDim,
  fontSize: 16,
  lineHeight: 1,
  cursor: "pointer",
};

const upgradeButtonStyle: CSSProperties = {
  marginTop: 6,
  padding: "8px 10px",
  borderRadius: 7,
  border: "1px solid",
  background: "rgba(255,255,255,0.04)",
  color: PALETTE.uiText,
  fontWeight: 700,
  fontSize: 12,
  letterSpacing: 0.5,
};

const switchButtonStyle: CSSProperties = {
  marginTop: 6,
  padding: "7px 10px",
  borderRadius: 7,
  border: "1px dashed",
  background: "rgba(255,255,255,0.02)",
  color: PALETTE.uiText,
  fontWeight: 600,
  fontSize: 10.5,
  letterSpacing: 0.4,
};

const switchConfirmBoxStyle: CSSProperties = {
  marginTop: 6,
  padding: "8px 10px",
  borderRadius: 7,
  border: "1px solid",
  borderColor: PALETTE.uiPanelBorder,
  background: "rgba(255,255,255,0.03)",
};

const unlockBannerStyle: CSSProperties = {
  marginTop: 6,
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid",
  background: "rgba(255,210,87,0.1)",
};

const specOptionButtonStyle: CSSProperties = {
  padding: "7px 9px",
  borderRadius: 7,
  border: "1px solid",
  background: "rgba(255,255,255,0.04)",
  color: PALETTE.uiText,
  textAlign: "left",
  cursor: "pointer",
};

const previewLevelChipStyle: CSSProperties = {
  padding: "2px 7px",
  borderRadius: 999,
  border: "1px solid",
  background: "rgba(255,255,255,0.04)",
  fontSize: 9,
  fontWeight: 700,
  cursor: "pointer",
};

/** The whole row is clickable for PREVIEW (mandatory: a locked skin stays fully previewable) — this styles just the name+badge button half of it, never the row's action button. */
const skinRowNameButtonStyle: CSSProperties = {
  flex: 1,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: 1,
  padding: "6px 8px",
  border: "none",
  background: "transparent",
  cursor: "pointer",
  textAlign: "left",
};

const skinRowStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 6,
  paddingRight: 8,
};

const SKIN_ROW_CSS = `
.ti-skin-row { border-radius: 8px; border: 1px solid; background: rgba(255,255,255,0.03); transition: border-color 160ms ease, background 160ms ease; }
.ti-skin-row:hover { background: rgba(255,255,255,0.06); }
.ti-skin-row.is-open { background: rgba(255,255,255,0.05); box-shadow: 0 0 0 1px color-mix(in srgb, var(--skin-accent) 30%, transparent), 0 4px 14px rgba(0,0,0,0.35); }
.ti-skin-caret { display: inline-block; font-size: 9px; color: var(--skin-accent); transition: transform 180ms ease; }
.ti-skin-row.is-open .ti-skin-caret { transform: rotate(90deg); }
.ti-skin-detail { padding: 2px 8px 8px; border-top: 1px dashed rgba(255,255,255,0.08); animation: ti-skin-open 220ms ease-out backwards; }
@keyframes ti-skin-open { from { opacity: 0; transform: translateY(-4px); } }
@media (prefers-reduced-motion: reduce) { .ti-skin-detail { animation: none; } .ti-skin-caret { transition: none; } }
`;

const skinActionButtonStyle: CSSProperties = {
  padding: "4px 8px",
  borderRadius: 6,
  border: "1px solid",
  background: "rgba(255,255,255,0.05)",
  color: PALETTE.uiText,
  fontSize: 9,
  fontWeight: 700,
  cursor: "pointer",
  whiteSpace: "nowrap",
};

const equipmentSlotRowStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  padding: "5px 8px",
  borderRadius: 7,
  border: `1px solid ${PALETTE.uiPanelBorder}`,
  background: "rgba(255,255,255,0.02)",
};

const equipmentSlotLabelStyle: CSSProperties = {
  fontSize: 9,
  color: PALETTE.uiTextDim,
  fontWeight: 700,
  flexShrink: 0,
};

const equipmentEmptyLabelStyle: CSSProperties = {
  fontSize: 11,
  color: PALETTE.uiTextDim,
  fontStyle: "italic",
  flex: 1,
};

const equippedItemRowStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  flex: 1,
  minWidth: 0,
};

const equipmentItemNameStyle: CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  flex: 1,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

const equipmentActionButtonStyle: CSSProperties = {
  padding: "3px 8px",
  borderRadius: 6,
  border: "1px solid",
  borderColor: PALETTE.uiPanelBorder,
  background: "transparent",
  color: PALETTE.uiText,
  fontSize: 9.5,
  fontWeight: 700,
  cursor: "pointer",
  flexShrink: 0,
};

const equipmentPickerStyle: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 5,
  marginTop: 4,
  padding: "6px 8px",
  borderRadius: 7,
  border: `1px solid ${PALETTE.uiPanelBorder}`,
  background: "rgba(0,0,0,0.15)",
};

const equipmentPickerItemStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 5,
  padding: "4px 8px",
  borderRadius: 6,
  border: "1px solid",
  background: "rgba(255,255,255,0.04)",
  color: PALETTE.uiText,
  fontSize: 10,
  cursor: "pointer",
};

const equipmentPickerEmptyStyle: CSSProperties = {
  marginTop: 4,
  padding: "6px 8px",
  fontSize: 10.5,
  color: PALETTE.uiTextDim,
  fontStyle: "italic",
};
