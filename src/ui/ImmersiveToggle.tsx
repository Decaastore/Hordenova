import { useEffect, useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";
import { enterImmersive, exitImmersive, fullscreenSupported, markHomeScreenTipSeen, shouldShowHomeScreenTip, useImmersive } from "./immersiveMode";

const SIDEWAYS = "(orientation: landscape) and (max-height: 520px)";

/**
 * TELA CHEIA DO JOGO — the gold button on the map that turns full screen on
 * and off. On an iPhone (no full screen for pages) it shows, once, how to get
 * rid of Safari's bars: add the game to the home screen.
 */
export function ImmersiveToggle() {
  const { t } = useLanguage();
  const canFull = fullscreenSupported();
  const pref = useImmersive();
  const [tip, setTip] = useState(false);
  // phone held sideways: the button is the big-layout choice; anywhere else (computer, phone upright) it is plain browser full screen
  const [sideways, setSideways] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.(SIDEWAYS).matches);
  const [browserFull, setBrowserFull] = useState(() => typeof document !== "undefined" && !!document.fullscreenElement);
  useEffect(() => {
    const mq = window.matchMedia?.(SIDEWAYS);
    const onMq = () => setSideways(!!mq?.matches);
    const onFs = () => setBrowserFull(!!document.fullscreenElement);
    mq?.addEventListener("change", onMq);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      mq?.removeEventListener("change", onMq);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, []);
  const immersive = sideways ? pref : browserFull;
  // iPhone: the first time the game is played sideways in the big layout, say once how to lose Safari's bars too
  useEffect(() => {
    if (sideways && pref && shouldShowHomeScreenTip()) {
      markHomeScreenTipSeen();
      setTip(true);
    }
  }, [sideways, pref]);

  useEffect(() => {
    if (!tip) return;
    const id = window.setTimeout(() => setTip(false), 9000);
    return () => window.clearTimeout(id);
  }, [tip]);

  const toggle = () => {
    if (!sideways) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (fullscreenSupported()) document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
      return;
    }
    if (immersive) {
      exitImmersive();
      setTip(false);
    } else {
      enterImmersive();
      if (shouldShowHomeScreenTip()) {
        markHomeScreenTipSeen();
        setTip(true);
      }
    }
  };

  const label = immersive ? t("immersive.exit") : t("immersive.enter");
  // upright or on a computer without browser full screen there is nothing this button could do
  if (!sideways && !canFull) return null;
  return (
    <>
      <button
        type="button"
        className={`imm-btn${immersive ? " is-on" : ""}`}
        onClick={toggle}
        aria-pressed={immersive}
        aria-label={label}
        title={label}
        data-testid="immersive-toggle"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {immersive ? <path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" /> : <path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" />}
        </svg>
        <span className="imm-label">{label}</span>
      </button>
      {tip && (
        <div className="imm-tip" role="status" data-testid="immersive-tip" onClick={() => setTip(false)}>
          {t("immersive.iphoneTip")}
        </div>
      )}
      <style>{IMM_CSS}</style>
    </>
  );
}

const IMM_CSS = `
.imm-btn { display: flex; align-items: center; gap: 6px; height: 34px; padding: 0 9px; border-radius: 8px; cursor: pointer; white-space: nowrap;
  border: 1px solid #f4cf7a; background: linear-gradient(180deg, rgba(247,216,140,0.95), rgba(217,164,65,0.95)); color: #1a0f04;
  font-weight: 800; font-size: 12px; box-shadow: 0 4px 14px rgba(0,0,0,0.45), 0 0 12px rgba(232,176,75,0.3); }
.imm-btn svg { width: 17px; height: 17px; flex: none; fill: none; stroke: #1a0f04; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.imm-btn.is-on { background: rgba(28,20,14,0.86); color: #f2dfb4; border-color: rgba(201,160,92,0.55); box-shadow: 0 4px 14px rgba(0,0,0,0.45); }
.imm-btn.is-on svg { stroke: #f2dfb4; }
.imm-btn:focus-visible { outline: 2px solid #ffd27a; outline-offset: 2px; }
/* on a computer and a phone held upright the button stays a small icon */
.imm-label { display: none; }
@media (orientation: landscape) and (max-height: 520px) { .imm-label { display: inline; } }
.imm-tip { position: absolute; left: 56px; bottom: 76px; z-index: 7; max-width: min(330px, 60vw); padding: 10px 12px; border-radius: 10px; cursor: pointer;
  font-size: 12.5px; line-height: 1.45; color: #fff1dc; background: rgba(20,14,8,0.96); border: 1px solid rgba(232,176,75,0.6); box-shadow: 0 10px 30px rgba(0,0,0,0.55); }
`;
