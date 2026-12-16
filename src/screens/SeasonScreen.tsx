import { useEffect, useMemo, useRef, useState } from "react";
import { PageAmbience } from "@/ui/AmbientEmbers";
import { beginHunt, loadHuntMeta } from "@/engine/SaveSystem";
import { canHuntPhase } from "@/config/hunt";
import { PHASES } from "@/config/phaseConfig";
import { castleDressingFor } from "@/rendering/castleSprites";
import { PRESTIGE_CASTLE_SKIN_ID } from "@/config/castleSkins";
import { GameModes, type GameModeCard } from "@/ui/GameModes";
import { attemptsLeft, COLOSSUS_ATTEMPTS_PER_DAY, worldState } from "@/config/colossus";
import { ColossusAlert } from "@/ui/ColossusPromo";
import { BeginnerSection, DailyLoginSection } from "@/ui/RewardsPanels";
import { canClaimLogin } from "@/config/dailyLogin";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/translate";
import { loadEternalCastle, loadSave } from "@/engine/SaveSystem";
import { depthOfWave, romanDepth } from "@/config/eternal";
import { rankFor } from "@/config/duel";
import { getSeasonRule } from "@/config/seasonRules";
import { getAscensionStatus, resetSeasonProgressionForTesting, syncSeasonIfNeeded } from "@/engine/AscensionManager";
import { SEASON_DURATION_MS } from "@/engine/SeasonClock";
import { getPhaseForWave } from "@/config/phaseConfig";
import { getMainBossForWave } from "@/config/bossConfig";
import { phaseNumberFromWave, waveInPhase } from "@/config/wavePhase";
import { canUnlockPrestige, getPrestigeBonuses, getPrestigeTier, getPrestigeUpgradeDualPrice, PRESTIGE_MIN_BEST_WAVE } from "@/config/prestige";
import { RANKED_PRIZES } from "@/config/rankedRewards";
import { RankedPrizeCard, tierExtras } from "@/ui/RankedPrizeCard";
import { SEASON_PARTICIPATION_FREE_GEMS } from "@/engine/AscensionManager";
import { formatDurationShort } from "@/utils/formatDuration";
import { TopNav, type NavView } from "@/ui/TopNav";
import { AscensionPanel } from "@/ui/AscensionPanel";
import { PAGE_CSS, heroArt } from "@/ui/pageChrome";
import { SeasonPassSection } from "@/ui/SeasonPassSection";

interface SeasonScreenProps {
  onNavigate: (view: NavView) => void;
  /** Opened from the "Game modes" tab: the page scrolls to its game modes and that tab is the one marked. */
  focusModes?: boolean;
  onPlay: () => void;
  /** MODO ETERNO — opens the Eternal castle. */
  onPlayEternal?: () => void;
  /** Opens the Eternal castle straight on the Eternal Merchant. */
  onOpenEternalMerchant?: () => void;
  /** DUELO — opens the Duel lobby. */
  onPlayDuel?: () => void;
  /** CHEFE GLOBAL — opens the Serpent of the Eclipse. */
  onPlayColossus?: () => void;
  /** CAÇADA — a hunt castle was set up (SaveSystem.beginHunt): play it. */
  onPlayHunt?: () => void;
}

const assetBase = (import.meta.env?.BASE_URL ?? "/").replace(/\/?$/, "/");
const DAY_MS = 24 * 60 * 60 * 1000;

/** Backdrop art for each season theme — the biome that best matches its name. */
const THEME_ART: Record<string, string> = {
  THE_HOLLOW_KING: "ancient_forest",
  EMBERS_OF_WAR: "volcanic_wastes",
  FROZEN_REIGN: "frozen_tundra",
  STORMFALL: "floating_isles",
};

/** The 3D castle's dressing for each theme ground (themes without their own dressing use the forest one). */
const CASTLE_DRESSING: Record<string, string> = { ancient_forest: "ANCIENT_FOREST", volcanic_wastes: "VOLCANIC_WASTES", frozen_tundra: "FROZEN_TUNDRA", abyss: "ABYSS" };


/**
 * SEASON — the pre-game hub (Home → Play → Season → run). Answers "what's
 * happening now and what do I need to compete": the season's theme and
 * time left, the player's own season score, Prestige and records, and what
 * the top five will earn. No backend yet, so nothing about other players
 * is ever invented (same stance as RankingScreen.tsx).
 */
