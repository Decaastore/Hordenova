import { useState, type CSSProperties } from "react";
import { PALETTE } from "@/rendering/theme";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/translate";
import { getItemDefinition } from "@/config/itemDefinitions";
import { getDropTable } from "@/config/dropTables";
import { getItemHistory } from "@/engine/EconomyLedger";
import { isForgeFeedItem, isPurchasedItem, type ItemInstance } from "@/entities/Item";
import { RarityBadge } from "./RarityBadge";
import { DropTableView } from "./DropTableView";
import { ItemGlyph } from "./ItemGlyph";
import { ItemAura, ItemEdge } from "./ItemAura";
import { getRarityDefinition } from "@/config/rarity";
import { effectRange, itemEffectsOf, itemRollQuality, rerollCost } from "@/config/itemRolls";

interface ItemDetailsModalProps {
  item: ItemInstance;
  onClose: () => void;
  /** Current Gem Shards, for the re-roll button (omit both to hide re-rolling, e.g. outside a run). */
  gemShards?: number;
  onReroll?: (instanceId: string) => number[] | null;
  equippedOn?: string | null;
}

/** Item Details — Item System spec sections 8/13/22: rarity, category, lore, effects (declarative, see itemDefinitions.ts header), source, tradable/soulbound, and full trade history for this exact instance. */
export function ItemDetailsModal({ item, onClose, gemShards, onReroll, equippedOn }: ItemDetailsModalProps) {
  return (
    <div className="hn-page" style={overlayStyle} onClick={onClose}>
      <div style={cardStyle} onClick={(e) => e.stopPropagation()} className="hn-item-details-card hn-pop">
        <button onClick={onClose} style={closeButtonStyle} aria-label="×">
          ×
        </button>
        <ItemDetailsBody key={item.instanceId} item={item} gemShards={gemShards} onReroll={onReroll} equippedOn={equippedOn} />
      </div>
    </div>
  );
}

interface ItemDetailsBodyProps {
  item: ItemInstance;
  gemShards?: number;
  onReroll?: (instanceId: string) => number[] | null;
  /** Translated name of the tower wearing this copy, null when it sits unequipped, undefined when unknown (hides the line). */
  equippedOn?: string | null;
}

