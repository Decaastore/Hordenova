import { useEffect, useState } from "react";
import type { TranslationKey } from "@/i18n";
import { useLanguage } from "@/i18n/LanguageContext";
import type { GameEngine, TowerAlert, TowerAlertKind } from "@/engine/GameEngine";
import { Medallion } from "./gameIcons";

/**
 * BOSS ALERT (owner's call, Dec 2026: "quando o Boss principal prejudicar
 * alguma torre tem que ter algum tipo de aviso"). Each time the main boss
 * stuns, strikes, freezes, burns, curses or knocks down a tower, a warning
 * drops in at the top of the map: what happened, to which tower, how much
 * life it has left — with a button to find the tower and, when it is hurt,
 * one to repair it on the spot. The towers themselves get a red badge on
 * the map (CanvasRenderer / drawTowerBossAlert) for the same moment.
 */

const SHOW_MS = 4600;

const KIND_COLOR: Record<TowerAlertKind, string> = {
  ROAR: "#e8a420",
  CRUSH: "#d8343a",
  FREEZE: "#3aa6e8",
  BURN: "#ff6a22",
  CURSE: "#9a5ae8",
  DOWN: "#e02a30",
};

const DETAIL_KEY: Record<TowerAlertKind, TranslationKey> = {
  ROAR: "bossAlert.roarDetail",
  CRUSH: "bossAlert.crushDetail",
  FREEZE: "bossAlert.freezeDetail",
  BURN: "bossAlert.burnDetail",
  CURSE: "bossAlert.curseDetail",
  DOWN: "bossAlert.downDetail",
};

