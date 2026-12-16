import { useMemo, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/i18n/LanguageContext";
import type { GameEngine } from "@/engine/GameEngine";
import { seasonClock } from "@/engine/SeasonClock";
import { freeRewardForLevel, PASS_LEVELS } from "@/config/seasonPass";
import { PAGE_CSS } from "./pageChrome";
import { SeasonPassSection, type PassSource } from "./SeasonPassSection";
import { LevelMedallion, RewardArt } from "./PassArt";
import { RewardPartsLabel } from "./RewardPartsLabel";

/**
 * THE PASS IN BATTLE (owner's call, Dec 2026: "coloca o botão de passe na
 * tela do jogo com um efeito bem bonito pra pessoa pegar as recompensas
 * jogando"). The same 30-level track as the Pass page, opened over the
 * battle (which keeps running), reading and claiming through the running
 * game so a claim lands straight in the run. Every claim is celebrated: a
 * burst of golden light with the rewards rising out of it.
 */
export function PassBattlePanel({ engine, onClose }: { engine: GameEngine; onClose: () => void }) {
  const { t } = useLanguage();
  const [, setTick] = useState(0);
  const [won, setWon] = useState<number[] | null>(null);
  const season = seasonClock.getCurrentSeasonWindow().seasonNumber;
  const view = engine.getPassView();
  const source = useMemo<PassSource>(
    () => ({
      view: () => engine.getPassView(),
      claim: (level) => {
        const before = engine.getPassView().claimable;
        engine.claimPass(level);
        const left = new Set(engine.getPassView().claimable);
        setTick((n) => n + 1);
        return before.filter((l) => !left.has(l));
      },
      currentWave: engine.getHudSnapshot().wave,
    }),
    [engine],
  );
  const xpPct = view.level >= PASS_LEVELS ? 100 : (view.xpIntoLevel / view.xpPerLevel) * 100;

  return createPortal(
    <div className="bp-backdrop" role="dialog" aria-modal="false" aria-label={t("pass.inGameTitle", { n: season })} data-testid="pass-battle-panel" onClick={onClose}>
      <style>{PAGE_CSS + BP_CSS}</style>
      <div className="pg-root bp-card hn-pop" onClick={(e) => e.stopPropagation()}>
        <header className="bp-head">
          <div className="bp-medal">
            <LevelMedallion level={view.level} max={PASS_LEVELS} />
            <b>{view.level}</b>
          </div>
          <div className="bp-head-text">
            <h2>{t("pass.inGameTitle", { n: season })}</h2>
            <p>{t("pass.inGameLead")}</p>
            <div className="bp-xp">
              <div className="bp-xp-bar">
                <div className="bp-xp-fill" style={{ width: `${xpPct}%` }} />
              </div>
              <span>{view.level >= PASS_LEVELS ? t("pass.complete") : t("pass.xp", { xp: view.xpIntoLevel, need: view.xpPerLevel })}</span>
            </div>
          </div>
          <button className="bp-close" onClick={onClose} aria-label={t("pass.close")} data-testid="pass-battle-close">
            ×
          </button>
        </header>
        <div className="bp-body">
          <SeasonPassSection showTitle={false} source={source} onClaimed={(levels) => setWon(levels)} />
        </div>
        {won && <PassCelebration levels={won} currentWave={source.currentWave} onDone={() => setWon(null)} />}
      </div>
    </div>,
    document.body,
  );
}

/** The moment of a claim: golden rays turning behind a burst of light, each reward rising out of it in turn. */
function PassCelebration({ levels, currentWave, onDone }: { levels: number[]; currentWave: number; onDone: () => void }) {
  const { t } = useLanguage();
  const shown = levels.slice(0, 6);
  return (
    <div className="bp-cele" onClick={onDone} data-testid="pass-celebration" role="status">
      <div className="bp-rays" aria-hidden="true" />
      <div className="bp-flash" aria-hidden="true" />
      <div className="bp-confetti" aria-hidden="true">
        {Array.from({ length: 22 }, (_, i) => (
          <i key={i} style={{ ["--a" as string]: `${(i / 22) * 360}deg`, ["--d" as string]: `${120 + (i % 5) * 34}px`, ["--k" as string]: i } as CSSProperties} />
        ))}
      </div>
      <div className="bp-cele-inner">
        <h3>{t("pass.celebrateTitle")}</h3>
        <div className="bp-prizes">
          {shown.map((level, i) => {
            const reward = freeRewardForLevel(level);
            return (
              <div key={level} className="bp-prize" style={{ ["--k" as string]: i } as CSSProperties}>
                <span className="bp-prize-art">
                  <RewardArt reward={reward} size={54} />
                </span>
                <small>
                  <RewardPartsLabel parts={reward} currentWave={currentWave} />
                </small>
              </div>
            );
          })}
        </div>
        <p className="bp-cele-sub">{t("pass.celebrateLevels", { n: levels.length })}</p>
        <p className="bp-cele-tap">{t("pass.celebrateTap")}</p>
      </div>
    </div>
  );
}

const BP_CSS = `
.bp-backdrop { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; padding: 16px;
  background: radial-gradient(60% 60% at 50% 40%, rgba(40,26,10,0.55), rgba(6,4,2,0.78)); backdrop-filter: blur(2px); }
.bp-card.pg-root { position: relative; width: min(1120px, 100%); height: auto; max-height: calc(100dvh - 32px); display: flex; flex-direction: column; overflow: hidden;
  border-radius: 20px; border: 1px solid transparent;
  background: linear-gradient(180deg, #2a1c10, #120c07) padding-box,
              conic-gradient(from var(--bp-a, 0deg), #8a540a, #ffe9a8, #c98a1e, #fff6d6, #8a540a) border-box;
  box-shadow: 0 30px 80px rgba(0,0,0,0.7), 0 0 50px rgba(255,190,70,0.18); animation: bp-edge 8s linear infinite; }
@property --bp-a { syntax: "<angle>"; initial-value: 0deg; inherits: false; }
@keyframes bp-edge { to { --bp-a: 360deg; } }
.bp-head { position: relative; display: flex; align-items: center; gap: 16px; padding: 16px 56px 12px 18px;
  background: radial-gradient(80% 140% at 0% 0%, rgba(255,200,90,0.18), transparent 60%); border-bottom: 1px solid var(--line); }
.bp-medal { position: relative; flex: none; width: 74px; height: 74px; }
.bp-medal .pa-medal { width: 100%; height: 100%; animation: bp-turn 40s linear infinite; }
@keyframes bp-turn { to { transform: rotate(360deg); } }
.bp-medal b { position: absolute; inset: 0; display: grid; place-items: center; font-family: var(--display); font-size: 28px; color: #fff3d6; text-shadow: 0 2px 8px rgba(255,208,106,0.6); }
.bp-head-text { flex: 1; min-width: 0; }
.bp-head h2 { margin: 0; font-family: var(--display); font-weight: 700; font-size: clamp(22px, 2.6vw, 30px); line-height: 1.1;
  background: linear-gradient(180deg, #fff3d0, #f2c45a 60%, #c98a1e); -webkit-background-clip: text; background-clip: text; color: transparent; }
.bp-head p { margin: 4px 0 8px; font-size: 13px; color: var(--ash); max-width: 70ch; }
.bp-xp { display: flex; align-items: center; gap: 10px; font-size: 12.5px; color: var(--bone); font-variant-numeric: tabular-nums; }
.bp-xp-bar { flex: 1; max-width: 360px; height: 10px; border-radius: 999px; background: rgba(0,0,0,0.5); box-shadow: inset 0 1px 2px rgba(0,0,0,0.6), 0 0 0 1px rgba(232,176,75,0.3); overflow: hidden; }
.bp-xp-fill { height: 100%; border-radius: inherit; background: linear-gradient(90deg, #b07a20, #ffd06a 70%, #fff3c4); box-shadow: 0 0 12px rgba(255,208,106,0.7); }
.bp-close { position: absolute; top: 12px; right: 12px; width: 36px; height: 36px; border-radius: 50%; cursor: pointer; font-size: 22px; line-height: 1;
  color: var(--bone); background: rgba(0,0,0,0.45); border: 1px solid var(--line); transition: background 160ms ease, transform 160ms ease; }
.bp-close:hover { background: rgba(232,176,75,0.25); transform: rotate(90deg); }
.bp-body { flex: 1; min-height: 0; overflow-y: auto; padding: 12px 18px 18px; }
.bp-body .sp { margin: 0; }

/* the claim: rays, a flash, golden confetti, rewards rising */
.bp-cele { position: absolute; inset: 0; z-index: 5; display: grid; place-items: center; cursor: pointer; overflow: hidden;
  background: radial-gradient(50% 50% at 50% 48%, rgba(70,44,10,0.9), rgba(10,6,2,0.97)); backdrop-filter: blur(8px); animation: bp-in 260ms ease-out both; }
.bp-rays { position: absolute; left: 50%; top: 48%; width: 160vmax; height: 160vmax; margin: -80vmax 0 0 -80vmax; pointer-events: none;
  background: repeating-conic-gradient(from 0deg, rgba(255,214,120,0.22) 0deg 6deg, transparent 6deg 18deg);
  -webkit-mask: radial-gradient(circle, #000 0, rgba(0,0,0,0.6) 18%, transparent 46%); mask: radial-gradient(circle, #000 0, rgba(0,0,0,0.6) 18%, transparent 46%);
  animation: bp-rays 14s linear infinite; }
.bp-flash { position: absolute; left: 50%; top: 48%; width: 520px; height: 520px; margin: -260px 0 0 -260px; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle, rgba(255,250,220,0.95), rgba(255,200,90,0.45) 30%, transparent 62%); animation: bp-flash 900ms ease-out both; }
.bp-confetti { position: absolute; left: 50%; top: 46%; width: 0; height: 0; pointer-events: none; }
.bp-confetti i { position: absolute; width: 7px; height: 12px; border-radius: 2px; left: -3px; top: -6px;
  background: linear-gradient(180deg, #fff6d0, #f2c45a 50%, #c98a1e); box-shadow: 0 0 6px rgba(255,210,110,0.8);
  animation: bp-confetti 1.4s cubic-bezier(.15,.7,.3,1) both; animation-delay: calc(var(--k) * 12ms); }
.bp-confetti i:nth-child(3n) { background: linear-gradient(180deg, #fff, #ffe9a8); width: 5px; height: 5px; border-radius: 50%; }
.bp-cele-inner { position: relative; text-align: center; padding: 20px; }
.bp-cele h3 { margin: 0 0 18px; font-family: var(--display); font-weight: 700; font-size: clamp(30px, 4.6vw, 48px); line-height: 1;
  background: linear-gradient(180deg, #fffbe8, #ffd25a 55%, #d0901e); -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 3px 10px rgba(255,180,60,0.55)); animation: bp-title 650ms cubic-bezier(.34,1.56,.64,1) 120ms both; }
.bp-prizes { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; max-width: 760px; margin: 0 auto; }
.bp-prize { display: grid; justify-items: center; gap: 6px; width: 112px; animation: bp-prize 700ms cubic-bezier(.34,1.56,.64,1) both; animation-delay: calc(260ms + var(--k) * 110ms); }
.bp-prize-art { display: grid; place-items: center; width: 84px; height: 84px; border-radius: 50%;
  background: radial-gradient(circle at 50% 40%, rgba(255,236,180,0.4), rgba(120,70,10,0.35) 60%, transparent 72%);
  box-shadow: 0 0 0 1px rgba(255,214,120,0.45), 0 0 26px rgba(255,190,70,0.45); animation: hn-float 2.6s ease-in-out infinite; }
.bp-prize small { font-size: 12.5px; font-weight: 800; color: #fff0c8; text-shadow: 0 1px 2px rgba(0,0,0,0.8); line-height: 1.3; }
.bp-cele-sub { margin: 16px 0 0; font-size: 13px; color: #e8d6a8; }
.bp-cele-tap { margin: 6px 0 0; font-size: 12px; color: var(--ash); animation: bp-tap 1.6s ease-in-out infinite; }
@keyframes bp-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes bp-rays { to { transform: rotate(360deg); } }
@keyframes bp-flash { 0% { transform: scale(0.2); opacity: 1; } 100% { transform: scale(1.3); opacity: 0.25; } }
@keyframes bp-confetti { 0% { transform: rotate(var(--a)) translateY(0) scale(0.4); opacity: 1; }
  100% { transform: rotate(var(--a)) translateY(calc(var(--d) * -1)) rotate(260deg) scale(1); opacity: 0; } }
@keyframes bp-title { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
@keyframes bp-prize { from { transform: translateY(26px) scale(0.5); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }
@keyframes bp-tap { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
@media (max-width: 640px) {
  .bp-backdrop { padding: 6px; }
  .bp-head { gap: 10px; padding: 12px 48px 10px 12px; }
  .bp-medal { width: 56px; height: 56px; }
  .bp-medal b { font-size: 22px; }
  .bp-head p { display: none; }
  .bp-body { padding: 8px 10px 12px; }
  .bp-prize { width: 92px; }
  .bp-prize-art { width: 70px; height: 70px; }
}
@media (prefers-reduced-motion: reduce) {
  .bp-card.pg-root, .bp-medal .pa-medal, .bp-rays, .bp-flash, .bp-confetti i, .bp-cele h3, .bp-prize, .bp-prize-art, .bp-cele-tap { animation: none !important; }
}
`;