/** The details themselves, shared by the pop-up above and the Inventory's side panel. Re-mount it (key) per item so the local roll state never leaks between items. */
export function ItemDetailsBody({ item, gemShards, onReroll, equippedOn }: ItemDetailsBodyProps) {
  const { t } = useLanguage();
  const [showDropTable, setShowDropTable] = useState(false);
  // the copy's own rolls, updated in place right after a re-roll
  const [rolls, setRolls] = useState(item.rolls);
  const [justRolled, setJustRolled] = useState(false);
  const def = getItemDefinition(item.itemDefinitionId);
  if (!def) return null;

  // grantBossDrop logs THREE internal ledger events per drop (CREATED,
  // DROPPED, ACQUIRED — spec section 20's full audit trail), but showing
  // all three to the player as separate "history" lines reads as three
  // near-duplicate events for one acquisition. User-facing history only
  // needs the moments that actually change who owns the item: the
  // original acquisition and any later trade.
  const history = getItemHistory(item.instanceId).filter((e) => e.eventType === "ITEM_ACQUIRED" || e.eventType === "ITEM_TRADED");
  const sourceTable = def.source.type !== "PHASE_MILESTONE" ? getDropTable(def.source.refId) : null;

  return (
    <>
      <style>{".hn-roll-flash{animation:hnRoll 700ms ease-out}@keyframes hnRoll{0%{color:#fff;text-shadow:0 0 12px #a860f0}100%{text-shadow:none}}@media (prefers-reduced-motion: reduce){.hn-roll-flash{animation:none}}"}</style>
      {/* VITRINE DOS ITENS — the item on display: lit from behind in its rarity's colour, on a dark stage */}
      <div style={{ ...showcaseStyle, borderColor: `${getRarityDefinition(def.rarity).color}66`, background: `radial-gradient(ellipse 50% 60% at 50% 45%, ${getRarityDefinition(def.rarity).color}30, transparent 70%), radial-gradient(ellipse 60% 18% at 50% 92%, rgba(0,0,0,.65), transparent 70%), linear-gradient(180deg,#1d150e,#090604)` }} data-testid="item-showcase">
        <ItemAura rarity={def.rarity} spread={2} />
        <ItemEdge rarity={def.rarity} radius={10} />
        <span style={{ position: "relative", zIndex: 1 }}>
          <ItemGlyph itemDefinitionId={def.id} size={132} variant="bare" />
        </span>
      </div>
      <div style={{ textAlign: "center" }}>
        <div className={def.rarity === "MYTHIC" ? "hn-mythic-name" : undefined} style={{ ...nameStyle, color: getRarityDefinition(def.rarity).color, textShadow: "0 1px 3px #000" }}>{t(`items.${def.i18nKey}.name` as TranslationKey)}</div>
        <RarityBadge rarity={def.rarity} size="md" />
        <div style={categoryStyle}>{t(`itemCategory.${def.category}` as TranslationKey)}</div>
      </div>
      {equippedOn !== undefined && (
        <div style={{ ...equippedLineStyle, color: equippedOn ? PALETTE.success : PALETTE.uiTextDim }} data-testid="item-equipped-on">
          {equippedOn ? t("inventory.equippedOn", { tower: equippedOn }) : t("inventory.notEquipped")}
        </div>
      )}
      <div style={descriptionStyle}>{t(`items.${def.i18nKey}.description` as TranslationKey)}</div>
      <div style={loreStyle}>{t(`items.${def.i18nKey}.lore` as TranslationKey)}</div>
      <Section label={t("inventory.effects")}>
        {def.effects.length === 0 ? (
          <div style={mutedLineStyle}>{t("inventory.noEffects")}</div>
        ) : (
          <>
            {itemEffectsOf({ itemDefinitionId: item.itemDefinitionId, rolls }).map((effect, i) => {
              const range = effectRange(def.effects[i]!, def.rarity);
              return (
                <div key={i} style={effectLineStyle} className={justRolled ? "hn-roll-flash" : undefined}>
                  {t(`itemEffect.${effect.kind}` as TranslationKey, { value: effect.value })}
                  <span style={rangeStyle}> {t("inventory.rollRange", { min: range.min, max: range.max })}</span>
                </div>
              );
            })}
            <QualityBar quality={itemRollQuality({ itemDefinitionId: item.itemDefinitionId, rolls }) ?? 0} label={t("inventory.rollQuality")} />
            {onReroll && rerollCost(item) !== null && (
              <div style={rerollRowStyle}>
                <button
                  style={{ ...rerollButtonStyle, opacity: (gemShards ?? 0) >= (rerollCost(item) ?? 0) && !item.pendingTrade && !item.pendingAuction ? 1 : 0.5 }}
                  disabled={(gemShards ?? 0) < (rerollCost(item) ?? 0) || item.pendingTrade || item.pendingAuction}
                  onClick={() => {
                    const next = onReroll(item.instanceId);
                    if (next) {
                      setRolls(next);
                      setJustRolled(false);
                      window.requestAnimationFrame(() => setJustRolled(true));
                    }
                  }}
                  data-testid="item-reroll"
                >
                  {t("inventory.reroll", { cost: rerollCost(item) ?? 0 })}
                </button>
                <div style={mutedLineStyle}>{t("inventory.rerollHint")}</div>
              </div>
            )}
          </>
        )}
      </Section>

      <Section label={t("inventory.tradable")}>
        {isPurchasedItem(item) ? (
          <>
            <div style={{ ...mutedLineStyle, color: "#ffd36b", fontWeight: 700 }} data-testid="item-purchased">
              {t("inventory.purchasedOnly")}
            </div>
            <div style={mutedLineStyle}>{t("inventory.purchasedHint")}</div>
          </>
        ) : isForgeFeedItem(item) ? (
          <>
            <div style={{ ...mutedLineStyle, color: "#ffd36b", fontWeight: 700 }} data-testid="item-pass-only">
              {t(item.source?.type === "STORE" ? "inventory.storeOnly" : "inventory.passOnly")}
            </div>
            <div style={mutedLineStyle}>{t("inventory.passOnlyHint")}</div>
          </>
        ) : (
          <div style={mutedLineStyle}>{item.tradable ? t("inventory.tradable") : t("inventory.soulbound")}</div>
        )}
      </Section>

      <Section label={t("inventory.acquiredAt")}>
        <div style={mutedLineStyle}>{new Date(item.acquiredAt).toLocaleDateString()}</div>
      </Section>

      {history.length > 0 && (
        <Section label={t("inventory.history")}>
          {history.map((entry) => (
            <div key={entry.eventId} style={mutedLineStyle}>
              {entry.eventType === "ITEM_TRADED" && entry.toOwner
                ? t("inventory.historyTraded", { owner: entry.toOwner.slice(0, 12) })
                : t("inventory.historyAcquired")}
              {" — "}
              {new Date(entry.timestamp).toLocaleDateString()}
            </div>
          ))}
        </Section>
      )}

      {sourceTable && (
        <button onClick={() => setShowDropTable((v) => !v)} style={linkButtonStyle}>
          {t("inventory.viewDropTable")}
        </button>
      )}
      {showDropTable && sourceTable && (
        <div style={{ marginTop: 10 }}>
          <DropTableView table={sourceTable} />
        </div>
      )}
    </>
  );
}

