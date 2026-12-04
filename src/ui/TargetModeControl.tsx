import { useEffect, useRef, useState } from "react";
import type { GameEngine } from "@/engine/GameEngine";
import { nextTargetMode, TARGET_MODES, type TargetMode } from "@/config/targetMode";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/translate";

/**
 * ALVO DAS TORRES — a button in the map's lower-right corner that says who
 * every tower is aiming at. Clicking opens the four choices with a line on
 * each; "T" on the keyboard (X on a controller) jumps to the next one.
 */
export function TargetModeControl({ engine, mode }: { engine: GameEngine; mode: TargetMode }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const name = (m: TargetMode) => t(`targetMode.${m}.name` as TranslationKey);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (event.key === "t" || event.key === "T") engine.setTargetMode(nextTargetMode(engine.getTargetMode()));
      else if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [engine]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [open]);

  return (
    <div ref={rootRef} className="tm" data-testid="target-mode">
      <style>{TM_CSS}</style>
      {open && (
        <div className="tm-pop" role="dialog" aria-label={t("targetMode.title")}>
          <p className="tm-pop-title">{t("targetMode.title")}</p>
          <p className="tm-pop-hint">{t("targetMode.hint")}</p>
          <ul role="radiogroup" aria-label={t("targetMode.title")}>
            {TARGET_MODES.map((m) => (
              <li key={m}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={m === mode}
                  className={`tm-opt${m === mode ? " is-on" : ""}`}
                  data-testid={`target-mode-${m}`}
                  onClick={() => {
                    engine.setTargetMode(m);
                    setOpen(false);
                  }}
                >
                  <ModeIcon mode={m} />
                  <span className="tm-opt-text">
                    <strong>{name(m)}</strong>
                    <span>{t(`targetMode.${m}.desc` as TranslationKey)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="tm-pop-keys">{t("targetMode.keys")}</p>
        </div>
      )}
      <button
        type="button"
        className={`tm-btn${open ? " is-open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`${t("targetMode.title")}: ${name(mode)}`}
        title={`${t("targetMode.title")} (T)`}
        data-testid="target-mode-button"
      >
        <span className="tm-reticle" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="7.5" />
            <path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5" />
            <circle cx="12" cy="12" r="1.8" className="tm-dot" />
          </svg>
        </span>
        <span className="tm-btn-text">
          <small>{t("targetMode.label")}</small>
          <strong key={mode} className="tm-flip">
            {name(mode)}
          </strong>
        </span>
        <kbd aria-hidden="true">T</kbd>
      </button>
    </div>
  );
}

function ModeIcon({ mode }: { mode: TargetMode }) {
  return (
    <span className={`tm-icon is-${mode}`} aria-hidden="true">
      <svg viewBox="0 0 24 24">
        {mode === "BOSS_FIRST" && <path d="M3 17h18l-1.5-9-4.5 4-3-7-3 7-4.5-4zM4 19.5h16" />}
        {mode === "MINIBOSS_FIRST" && <path d="M6 17h12l-1-6-3 2.5-2-4.5-2 4.5-3-2.5zM7 19.5h10" />}
        {mode === "PROTECT_CASTLE" && <path d="M4 20V9h3v3h2V9h2v3h2V9h2v3h2V9h3v11zM10 20v-4h4v4" />}
        {mode === "TOUGHEST" && <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />}
      </svg>
    </span>
  );
}

const TM_CSS = `
.tm { position: absolute; right: 14px; bottom: 14px; z-index: 6; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; pointer-events: auto; }
.tm-btn { display: flex; align-items: center; gap: 9px; height: 44px; padding: 0 10px 0 6px; cursor: pointer; border-radius: 12px; color: #f6e7c6;
  border: 1px solid rgba(255,120,110,0.55); background: linear-gradient(180deg, rgba(48,22,18,0.94), rgba(26,14,11,0.94));
  box-shadow: 0 6px 18px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,210,190,0.12); transition: border-color 150ms ease, transform 150ms ease; }
.tm-btn:hover, .tm-btn.is-open { border-color: #ff8a7a; transform: translateY(-1px); }
.tm-btn:focus-visible { outline: 2px solid #ffd27a; outline-offset: 2px; }
.tm-reticle { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 9px; background: radial-gradient(circle, rgba(255,90,80,0.35), rgba(0,0,0,0.35) 70%); }
.tm-reticle svg { width: 22px; height: 22px; fill: none; stroke: #ff9b8c; stroke-width: 1.8; stroke-linecap: round; animation: tm-spin 9s linear infinite; }
.tm-reticle .tm-dot { fill: #ffd0c8; stroke: none; }
.tm-btn-text { display: grid; text-align: left; line-height: 1.1; }
.tm-btn-text small { font-size: 10px; font-weight: 700; letter-spacing: 0.06em; color: #e9a89c; }
.tm-btn-text strong { font-size: 13.5px; font-weight: 800; color: #fff1dc; white-space: nowrap; }
.tm-flip { animation: tm-pop 260ms ease-out; }
.tm-btn kbd { font: 700 10px/1 inherit; padding: 3px 5px; border-radius: 4px; border: 1px solid rgba(255,220,200,0.3); color: #f0c8bc; opacity: 0.85; }
.tm-pop { width: min(310px, calc(100vw - 28px)); padding: 14px 12px 10px; border-radius: 14px; border: 1px solid rgba(255,138,122,0.5);
  background: linear-gradient(180deg, rgba(40,20,16,0.97), rgba(22,13,10,0.97)); box-shadow: 0 18px 44px rgba(0,0,0,0.6); animation: tm-rise 160ms ease-out; }
.tm-pop-title { margin: 0 4px; font-size: 14px; font-weight: 800; color: #fff1dc; }
.tm-pop-hint { margin: 4px 4px 10px; font-size: 12px; line-height: 1.45; color: #cdb8a6; }
.tm-pop ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.tm-opt { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 10px; cursor: pointer; text-align: left; border-radius: 10px;
  border: 1px solid rgba(255,230,210,0.1); background: rgba(0,0,0,0.25); color: #e6d4c2; transition: border-color 140ms ease, background 140ms ease; }
.tm-opt:hover { border-color: rgba(255,138,122,0.5); background: rgba(255,90,80,0.08); }
.tm-opt.is-on { border-color: #ff8a7a; background: linear-gradient(90deg, rgba(255,90,80,0.22), rgba(255,90,80,0.05)); box-shadow: 0 0 16px rgba(255,90,80,0.18); }
.tm-opt-text { display: grid; gap: 2px; }
.tm-opt-text strong { font-size: 13.5px; color: #fff1dc; }
.tm-opt-text span { font-size: 11.5px; line-height: 1.4; color: #bfa996; }
.tm-icon { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 9px; background: rgba(0,0,0,0.35); border: 1px solid rgba(255,220,200,0.14); }
.tm-icon svg { width: 20px; height: 20px; fill: none; stroke: #ffb4a6; stroke-width: 1.7; stroke-linejoin: round; stroke-linecap: round; }
.tm-icon.is-BOSS_FIRST svg { stroke: #ff7a6a; }
.tm-icon.is-MINIBOSS_FIRST svg { stroke: #ffb36b; }
.tm-icon.is-PROTECT_CASTLE svg { stroke: #9fd0ff; }
.tm-icon.is-TOUGHEST svg { stroke: #ff6f9a; }
.tm-opt.is-on .tm-icon { border-color: rgba(255,138,122,0.6); }
.tm-pop-keys { margin: 10px 4px 0; font-size: 11px; color: #9c8676; }
@keyframes tm-spin { to { transform: rotate(360deg); } }
@keyframes tm-pop { 0% { transform: translateY(6px); opacity: 0; } 100% { transform: none; opacity: 1; } }
@keyframes tm-rise { 0% { transform: translateY(6px); opacity: 0; } 100% { transform: none; opacity: 1; } }
@media (max-width: 640px) {
  .tm { right: 10px; bottom: 10px; }
  .tm-btn { height: 40px; }
  .tm-btn kbd { display: none; }
}
@media (pointer: coarse) { .tm-btn kbd { display: none; } }
@media (prefers-reduced-motion: reduce) { .tm-reticle svg, .tm-flip, .tm-pop { animation: none; } }
`;
