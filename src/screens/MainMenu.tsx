import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import { AmbientEmbers } from "@/ui/AmbientEmbers";
import { setActiveCastleSkin } from "@/rendering/castleSkinFx";
import { ColossusAlert, ColossusHeroCard } from "@/ui/ColossusPromo";
import { BrandLogo } from "@/ui/BrandLogo";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import { loadSave } from "@/engine/SaveSystem";
import { getAscensionStatus } from "@/engine/AscensionManager";
import { phaseNumberFromWave, waveInPhase } from "@/config/wavePhase";
import { formatDurationShort } from "@/utils/formatDuration";
import type { PatchNoteEntry } from "@/config/patchNotes";
import { PHASES } from "@/config/phaseConfig";
import { TOWER_TYPES, type TowerType } from "@/config/towerStats";
import { MAIN_BOSSES, type BossDefinition } from "@/config/bossConfig";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/translate";
import { TopNav, type NavView } from "@/ui/TopNav";
import { Tower3DPortrait } from "@/ui/Tower3DPortrait";
import { SCENE_DURATION_MS, SHOWCASE_PHASE_IDS, showcasePhase } from "@/rendering/homeDiorama";
import { buildProfileFromSave, countOwnedSkins, TOTAL_TOWER_SKINS } from "@/profile/playerProfile";
import { HomeDiorama } from "./HomeDiorama";
import { audioManager } from "@/audio/AudioManager";

/** How long the Play transition (camera push into the castle + fade) runs before `onStart` fires. */
export const TRANSITION_DURATION_MS = 1500;

interface MainMenuProps {
  onStart: () => void;
  onNavigate: (view: NavView) => void;
  /** CHEFE GLOBAL — opens the Serpent of the Eclipse. */
  onPlayColossus?: () => void;
}

const assetBase = (import.meta.env?.BASE_URL ?? "/").replace(/\/?$/, "/");

/**
 * HOME — the game's front page. The hero IS the game: a live battle on the
 * real battlefield (rendering/homeDiorama.ts) rotating through the phases,
 * with the pitch and the Play button laid over its darker left side. Below
 * the fold: the four towers (drawn by the real tower renderer), the sixteen
 * phases, the latest Novidades entries (straight from PATCH_NOTES, so a new
 * patch note shows up here with no extra work), the Season/Ranking/Wiki
 * entry points and a footer. Clicking Play pushes the camera into the
 * castle gate before `onStart` fires.
 */
