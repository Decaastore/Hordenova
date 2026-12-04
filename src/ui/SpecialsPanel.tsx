import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { GameEngine, HudSnapshot } from "@/engine/GameEngine";
import { MANA_MAX, MANA_OVERCHARGE_MAX } from "@/config/towerMana";
import { TOWER_THEME } from "@/rendering/theme";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TowerType } from "@/config/towerStats";

interface SpecialsPanelProps {
  engine: GameEngine;
  hud: HudSnapshot;
}

interface Pip {
  id: string;
  type: TowerType;
  mana: number;
  overcharged: boolean;
}

/**
 * TOWER MANA (config/towerMana.ts) — the specials control in the bottom bar.
 * One mana gauge per tower, a count of the ones ready, and a single
 * fixed-size button: HOLD keeps every special charging past full (up to +50%
 * damage), RELEASE ALL fires them together. Always mounted with the same
 * size, so the bar (and the map above it) never resizes when it changes
 * state; outside a wave or boss fight it is simply disabled. "E" on the
 * keyboard does the same as the button.
 */
export function SpecialsPanel({ engine, hud }: SpecialsPanelProps) {
  const { t } = useLanguage();
  const [pips, setPips] = useState<Pip[]>([]);

  useEffect(() => {
    const read = () => {
      const towers = engine.getRenderSnapshot().towers;
      setPips(
        [...towers]
          .sort((a, b) => a.slotId.localeCompare(b.slotId, undefined, { numeric: true }))
          .map((tw) => ({ id: tw.id, type: tw.type, mana: Math.round(tw.mana), overcharged: tw.overcharged })),
      );
    };
    read();
    const timer = window.setInterval(read, 150);
    return () => window.clearInterval(timer);
  }, [engine]);

  const fighting = hud.phase === "RUNNING" || hud.phase === "BOSS_INTRO" || hud.phase === "BOSS_BATTLE";
  const held = hud.specialsHeld;
  const boss = hud.phase === "BOSS_INTRO" || hud.phase === "BOSS_BATTLE";
  const ready = pips.filter((p) => p.mana >= MANA_MAX).length;
  const charged = pips.filter((p) => p.mana >= MANA_MAX);
  const avgOvercharge = charged.length ? charged.reduce((a, p) => a + (p.overcharged ? Math.min(MANA_OVERCHARGE_MAX, p.mana) - MANA_MAX : 0), 0) / charged.length / MANA_MAX : 0;

  const toggle = () => {
    if (held) engine.setSpecialsHeld(false);
    else if (fighting) engine.setSpecialsHeld(true);
  };

  // a burst of light on the button the moment held specials are let go
  const [burst, setBurst] = useState(0);
  const wasHeld = useRef(held);
  useEffect(() => {
    if (wasHeld.current && !held) setBurst((n) => n + 1);
    wasHeld.current = held;
  }, [held]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "e" && event.key !== "E") return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const state = held ? "held" : !fighting ? "idle" : ready > 0 ? "ready" : "charging";
  const charge = pips.length ? ready / pips.length : 0;

  return (
    <div className={`spx is-${state}${boss ? " is-boss" : ""}`} style={panelStyle} data-testid="specials-panel">
      <style>{SPX_CSS}</style>
      <div className="spx-left">
        <div className="spx-head">
          <span className="spx-title">{t("specials.title")}</span>
          <span className="spx-status">{held ? t("specials.holding", { pct: Math.round(avgOvercharge * 100) }) : t("specials.ready", { n: ready, total: pips.length })}</span>
        </div>
        <div className="spx-pips" aria-hidden>
          {pips.map((p) => {
            const fill = Math.min(1, p.mana / MANA_MAX);
            const over = p.overcharged ? Math.max(0, Math.min(1, (p.mana - MANA_MAX) / (MANA_OVERCHARGE_MAX - MANA_MAX))) : 0;
            const theme = TOWER_THEME[p.type];
            return (
              <span key={p.id} className={`spx-pip${fill >= 1 ? " is-full" : ""}`} style={{ ["--pc" as string]: theme.accent, ["--pg" as string]: theme.glow }} title={t(`towers.${p.type}.name`)}>
                <span className="spx-pip-fill" style={{ height: `${fill * 100}%` }} />
                {over > 0 && <span className="spx-pip-over" style={{ height: `${over * 100}%` }} />}
              </span>
            );
          })}
        </div>
      </div>
      <span className="spx-btn-wrap">
        <button
          type="button"
          className="spx-btn"
          onClick={toggle}
          disabled={!fighting && !held}
          aria-pressed={held}
          title={t(held ? "hud.releaseSpecialsHint" : "hud.holdSpecialsHint")}
          data-testid="specials-button"
          style={{ ["--charge" as string]: charge.toFixed(3) }}
        >
          <span className="spx-ring" aria-hidden="true" />
          <span className="spx-core" aria-hidden="true">
            <span className="spx-fill" />
            <span className="spx-shine" />
          </span>
          <span className="spx-face">
            <svg className="spx-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 1.8l2.3 6.4 6.8.3-5.3 4.2 1.9 6.6L12 15.5l-5.7 3.8 1.9-6.6L2.9 8.5l6.8-.3z" />
            </svg>
            <span className="spx-label">{held ? t("hud.releaseSpecials") : t("hud.holdSpecials")}</span>
            <kbd>E</kbd>
          </span>
        </button>
        {burst > 0 && (
          <span key={burst} className="spx-burst" aria-hidden="true">
            <i />
          </span>
        )}
      </span>
    </div>
  );
}