/** How good this copy's roll is inside its range (0 = worst possible, 1 = best possible). */
function QualityBar({ quality, label }: { quality: number; label: string }) {
  const pct = Math.round(quality * 100);
  const color = quality >= 0.8 ? "#ffcf5e" : quality >= 0.5 ? "#6fe06f" : "#c9c9c9";
  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: PALETTE.uiTextDim }}>
        <span>{label}</span>
        <span style={{ color, fontWeight: 700 }}>{pct}%</span>
      </div>
      <div style={{ height: 5, borderRadius: 3, background: "rgba(255,255,255,0.1)", overflow: "hidden", marginTop: 3 }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, transition: "width 300ms ease" }} />
      </div>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={sectionStyle}>
      <div style={sectionLabelStyle}>{label}</div>
      {children}
    </div>
  );
}

const overlayStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "rgba(10,7,4,0.75)",
  zIndex: 8,
};

const cardStyle: CSSProperties = {
  position: "relative",
  width: 320,
  maxHeight: "80%",
  overflowY: "auto",
  padding: "20px 22px",
  borderRadius: 12,
  border: `1px solid ${PALETTE.uiPanelBorder}`,
  background: "linear-gradient(160deg, rgba(54,36,22,0.98), rgba(30,20,12,0.99))",
  color: PALETTE.uiText,
};

const closeButtonStyle: CSSProperties = {
  position: "absolute",
  top: 10,
  right: 12,
  background: "transparent",
  border: "none",
  color: PALETTE.uiTextDim,
  fontSize: 18,
  cursor: "pointer",
};

const showcaseStyle: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  height: 168,
  marginTop: 8,
  marginBottom: 10,
  borderRadius: 10,
  border: "1px solid",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.06), inset 0 0 40px rgba(0,0,0,.7)",
  overflow: "hidden",
};

const nameStyle: CSSProperties = {
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: 19,
  fontWeight: 700,
  color: PALETTE.uiAccentBright,
  marginBottom: 6,
};

const categoryStyle: CSSProperties = {
  fontSize: 10,
  letterSpacing: 1,
  textTransform: "uppercase",
  color: PALETTE.uiTextDim,
  marginTop: 5,
};

const descriptionStyle: CSSProperties = {
  fontSize: 12.5,
  lineHeight: 1.5,
  color: PALETTE.uiText,
  marginTop: 10,
};

const loreStyle: CSSProperties = {
  fontSize: 11.5,
  lineHeight: 1.5,
  fontStyle: "italic",
  color: PALETTE.uiTextDim,
  marginTop: 6,
};

const sectionStyle: CSSProperties = {
  marginTop: 14,
};

const sectionLabelStyle: CSSProperties = {
  fontSize: 9,
  letterSpacing: 1.2,
  textTransform: "uppercase",
  color: PALETTE.uiTextDim,
  marginBottom: 4,
};

const mutedLineStyle: CSSProperties = {
  fontSize: 12,
  color: PALETTE.uiText,
};

const effectLineStyle: CSSProperties = {
  fontSize: 12,
  color: PALETTE.success,
  fontWeight: 700,
};

const linkButtonStyle: CSSProperties = {
  marginTop: 16,
  width: "100%",
  padding: "9px 0",
  borderRadius: 8,
  border: `1px solid ${PALETTE.uiAccent}`,
  background: "rgba(255,210,87,0.12)",
  color: PALETTE.uiAccentBright,
  fontWeight: 700,
  fontSize: 11.5,
  letterSpacing: 0.6,
  cursor: "pointer",
};

const equippedLineStyle: CSSProperties = { fontSize: 11.5, fontWeight: 700, marginTop: 10 };
const rangeStyle: CSSProperties = { color: PALETTE.uiTextDim, fontWeight: 400, fontSize: 11 };
const rerollRowStyle: CSSProperties = { marginTop: 10, display: "grid", gap: 4 };
const rerollButtonStyle: CSSProperties = {
  padding: "7px 12px",
  borderRadius: 7,
  border: `1px solid ${PALETTE.gem}`,
  background: "rgba(168,96,240,0.16)",
  color: PALETTE.uiText,
  fontWeight: 700,
  fontSize: 12,
  cursor: "pointer",
  justifySelf: "start",
};
