import { PageAmbience } from "@/ui/AmbientEmbers";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/translate";
import { TopNav, type NavView } from "@/ui/TopNav";
import { PAGE_CSS, heroArt } from "@/ui/pageChrome";
import { PURCHASE_MIN_AGE } from "@/config/ageGate";
import { RARITIES, RARITY_DEFINITIONS } from "@/config/rarity";
import {
  AUCTION_SALE_TAX_PERCENT,
  FREE_TRADER_MIN_PHASE,
  FREE_TRADER_TAX_PERCENT,
  FREE_TRADER_WEEKLY_SALES,
  MARKETPLACE_SERVER_ONLINE,
  getAuctionMinBid,
} from "@/config/marketplace";

interface TermsScreenProps {
  onNavigate: (view: NavView) => void;
  onPlay: () => void;
}

/** The day these terms last changed — bump it with every change to the terms copy (and add a Novidades entry). */
export const TERMS_UPDATED_ISO = "2026-12-09";

const SECTIONS = ["ACCEPT", "ACCOUNT", "GEMS", "TRADE", "RMT", "CONDUCT", "CHANGES", "CONTACT"] as const;

/**
 * TERMOS DE USO (owner's call, Dec 2026): the game's rules in plain words,
 * including the stance on selling items for money outside the game (RMT):
 * not brokered or guaranteed by the game, delivered only through the
 * in-game Trade under the normal minimum price. Every number (age, taxes,
 * weekly cap, minimum phase, price floors) is read from the game's own
 * config, so the page can't drift from what the game actually enforces.
 */
export function TermsScreen({ onNavigate, onPlay }: TermsScreenProps) {
  const { t, language } = useLanguage();
  const fmt = (v: number) => v.toLocaleString(language === "ptBR" ? "pt-BR" : "en-US");
  const values = {
    age: PURCHASE_MIN_AGE,
    taxVip: AUCTION_SALE_TAX_PERCENT,
    taxFree: FREE_TRADER_TAX_PERCENT,
    weekly: FREE_TRADER_WEEKLY_SALES,
    phase: FREE_TRADER_MIN_PHASE,
  };
  const date = new Date(`${TERMS_UPDATED_ISO}T12:00:00`).toLocaleDateString(language === "ptBR" ? "pt-BR" : "en-US", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="pg-root">
      <style>{PAGE_CSS + TERMS_CSS}</style>
      <TopNav active="TERMS" onNavigate={onNavigate} onPlay={onPlay} />
      <div className="pg-scroll">
        <header className="pg-hero">
          <div className="pg-hero-art" style={{ backgroundImage: `url(${heroArt("dark_ruins")})` }} aria-hidden="true" />
          <PageAmbience />
          <div className="pg-hero-inner">
            <div>
              <h1 className="pg-h1">{t("terms.title")}</h1>
              <p className="pg-lead">{t("terms.lead")}</p>
              <p className="tm-date">{t("terms.updated", { date })}</p>
            </div>
          </div>
        </header>
        <div className="pg-wrap tm-wrap" data-testid="terms">
          {SECTIONS.map((id) => (
            <section key={id} className="tm-sec" data-testid={`terms-${id}`}>
              <h2>{t(`terms.sections.${id}.title` as TranslationKey)}</h2>
              {t(`terms.sections.${id}.body` as TranslationKey, values)
                .split("\n")
                .map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              {id === "TRADE" && (
                <>
                  <table className="tm-floor" data-testid="terms-floor">
                    <caption>{t("terms.floorTitle")}</caption>
                    <thead>
                      <tr>
                        <th scope="col">{t("terms.floorRarity")}</th>
                        <th scope="col" className="is-num">
                          {t("terms.floorMin")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {RARITIES.map((r) => (
                        <tr key={r}>
                          <th scope="row" style={{ color: RARITY_DEFINITIONS[r].color }}>
                            {t(`rarity.${r}` as TranslationKey)}
                          </th>
                          <td className="is-num">{t("terms.gems", { n: fmt(getAuctionMinBid(r)) })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!MARKETPLACE_SERVER_ONLINE && <p className="tm-note">{t("terms.offline")}</p>}
                </>
              )}
              {id === "CONTACT" && (
                <button className="pg-btn" onClick={() => onNavigate("SUPPORT")}>
                  {t("terms.supportCta")}
                </button>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

const TERMS_CSS = `
.tm-date { margin: 10px 0 0; font-size: 13px; color: #b8aa90; }
.tm-wrap { max-width: 760px; padding-top: 28px; padding-bottom: 80px; }
.tm-sec { padding: 22px 0; border-bottom: 1px solid var(--line); }
.tm-sec h2 { margin: 0 0 10px; font-family: var(--display); font-weight: 700; font-size: clamp(20px, 2vw, 24px); line-height: 1.2; color: var(--bone); }
.tm-sec p { margin: 0 0 10px; max-width: 68ch; font-size: 15px; line-height: 1.7; color: #d9cdb6; }
.tm-sec .pg-btn { margin-top: 6px; }
.tm-floor { margin: 14px 0 8px; border-collapse: collapse; min-width: min(100%, 320px); font-size: 14px; }
.tm-floor caption { text-align: left; padding-bottom: 6px; font-weight: 700; color: var(--gold-hi); }
.tm-floor th, .tm-floor td { padding: 7px 14px 7px 0; border-bottom: 1px solid var(--line); text-align: left; }
.tm-floor thead th { color: #b8aa90; font-weight: 600; }
.tm-floor .is-num { text-align: right; padding-right: 0; font-variant-numeric: tabular-nums; color: #efe3c8; }
.tm-note { font-size: 13px !important; color: #b8aa90 !important; }
@media (max-width: 520px) { .tm-sec .pg-btn { width: 100%; } }
`;