export function TowerAlertBanner({ alert, engine, gold, top }: { alert: TowerAlert | null; engine: GameEngine; gold: number; top: number }) {
  const { t, language } = useLanguage();
  const [shown, setShown] = useState<TowerAlert | null>(null);
  const [startSeq] = useState(alert?.seq ?? 0);

  useEffect(() => {
    if (!alert || alert.seq <= startSeq) return;
    setShown(alert);
    const timer = window.setTimeout(() => setShown(null), SHOW_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alert?.seq]);

  if (!shown) return null;
  const color = KIND_COLOR[shown.kind];
  const towerName = t(`towers.${shown.towerType}.name` as TranslationKey);
  const seconds = shown.seconds.toLocaleString(language === "ptBR" ? "pt-BR" : "en-US", { maximumFractionDigits: 1 });
  const detail = t(DETAIL_KEY[shown.kind], { n: shown.towerIds.length, s: seconds, tower: towerName, hp: shown.hpPct });
  const repairId = shown.kind === "ROAR" ? null : shown.towerIds[0] ?? null;
  const repairCost = repairId ? engine.getRepairCost(repairId) : 0;

  return (
    <div className="ta-wrap" style={{ top }} role="alert" data-testid="tower-alert" data-kind={shown.kind}>
      <style>{TA_CSS}</style>
      <div key={shown.seq} className="ta-card" style={{ ["--ta" as string]: color }}>
        <span className="ta-sweep" aria-hidden="true" />
        <span className="ta-icon">
          <Medallion name="skull" color={color} size={34} />
        </span>
        <span className="ta-text">
          <strong>{t(`bossAlert.${shown.kind}` as TranslationKey)}</strong>
          <span>{detail}</span>
        </span>
        <span className="ta-actions">
          <button type="button" className="ta-btn" onClick={() => engine.selectTower(shown.towerIds[0] ?? null)} data-testid="tower-alert-show">
            {t("bossAlert.show")}
          </button>
          {repairId && repairCost > 0 && (
            <button
              type="button"
              className="ta-btn ta-repair"
              disabled={gold < repairCost}
              onClick={() => engine.repairTower(repairId)}
              data-testid="tower-alert-repair"
            >
              {t("bossAlert.repair", { cost: repairCost })}
              <span className="ta-coin" aria-hidden="true" />
            </button>
          )}
        </span>
      </div>
    </div>
  );
}

const TA_CSS = `
.ta-wrap{position:absolute;left:50%;transform:translateX(-50%);z-index:6;width:min(560px,calc(100% - 24px));pointer-events:none;display:flex;justify-content:center}
.ta-card{position:relative;overflow:hidden;pointer-events:auto;display:flex;align-items:center;gap:12px;padding:9px 12px 9px 10px;border-radius:12px;
  background:linear-gradient(180deg,color-mix(in srgb,var(--ta) 24%,#1a0f0a) 0%,rgba(18,10,7,.96) 100%);
  border:1px solid color-mix(in srgb,var(--ta) 70%,transparent);
  box-shadow:0 0 0 1px rgba(0,0,0,.5),0 12px 30px rgba(0,0,0,.55),0 0 26px color-mix(in srgb,var(--ta) 38%,transparent),inset 0 1px 0 rgba(255,240,210,.1);
  animation:ta-in .42s cubic-bezier(.2,1.4,.4,1) both, ta-glow 1.1s ease-in-out .42s 2}
.ta-card::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--ta);box-shadow:0 0 12px var(--ta)}
.ta-sweep{position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,color-mix(in srgb,var(--ta) 30%,transparent) 50%,transparent 70%);transform:translateX(-100%);animation:ta-sweep .9s ease-out .15s both;pointer-events:none}
.ta-icon{flex:none;display:grid;place-items:center;filter:drop-shadow(0 0 8px color-mix(in srgb,var(--ta) 70%,transparent));animation:ta-shake .5s ease-out .2s both}
.ta-text{display:flex;flex-direction:column;min-width:0;line-height:1.25}
.ta-text strong{font:700 15px/1.2 "Cinzel",Georgia,serif;letter-spacing:.02em;color:#fff2dc;text-shadow:0 1px 0 #000,0 0 10px color-mix(in srgb,var(--ta) 60%,transparent)}
.ta-text span{font-size:12.5px;color:#f0dcc0;opacity:.92}
.ta-actions{margin-left:auto;display:flex;gap:6px;flex:none}
.ta-btn{cursor:pointer;border-radius:8px;padding:6px 10px;font:600 12px/1 inherit;font-family:inherit;color:#fff0dc;background:rgba(255,255,255,.06);border:1px solid rgba(255,230,190,.28);white-space:nowrap;transition:background .15s,transform .15s}
.ta-btn:hover{background:rgba(255,255,255,.13)}
.ta-btn:active{transform:translateY(1px)}
.ta-btn:focus-visible{outline:2px solid #ffd27a;outline-offset:2px}
.ta-repair{display:inline-flex;align-items:center;gap:5px;color:#2a1604;background:linear-gradient(180deg,#ffe08a,#e8a630);border-color:#ffe6a8;box-shadow:0 0 12px rgba(255,190,70,.45)}
.ta-repair:hover{background:linear-gradient(180deg,#fff0b0,#f0b440)}
.ta-repair:disabled{cursor:not-allowed;filter:grayscale(.7) brightness(.75);box-shadow:none}
.ta-coin{width:11px;height:11px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff6c0,#e8a020 60%,#9a6010);box-shadow:inset 0 0 0 1px rgba(90,50,0,.6)}
@keyframes ta-in{0%{opacity:0;transform:translateY(-14px) scale(.94)}100%{opacity:1;transform:none}}
@keyframes ta-glow{50%{box-shadow:0 0 0 1px rgba(0,0,0,.5),0 12px 30px rgba(0,0,0,.55),0 0 44px color-mix(in srgb,var(--ta) 70%,transparent),inset 0 1px 0 rgba(255,240,210,.1)}}
@keyframes ta-sweep{to{transform:translateX(100%)}}
@keyframes ta-shake{0%,100%{transform:none}20%{transform:rotate(-12deg) scale(1.12)}45%{transform:rotate(9deg)}70%{transform:rotate(-4deg)}}
@media (max-width:560px){
  .ta-card{flex-wrap:wrap;gap:8px 10px;padding:8px 10px}
  .ta-text strong{font-size:14px}.ta-text span{font-size:12px}
  .ta-actions{margin-left:44px}
}
@media (prefers-reduced-motion:reduce){.ta-card,.ta-sweep,.ta-icon{animation:none}.ta-sweep{display:none}}
`;