export function MainMenu({ onStart, onNavigate, onPlayColossus }: MainMenuProps) {
  const save = useMemo(() => loadSave(), []);
  const { t, language } = useLanguage();
  const status = useMemo(() => getAscensionStatus(), []);
  const skinsOwned = useMemo(() => countOwnedSkins(buildProfileFromSave(save, "")), [save]);
  const [entering, setEntering] = useState(false);
  const [sceneIndex, setSceneIndex] = useState(0);
  // LOGIN DE 7 DIAS — today's reward pops up first; the Global Boss alert waits for it
  // SKINS DE CASTELO — the Home castle wears the equipped skin too
  setActiveCastleSkin(save.equippedCastleSkinId && save.unlockedCastleSkinIds.includes(save.equippedCastleSkinId) ? save.equippedCastleSkinId : null);
  const towersRef = useRef<HTMLElement>(null);

  // Scene rotation; picking a scene by hand restarts the timer.
  useEffect(() => {
    if (entering) return;
    const id = window.setTimeout(() => setSceneIndex((i) => (i + 1) % SHOWCASE_PHASE_IDS.length), SCENE_DURATION_MS);
    return () => window.clearTimeout(id);
  }, [sceneIndex, entering]);

  const handlePlay = () => {
    if (entering) return;
    // Unlock audio synchronously inside the real click (browsers require a
    // user gesture) — clicking Play alone must be enough to start the music.
    // never let a sound problem (some Safari versions) stop the click from entering the game
    try {
      audioManager.unlock();
      audioManager.playAmbientMusic();
    } catch {
      /* the game opens without music */
    }
    setEntering(true);
    window.setTimeout(onStart, TRANSITION_DURATION_MS);
  };

  const phase = showcasePhase(sceneIndex);
  const phaseNumber = PHASES.indexOf(phase) + 1;
  const themeName = t(`ascension.seasonThemes.${status.themeNameKey}` as TranslationKey);
  const seasonScore = t("hud.phaseWaveValue", {
    phase: phaseNumberFromWave(Math.max(1, status.seasonBestWave)),
    onda: waveInPhase(Math.max(1, status.seasonBestWave)),
  });
  // The full changelog is big (both languages, every entry): load it on its own after the page is up — the news band sits far down the Home.
  const [news, setNews] = useState<readonly PatchNoteEntry[]>([]);
  useEffect(() => {
    let live = true;
    void import("@/config/patchNotes").then((m) => {
      if (live) setNews(m.PATCH_NOTES.slice(0, 3));
    });
    return () => {
      live = false;
    };
  }, []);

  return (
    <div className="hn-home">
      <style>{HOME_CSS}</style>
      {onPlayColossus && <ColossusAlert onOpen={onPlayColossus} />}

      <section className={`hn-hero${entering ? " is-entering" : ""}`}>
        <HomeDiorama sceneIndex={sceneIndex} entering={entering} />
        <div className="hn-hero-shade" aria-hidden="true" />
        <div className="amb-wrap" aria-hidden="true">
          <div className="amb-haze" />
          <AmbientEmbers density={0.8} max={95} />
        </div>
        <div className="hn-hero-flash" aria-hidden="true" />

        <div className="hn-hero-nav">
          <TopNav active="HOME" onNavigate={onNavigate} onPlay={handlePlay} />
        </div>

        <div className="hn-hero-copy">
          <button className="hn-season-pill" onClick={() => onNavigate("SEASON")}>
            <span className="hn-season-dot" aria-hidden="true" />
            <span className="hn-season-live">{t("menu.seasonLive", { number: status.seasonNumber })}</span>
            <span className="hn-season-meta">{t("menu.seasonEnds", { theme: themeName, time: formatDurationShort(status.timeRemainingMs) })}</span>
          </button>

          <h1 className="hn-wordmark">
            <BrandLogo height="100%" />
          </h1>
          <p className="hn-tagline">{t("menu.subtitle")}</p>
          <p className="hn-pitch">{t("menu.description")}</p>

          <div className="hn-cta-row">
            <button className="hn-play" onClick={handlePlay} disabled={entering}>
              {t("menu.play")}
            </button>
            <button className="hn-ghost" onClick={() => towersRef.current?.scrollIntoView({ behavior: "smooth" })}>
              {t("menu.seeTowers")}
            </button>
          </div>
          <div className="hn-platforms" data-testid="home-platforms">
            <ul aria-label={t("menu.devicesTitle")}>
              {DEVICES.map((d) => (
                <li key={d.id}>
                  <svg viewBox="0 0 48 48" aria-hidden="true">
                    {d.icon}
                  </svg>
                  {t(`menu.device.${d.id}.title` as TranslationKey)}
                </li>
              ))}
            </ul>
            <span>{t("menu.platforms")}</span>
          </div>

          <dl className="hn-stats">
            <div>
              <dt>{t("menu.bestWave")}</dt>
              <dd>{String(save.bestWave).padStart(2, "0")}</dd>
            </div>
            <div>
              <dt>{t("menu.statSeasonBest")}</dt>
              <dd>{String(status.seasonBestWave).padStart(2, "0")}</dd>
            </div>
            <div>
              <dt>{t("menu.statPrestige")}</dt>
              <dd>{save.prestigeLevel}</dd>
            </div>
            <div>
              <dt>{t("menu.statSkins")}</dt>
              <dd>
                {skinsOwned}
                <small>/{TOTAL_TOWER_SKINS}</small>
              </dd>
            </div>
          </dl>
        </div>

        {onPlayColossus && (
          <div className="hn-boss">
            <ColossusHeroCard onOpen={onPlayColossus} />
          </div>
        )}

        <div className="hn-scene">
          <div className="hn-scene-phase">{t("menu.scenePhase", { number: phaseNumber })}</div>
          <div className="hn-scene-name">{t(`phases.${phase.i18nKey}.name` as TranslationKey)}</div>
          <div className="hn-scene-tag">{t(`phases.${phase.i18nKey}.tagline` as TranslationKey)}</div>
          <div className="hn-scene-dots">
            {SHOWCASE_PHASE_IDS.map((id, i) => {
              const p = showcasePhase(i);
              const active = i === sceneIndex;
              return (
                <button
                  key={id}
                  className={`hn-scene-dot${active ? " is-active" : ""}`}
                  onClick={() => setSceneIndex(i)}
                  aria-label={t("menu.sceneShow", { name: t(`phases.${p.i18nKey}.name` as TranslationKey) })}
                  aria-current={active}
                >
                  <span key={active ? `on-${sceneIndex}` : "off"} style={active ? { animationDuration: `${SCENE_DURATION_MS}ms` } : undefined} />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <main className="hn-body">
        {onPlayColossus && (
          <section className="hn-boss-m">
            <ColossusHeroCard onOpen={onPlayColossus} compact />
          </section>
        )}

        {/* JOGUE DO SEU JEITO — over the real battlefield */}
        <section className="hn-band hn-band-devices" aria-labelledby="hn-devices-title" data-testid="home-devices" style={{ ["--band-art" as string]: `url(${assetBase}gallery/map.webp)` }}>
          <div className="hn-devices">
            <div className="hn-devices-head">
              <h2 id="hn-devices-title">{t("menu.devicesTitle")}</h2>
              <p>{t("menu.devicesBody")}</p>
            </div>
            <ul className="hn-devices-list">
              {DEVICES.map((d) => (
                <li key={d.id}>
                  <svg viewBox="0 0 48 48" aria-hidden="true">
                    {d.icon}
                  </svg>
                  <h3>{t(`menu.device.${d.id}.title` as TranslationKey)}</h3>
                  <p>{t(`menu.device.${d.id}.body` as TranslationKey)}</p>
                </li>
              ))}
            </ul>
            <p className="hn-devices-zoom">{t("menu.devicesZoom")}</p>
          </div>
        </section>

        {/* the four towers, each on its own lit pedestal */}
        <section className="hn-band hn-band-towers has-rule" ref={towersRef} style={{ ["--band-art" as string]: `url(${assetBase}sprites/ground/hero/ancient_forest.webp)` }}>
          <div className="hn-band-inner">
            <header className="hn-section-head">
              <h2>{t("menu.towersTitle")}</h2>
              <p>{t("menu.towersBody")}</p>
            </header>
            <div className="hn-towers">
              {TOWER_TYPES.map((type) => (
                <TowerShowcase key={type} type={type} />
              ))}
            </div>
          </div>
        </section>

        {/* A HORDA — the region bosses, as they walk the road in the real battle */}
        <HordeBand onNavigate={onNavigate} />

        <section className="hn-band hn-band-worlds has-rule">
          <div className="hn-band-inner">
            <header className="hn-section-head">
              <h2>{t("menu.worldsTitle")}</h2>
              <p>{t("menu.worldsBody")}</p>
            </header>
            <ol className="hn-worlds">
              {PHASES.map((p, i) => (
                <li key={p.id} className="hn-world">
                  <div className="hn-world-img" style={{ backgroundImage: `url(${assetBase}sprites/ground/thumbs/${p.biomeId.toLowerCase()}.webp)` }} />
                  <div className="hn-world-text">
                    <span className="hn-world-num">{i + 1}</span>
                    <span className="hn-world-name">{t(`phases.${p.i18nKey}.name` as TranslationKey)}</span>
                    <span className="hn-world-waves">{t("menu.worldWaves", { from: p.startWave, to: p.endWave })}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* POR DENTRO DO JOGO — real screenshots */}
        <section className="hn-band hn-band-gallery has-rule">
          <div className="hn-band-inner">
            <header className="hn-section-head hn-head-row">
              <div>
                <h2>{t("menu.galleryTitle")}</h2>
                <p>{t("menu.galleryBody")}</p>
              </div>
              <button className="hn-ghost" onClick={() => onNavigate("WIKI")}>
                {t("menu.galleryCta")}
              </button>
            </header>
            <div className="hn-gallery">
              {HOME_SHOTS.map((shot) => (
                <figure key={shot} className="hn-shot">
                  <img src={`${assetBase}gallery/${shot}.webp`} alt={t(`wiki.gallery.shots.${shot}.title` as TranslationKey)} loading="lazy" width={1280} height={720} />
                  <figcaption>
                    <strong>{t(`wiki.gallery.shots.${shot}.title` as TranslationKey)}</strong>
                    <span>{t(`wiki.gallery.shots.${shot}.text` as TranslationKey)}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="hn-band hn-band-news has-rule">
          <div className="hn-band-inner hn-split">
            <div className="hn-news">
              <header className="hn-section-head is-compact">
                <h2>{t("menu.newsTitle")}</h2>
              </header>
              <ul>
                {news.map((entry) => (
                  <li key={entry.id}>
                    <button className="hn-news-item" onClick={() => onNavigate("NOVIDADES")}>
                      {entry.dateIso && <time dateTime={entry.dateIso}>{formatDate(entry.dateIso, language)}</time>}
                      <span className="hn-news-title">{entry.title[language]}</span>
                      <span className="hn-news-desc">{entry.description[language]}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <button className="hn-link" onClick={() => onNavigate("NOVIDADES")}>
                {t("menu.newsAll")}
              </button>
            </div>

            <div className="hn-gates">
              <div className="hn-gate is-season" style={{ ["--gate-art" as string]: `url(${assetBase}sprites/ground/thumbs/${phase.biomeId.toLowerCase()}.webp)` }}>
                <h3>{t("menu.seasonLive", { number: status.seasonNumber })}</h3>
                <p>{t("menu.seasonCardBody", { theme: themeName })}</p>
                {status.seasonBestWave > 0 && <p>{t("menu.seasonCardBest", { score: seasonScore })}</p>}
                <p className="hn-gate-time">{t("season.endsIn", { time: formatDurationShort(status.timeRemainingMs) })}</p>
                <button className="hn-gold" onClick={() => onNavigate("SEASON")}>
                  {t("menu.seasonCardCta")}
                </button>
              </div>
              <div className="hn-gate">
                <h3>{t("nav.ranking")}</h3>
                <p>{t("menu.rankingCardBody")}</p>
                <button className="hn-link" onClick={() => onNavigate("RANKING")}>
                  {t("menu.rankingCardCta")}
                </button>
              </div>
              <div className="hn-gate">
                <h3>{t("nav.wiki")}</h3>
                <p>{t("wiki.subtitle")}</p>
                <button className="hn-link" onClick={() => onNavigate("WIKI")}>
                  {t("menu.wikiCardCta")}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="hn-footer">
        <div>
          <div className="hn-footer-mark">
            <BrandLogo height={26} />
          </div>
          <p>{t("menu.footerTagline")}</p>
        </div>
        <nav aria-label="HORDE NOVA">
          {(["SEASON", "BOSSES", "RANKING", "MARKETPLACE", "WIKI", "NOVIDADES", "FAQ", "CREATORS", "SUPPORT", "TERMS"] as const).map((view) => (
            <button key={view} onClick={() => onNavigate(view)} data-testid={`footer-${view}`}>
              {t(`nav.${view.toLowerCase()}` as TranslationKey)}
            </button>
          ))}
        </nav>
        <p className="hn-footer-rights">{t("menu.footerRights", { year: new Date().getFullYear() })}</p>
      </footer>
    </div>
  );
}

function formatDate(iso: string, language: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(language === "ptBR" ? "pt-BR" : "en-US", { day: "numeric", month: "short", year: "numeric" });
}

/** The real screenshots the Home shows (the same files the wiki gallery uses). */
const HOME_SHOTS = ["map", "forge", "city", "expeditions", "bestiary"] as const;

/** How many region bosses the Home lines up (the first regions a player meets). */
const HORDE_COUNT = 6;

/** A HORDA — the first region bosses; one plays large (its real battle clip), the others wait in a row. */
function HordeBand({ onNavigate }: { onNavigate: (view: NavView) => void }) {
  const { t } = useLanguage();
  const regions = useMemo(
    () =>
      PHASES.map((ph, i) => ({ ph, n: i + 1, boss: MAIN_BOSSES[ph.mainBossId] }))
        .filter((r): r is { ph: (typeof PHASES)[number]; n: number; boss: BossDefinition } => !!r.boss)
        .slice(0, HORDE_COUNT),
    [],
  );
  const [pick, setPick] = useState(0);
  const cur = regions[pick];
  if (!cur) return null;
  const name = (b: BossDefinition) => t(`bosses.${b.i18nKey}.name` as TranslationKey);
  return (
    <section className="hn-band hn-band-horde has-rule" aria-labelledby="hn-horde-title" data-testid="home-horde">
      <div className="hn-band-inner hn-horde">
        <div className="hn-horde-copy">
          <h2 id="hn-horde-title">{t("menu.hordeTitle")}</h2>
          <p className="hn-horde-body">{t("menu.hordeBody")}</p>
          <div className="hn-horde-now">
            <span>{t("menu.hordeRegion", { n: cur.n, region: t(`phases.${cur.ph.i18nKey}.name` as TranslationKey) })}</span>
            <strong>{name(cur.boss)}</strong>
            <p>
              <b>{t(`wiki.abilities.${cur.boss.ability}.name` as TranslationKey)}.</b> {t(`wiki.abilities.${cur.boss.ability}.description` as TranslationKey, { seconds: Math.round(cur.boss.abilityIntervalMs / 100) / 10 })}
            </p>
          </div>
          <button className="hn-gold" onClick={() => onNavigate("BOSSES")}>
            {t("menu.hordeCta")}
          </button>
        </div>
        <div className="hn-horde-stage">
          <video
            key={cur.boss.id}
            src={`${assetBase}bosses/${cur.boss.id}.mp4`}
            poster={`${assetBase}bosses/${cur.boss.id}.webp`}
            aria-label={name(cur.boss)}
            width={460}
            height={400}
            muted
            loop
            autoPlay
            playsInline
            preload="metadata"
            disablePictureInPicture
          />
        </div>
        <ul className="hn-horde-row">
          {regions.map((r, i) => (
            <li key={r.boss.id}>
              <button className={i === pick ? "is-on" : ""} onClick={() => setPick(i)} aria-pressed={i === pick} aria-label={t("menu.hordeShow", { name: name(r.boss) })}>
                <img src={`${assetBase}bosses/${r.boss.id}.webp`} alt="" loading="lazy" width={460} height={400} />
                <span>{name(r.boss)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Visual-stage levels (one per 10 levels) the preview climbs through on hover. */
/** Each tower's own light on its pedestal. */
const TOWER_TINT: Record<TowerType, string> = { IRONWOOD: "#8fcf63", INFERNO: "#ff8a3d", FROSTBORN: "#8fd8ff", STORMCALLER: "#b98cff" };

const STAGE_LEVELS = [1, 11, 21, 31, 41, 51, 60];
const PREVIEW_W = 260;
const PREVIEW_H = 290;

/** One tower column: the real tower art (climbing through its upgrade stages on hover), name, role, description. */
function TowerShowcase({ type }: { type: TowerType }) {
  const { t } = useLanguage();
  const [stage, setStage] = useState(STAGE_LEVELS.length - 1);
  const [playing, setPlaying] = useState(false);
  const level = STAGE_LEVELS[stage]!;

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setStage((s) => (s + 1) % STAGE_LEVELS.length), 520);
    return () => window.clearInterval(id);
  }, [playing]);


  return (
    <article
      className="hn-tower"
      style={{ ["--tc" as string]: TOWER_TINT[type] }}
      tabIndex={0}
      onPointerEnter={() => setPlaying(true)}
      onPointerLeave={() => {
        setPlaying(false);
        setStage(STAGE_LEVELS.length - 1);
      }}
      onFocus={() => setPlaying(true)}
      onBlur={() => {
        setPlaying(false);
        setStage(STAGE_LEVELS.length - 1);
      }}
    >
      <div className="hn-tower-stage">
        <Tower3DPortrait type={type} level={level} width={PREVIEW_W} height={PREVIEW_H} />
        <span className="hn-tower-level">{t("menu.towerLevel", { level })}</span>
      </div>
      <div className="hn-tower-text">
        <h3>{t(`towers.${type}.name` as TranslationKey)}</h3>
        <p className="hn-tower-role">{t(`towers.${type}.role` as TranslationKey)}</p>
        <p className="hn-tower-desc">{t(`towers.${type}.description` as TranslationKey)}</p>
      </div>
    </article>
  );
}

/** JOGUE DO SEU JEITO — where and how HORDE NOVA plays (every line is live in the game). */
const DEVICES: { id: "pc" | "phone" | "tablet" | "pad"; icon: ReactElement }[] = [
  { id: "pc", icon: (<><rect x="5" y="8" width="38" height="25" rx="2.5" /><path d="M17 41h14M24 33v8" /></>) },
  { id: "phone", icon: (<><rect x="15" y="4" width="18" height="40" rx="3.5" /><path d="M21.5 9h5M23 38.5h2" /></>) },
  { id: "tablet", icon: (<><rect x="8" y="5" width="32" height="38" rx="3.5" /><path d="M22 38.5h4" /></>) },
  { id: "pad", icon: (<><path d="M14 15h20c5.5 0 8.5 4 9.5 10l1.3 8.2c.6 3.6-3.3 6-6.1 3.7L33 32H15l-5.7 4.9c-2.8 2.3-6.7-.1-6.1-3.7L4.5 25C5.5 19 8.5 15 14 15Z" /><path d="M14 21v7M10.5 24.5h7" /><circle cx="33" cy="22.5" r="1.4" /><circle cx="37" cy="26.5" r="1.4" /></>) },
];

const HOME_CSS = `
/* ---------- bands: every section below the hero is a full-width band with real game art behind it ---------- */
.hn-band { position: relative; isolation: isolate; padding: clamp(72px, 11vh, 128px) clamp(20px, 6vw, 96px); }
.hn-band-inner { position: relative; max-width: 1200px; margin: 0 auto; }
.hn-band::before { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; }
/* the gold seam between bands, with the diamond the top bar also wears */
.hn-band.has-rule { border-top: 1px solid transparent; border-image: linear-gradient(90deg, transparent, rgba(232,176,75,0.55) 30%, rgba(232,176,75,0.55) 70%, transparent) 1; }
.hn-band.has-rule::after { content: ""; position: absolute; left: 50%; top: -6px; width: 11px; height: 11px; transform: translateX(-50%) rotate(45deg);
  background: var(--gold-hi); box-shadow: 0 0 12px rgba(247,220,156,0.75), 0 0 0 3px var(--night); }

/* JOGUE DO SEU JEITO — the devices box over the real battlefield */
.hn-band-devices { padding-top: clamp(40px, 6vh, 64px); }
.hn-band-devices::before { background: linear-gradient(180deg, var(--night) 0%, rgba(17,13,9,0.78) 22%, rgba(17,13,9,0.78) 78%, var(--night) 100%), var(--band-art) center / cover no-repeat; }
.hn-devices { position: relative; max-width: 1200px; margin: 0 auto; padding: clamp(26px, 3.4vw, 40px) clamp(20px, 3.4vw, 44px);
  border-radius: 18px; border: 1px solid rgba(232,176,75,0.42);
  background: radial-gradient(120% 140% at 0% 0%, rgba(232,176,75,0.12), transparent 55%), rgba(22,16,10,0.82);
  box-shadow: 0 0 0 1px rgba(0,0,0,0.4), 0 24px 60px rgba(0,0,0,0.55), inset 0 1px 0 rgba(247,220,156,0.14); }
.hn-devices::before { content: ""; position: absolute; left: 50%; top: -6px; width: 11px; height: 11px; background: var(--gold-hi); transform: translateX(-50%) rotate(45deg);
  box-shadow: 0 0 10px rgba(247,220,156,0.7), 0 0 0 3px #110d09; animation: amb-breathe 4.5s ease-in-out infinite; --night: #110d09; }
.hn-devices-head { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 8px 40px; align-items: end; margin-bottom: 26px; }
.hn-devices-head h2 { margin: 0; font-family: var(--display); font-weight: 700; font-size: clamp(32px, 3.8vw, 52px); line-height: 1.02; color: var(--bone); }
.hn-devices-head p { margin: 0; font-size: 16px; line-height: 1.6; color: #d9cdb6; max-width: 58ch; }
.hn-devices-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.hn-devices-list li { padding: 20px 18px 22px; border-radius: 12px; background: rgba(0,0,0,0.34); border: 1px solid var(--line); transition: border-color 200ms ease, transform 200ms ease; }
.hn-devices-list li:hover { border-color: rgba(232,176,75,0.5); transform: translateY(-2px); }
.hn-devices-list svg { width: 44px; height: 44px; fill: none; stroke: var(--gold-hi); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;
  filter: drop-shadow(0 0 6px rgba(232,176,75,0.45)); }
.hn-devices-list circle { fill: var(--gold-hi); stroke: none; }
.hn-devices-list h3 { margin: 10px 0 0; font-family: var(--display); font-weight: 700; font-size: 23px; color: var(--bone); }
.hn-devices-list p { margin: 6px 0 0; font-size: 14px; line-height: 1.6; color: #cdbfa6; }
.hn-devices-zoom { margin: 20px 0 0; padding-top: 16px; border-top: 1px solid var(--line); font-size: 14.5px; line-height: 1.6; color: var(--gold-hi); }
@media (max-width: 960px) {
  .hn-devices-head { grid-template-columns: 1fr; }
  .hn-devices-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 520px) { .hn-devices-list { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { .hn-devices::before { animation: none; } }

.hn-home {
  --night: #110d09;
  --night-2: #18120c;
  --panel: #1f1810;
  --line: rgba(232, 176, 75, 0.16);
  --gold: #e8b04b;
  --gold-hi: #f7dc9c;
  --bone: #efe5d2;
  --ash: #a8987f;
  --display: "Cormorant Garamond", Georgia, "Times New Roman", serif;
  position: relative;
  width: 100%;
  height: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  background: var(--night);
  color: var(--bone);
  scroll-behavior: smooth;
}
.hn-home button { font: inherit; color: inherit; }
.hn-home :focus-visible { outline: 2px solid var(--gold-hi); outline-offset: 3px; }

/* ---------- hero ---------- */
.hn-hero { position: relative; height: 100vh; min-height: 560px; overflow: hidden; }
.hn-hero-shade {
  position: absolute; inset: 0; pointer-events: none;
  background:
    linear-gradient(90deg, rgba(17,13,9,0.92) 0%, rgba(17,13,9,0.72) 28%, rgba(17,13,9,0.18) 55%, rgba(17,13,9,0) 70%),
    linear-gradient(180deg, rgba(17,13,9,0.55) 0%, rgba(17,13,9,0) 16%, rgba(17,13,9,0) 70%, var(--night) 100%);
}
.hn-hero-flash {
  position: absolute; inset: 0; pointer-events: none; opacity: 0; z-index: 4;
  background: radial-gradient(circle at 70% 70%, rgba(255,240,205,0.95), rgba(40,26,12,1) 75%);
  transition: opacity ${TRANSITION_DURATION_MS}ms cubic-bezier(0.6, 0, 0.9, 0.5);
}
.hn-hero.is-entering .hn-hero-flash { opacity: 1; }
.hn-hero-nav { position: absolute; top: 0; left: 0; right: 0; z-index: 6; }
.hn-hero-copy, .hn-scene { transition: opacity 300ms ease-out; }
.hn-hero.is-entering .hn-hero-copy, .hn-hero.is-entering .hn-scene, .hn-hero.is-entering .hn-hero-nav { opacity: 0; pointer-events: none; }

.hn-hero-copy {
  position: absolute; z-index: 2;
  left: clamp(20px, 6vw, 96px); bottom: clamp(48px, 11vh, 120px);
  width: min(720px, calc(100% - 40px));
}
.hn-boss { position: absolute; z-index: 3; right: clamp(20px, 4vw, 64px); top: clamp(84px, 12vh, 120px); }
.hn-hero.is-entering .hn-boss { opacity: 0; pointer-events: none; }
.hn-boss-m { display: none; }
@media (max-width: 1000px), (max-height: 760px) { .hn-boss { display: none; } .hn-boss-m { display: block; padding: 28px clamp(20px, 6vw, 96px) 0; } }
.hn-season-pill {
  display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px 10px;
  padding: 7px 14px 7px 12px; margin-bottom: 22px;
  background: rgba(24,18,12,0.84); border: 1px solid var(--line); border-radius: 999px;
  font-size: 13px; cursor: pointer; text-align: left;
}
.hn-season-pill:hover { border-color: rgba(232,176,75,0.5); }
.hn-season-dot { width: 7px; height: 7px; border-radius: 50%; background: #7fd18b; box-shadow: 0 0 0 3px rgba(127,209,139,0.18); }
.hn-season-live { font-weight: 600; color: var(--bone); }
.hn-season-meta { color: var(--ash); }

.hn-wordmark {
  margin: 0; height: clamp(54px, 7.6vw, 118px); max-width: 100%;
  filter: drop-shadow(0 12px 28px rgba(0,0,0,0.55));
}
.hn-wordmark img { max-width: 100%; object-fit: contain; object-position: left center; }
.hn-tagline {
  margin: 14px 0 0; font-family: var(--display); font-weight: 600; font-style: italic;
  font-size: clamp(20px, 2.2vw, 28px); color: var(--gold-hi); letter-spacing: 0.01em;
}
.hn-pitch { margin: 10px 0 0; max-width: 46ch; font-size: clamp(14px, 1.2vw, 16px); line-height: 1.6; color: #d9cdb6; }

.hn-cta-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
.hn-platforms { margin: 18px 0 0; display: grid; gap: 8px; }
.hn-platforms ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.hn-platforms li { display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px 6px 9px; border-radius: 999px; font-size: 14px; font-weight: 600; color: var(--bone);
  background: rgba(20,14,8,0.86); border: 1px solid rgba(232,176,75,0.5); box-shadow: 0 0 12px rgba(232,176,75,0.12); }
.hn-platforms svg { flex: none; width: 20px; height: 20px; fill: none; stroke: var(--gold-hi); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.hn-platforms circle { fill: var(--gold-hi); stroke: none; }
.hn-platforms span { font-size: 13.5px; line-height: 1.45; color: #d6c8ad; text-shadow: 0 1px 6px rgba(0,0,0,0.8); }
.hn-play {
  position: relative; padding: 16px 36px; border-radius: 8px; cursor: pointer;
  border: 1px solid #e8b04b; color: #fff2c9 !important; font-weight: 800; letter-spacing: 0.04em;
  background: linear-gradient(180deg, #e2313f 0%, #b3121f 55%, #7d0a14 100%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.28), inset 0 0 0 1px rgba(0,0,0,0.35), 0 0 26px rgba(226,49,63,0.45), 0 3px 0 #3d0508;
  text-shadow: 0 1px 2px rgba(0,0,0,0.6);
  transition: transform 140ms ease, box-shadow 140ms ease, filter 140ms ease;
  font-size: 16px !important;
}
.hn-play:hover { transform: translateY(-1px); filter: brightness(1.15); box-shadow: inset 0 1px 0 rgba(255,255,255,0.3), inset 0 0 0 1px rgba(0,0,0,0.35), 0 0 38px rgba(226,49,63,0.7), 0 3px 0 #3d0508; }
.hn-play:active { transform: translateY(1px); }
.hn-ghost {
  padding: 15px 24px; border-radius: 10px; cursor: pointer;
  background: rgba(24,18,12,0.72); border: 1px solid rgba(239,229,210,0.28);
  font-size: 15px; font-weight: 600;
  transition: border-color 140ms ease, background 140ms ease;
}
.hn-ghost:hover { border-color: rgba(239,229,210,0.6); background: rgba(40,30,18,0.7); }

.hn-stats { display: flex; flex-wrap: wrap; gap: 0; margin: 34px 0 0; padding: 0; }
.hn-stats > div { padding: 0 22px; border-left: 1px solid var(--line); }
.hn-stats > div:first-child { padding-left: 0; border-left: none; }
.hn-stats dt { font-size: 12px; color: var(--ash); }
.hn-stats dd { margin: 2px 0 0; font-family: var(--display); font-weight: 700; font-size: 30px; line-height: 1; color: var(--bone); font-variant-numeric: lining-nums tabular-nums; }
.hn-stats dd small { font-size: 16px; color: var(--ash); font-weight: 600; }
@media (max-width: 560px) {
  .hn-stats { display: grid; grid-template-columns: 1fr 1fr; row-gap: 16px; }
  .hn-stats > div { padding: 0 0 0 16px; }
  .hn-stats > div:nth-child(odd) { padding-left: 0; border-left: none; }
  .hn-stats dd { font-size: 26px; }
}

.hn-scene {
  position: absolute; z-index: 2; right: clamp(20px, 4vw, 56px); bottom: clamp(36px, 7vh, 72px);
  text-align: right; max-width: 320px;
  text-shadow: 0 1px 2px rgba(0,0,0,0.9), 0 0 18px rgba(0,0,0,0.6);
}
.hn-scene-phase { font-size: 12px; color: var(--gold-hi); }
.hn-scene-name { font-family: var(--display); font-weight: 700; font-size: 26px; line-height: 1.1; }
.hn-scene-tag { font-size: 13px; color: #d9cdb6; margin-top: 2px; }
.hn-scene-dots { display: flex; justify-content: flex-end; gap: 6px; margin-top: 12px; }
.hn-scene-dot { width: 28px; height: 14px; padding: 5px 0; background: none; border: none; cursor: pointer; }
.hn-scene-dot span { display: block; height: 3px; border-radius: 2px; background: rgba(239,229,210,0.3); position: relative; overflow: hidden; }
.hn-scene-dot:hover span { background: rgba(239,229,210,0.55); }
.hn-scene-dot.is-active span::after {
  content: ""; position: absolute; inset: 0; background: var(--gold-hi);
  transform-origin: left; animation: hn-progress linear forwards; animation-duration: inherit;
}
@keyframes hn-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }

/* ---------- body ---------- */
.hn-body { position: relative; }
.hn-section-head { max-width: 680px; margin-bottom: 40px; }
.hn-section-head.is-compact { margin-bottom: 20px; }
.hn-section-head h2, .hn-horde-copy h2 { margin: 0; font-family: var(--display); font-weight: 700; font-size: clamp(36px, 4.4vw, 60px); line-height: 1.02; color: var(--bone); text-shadow: 0 4px 24px rgba(0,0,0,0.6); }
.hn-section-head p { margin: 14px 0 0; font-size: 16.5px; line-height: 1.65; color: #c9bba1; max-width: 60ch; }
.hn-head-row { max-width: none; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 18px 40px; }
.hn-head-row > div { max-width: 680px; }
.hn-gold { align-self: flex-start; padding: 13px 24px; border-radius: 10px; cursor: pointer; font-weight: 700; font-size: 15px; color: #1a0f04 !important;
  border: 1px solid #f4cf7a; background: linear-gradient(180deg, #f7d88c, #d9a441); box-shadow: 0 0 22px rgba(232,176,75,0.28), inset 0 1px 0 rgba(255,255,255,0.45);
  transition: filter 140ms ease, transform 140ms ease; }
.hn-gold:hover { filter: brightness(1.08); transform: translateY(-1px); }

/* the towers, each on its own lit pedestal, over the forest floor */
.hn-band-towers::before { background: radial-gradient(90% 70% at 50% 40%, rgba(17,13,9,0.72), rgba(17,13,9,0.95) 75%), linear-gradient(180deg, var(--night), rgba(17,13,9,0) 18%, rgba(17,13,9,0) 82%, var(--night)), var(--band-art) center / cover no-repeat; }
.hn-towers { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; }
.hn-tower { --tc: var(--gold); outline: none; position: relative; overflow: hidden; border-radius: 16px;
  border: 1px solid color-mix(in srgb, var(--tc) 34%, transparent);
  background: radial-gradient(90% 60% at 50% 0%, color-mix(in srgb, var(--tc) 14%, transparent), transparent 70%), linear-gradient(180deg, #1a140d, #110c08);
  box-shadow: 0 18px 44px rgba(0,0,0,0.5); transition: border-color 220ms ease, box-shadow 220ms ease, transform 220ms ease; }
.hn-tower::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: linear-gradient(90deg, transparent, var(--tc), transparent); opacity: 0.85; }
.hn-tower:hover, .hn-tower:focus-visible { transform: translateY(-3px); border-color: color-mix(in srgb, var(--tc) 70%, transparent);
  box-shadow: 0 22px 50px rgba(0,0,0,0.55), 0 0 36px color-mix(in srgb, var(--tc) 28%, transparent); }
.hn-tower-stage { position: relative; display: flex; justify-content: center; align-items: flex-end; height: 290px;
  background: radial-gradient(ellipse 52% 16% at 50% 90%, color-mix(in srgb, var(--tc) 55%, transparent), transparent 70%),
    radial-gradient(ellipse 60% 50% at 50% 62%, color-mix(in srgb, var(--tc) 18%, transparent), transparent 72%); }
.hn-tower-level { position: absolute; top: 14px; right: 16px; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; color: var(--bone);
  background: rgba(0,0,0,0.45); border: 1px solid color-mix(in srgb, var(--tc) 45%, transparent); font-variant-numeric: tabular-nums; }
.hn-tower-text { padding: 18px 22px 24px; border-top: 1px solid color-mix(in srgb, var(--tc) 22%, transparent); }
.hn-tower h3 { margin: 0; font-family: var(--display); font-weight: 700; font-size: 30px; line-height: 1.05; color: var(--bone); }
.hn-tower-role { margin: 6px 0 0; font-size: 13px; font-weight: 600; color: color-mix(in srgb, var(--tc) 75%, #fff3d6); }
.hn-tower-desc { margin: 10px 0 0; font-size: 14px; line-height: 1.6; color: #b9ab92; }

/* A HORDA */
.hn-band-horde::before { background: radial-gradient(60% 80% at 72% 45%, rgba(140,24,36,0.32), transparent 70%), radial-gradient(40% 60% at 15% 90%, rgba(90,40,150,0.18), transparent 70%), #0c0907; }
.hn-horde { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 28px clamp(32px, 5vw, 72px); align-items: center; }
.hn-horde-body { margin: 14px 0 0; font-size: 16.5px; line-height: 1.65; color: #c9bba1; max-width: 52ch; }
.hn-horde-now { margin: 26px 0 26px; padding: 18px 20px; border-left: 3px solid #d9414e; border-radius: 0 12px 12px 0; background: linear-gradient(90deg, rgba(160,30,44,0.18), rgba(160,30,44,0.03)); }
.hn-horde-now span { display: block; font-size: 13px; color: #f0a0a6; }
.hn-horde-now strong { display: block; margin-top: 4px; font-family: var(--display); font-weight: 700; font-size: clamp(28px, 2.8vw, 38px); line-height: 1.05; color: #fff1dc; }
.hn-horde-now p { margin: 8px 0 0; font-size: 14px; line-height: 1.6; color: #cdbfa6; }
.hn-horde-now b { color: var(--bone); }
.hn-horde-stage { position: relative; border-radius: 20px; overflow: hidden; aspect-ratio: 460 / 400; background: #000;
  border: 1px solid rgba(217,65,78,0.45); box-shadow: 0 30px 70px rgba(0,0,0,0.65), 0 0 60px rgba(200,40,55,0.22); }
.hn-horde-stage::after { content: ""; position: absolute; inset: 0; pointer-events: none; box-shadow: inset 0 0 80px rgba(0,0,0,0.75); }
.hn-horde-stage video { display: block; width: 100%; height: 100%; object-fit: cover; }
.hn-horde-row { grid-column: 1 / -1; list-style: none; margin: 8px 0 0; padding: 0; display: grid; grid-template-columns: repeat(${HORDE_COUNT}, minmax(0, 1fr)); gap: 12px; }
.hn-horde-row button { position: relative; display: block; width: 100%; padding: 0; border-radius: 12px; overflow: hidden; cursor: pointer; background: #000;
  border: 1px solid rgba(239,229,210,0.14); transition: border-color 180ms ease, transform 180ms ease, box-shadow 180ms ease; }
.hn-horde-row img { display: block; width: 100%; aspect-ratio: 460 / 400; object-fit: cover; opacity: 0.72; transition: opacity 180ms ease; }
.hn-horde-row span { position: absolute; left: 0; right: 0; bottom: 0; padding: 18px 10px 8px; font-family: var(--display); font-weight: 700; font-size: 16px; line-height: 1.1; text-align: left;
  background: linear-gradient(180deg, transparent, rgba(0,0,0,0.88)); }
.hn-horde-row button:hover { border-color: rgba(217,65,78,0.6); transform: translateY(-2px); }
.hn-horde-row button:hover img, .hn-horde-row button.is-on img { opacity: 1; }
.hn-horde-row button.is-on { border-color: #e2505c; box-shadow: 0 0 0 1px #e2505c, 0 0 24px rgba(226,80,92,0.35); }

/* the sixteen worlds */
.hn-band-worlds::before { background: radial-gradient(80% 60% at 50% 0%, rgba(232,176,75,0.07), transparent 70%), var(--night); }
.hn-worlds { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.hn-world { position: relative; aspect-ratio: 5 / 3; border-radius: 12px; overflow: hidden; background: var(--panel); border: 1px solid rgba(239,229,210,0.1);
  box-shadow: 0 12px 30px rgba(0,0,0,0.4); transition: border-color 220ms ease, transform 220ms ease; }
.hn-world:hover { border-color: rgba(232,176,75,0.55); transform: translateY(-2px); }
.hn-world-img { position: absolute; inset: 0; background-size: cover; background-position: center; transition: transform 600ms ease; }
.hn-world:hover .hn-world-img { transform: scale(1.06); }
.hn-world::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(17,13,9,0) 35%, rgba(17,13,9,0.94) 100%); }
.hn-world-text { position: absolute; z-index: 1; left: 14px; right: 14px; bottom: 12px; display: grid; grid-template-columns: auto 1fr; column-gap: 10px; align-items: baseline; }
.hn-world-num { grid-row: span 2; font-family: var(--display); font-weight: 700; font-size: 34px; line-height: 1; color: var(--gold-hi); font-variant-numeric: lining-nums; text-shadow: 0 0 14px rgba(232,176,75,0.45); }
.hn-world-name { font-family: var(--display); font-weight: 700; font-size: 20px; line-height: 1.1; }
.hn-world-waves { font-size: 12px; color: #b9ab92; }

/* POR DENTRO DO JOGO */
.hn-band-gallery::before { background: #0e0b08; }
.hn-gallery { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: auto auto; gap: 14px; }
.hn-shot { position: relative; margin: 0; border-radius: 14px; overflow: hidden; background: #000; border: 1px solid rgba(239,229,210,0.12); box-shadow: 0 16px 40px rgba(0,0,0,0.5); }
.hn-shot:first-child { grid-row: span 2; }
.hn-shot img { display: block; width: 100%; height: 100%; aspect-ratio: 16 / 9; object-fit: cover; transition: transform 600ms ease; }
.hn-shot:hover img { transform: scale(1.04); }
.hn-shot figcaption { position: absolute; left: 0; right: 0; bottom: 0; padding: 36px 16px 14px; display: grid; gap: 2px; background: linear-gradient(180deg, transparent, rgba(8,6,4,0.94)); }
.hn-shot strong { font-family: var(--display); font-weight: 700; font-size: 21px; line-height: 1.1; color: var(--bone); }
.hn-shot span { font-size: 13px; line-height: 1.5; color: #c9bba1; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.hn-shot:not(:first-child) span { display: none; }
.hn-shot:first-child strong { font-size: 28px; }

/* novidades + the doors to Season, Ranking and Wiki */
.hn-band-news::before { background: radial-gradient(70% 60% at 80% 20%, rgba(232,176,75,0.07), transparent 70%), var(--night); }
.hn-split { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 72px); align-items: start; }
.hn-news ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.hn-news-item { display: grid; gap: 6px; width: 100%; padding: 18px 22px; text-align: left; cursor: pointer; border-radius: 12px;
  background: #16110b; border: 1px solid rgba(239,229,210,0.1); border-left: 3px solid rgba(232,176,75,0.55); transition: border-color 180ms ease, background 180ms ease; }
.hn-news-item:hover { background: #1c150d; border-color: rgba(232,176,75,0.4); border-left-color: var(--gold-hi); }
.hn-news-item time { font-size: 12.5px; color: var(--gold); }
.hn-news-title { font-family: var(--display); font-weight: 700; font-size: 23px; line-height: 1.15; color: var(--bone); }
.hn-news-item:hover .hn-news-title { color: var(--gold-hi); }
.hn-news-desc { font-size: 14px; line-height: 1.6; color: #b9ab92; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.hn-link { margin-top: 16px; padding: 0; background: none; border: none; cursor: pointer; color: var(--gold) !important; font-weight: 700; font-size: 14.5px; text-decoration: underline; text-decoration-color: rgba(232,176,75,0.4); text-underline-offset: 4px; }
.hn-link:hover { color: var(--gold-hi) !important; text-decoration-color: var(--gold-hi); }

.hn-gates { display: grid; gap: 12px; align-content: start; }
.hn-gate { padding: 20px 22px; border-radius: 12px; background: #16110b; border: 1px solid rgba(239,229,210,0.1); }
.hn-gate h3 { margin: 0; font-family: var(--display); font-weight: 700; font-size: 25px; color: var(--bone); }
.hn-gate p { margin: 8px 0 0; font-size: 14px; line-height: 1.6; color: #b9ab92; }
.hn-gate .hn-link { margin-top: 12px; }
.hn-gate.is-season { position: relative; overflow: hidden; isolation: isolate; padding: 26px 24px 24px; border: 1px solid rgba(232,176,75,0.5); box-shadow: 0 18px 44px rgba(0,0,0,0.5), 0 0 30px rgba(232,176,75,0.12); }
.hn-gate.is-season::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgba(20,14,8,0.96) 30%, rgba(20,14,8,0.6)), var(--gate-art) center / cover; }
.hn-gate.is-season h3 { font-size: 30px; color: var(--gold-hi); }
.hn-gate-time { color: var(--gold-hi) !important; font-weight: 600; }
.hn-gate.is-season .hn-gold { margin-top: 18px; }

.hn-footer {
  width: min(1200px, calc(100% - 2 * clamp(20px, 6vw, 96px))); margin: 0 auto; padding: 40px 0 44px;
  border-top: 1px solid var(--line);
  display: grid; grid-template-columns: 1fr auto; gap: 18px 32px; align-items: start;
}
.hn-footer-mark { display: flex; }
.hn-footer p { margin: 6px 0 0; font-size: 13px; color: var(--ash); }
.hn-footer nav { display: flex; flex-wrap: wrap; gap: 6px 22px; }
.hn-footer nav button { padding: 4px 0; background: none; border: none; cursor: pointer; font-size: 14px; color: #d9cdb6; }
.hn-footer nav button:hover { color: var(--gold-hi); }
.hn-footer-rights { grid-column: 1 / -1; font-size: 12px !important; }

@media (max-width: 1000px) {
  .hn-towers { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hn-worlds { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .hn-split, .hn-horde { grid-template-columns: 1fr; }
  .hn-horde-row { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .hn-gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hn-shot:first-child { grid-column: 1 / -1; grid-row: auto; }
}
@media (max-width: 720px) {
  .hn-hero-shade {
    background: linear-gradient(180deg, rgba(17,13,9,0.6) 0%, rgba(17,13,9,0.05) 22%, rgba(17,13,9,0.35) 45%, rgba(17,13,9,0.9) 70%, var(--night) 100%);
  }
  .hn-hero-copy { bottom: 40px; }
  .hn-scene { top: 108px; bottom: auto; right: 16px; max-width: 60%; }
  .hn-scene-tag { display: none; }
  .hn-scene-name { font-size: 20px; }
  .hn-stats > div { padding: 0 14px; }
  .hn-stats dd { font-size: 24px; }
  .hn-worlds { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .hn-band { padding-top: 64px; padding-bottom: 64px; }
  .hn-horde-row { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .hn-horde-row span { font-size: 13px; padding: 14px 6px 6px; }
  .hn-world-num { font-size: 24px; }
  .hn-world-name { font-size: 16px; }
  .hn-footer { grid-template-columns: 1fr; }
}
@media (max-width: 480px) {
  /* phones: the hero copy fills the screen, so the scene caption would sit on top of it */
  .hn-scene { display: none; }
  .hn-towers { grid-template-columns: 1fr; }
  .hn-gallery { grid-template-columns: 1fr; }
  .hn-shot span { display: none; }
  .hn-cta-row > button { flex: 1 1 auto; }
}
@media (prefers-reduced-motion: reduce) {
  .hn-home { scroll-behavior: auto; }
  .hn-world-img, .hn-play, .hn-hero-flash { transition: none; }
  .hn-scene-dot.is-active span::after { animation: none; transform: none; }
}
`;
