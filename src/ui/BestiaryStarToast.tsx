import { useEffect, useState } from "react";
import type { TranslationKey } from "@/i18n";
import { useLanguage } from "@/i18n/LanguageContext";
import type { BestiaryStarEvent } from "@/engine/GameEngine";
import type { EnemyType } from "@/config/enemyStats";
import { getBossDefinitionById } from "@/config/bossConfig";
import { BossPortrait, CREATURE_PORTRAIT_CSS, CreaturePortrait } from "./CreaturePortrait";
import { BundleLabel } from "./RewardsPanels";

/**
 * INCENTIVOS DO BESTIÁRIO — the moment a creature or boss earns a star in
 * battle: a medal card slides in at the top right with the page's portrait,
 * the star in its own metal (bronze, silver, gold), what it paid, and a tap
 * to open the Bestiary.
 */

const SHOW_MS = 5200;
const METAL = ["#c98a4a", "#d8e0ea", "#ffd25e"] as const;

export function BestiaryStarToast({ star, onOpen }: { star: BestiaryStarEvent | null; onOpen: () => void }) {
  const { t } = useLanguage();
  const [startSeq] = useState(star?.seq ?? 0);
  const [shown, setShown] = useState<BestiaryStarEvent | null>(null);

  useEffect(() => {
    if (!star || star.seq <= startSeq) return;
    setShown(star);
    const timer = window.setTimeout(() => setShown(null), SHOW_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [star?.seq]);

  if (!shown) return null;
  const metal = METAL[Math.min(2, shown.stars - 1)]!;
  const boss = shown.kind === "boss" ? getBossDefinitionById(shown.id) : null;
  const name = boss ? t(`bosses.${boss.i18nKey}.name` as TranslationKey) : t(`enemies.${shown.id}.name` as TranslationKey);
  return (
    <div className="bs-wrap" role="status" data-testid="bestiary-star-toast">
      <style>{BS_CSS + CREATURE_PORTRAIT_CSS}</style>
      <button type="button" key={shown.seq} className="bs-card" style={{ ["--metal" as string]: metal }} onClick={onOpen}>
        <span className="bs-shine" aria-hidden="true" />
        <span className="bs-portrait">{boss ? <BossPortrait bossId={boss.id} size={46} /> : <CreaturePortrait type={shown.id as EnemyType} size={46} />}</span>
        <span className="bs-text">
          <span className="bs-stars" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < shown.stars ? "is-on" : ""} style={i < shown.stars ? { color: METAL[i] } : undefined}>
                ★
              </span>
            ))}
          </span>
          <strong>{t(`bestiaryStar.title${shown.stars}` as TranslationKey)}</strong>
          <span className="bs-name">{name}</span>
          <BundleLabel b={shown.reward} />
        </span>
      </button>
    </div>
  );
}

const BS_CSS = `
.bs-wrap{position:absolute;top:12px;right:12px;z-index:6;pointer-events:none;max-width:calc(100% - 24px)}
.bs-card{position:relative;overflow:hidden;pointer-events:auto;display:flex;align-items:center;gap:10px;padding:9px 14px 9px 9px;border-radius:12px;cursor:pointer;text-align:left;color:#f6ead2;font:inherit;
  background:linear-gradient(160deg,rgba(48,34,20,.97),rgba(20,13,8,.98));border:1px solid color-mix(in srgb,var(--metal) 75%,transparent);
  box-shadow:0 12px 28px rgba(0,0,0,.55),0 0 22px color-mix(in srgb,var(--metal) 35%,transparent),inset 0 1px 0 rgba(255,240,210,.12);
  animation:bs-in .5s cubic-bezier(.2,1.35,.4,1) both}
.bs-card:focus-visible{outline:2px solid #ffd27a;outline-offset:2px}
.bs-shine{position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,color-mix(in srgb,var(--metal) 40%,transparent) 50%,transparent 65%);transform:translateX(-110%);animation:bs-shine 1.1s ease-out .25s both;pointer-events:none}
.bs-portrait{flex:none;display:grid;place-items:center;width:54px;height:54px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--metal) 30%,transparent),transparent 70%);border:2px solid var(--metal);box-shadow:0 0 14px color-mix(in srgb,var(--metal) 55%,transparent)}
.bs-text{display:flex;flex-direction:column;gap:2px;min-width:0}
.bs-text strong{font-family:Georgia,'Times New Roman',serif;font-size:15px;color:var(--metal);text-shadow:0 1px 0 #000}
.bs-name{font-size:12.5px;font-weight:700;opacity:.92}
.bs-stars{font-size:13px;letter-spacing:1px;color:rgba(255,255,255,.18)}
.bs-stars .is-on{text-shadow:0 0 8px currentColor;display:inline-block;animation:bs-pop .5s ease-out .35s both}
.bs-card .rw-bundle{display:inline-flex;flex-wrap:wrap;gap:4px;margin-top:3px}
.bs-card .rw-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 8px 2px 4px;border-radius:999px;background:rgba(255,255,255,.07);font-size:12px;font-weight:700;color:#efe4cf;white-space:nowrap}
@keyframes bs-in{0%{opacity:0;transform:translateX(30px) scale(.94)}100%{opacity:1;transform:none}}
@keyframes bs-shine{to{transform:translateX(110%)}}
@keyframes bs-pop{0%{transform:scale(.2);opacity:0}60%{transform:scale(1.5)}100%{transform:none;opacity:1}}
@media (max-width:560px){.bs-wrap{top:auto;bottom:96px;right:8px}.bs-card{padding:7px 10px 7px 7px}.bs-portrait{width:44px;height:44px}}
@media (prefers-reduced-motion:reduce){.bs-card,.bs-shine,.bs-stars .is-on{animation:none}.bs-shine{display:none}}
`;
