import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PALETTE } from "@/rendering/theme";
import { useLanguage } from "@/i18n/LanguageContext";
import type { HudSnapshot } from "@/engine/GameEngine";

interface HordeDirectorBadgeProps {
  director: HudSnapshot["director"];
}

/**
 * DIRETOR DA HORDA — a small card over the map, under "A horda se adaptou",
 * that appears once the Investida is on: its level, what the next waves
 * carry and what holding them clean pays. It lights up when the horde
 * pushes harder or backs off, and briefly shows each bonus paid. Click for
 * the rule.
 */
export function HordeDirectorBadge({ director }: HordeDirectorBadgeProps) {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [flash, setFlash] = useState<"UP" | "DOWN" | null>(null);
  const [bonus, setBonus] = useState<number | null>(null);
  const firstSeq = useRef(director.changeSeq);
  const firstBonus = useRef(director.lastBonus?.seq ?? 0);

  useEffect(() => {
    if (director.changeSeq === firstSeq.current || !director.change) return;
    setFlash(director.change);
    const id = window.setTimeout(() => setFlash(null), 3200);
    return () => window.clearTimeout(id);
  }, [director.changeSeq, director.change]);

  useEffect(() => {
    const b = director.lastBonus;
    if (!b || b.seq === firstBonus.current) return;
    setBonus(b.gold);
    const id = window.setTimeout(() => setBonus(null), 3200);
    return () => window.clearTimeout(id);
  }, [director.lastBonus]);

  if (director.pressure <= 0 && !flash) return null;
  const fmt = new Intl.NumberFormat(language === "ptBR" ? "pt-BR" : "en-US");
  const title = flash === "UP" ? t("director.up") : flash === "DOWN" ? t("director.down") : t("director.title", { level: director.pressure });

  return (
    <button
      type="button"
      onClick={() => setOpen((v) => !v)}
      style={{
        ...cardStyle,
        borderColor: flash === "UP" ? PALETTE.danger : flash === "DOWN" ? PALETTE.success : "rgba(214,110,40,0.55)",
        boxShadow: flash === "UP" ? `0 0 18px ${PALETTE.danger}88` : cardStyle.boxShadow,
      }}
      aria-expanded={open}
      data-testid="director-badge"
    >
      <div style={titleStyle}>{title}</div>
      {director.pressure > 0 && (
        <>
          <div style={{ ...lineStyle, color: "#ff9a8a" }}>{t("director.extra", { pct: director.extraPct })}</div>
          {director.elite && <div style={{ ...lineStyle, color: "#ff9a8a" }}>{t("director.elite")}</div>}
          <div style={{ ...lineStyle, color: PALETTE.success }}>{t("director.reward", { pct: director.goldBonusPct })}</div>
        </>
      )}
      {bonus !== null && (
        <div style={{ ...lineStyle, color: PALETTE.uiAccentBright }} role="status">
          {t("director.paid", { gold: fmt.format(bonus) })}
        </div>
      )}
      {open && <div style={explainStyle}>{t("director.explain")}</div>}
    </button>
  );
}

const cardStyle: CSSProperties = {
  pointerEvents: "auto",
  maxWidth: 250,
  display: "grid",
  gap: 3,
  padding: "8px 11px",
  borderRadius: 10,
  border: "1px solid rgba(214,110,40,0.55)",
  background: "linear-gradient(160deg, rgba(62,28,16,0.94), rgba(30,16,10,0.96))",
  color: PALETTE.uiText,
  boxShadow: "0 6px 18px rgba(0,0,0,0.45)",
  textAlign: "left",
  cursor: "pointer",
  transition: "border-color 300ms, box-shadow 300ms",
  font: "inherit",
};

const titleStyle: CSSProperties = {
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: 13,
  fontWeight: 700,
  color: PALETTE.uiAccentBright,
  marginBottom: 1,
};

const lineStyle: CSSProperties = { fontSize: 11.5, fontWeight: 600 };
const explainStyle: CSSProperties = { fontSize: 11, color: PALETTE.uiTextDim, lineHeight: 1.4, marginTop: 4, fontWeight: 400 };