/** The tester-only Season reset shows in development, or on the live site with ?testes in the address. */
const SHOW_TESTING_TOOLS = import.meta.env.DEV || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("testes"));

export function SeasonScreen({ onNavigate, focusModes = false, onPlay, onPlayEternal, onOpenEternalMerchant, onPlayDuel, onPlayColossus, onPlayHunt }: SeasonScreenProps) {
  const { t, language } = useLanguage();
  // the "Game modes" tab opens this page right at its game modes; the "Season" tab, at the top
  const scrollRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const target = focusModes ? box.querySelector<HTMLElement>("[data-testid=game-modes]") : null;
    const top = target ? target.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12 : 0;
    box.scrollTo({ top, behavior: focusModes && box.scrollTop > 0 ? "smooth" : "auto" });
  }, [focusModes]);
  const locale = language === "ptBR" ? "pt-BR" : "en-US";
  const [panelOpen, setPanelOpen] = useState(false);
  // the 7-day reward shows here while today's is waiting (claimed → stays until you leave the page)
  const [loginDue] = useState(() => canClaimLogin(loadSave().dailyLogin, Date.now()));
  const [refreshTick, setRefreshTick] = useState(0);
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    syncSeasonIfNeeded();
    setRefreshTick((n) => n + 1);
  }, []);

  const save = useMemo(() => loadSave(), [refreshTick]);
  const eternalCastle = useMemo(() => loadEternalCastle(), [refreshTick]);
  const status = useMemo(() => getAscensionStatus(), [refreshTick]);
  const elapsed = Math.max(0, SEASON_DURATION_MS - status.timeRemainingMs);
  const progress = Math.min(1, elapsed / SEASON_DURATION_MS);
  const totalDays = Math.round(SEASON_DURATION_MS / DAY_MS);
  const day = Math.min(totalDays, Math.floor(elapsed / DAY_MS) + 1);
  const bestPhase = getPhaseForWave(Math.max(1, status.seasonBestWave));
  const heroBoss = getMainBossForWave(bestPhase.endWave);
  const tier = getPrestigeTier(save.prestigeLevel);
  const tierName = t(`prestige.tiers.${tier.nameKey}` as TranslationKey) + (tier.cycle > 0 ? ` ${tier.cycle + 1}` : "");
  const nextPrice = getPrestigeUpgradeDualPrice(save.prestigeLevel);
  const bonuses = getPrestigeBonuses(save.prestigeLevel);
  const goldBonus = Math.round((bonuses.goldMultiplier - 1) * 1000) / 10;
  const shardBonus = Math.round((bonuses.gemShardMultiplier - 1) * 1000) / 10;
  const theme = t(`ascension.seasonThemes.${status.themeNameKey}` as TranslationKey);
  const score = t("hud.phaseWaveValue", { phase: phaseNumberFromWave(Math.max(1, status.seasonBestWave)), onda: waveInPhase(Math.max(1, status.seasonBestWave)) });
  const art = THEME_ART[status.themeNameKey] ?? "ancient_forest";
  const inRun = save.currentWave > 0 && save.towerLoadout.length > 0;
  const bossRecords = save.bossRecords && save.bossRecords.seasonNumber === status.seasonNumber ? Object.entries(save.bossRecords.assaultsByWave).sort((a, b) => Number(a[0]) - Number(b[0])) : [];

  // CAÇADAS — phases the Season castle has already cleared can be replayed, much harder
  const huntMeta = useMemo(() => loadHuntMeta(), [refreshTick]);
  const huntable = PHASES.map((phase, index) => ({ phase, index })).filter(({ phase }) => canHuntPhase(phase, save.seasonBestWave));
  const activeHunt = huntMeta.active && !huntMeta.active.won ? huntMeta.active.phaseIndex : null;
  const [huntPick, setHuntPick] = useState<number | null>(null);
  const huntIndex = huntPick ?? activeHunt ?? huntable[huntable.length - 1]?.index ?? 0;
  const huntPhase = PHASES[huntIndex] ?? PHASES[0]!;
  const huntWins = Object.values(huntMeta.wins).reduce((a, b) => a + b, 0);
  const playHunt = () => {
    if (!onPlayHunt) return;
    if (activeHunt === huntIndex || beginHunt(huntIndex)) onPlayHunt();
  };

  const duelRank = rankFor(save.duel.trophies);
  const colossusLife = (worldState(save.colossus, Date.now()).fraction * 100).toFixed(1);
  const modeCards: GameModeCard[] = [
    {
      id: "SEASON",
      kicker: t("modes.seasonKicker", { n: status.seasonNumber }),
      title: t("modes.seasonTitle"),
      pitch: t("modes.seasonPitch"),
      figures: [
        { label: t("modes.record"), value: status.hasParticipated ? score : "—" },
        { label: t("modes.ends"), value: formatDurationShort(status.timeRemainingMs) },
      ],
      cta: inRun ? t("season.continueRun", { wave: save.currentWave }) : t("season.startRun"),
      onPlay,
      testId: "play-season",
      ground: art,
      castle: { dressing: CASTLE_DRESSING[art] ?? castleDressingFor(art.toUpperCase()).toUpperCase() },
    },
    ...(onPlayEternal
      ? [
          {
            id: "ETERNAL" as const,
            kicker: t("eternal.kicker"),
            title: t("eternal.title"),
            pitch: t("modes.eternalPitch"),
            figures: [
              { label: t("eternal.record"), value: eternalCastle && eternalCastle.seasonBestWave > 0 ? t("eternal.waveN", { n: eternalCastle.seasonBestWave }) : "—" },
              { label: t("eternal.depth"), value: eternalCastle ? romanDepth(depthOfWave(Math.max(1, eternalCastle.currentWave))) : "—" },
              { label: t("modes.marks"), value: save.eternal.marks.toLocaleString(locale) },
            ],
            cta: eternalCastle && eternalCastle.currentWave > 0 ? t("eternal.continue", { wave: eternalCastle.currentWave }) : t("eternal.start"),
            onPlay: onPlayEternal,
            testId: "play-eternal",
            ground: "abyss",
            castle: { dressing: "ABYSS", skin: PRESTIGE_CASTLE_SKIN_ID },
            ...(onOpenEternalMerchant ? { extra: { label: t("modes.merchant"), onClick: onOpenEternalMerchant, testId: "open-eternal-merchant" } } : {}),
          },
        ]
      : []),
    ...(onPlayDuel
      ? [
          {
            id: "DUEL" as const,
            kicker: t("duel.kicker"),
            title: t("duel.title"),
            pitch: t("modes.duelPitch"),
            figures: [
              { label: t("duel.rankLabel"), value: `${t(`duel.league.${duelRank.league}` as TranslationKey)}${duelRank.league === "MASTER" || duelRank.league === "LEGEND" ? "" : ` ${["", "I", "II", "III"][duelRank.division]}`}` },
              { label: t("duel.trophies"), value: save.duel.trophies.toLocaleString(locale) },
            ],
            cta: t("duel.open"),
            onPlay: onPlayDuel,
            testId: "play-duel",
            ground: "volcanic_wastes",
          },
        ]
      : []),
    ...(onPlayColossus
      ? [
          {
            id: "COLOSSUS" as const,
            kicker: t("colossus.kicker"),
            title: t("colossus.title"),
            pitch: t("modes.colossusPitch"),
            figures: [
              { label: t("colossus.cardLife"), value: `${colossusLife}%` },
              { label: t("colossus.cardAttempts"), value: `${attemptsLeft(save.colossus, Date.now())}/${COLOSSUS_ATTEMPTS_PER_DAY}` },
            ],
            cta: t("colossus.open"),
            onPlay: onPlayColossus,
            testId: "play-colossus",
            badge: `● ${t("modes.live")}`,
          },
        ]
      : []),
    ...(onPlayHunt
      ? [
          {
            id: "HUNT" as const,
            kicker: t("modes.huntKicker"),
            title: t("modes.huntTitle"),
            pitch: t("modes.huntPitch"),
            figures: [
              { label: t("modes.huntOpen"), value: `${huntable.length}/${PHASES.length}` },
              { label: t("modes.huntWon"), value: huntWins.toLocaleString(locale) },
            ],
            cta: activeHunt === huntIndex ? t("bestiary.huntNow") : t("bestiary.huntStart"),
            onPlay: playHunt,
            testId: "play-hunt",
            ground: huntPhase.biomeId.toLowerCase(),
            boss: huntPhase.mainBossId,
            ...(huntable.length === 0
              ? { locked: t("bestiary.huntLocked", { wave: PHASES[0]!.endWave }) }
              : {
                  picker: {
                    label: t("modes.huntPhase"),
                    value: String(huntIndex),
                    options: huntable.map(({ phase, index }) => ({ value: String(index), label: `${index + 1}. ${t(`phases.${phase.i18nKey}.name` as TranslationKey)}${activeHunt === index ? ` · ${t("modes.huntInProgress")}` : ""}` })),
                    onChange: (v: string) => setHuntPick(Number(v)),
                    testId: "hunt-phase",
                  },
                }),
          },
        ]
      : []),
  ];

  return (
    <div className="pg-root">
      <style>{PAGE_CSS + ETERNAL_CSS}</style>
      {onPlayColossus && <ColossusAlert onOpen={onPlayColossus} />}
      <TopNav active={focusModes ? "MODES" : "SEASON"} onNavigate={onNavigate} onPlay={onPlay} />
      <div className="pg-scroll" ref={scrollRef}>
        <header className="pg-hero ss-hero">
          <div className="pg-hero-art ss-hero-art" style={{ backgroundImage: `url(${heroArt(art)})` }} aria-hidden="true" />
          <PageAmbience />
          <div className="pg-hero-inner ss-hero-inner">
            <div className="ss-hero-copy">
              <p className="pg-kicker">{t("season.kicker", { number: status.seasonNumber })}</p>
              <h1 className="pg-h1 ss-h1">{theme}</h1>
              <p className="sr-rule" data-testid="season-rule">
                <strong>{t("seasonRule.label")}: {t(`seasonRule.${getSeasonRule(status.seasonNumber).id}.name` as TranslationKey)}</strong>
                <span>{t(`seasonRule.${getSeasonRule(status.seasonNumber).id}.desc` as TranslationKey)}</span>
              </p>
              <div className="pg-progress">
                <div className="pg-progress-track">
                  <div className="pg-progress-fill" style={{ width: `${(progress * 100).toFixed(1)}%` }} />
                </div>
                <div className="pg-progress-label">
                  <span>{t("season.dayOf", { day, total: totalDays })}</span>
                  <strong>{t("season.endsIn", { time: formatDurationShort(status.timeRemainingMs) })}</strong>
                </div>
              </div>
              <div className="pg-actions">
                <button className="pg-btn" onClick={onPlay}>
                  {inRun ? t("season.continueRun", { wave: save.currentWave }) : t("season.startRun")}
                </button>
                <button className="pg-btn-ghost" onClick={() => setPanelOpen(true)}>
                  {t("season.collectionCta")}
                </button>
              </div>
            </div>
            <div className="ss-hero-side">
              {/* the boss waiting at the end of the player's season phase — its real battle clip */}
              <figure className="ss-hero-boss">
                <video key={heroBoss.id} src={`${assetBase}bosses/${heroBoss.id}.mp4`} poster={`${assetBase}bosses/${heroBoss.id}.webp`} width={1104} height={768} muted loop autoPlay playsInline preload="metadata" disablePictureInPicture aria-hidden="true" />
                <figcaption>{t("season.heroBoss", { region: t(`phases.${bestPhase.i18nKey}.name` as TranslationKey), boss: t(`bosses.${heroBoss.i18nKey}.name` as TranslationKey) })}</figcaption>
              </figure>
              <dl className="pg-score ss-score">
                <dt>{t("ranking.yourSeasonScore")}</dt>
                <dd>{status.hasParticipated ? score : "—"}</dd>
                <p>{status.hasParticipated ? t("ranking.scoreBasis") : t("season.notYetParticipating")}</p>
              </dl>
            </div>
          </div>
        </header>

        <div className="pg-wrap">
          {/* the 7-day reward lives here (not as a Home pop-up): a first-time visitor sees the site and the language switch first */}
          {/* the game modes come first: the first thing under the season header is what you can play */}
          <GameModes cards={modeCards} sub={t("modes.sub")} />
          {loginDue && <DailyLoginSection />}
          <BeginnerSection />
          <dl className="pg-figures ss-figures">
            <div>
              <dt>{t("season.bestPhase")}</dt>
              <dd>{t(`phases.${bestPhase.i18nKey}.name` as TranslationKey)}</dd>
            </div>
            <div>
              <dt>{t("season.bossesDefeated")}</dt>
              <dd>{save.bossesDefeatedTotal.toLocaleString(locale)}</dd>
            </div>
            <div>
              <dt>{t("season.figSeasonsWon")}</dt>
              <dd>{save.ascensionSeasonsWon}</dd>
            </div>
            <div>
              <dt>{t("season.figTop3")}</dt>
              <dd>{save.ascensionTop3}</dd>
            </div>
            <div>
              <dt>{t("season.figTop5")}</dt>
              <dd>{save.ascensionTop5}</dd>
            </div>
          </dl>

          <SeasonPassSection />

          <section className="ss-rewards" aria-labelledby="ss-rewards-title">
            <h2 className="pg-h2" id="ss-rewards-title">
              {t("season.rewardsTitle")}
            </h2>
            <p className="pg-sub">{t("season.rewardsSub")}</p>
            <div className="ss-rewards-grid">
              <div className="ss-card ss-table-card">
                <div className="pg-table-wrap">
                  <table className="pg-table" data-testid="season-prize-table">
                    <thead>
                      <tr>
                        <th scope="col">{t("season.rankCol")}</th>
                        <th scope="col">{t("season.rewardsCol")}</th>
                        <th scope="col" className="is-num">
                          {t("season.gemsCol")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {RANKED_PRIZES.SEASON.map((tier) => (
                        <tr key={tier.from}>
                          <th scope="row">{tier.from === tier.to ? t("ranked.place", { n: tier.from }) : t("ranked.placeRange", { a: tier.from, b: tier.to })}</th>
                          <td style={{ whiteSpace: "normal" }}>{tierExtras("SEASON", tier, t, locale).map((l) => l.replace(/^\+ /, "")).join(" · ") || t("ranked.setNone")}</td>
                          <td className="is-num">{tier.freeGems.toLocaleString(locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="pg-note">{t("ranked.howNote", { gems: SEASON_PARTICIPATION_FREE_GEMS })}</p>
              </div>
              <RankedPrizeCard board="SEASON" showcaseOnly />
            </div>
          </section>

          <div className="ss-notes">
            <div className="ss-card">
              <h3>{t("season.bossesTitle")}</h3>
              {bossRecords.length === 0 ? (
                <p>{t("season.bossesEmpty")}</p>
              ) : (
                <ul className="ss-boss-list">
                  {bossRecords.map(([wave, assaults]) => (
                    <li key={wave}>
                      <span>
                        {t(`bosses.${getMainBossForWave(Number(wave)).i18nKey}.name` as TranslationKey)} <span className="pg-muted">· {t("season.bossWave", { wave })}</span>
                      </span>
                      <strong className={assaults === 1 ? "is-first" : ""}>{assaults === 1 ? t("season.bossFirst") : t("season.bossAssaults", { n: assaults })}</strong>
                    </li>
                  ))}
                </ul>
              )}
              <p className="ss-fine">{t("season.bossesBody")}</p>
            </div>
            <div className="ss-card">
              <h3>{t("season.standingTitle")}</h3>
              <p>{t("season.standingBody")}</p>
              <button className="ss-action" onClick={() => onNavigate("RANKING")}>
                {t("season.rankingCta")}
              </button>
            </div>
            <div className="ss-card">
              <h3>
                {t("season.prestigeTitle")}
                <span className="pg-pill" style={{ color: tier.color, borderColor: tier.color }}>
                  {tierName}
                </span>
              </h3>
              <p className="ss-big">{t("prestige.levelPlain", { level: save.prestigeLevel })}</p>
              <p>{goldBonus > 0 || shardBonus > 0 ? t("season.prestigeBonus", { gold: goldBonus, shards: shardBonus }) : t("season.prestigeNone")}</p>
              <p className="ss-fine">
                {canUnlockPrestige(save.bestWave)
                  ? t("season.prestigeNext", { purchased: nextPrice.purchased.toLocaleString(locale), free: nextPrice.free.toLocaleString(locale) })
                  : t("prestige.locked.requirement", { required: PRESTIGE_MIN_BEST_WAVE, bestWave: save.bestWave })}
              </p>
            </div>
          </div>

          {/* Tester-only full season reset, confirm-gated before any save write. */}
          {SHOW_TESTING_TOOLS && <details className="pg-danger" style={{ marginBottom: 64, marginTop: 40 }}>
            <summary>{t("season.testingTitle")}</summary>
            <p>{t("season.testingReset.confirm")}</p>
            {confirmingReset ? (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  className="pg-danger-btn is-solid"
                  onClick={() => {
                    resetSeasonProgressionForTesting();
                    setConfirmingReset(false);
                    setRefreshTick((n) => n + 1);
                  }}
                >
                  {t("season.testingReset.confirmYes")}
                </button>
                <button className="pg-danger-btn" style={{ borderColor: "var(--line)", color: "var(--ash)" }} onClick={() => setConfirmingReset(false)}>
                  {t("season.testingReset.confirmNo")}
                </button>
              </div>
            ) : (
              <button className="pg-danger-btn" onClick={() => setConfirmingReset(true)}>
                {t("season.testingReset.button")}
              </button>
            )}
          </details>}
        </div>
      </div>

      {panelOpen && <AscensionPanel onClose={() => setPanelOpen(false)} />}
    </div>
  );
}

const ETERNAL_CSS = `
.et-card { display: grid; grid-template-columns: 1fr auto; gap: 24px; align-items: center; margin: 32px 0 8px; padding: 22px 24px; border-radius: 12px;
  border: 1px solid rgba(180,124,255,0.4); background: linear-gradient(135deg, rgba(48,28,66,0.75), rgba(20,14,24,0.85)); }
.et-kicker { margin: 0 0 4px; font-size: 12px; font-weight: 700; color: #c9a2ff; }
.et-figs { display: flex; gap: 28px; margin: 14px 0 0; flex-wrap: wrap; }
.et-figs dt { font-size: 12px; color: var(--ash); }
.et-figs dd { margin: 2px 0 0; font-family: var(--display); font-size: 22px; color: #e3cdff; }
.et-actions { display: grid; gap: 8px; justify-items: center; text-align: center; max-width: 260px; }
.et-actions small { color: var(--ash); font-size: 12px; line-height: 1.4; }
.ss-figures { margin: 40px 0 0; gap: 12px; border-bottom: 0; grid-template-columns: repeat(5, minmax(0, 1fr)); }
.ss-figures > div { padding: 18px 20px !important; border: 1px solid rgba(255,236,200,0.12) !important; border-radius: 14px; background: radial-gradient(100% 80% at 0% 0%, rgba(232,176,75,0.08), transparent 60%), #15100b; }
.ss-figures dd { color: var(--gold-hi); }
@media (max-width: 900px) { .ss-figures { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
/* the Season hero: the theme's ground lit up, the copy on the left, the boss that waits for you on the right */
.ss-hero { min-height: min(640px, 72vh); display: flex; align-items: stretch; }
.ss-hero .ss-hero-art { opacity: 0.85; }
.ss-hero .ss-hero-art::after { background: radial-gradient(55% 80% at 78% 50%, rgba(150,30,40,0.28), transparent 70%), linear-gradient(90deg, rgba(17,13,9,0.97) 0%, rgba(17,13,9,0.86) 42%, rgba(17,13,9,0.6) 100%), linear-gradient(180deg, rgba(17,13,9,0.35) 0%, rgba(17,13,9,0) 30%, var(--night) 100%); }
.ss-hero-inner { flex: 1; display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr); align-items: center; gap: 32px clamp(32px, 5vw, 72px); padding-top: clamp(36px, 7vh, 72px); padding-bottom: clamp(40px, 7vh, 72px); }
.ss-h1 { font-size: clamp(52px, 7.4vw, 104px); text-shadow: 0 6px 36px rgba(0,0,0,0.7), 0 0 40px rgba(232,176,75,0.18); }
.ss-hero .pg-progress { max-width: 460px; }
.ss-hero-side { display: grid; gap: 14px; justify-items: stretch; }
.ss-hero-boss { position: relative; margin: 0; border-radius: 18px; overflow: hidden; background: #0b0806;
  border: 1px solid rgba(217,65,78,0.5); box-shadow: 0 28px 64px rgba(0,0,0,0.6), 0 0 50px rgba(200,40,55,0.22); }
.ss-hero-boss video { display: block; width: 100%; height: auto; aspect-ratio: 23 / 16; object-fit: cover; }
.ss-hero-boss figcaption { padding: 12px 18px 14px; font-family: var(--display); font-weight: 700; font-size: 18px; line-height: 1.25; color: #fff1dc; background: linear-gradient(180deg, rgba(40,14,14,0.9), rgba(16,10,8,0.98)); border-top: 1px solid rgba(217,65,78,0.35); }
.ss-score { text-align: left; padding: 16px 20px; border-radius: 14px; border: 1px solid rgba(232,176,75,0.35); background: rgba(20,14,8,0.88); }
.ss-score p { margin-left: 0; max-width: none; }
@media (max-width: 900px) {
  .ss-hero-inner { grid-template-columns: minmax(0, 1fr); }
  .ss-hero-side { grid-template-columns: minmax(0, 1fr); max-width: 520px; }
}
.sr-rule { display: grid; gap: 2px; margin: 6px 0 14px; padding: 8px 12px; border-left: 3px solid var(--gold-hi); background: rgba(0,0,0,0.3); border-radius: 0 8px 8px 0; max-width: 60ch; font-size: 14px; }
.sr-rule strong { color: var(--gold-hi); }
.sr-rule span { color: #d9cdb6; }

/* the end of the Season page: prizes (table + the collection on show), then three equal notes */
.ss-card { position: relative; display: flex; flex-direction: column; gap: 10px; padding: 22px 24px; border-radius: 14px; border: 1px solid rgba(255,236,200,0.12); background: #15100b; box-shadow: 0 14px 34px rgba(0,0,0,0.35); }
.ss-card h3 { margin: 0; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-family: var(--display); font-weight: 600; font-size: 24px; line-height: 1.15; color: #fbefd6; }
.ss-card p { margin: 0; font-size: 14.5px; line-height: 1.6; color: #d4c6ab; }
.ss-card .ss-fine { font-size: 13px; color: var(--ash); }
.ss-card .ss-big { font-family: var(--display); font-size: 22px; color: var(--gold-hi); }
.ss-rewards { padding-top: 56px; }
.ss-rewards .pg-sub { max-width: 72ch; }
.ss-rewards-grid { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 20px; align-items: stretch; margin-top: 18px; }
.ss-table-card { padding: 8px 24px 20px; }
.ss-table-card .pg-table-wrap { border-top: 0; }
.ss-table-card .pg-table tbody tr:last-child th, .ss-table-card .pg-table tbody tr:last-child td { border-bottom: 0; }
.ss-table-card .pg-note { margin: 4px 0 0; max-width: none; padding-top: 14px; border-top: 1px solid rgba(255,236,200,0.08); }
.ss-rewards-grid .rp-card { margin: 0; display: flex; flex-direction: column; border-radius: 14px; padding: 22px 24px; }
.ss-rewards-grid .rp-card .rp-set { flex: 1; align-content: center; }
.ss-table-card { justify-content: space-between; }
.ss-notes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; align-items: stretch; padding: 20px 0 72px; }
.ss-action { margin-top: auto; align-self: flex-start; padding: 11px 20px; border-radius: 10px; cursor: pointer; font-weight: 700; font-size: 14.5px; color: #1a0f04 !important; border: 1px solid #f4cf7a; background: linear-gradient(180deg, #f4cf7a, #d9a441); }
.ss-action:hover { filter: brightness(1.08); }
.ss-boss-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; font-size: 14px; }
.ss-boss-list li { display: flex; justify-content: space-between; gap: 12px; }
.ss-boss-list strong { white-space: nowrap; color: var(--bone); }
.ss-boss-list strong.is-first { color: var(--gold-hi); }
@media (max-width: 1000px) {
  .ss-rewards-grid { grid-template-columns: minmax(0, 1fr); }
  .ss-notes { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 600px) {
  .ss-card, .ss-rewards-grid .rp-card { padding: 18px; }
  .ss-table-card { padding: 4px 16px 16px; }
}
.du-card { border-color: rgba(224,100,75,0.45); background: linear-gradient(110deg, rgba(224,100,75,0.13), rgba(24,18,12,0.6) 60%); }
.du-kicker { color: #ff9a85 !important; }
.co-card { border-color: rgba(176,106,255,0.5); background: linear-gradient(110deg, rgba(176,106,255,0.16), rgba(24,18,12,0.6) 60%); }
.co-kicker2 { color: #c79bff !important; }
@media (max-width: 720px) { .et-card { grid-template-columns: 1fr; } .et-actions { justify-items: stretch; max-width: none; } }
`;