/** Size and box only: the look lives in SPX_CSS (TowerPalette's phone rules resize this same box). */
const panelStyle: CSSProperties = {
  marginLeft: "auto",
  width: 330,
  height: 54,
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  gap: 12,
  padding: "7px 8px 7px 12px",
  borderRadius: 10,
  flexShrink: 0,
};

/**
 * The specials button: an energy core that fills as towers charge, a ring of
 * light running round its edge once a special is ready, gold and burning
 * while held, and a flash of light when they are all let go. Only transform
 * and opacity animate, so it stays light on phones.
 */
const SPX_CSS = `
.spx { position: relative; border: 1px solid rgba(255,214,140,0.22); background: linear-gradient(180deg, rgba(18,14,24,0.72), rgba(8,6,10,0.72)); transition: border-color 200ms ease, opacity 200ms ease; }
.spx.is-idle { opacity: 0.6; }
.spx.is-ready { border-color: rgba(150,140,255,0.55); }
.spx.is-held { border-color: rgba(255,214,90,0.8); box-shadow: 0 0 18px rgba(255,190,60,0.25); }
.spx.is-boss:not(.is-held) { border-color: rgba(255,140,120,0.55); }
.spx-left { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1; }
.spx-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.spx-title { font-size: 11px; font-weight: 800; letter-spacing: 0.08em; color: #efe3ff; }
.spx-status { font-size: 10.5px; font-weight: 700; white-space: nowrap; font-variant-numeric: tabular-nums; color: #a99fc4; }
.spx.is-ready .spx-status { color: #c9c2ff; }
.spx.is-held .spx-status { color: #ffd96b; }
.spx-pips { display: flex; gap: 3px; height: 16px; }
.spx-pip { position: relative; flex: 1; max-width: 12px; border-radius: 3px; overflow: hidden; background: rgba(0,0,0,0.6); border: 1px solid rgba(190,180,255,0.18); }
.spx-pip-fill { position: absolute; left: 0; right: 0; bottom: 0; background: linear-gradient(0deg, #4b43c9, #8d84ff); transition: height 140ms linear; }
.spx-pip.is-full { border-color: var(--pc); box-shadow: 0 0 7px var(--pg); }
.spx-pip.is-full .spx-pip-fill { background: linear-gradient(0deg, color-mix(in srgb, var(--pc) 70%, #000), var(--pc)); }
.spx-pip-over { position: absolute; left: 0; right: 0; bottom: 0; background: linear-gradient(0deg, #e2a52c, #fff0a8); }

.spx-btn-wrap { position: relative; flex-shrink: 0; }
.spx-btn { position: relative; isolation: isolate; display: block; width: 140px; height: 40px; padding: 0; border: 0; border-radius: 11px; overflow: hidden; cursor: pointer; background: #2a2540; color: #efe8ff; }
.spx-btn:disabled { cursor: default; }
.spx-btn:focus-visible { outline: 2px solid #ffd27a; outline-offset: 2px; }
/* the running ring of light: a spinning conic gradient behind a 2px-inset core */
.spx-ring { position: absolute; z-index: 0; left: 50%; top: 50%; width: 170px; height: 170px; margin: -85px 0 0 -85px; opacity: 0; transition: opacity 250ms ease;
  background: conic-gradient(from 0deg, transparent 0deg, #8d84ff 50deg, #f2eeff 80deg, #8d84ff 110deg, transparent 160deg, transparent 200deg, #8d84ff 230deg, #f2eeff 260deg, #8d84ff 290deg, transparent 340deg); }
.spx.is-ready .spx-ring { opacity: 1; animation: spx-spin 2.4s linear infinite; }
.spx.is-held .spx-ring { opacity: 1; animation: spx-spin 1.1s linear infinite;
  background: conic-gradient(from 0deg, transparent 0deg, #ffb52e 40deg, #fff6c8 80deg, #ffb52e 120deg, transparent 180deg, #ffb52e 220deg, #fff6c8 260deg, #ffb52e 300deg, transparent 360deg); }
.spx-core { position: absolute; z-index: 1; inset: 2px; border-radius: 9px; overflow: hidden; background: linear-gradient(180deg, #2c2547, #17132a); }
.spx-fill { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: left center; transform: scaleX(var(--charge)); transition: transform 300ms ease;
  background: linear-gradient(90deg, rgba(90,80,230,0.55), rgba(150,140,255,0.75)); }
.spx.is-held .spx-core { background: linear-gradient(180deg, #ffe58a, #e09a24); }
.spx.is-held .spx-fill { opacity: 0; }
.spx-shine { position: absolute; top: -10px; bottom: -10px; left: -40%; width: 30%; opacity: 0; transform: skewX(-20deg); background: linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent); }
.spx.is-ready .spx-shine { animation: spx-sweep 2.6s ease-in-out infinite; }
.spx.is-held .spx-shine { animation: spx-sweep 1.2s ease-in-out infinite; }
.spx-face { position: relative; z-index: 2; height: 100%; display: flex; align-items: center; justify-content: center; gap: 7px; padding: 0 8px; }
.spx-icon { width: 17px; height: 17px; flex: none; fill: #b7aeff; filter: drop-shadow(0 0 4px rgba(150,140,255,0.8)); }
.spx.is-charging .spx-icon, .spx.is-idle .spx-icon { fill: #6f6896; filter: none; }
.spx.is-ready .spx-icon { animation: spx-throb 1.3s ease-in-out infinite; }
.spx.is-held .spx-icon { fill: #3a1d00; filter: drop-shadow(0 0 3px rgba(255,255,220,0.9)); animation: spx-spin 2.2s linear infinite; }
.spx-label { font-size: 11.5px; font-weight: 900; letter-spacing: 0.06em; white-space: nowrap; text-shadow: 0 1px 2px rgba(0,0,0,0.6); }
.spx.is-held .spx-label { color: #2b1500; text-shadow: 0 1px 0 rgba(255,250,220,0.6); }
.spx-btn kbd { font: 700 9.5px/1 inherit; padding: 2px 5px; border-radius: 3px; border: 1px solid rgba(255,255,255,0.28); opacity: 0.8; }
.spx.is-held .spx-btn kbd { border-color: rgba(43,21,0,0.45); color: #2b1500; }
.spx-btn:not(:disabled):hover .spx-core { filter: brightness(1.15); }
.spx-btn:not(:disabled):active { transform: scale(0.97); }
/* letting go: a ring of gold light flies out of the button */
.spx-burst { position: absolute; z-index: 3; inset: 0; pointer-events: none; }
.spx-burst::before { content: ""; position: absolute; inset: 0; border-radius: 11px; background: radial-gradient(closest-side, #fffbe0, #ffcf4a 55%, rgba(255,160,30,0) 100%); mix-blend-mode: screen; animation: spx-flash 520ms ease-out forwards; }
.spx-burst::after { content: ""; position: absolute; inset: -4px; border-radius: 14px; border: 2px solid #ffe08a; box-shadow: 0 0 26px #ffb52e, inset 0 0 18px rgba(255,220,120,0.8); animation: spx-burst 700ms cubic-bezier(.2,.7,.3,1) forwards; }
.spx-burst > i { position: absolute; inset: -4px; border-radius: 14px; border: 1px solid rgba(255,240,190,0.9); animation: spx-burst2 900ms cubic-bezier(.2,.7,.3,1) 90ms forwards; opacity: 0; }
@keyframes spx-spin { to { transform: rotate(360deg); } }
@keyframes spx-sweep { 0% { opacity: 0; left: -40%; } 15% { opacity: 1; } 55% { opacity: 1; left: 120%; } 100% { opacity: 0; left: 120%; } }
@keyframes spx-throb { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.22); } }
@keyframes spx-burst { 0% { transform: scale(0.92); opacity: 1; } 100% { transform: scale(1.7, 2.6); opacity: 0; } }
@keyframes spx-burst2 { 0% { transform: scale(0.95); opacity: 0.9; } 100% { transform: scale(2.3, 3.6); opacity: 0; } }
@keyframes spx-flash { 0% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1.35); } }
@media (max-height: 520px), (max-width: 720px) { .spx-btn { width: 128px; height: 36px; } .spx-btn kbd { display: none; } }
@media (pointer: coarse) { .spx-btn kbd { display: none; } }
@media (prefers-reduced-motion: reduce) { .spx-ring, .spx-shine, .spx-icon { animation: none !important; } .spx-burst { display: none; } }
`;
