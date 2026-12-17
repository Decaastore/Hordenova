import { lazyScreen } from "./app/lazyScreen";
import { UpdateNotice } from "./ui/UpdateNotice";
import { Suspense, useEffect, useState, useTransition } from "react";
import { startTelemetry, trackView } from "./telemetry/gameTelemetry";
import { GamepadCursor } from "./ui/GamepadCursor";
import { startScrollReveal } from "./ui/scrollReveal";
import { startCloud } from "@/net/cloud";
import { MainMenu } from "./screens/MainMenu";
import type { GameMode } from "./screens/GameScreen";
import { syncSeasonIfNeeded } from "./engine/AscensionManager";
import { LanguageProvider } from "./i18n/LanguageContext";
import { audioManager } from "./audio/AudioManager";
import type { NavView } from "./ui/TopNav";

/**
 * Every screen but the Home is loaded when it is first opened (its own file),
 * so the first visit downloads and starts only what the Home needs — the
 * rest of the game no longer freezes the first seconds on a phone. The Play
 * page and the battle are fetched in the background right after the Home
 * settles, so "Jogar" opens at once.
 */
const AccountScreen = lazyScreen(() => import("./screens/AccountScreen").then((m) => ({ default: m.AccountScreen })));
const DuelScreen = lazyScreen(() => import("./screens/DuelScreen").then((m) => ({ default: m.DuelScreen })));
const ColossusScreen = lazyScreen(() => import("./screens/ColossusScreen").then((m) => ({ default: m.ColossusScreen })));
const GameScreen = lazyScreen(() => import("./screens/GameScreen").then((m) => ({ default: m.GameScreen })));
const SeasonScreen = lazyScreen(() => import("./screens/SeasonScreen").then((m) => ({ default: m.SeasonScreen })));
const RankingScreen = lazyScreen(() => import("./screens/RankingScreen").then((m) => ({ default: m.RankingScreen })));
const WikiScreen = lazyScreen(() => import("./screens/WikiScreen").then((m) => ({ default: m.WikiScreen })));
const NovidadesScreen = lazyScreen(() => import("./screens/NovidadesScreen").then((m) => ({ default: m.NovidadesScreen })));
const SupportScreen = lazyScreen(() => import("./screens/SupportScreen").then((m) => ({ default: m.SupportScreen })));
const BossesScreen = lazyScreen(() => import("./screens/BossesScreen").then((m) => ({ default: m.BossesScreen })));
const TermsScreen = lazyScreen(() => import("./screens/TermsScreen").then((m) => ({ default: m.TermsScreen })));
const FaqScreen = lazyScreen(() => import("./screens/FaqScreen").then((m) => ({ default: m.FaqScreen })));
const MarketplaceScreen = lazyScreen(() => import("./screens/MarketplaceScreen").then((m) => ({ default: m.MarketplaceScreen })));
const StoreScreen = lazyScreen(() => import("./screens/StoreScreen").then((m) => ({ default: m.StoreScreen })));
const CreatorsScreen = lazyScreen(() => import("./screens/CreatorsScreen").then((m) => ({ default: m.CreatorsScreen })));
const AdminScreen = lazyScreen(() => import("./screens/AdminScreen").then((m) => ({ default: m.AdminScreen })));
const PassScreen = lazyScreen(() => import("./screens/PassScreen").then((m) => ({ default: m.PassScreen })));

/** Fetches the Play page and the battle once the Home is up, so opening them doesn't wait for a download. */
function prefetchPlay(): void {
  void import("./screens/SeasonScreen");
  void import("./screens/GameScreen");
  // ABRIR O MAPA SEM TRAVAR — the map the player stopped on: its ground pictures decoded and prepared ahead
  void Promise.all([import("./rendering/groundBakes"), import("./rendering/biomes"), import("./config/phaseConfig"), import("./engine/SaveSystem")])
    .then(([gb, bi, ph, sv]) => {
      const wave = Math.max(1, sv.loadSave().currentWave || 1);
      gb.warmGroundBake(bi.getBiome(ph.getPhaseForWave(wave).biomeId));
    })
    .catch(() => {});
}

/**
 * NO BLACK FLASH — the rest of the site's pages, fetched quietly one by one
 * while the player is on the Home, so the first click on any of them opens
 * at once. Skipped when the browser asks to save data.
 */
