import { useEffect } from "react";
import { useLanguage } from "@/i18n/LanguageContext";
import { applyUpdate, snoozeUpdate, startUpdateWatch, useUpdateState } from "@/app/updateWatch";

/**
 * JOGO ATUALIZADO — a gold card at the top of every screen (battles too):
 * a new version is out, tap to load it. Hard to miss on purpose: a player
 * on an old version would hit a broken screen sooner or later.
 */
export function UpdateNotice({ inBattle }: { inBattle: boolean }) {
  const { t } = useLanguage();
  const { available, snoozedUntil } = useUpdateState();
  useEffect(() => startUpdateWatch(), []);
  if (!available || Date.now() < snoozedUntil) return null;
  return (
    <div className="upd" role="alertdialog" aria-labelledby="upd-title" aria-describedby="upd-body" data-testid="update-notice">
      <style>{UPD_CSS}</style>
      <span className="upd-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" />
        </svg>
      </span>
      <div className="upd-text">
        <strong id="upd-title">{t("update.title")}</strong>
        <span id="upd-body">{inBattle ? t("update.bodyBattle") : t("update.body")}</span>
      </div>
      <div className="upd-actions">
        <button type="button" className="upd-go" onClick={applyUpdate} data-testid="update-now">
          {t("update.now")}
        </button>
        <button type="button" className="upd-later" onClick={() => snoozeUpdate()}>
          {t("update.later")}
        </button>
      </div>
    </div>
  );
}

const UPD_CSS = `
.upd { position: fixed; z-index: 2000; top: calc(10px + env(safe-area-inset-top)); left: 50%; transform: translateX(-50%);
  width: min(620px, calc(100vw - 20px)); box-sizing: border-box; display: flex; align-items: center; gap: 14px; padding: 12px 14px 12px 12px;
  border-radius: 14px; border: 2px solid #f4cf7a; color: #fff3dc;
  background: radial-gradient(120% 160% at 0% 0%, rgba(232,176,75,0.3), transparent 60%), linear-gradient(180deg, #2c1d0c, #170f07);
  box-shadow: 0 16px 40px rgba(0,0,0,0.6), 0 0 0 4px rgba(232,176,75,0.18);
  animation: upd-in 380ms cubic-bezier(.2,.8,.3,1.2), upd-glow 1.8s ease-in-out 380ms infinite; }
.upd-icon { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(180deg, #f7d88c, #d9a441); }
.upd-icon svg { width: 24px; height: 24px; fill: none; stroke: #1a0f04; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; animation: upd-spin 2.4s linear infinite; }
.upd-text { flex: 1; min-width: 0; display: grid; gap: 3px; }
.upd-text strong { font-size: 16px; font-weight: 800; color: #ffe3a3; }
.upd-text span { font-size: 13px; line-height: 1.4; color: #e8d6b8; }
.upd-actions { flex: none; display: flex; flex-direction: column; align-items: stretch; gap: 5px; }
.upd-go { padding: 11px 18px; border-radius: 10px; cursor: pointer; font-weight: 900; font-size: 15px; color: #1a0f04 !important; white-space: nowrap;
  border: 1px solid #fff0c0; background: linear-gradient(180deg, #ffe39a, #e0a63c); box-shadow: 0 0 18px rgba(255,200,90,0.55), inset 0 1px 0 rgba(255,255,255,0.6); }
.upd-go:hover { filter: brightness(1.08); }
.upd-later { padding: 3px 8px; border: 0; background: none; cursor: pointer; font-size: 12px; color: #c9b58f !important; text-decoration: underline; text-underline-offset: 3px; }
.upd-go:focus-visible, .upd-later:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
@keyframes upd-in { from { transform: translate(-50%, -24px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
@keyframes upd-glow { 0%, 100% { box-shadow: 0 16px 40px rgba(0,0,0,0.6), 0 0 0 4px rgba(232,176,75,0.18); } 50% { box-shadow: 0 16px 40px rgba(0,0,0,0.6), 0 0 0 8px rgba(232,176,75,0.32), 0 0 34px rgba(255,200,90,0.45); } }
@keyframes upd-spin { to { transform: rotate(360deg); } }
@media (max-width: 520px) {
  .upd { flex-wrap: wrap; }
  .upd-actions { flex-direction: row; width: 100%; }
  .upd-go { flex: 1; }
}
@media (prefers-reduced-motion: reduce) { .upd, .upd-icon svg { animation: none; } }
`;
