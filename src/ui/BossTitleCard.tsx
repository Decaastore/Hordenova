import { useEffect, useRef, useState } from "react";
import type { HudSnapshot } from "@/engine/GameEngine";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/translate";

/**
 * ENTRADA DO CHEFE — when a region boss steps onto the map the screen gets
 * cinema bars and its name lands big in the middle for a couple of seconds,
 * then everything gets out of the way. Purely visual: never takes a click,
 * and with reduced motion it simply fades.
 */
const SHOW_MS = 2800;

export function BossTitleCard({ hud }: { hud: HudSnapshot }) {
  const { t } = useLanguage();
  const [shownFor, setShownFor] = useState<string | null>(null);
  const lastPhase = useRef(hud.phase);

  useEffect(() => {
    const entering = hud.phase === "BOSS_INTRO" && lastPhase.current !== "BOSS_INTRO";
    lastPhase.current = hud.phase;
    if (!entering || !hud.bossNameKey) return;
    setShownFor(hud.bossNameKey);
    const id = window.setTimeout(() => setShownFor(null), SHOW_MS);
    return () => window.clearTimeout(id);
  }, [hud.phase, hud.bossNameKey]);

  if (!shownFor) return null;
  const name = t(`bosses.${shownFor}.name` as TranslationKey);
  return (
    <div className="btc" aria-live="polite" data-testid="boss-title-card">
      <style>{CSS}</style>
      <div className="btc-bar btc-top" />
      <div className="btc-bar btc-bottom" />
      <div className="btc-center">
        <div className="btc-rule" />
        <div className="btc-name">{name}</div>
        <div className="btc-sub">{t("boss.getReady")}</div>
        <div className="btc-rule" />
      </div>
    </div>
  );
}

const CSS = `
.btc{position:absolute;inset:0;pointer-events:none;z-index:40;overflow:hidden}
.btc-bar{position:absolute;left:0;right:0;height:11%;background:#000;animation:btcBar ${SHOW_MS}ms cubic-bezier(.2,.8,.2,1) forwards}
.btc-top{top:0;transform-origin:top}
.btc-bottom{bottom:0;transform-origin:bottom}
@keyframes btcBar{0%{transform:scaleY(0)}12%{transform:scaleY(1)}82%{transform:scaleY(1)}100%{transform:scaleY(0)}}
.btc-center{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;animation:btcIn ${SHOW_MS}ms ease forwards}
@keyframes btcIn{0%{opacity:0;transform:translateY(-50%) scale(1.18);filter:blur(6px)}14%{opacity:1;transform:translateY(-50%) scale(1);filter:blur(0)}80%{opacity:1}100%{opacity:0;transform:translateY(-50%) scale(.98)}}
.btc-name{font-family:inherit;font-weight:900;font-size:clamp(26px,5.4vw,58px);letter-spacing:.06em;color:#fff2d6;text-align:center;padding:0 16px;
  text-shadow:0 0 18px rgba(255,120,40,.75),0 0 2px #000,0 3px 0 #3a1406,0 6px 16px rgba(0,0,0,.8)}
.btc-sub{font-size:clamp(11px,1.5vw,15px);font-weight:700;color:#ffcf8a;letter-spacing:.2em;text-shadow:0 1px 4px #000}
.btc-rule{width:min(420px,60vw);height:2px;background:linear-gradient(90deg,transparent,#ffb45a,transparent);animation:btcRule ${SHOW_MS}ms ease forwards}
@keyframes btcRule{0%{transform:scaleX(0)}18%{transform:scaleX(1)}100%{transform:scaleX(1)}}
@media (prefers-reduced-motion: reduce){.btc-bar,.btc-center,.btc-rule{animation-name:btcFade}}
@keyframes btcFade{0%{opacity:0}10%{opacity:1}85%{opacity:1}100%{opacity:0}}
`;