const SITE_PAGES: ReadonlyArray<() => Promise<unknown>> = [
  () => import("./screens/RankingScreen"),
  () => import("./screens/WikiScreen"),
  () => import("./screens/NovidadesScreen"),
  () => import("./screens/BossesScreen"),
  () => import("./screens/StoreScreen"),
  () => import("./screens/PassScreen"),
  () => import("./screens/AccountScreen"),
  () => import("./screens/FaqScreen"),
  () => import("./screens/SupportScreen"),
  () => import("./screens/TermsScreen"),
  () => import("./screens/MarketplaceScreen"),
  () => import("./screens/DuelScreen"),
  () => import("./screens/CreatorsScreen"),
  () => import("./screens/ColossusScreen"),
];

function prefetchSite(): () => void {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return () => {};
  let i = 0;
  let timer = 0;
  let off = false;
  const idle = (fn: () => void) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(fn, { timeout: 2000 });
    else window.setTimeout(fn, 200);
  };
  const next = () => {
    if (off || i >= SITE_PAGES.length) return;
    const load = SITE_PAGES[i++]!;
    void load().catch(() => {}).finally(() => {
      timer = window.setTimeout(() => idle(next), 150);
    });
  };
  timer = window.setTimeout(() => idle(next), 4000);
  return () => {
    off = true;
    window.clearTimeout(timer);
  };
}


type View = NavView | "GAME" | "DUEL" | "COLOSSUS" | "ADMIN";

// SFX/music settings are restored onto AudioManager in main.tsx, before
// this component (or anything under it) ever renders — see that file's
// comment for why doing it in a useEffect here would be too late.

export default function App() {
  // the owner's admin panel opens only from its own address (hordenova.vercel.app/?admin), never from a link on the site
  const [view, setViewNow] = useState<View>(() => (typeof window !== "undefined" && /(^|[?&#])admin\b/.test(window.location.search + window.location.hash) ? "ADMIN" : "HOME"));
  // NO BLACK FLASH — moving to a page whose code is still downloading keeps the current page on screen
  // (with a thin bar at the top) until the new one is ready, instead of blanking the whole screen.
  const [pending, beginTransition] = useTransition();
  const setView = (next: View) => beginTransition(() => setViewNow(next));
  // MODO ETERNO — which castle the game screen plays.
  const [mode, setMode] = useState<GameMode>("SEASON");
  const playSeason = () => {
    setMode("SEASON");
    setView("GAME");
  };
  const [openMerchant, setOpenMerchant] = useState(false);
  const [huntSeq, setHuntSeq] = useState(0);
  const playEternal = (merchant = false) => {
    // a Season that ended joins the Eternal castle before that castle is opened
    syncSeasonIfNeeded();
    setOpenMerchant(merchant);
    setMode("ETERNAL");
    setView("GAME");
  };

  const navigate = (next: NavView) => setView(next);

  // MÚSICA GLOBAL spec sections 18-21: the ambient track is now a property
  // of the whole app's lifetime, not of any one screen — App itself never
  // unmounts as `view` changes (only the screen it renders conditionally
  // below does), so this is the one place its lifecycle can live without
  // restarting/duplicating on every navigation.
  //
  // Two effects, deliberately separate:
  //   1. The first-gesture fallback listeners are attached ONCE for the
  //      app's entire lifetime (empty deps) — attaching them per-navigation
  //      would mean a gesture on a later screen no longer does anything
  //      useful (they're `{ once: true }`, so they'd already have fired and
  //      detached after the very first interaction on Home).
  //   2. The play/stop decision re-runs whenever `view` changes: every
  //      non-gameplay screen wants the track playing (a true autoplay
  //      attempt on first mount, an idempotent resume — see
  //      AudioManager.playAmbientMusic's own doc comment — on every later
  //      navigation back to one), while entering actual GAME stops it
  //      (gameplay gets its own future track per spec section 24, and
  //      today simply has none — see GameScreen.tsx's SFX-only audio use).
  // CONTA ONLINE — restores a remembered session; does nothing while the server isn't configured
  useEffect(() => startCloud(), []);
  // the site's sections rise in softly the first time they scroll into view
  useEffect(() => startScrollReveal(), []);
  // the admin panel's numbers: anonymous game events, queued here and sent once the online server is on
  useEffect(() => startTelemetry(), []);
  useEffect(() => trackView(view), [view]);
  // a creator's link (?criador=CODE): an account that supports nobody yet starts supporting that creator
  useEffect(() => {
    void import("./engine/CreatorService").then((m) => m.captureCreatorLink());
  }, []);

  useEffect(() => {
    const startMusic = () => {
      audioManager.unlock();
      audioManager.playAmbientMusic();
    };
    window.addEventListener("pointerdown", startMusic, { once: true });
    window.addEventListener("keydown", startMusic, { once: true });
    return () => {
      window.removeEventListener("pointerdown", startMusic);
      window.removeEventListener("keydown", startMusic);
    };
  }, []);

  useEffect(() => {
    if (view === "GAME") {
      audioManager.stopMusic();
    } else {
      // the Duel and the Global Boss have their own music; every other screen plays the site theme
      audioManager.playAmbientMusic(view === "DUEL" ? "duel" : view === "COLOSSUS" ? "colossus" : "home");
    }
  }, [view]);

  useEffect(() => {
    const t = window.setTimeout(prefetchPlay, 2500);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => prefetchSite(), []);

  return (
    <LanguageProvider>
      <GamepadCursor />
      <UpdateNotice inBattle={view === "GAME"} />
      {pending && <div className="nav-pending" role="progressbar" aria-label="…" />}
      <Suspense fallback={<div className="screen-loading" aria-busy="true" />}>
      {view === "GAME" ? (
        <GameScreen
          key={`${mode}-${huntSeq}`}
          mode={mode}
          openMerchant={mode === "ETERNAL" && openMerchant}
          onExitToMenu={() => setView("HOME")}
          onOpenStore={() => setView("STORE")}
          onStartHunt={() => {
            // CAÇADA — the hunt castle was set up; (re)mount the game on it
            setHuntSeq((n) => n + 1);
            setMode("HUNT");
          }}
          onEndHunt={() => {
            setHuntSeq((n) => n + 1);
            setMode("SEASON");
          }}
        />
      ) : view === "DUEL" ? (
        <DuelScreen onExit={() => setView("SEASON")} />
      ) : view === "COLOSSUS" ? (
        <ColossusScreen onExit={() => setView("SEASON")} />
      ) : view === "SEASON" || view === "MODES" ? (
        // CORREÇÃO DE REQUISITOS (SEASON COMPETITIVA) — the ONLY "JOGAR"
        // that goes straight into gameplay: the player is already looking
        // at the current Season (name/theme/timer/best/ranking) before this
        // fires, satisfying the required HOME -> JOGAR -> SEASON ATUAL ->
        // INICIAR/CONTINUAR RUN -> GAMEPLAY flow.
        <SeasonScreen onNavigate={navigate} focusModes={view === "MODES"} onPlay={playSeason} onPlayEternal={() => playEternal()} onOpenEternalMerchant={() => playEternal(true)} onPlayDuel={() => setView("DUEL")} onPlayColossus={() => setView("COLOSSUS")} onPlayHunt={() => { setHuntSeq((n) => n + 1); setMode("HUNT"); setView("GAME"); }} />
      ) : view === "RANKING" ? (
        <RankingScreen onNavigate={navigate} onPlay={() => setView("SEASON")} />
      ) : view === "WIKI" ? (
        <WikiScreen onNavigate={navigate} onPlay={() => setView("SEASON")} />
      ) : view === "NOVIDADES" ? (
        <NovidadesScreen onNavigate={navigate} onPlay={() => setView("SEASON")} />
      ) : view === "BOSSES" ? (
        <BossesScreen onNavigate={navigate} onPlay={() => setView("SEASON")} onPlayColossus={() => setView("COLOSSUS")} />
      ) : view === "FAQ" ? (
        <FaqScreen onNavigate={navigate} onPlay={() => setView("SEASON")} />
      ) : view === "TERMS" ? (
        <TermsScreen onNavigate={navigate} onPlay={() => setView("SEASON")} />
      ) : view === "SUPPORT" ? (
        <SupportScreen onNavigate={navigate} onPlay={() => setView("SEASON")} />
      ) : view === "ACCOUNT" ? (
        <AccountScreen onNavigate={navigate} onPlay={() => setView("SEASON")} />
      ) : view === "STORE" ? (
        <StoreScreen onNavigate={navigate} onPlay={() => setView("SEASON")} />
      ) : view === "PASS" ? (
        <PassScreen onNavigate={navigate} onPlay={() => setView("SEASON")} />
      ) : view === "CREATORS" ? (
        <CreatorsScreen onNavigate={navigate} onPlay={() => setView("SEASON")} />
      ) : view === "ADMIN" ? (
        <AdminScreen onExit={() => setView("HOME")} onOpenAccount={() => setView("ACCOUNT")} />
      ) : view === "MARKETPLACE" ? (
        <MarketplaceScreen onNavigate={navigate} onPlay={() => setView("SEASON")} />
      ) : (
        <MainMenu onStart={() => setView("SEASON")} onNavigate={navigate} onPlayColossus={() => setView("COLOSSUS")} />
      )}
      </Suspense>
    </LanguageProvider>
  );
}
