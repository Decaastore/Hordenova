import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { GAME_SPEEDS, type GameSpeed } from "@/config/gameBalance";
import type { HudSnapshot } from "@/engine/GameEngine";
import { PALETTE } from "@/rendering/theme";
import { counterOf, type WaveElement } from "@/config/waveElements";
import { ELEMENT_GLYPH } from "./BlessingCard";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/translate";
import { getSfxVolume, isSfxMuted, setSfxVolume, SFX_VOLUME_STEPS, toggleSfxMuted } from "@/audio/audioSettings";
import { phaseNumberFromWave, waveInPhase, WAVES_PER_PHASE } from "@/config/wavePhase";
import { getPhaseForWave, isMainBossWave, isMiniBossWaveInPhase } from "@/config/phaseConfig";
import { riftRewardPct } from "@/config/rifts";
import { romanDepth } from "@/config/eternal";
import { BrandLogo } from "./BrandLogo";
import { HudEmblem } from "./hudIcons";
import { cycleMapBrightness, getMapBrightness } from "@/rendering/mapBrightness";
import { BoltIcon, CoinIcon, GemIcon, GemShardIcon, ShieldIcon, SpeakerIcon } from "./icons";

interface HUDProps {
  hud: HudSnapshot;
  onSetSpeed: (speed: GameSpeed) => void;
  onOpenInventory: () => void;
  /** The HORDENOVA logo takes the player back to the Home page — same as the defeat screen's Main Menu button (a wave in progress restarts on return). */
  onExitToHome?: () => void;
  /** Clicking either Gem balance opens the Store. */
  onOpenStore?: () => void;
  /** Opens/closes the daily missions panel. */
  onToggleMissions?: () => void;
  /** PASSE — opens the Season Pass over the battle (claim rewards while playing). */
  onTogglePass?: () => void;
  /** Reached Pass levels not claimed yet (lights the Pass button up). */
  passClaimable?: number;
  /** Opens/closes the city panel (config/city.ts). */
  onToggleCity?: () => void;
  /** FENDAS — opens the Rift panel. */
  onToggleRift?: () => void;
  /** ÁRVORE DE TALENTOS — opens the talent panel. */
  onToggleTalents?: () => void;
  /** BESTIÁRIO E CONQUISTAS — opens the bestiary panel. */
  onToggleBestiary?: () => void;
  /** GUARNIÇÃO — opens the castle garrison panel. */
  onToggleGarrison?: () => void;
  /** MODO ETERNO — opens the Eternal panel (only shown in the Eternal castle). */
  onToggleEternal?: () => void;
  /** EXPEDIÇÕES E FORJA — opens the Expeditions and Forge panel. */
  onToggleExpeditions?: () => void;
  /** FORJA — opens the Forge panel (its own button so players see it exists). */
  onToggleForge?: () => void;
}

export function HUD({ hud, onSetSpeed, onOpenInventory, onExitToHome, onOpenStore, onTogglePass, passClaimable = 0, onToggleMissions, onToggleCity, onToggleRift, onToggleTalents, onToggleBestiary, onToggleGarrison, onToggleEternal, onToggleExpeditions, onToggleForge }: HUDProps) {
  const { t } = useLanguage();
  const hpRatio = Math.max(0, Math.min(1, hud.baseHp / Math.max(1, hud.maxBaseHp)));
  const hpColor = hpRatio > 0.5 ? PALETTE.success : hpRatio > 0.2 ? PALETTE.gold : PALETTE.danger;
  const onda = waveInPhase(hud.wave);
  const status = statusLine(hud, t);
  const threat = threatLine(hud, t);

  return (
    <div className="hh" data-testid="hud">
      <style>{HUD_CSS}</style>

      {/* ── row 1: where you are and what you have ── */}
      <div className="hh-main">
        {onExitToHome ? (
          <button type="button" onClick={onExitToHome} className="hh-brand" title={t("hud.backToHome")} aria-label={t("hud.backToHome")} data-testid="hud-home">
            <BrandLogo height={22} decorative />
          </button>
        ) : (
          <div className="hh-brand">
            <BrandLogo height={22} />
          </div>
        )}

        <div className="hh-wave" title={t("hud.checkpointTooltip", { onda, total: WAVES_PER_PHASE })}>
          <div className="hh-wave-top">
            {hud.eternal.active && (
              <span className="hh-eternal" title={t("eternal.tooltip")}>
                {t("eternal.badge")}
                {hud.eternal.depth > 0 ? ` · ${romanDepth(hud.eternal.depth)}` : ""}
              </span>
            )}
            <span className="hh-wave-phase">{t("hud.phaseLabel", { phase: phaseNumberFromWave(hud.wave) })}</span>
            <span className="hh-wave-onda">{t("hud.waveOfPhase", { onda, total: WAVES_PER_PHASE })}</span>
          </div>
          <PhaseWaveProgress onda={onda} />
          <div className="hh-wave-place">
            {t(`phases.${hud.phaseI18nKey}.name` as TranslationKey)} · {t("hud.globalWaveSublabel", { wave: hud.wave })}
            {hud.seasonBestWave > 0 && (
              <span className="hh-record" title={t("hud.recordTooltip")}>
                {" · "}
                {t("hud.record", { wave: hud.seasonBestWave })}
              </span>
            )}
          </div>
        </div>

        <div className="hh-castle" title={t("hud.castleTooltip")}>
          <div className="hh-castle-head">
            <ShieldIcon color={hpColor} size={14} />
            <span className="hh-lbl">{t("hud.baseHp")}</span>
            <span className="hh-castle-num" style={{ color: hpColor }}>
              {Math.ceil(hud.baseHp)} / {hud.maxBaseHp}
            </span>
          </div>
          <div className="hh-castle-bar" role="meter" aria-valuemin={0} aria-valuemax={hud.maxBaseHp} aria-valuenow={Math.ceil(hud.baseHp)} aria-label={t("hud.baseHp")}>
            <div className="hh-castle-fill" style={{ width: `${hpRatio * 100}%`, background: `linear-gradient(180deg, ${hpColor}, ${hpColor}aa)` }} />
          </div>
        </div>

        <div className="hh-wallet">
          <div style={{ position: "relative" }} title={t("hud.goldTooltip")}>
            <Stat icon={<CoinIcon color={PALETTE.gold} />} label={t("hud.gold")} value={String(hud.gold)} valueColor={PALETTE.gold} />
            <GoldGainIndicator gold={hud.gold} />
          </div>
          {/*
           * P2 UX fix — Gems and Gem Shards are always separate stats with
           * separate labels (never "<gems> (+<shards>)"), so a Shards gain can
           * never read as Gems. See config/gemSinks.ts for the conversion.
           */}
          <GemsLink onOpenStore={onOpenStore} title={t("hud.openStore")}>
            <Stat
              icon={<GemIcon color={PALETTE.gem} />}
              label={t("hud.freeGems")}
              value={String(hud.freeGems)}
              valueColor={PALETTE.gem}
              title={onOpenStore ? undefined : t("gems.freeExplainer")}
            />
            <Stat
              icon={<GemIcon color={PALETTE.gem} />}
              label={t("hud.purchasedGems")}
              value={String(hud.purchasedGems)}
              valueColor={PALETTE.gem}
              title={onOpenStore ? undefined : t("gems.purchasedExplainer")}
            />
          </GemsLink>
          {hud.gemShards > 0 && (
            <Stat
              icon={<GemShardIcon color={PALETTE.gem} style={{ opacity: 0.8 }} />}
              label={t("hud.gemShards")}
              value={`+${hud.gemShards}`}
              valueColor={PALETTE.uiTextDim}
              title={t("hud.gemShardsTooltip")}
            />
          )}
        </div>
      </div>

      {/* ── row 2: what is happening now, and the controls ── */}
      <div className="hh-sub">
        <div className="hh-status" aria-live="polite">
          <span className="hh-dot" style={{ background: status.color, boxShadow: `0 0 8px ${status.color}` }} />
          <span className="hh-status-text">{status.text}</span>
          {threat && (
            <>
              <span className="hh-sep" aria-hidden="true" />
              <span className="hh-threat" style={{ color: threat.color }}>
                {threat.text}
              </span>
            </>
          )}
          {(hud.waveElement || hud.nextWaveElement || hud.blessing) && (
            <>
              <span className="hh-sep" aria-hidden="true" />
              <ElementLine hud={hud} t={t} />
            </>
          )}
        </div>

        <div className="hh-controls">
          <div className="hh-speed" role="group" aria-label={t("hud.speedLabel")} title={t("hud.speedTooltip")}>
            <BoltIcon color={PALETTE.uiTextDim} size={12} />
            {GAME_SPEEDS.map((speed) => (
              <button key={speed} data-tutorial={`speed-${speed}`} onClick={() => onSetSpeed(speed)} className={`hh-speed-btn${hud.speed === speed ? " is-on" : ""}`} aria-pressed={hud.speed === speed}>
                {speed}x
              </button>
            ))}
          </div>
          {onTogglePass && (
            <button onClick={onTogglePass} className={`hh-btn hh-pass${passClaimable > 0 ? " is-live is-claimable" : ""}`} data-testid="pass-button" title={t("pass.inGameTooltip")}>
              <span className="hh-pass-shine" aria-hidden="true" />
              {passClaimable > 0 && (
                <span className="hh-pass-sparks" aria-hidden="true">
                  {Array.from({ length: 6 }, (_, i) => (
                    <i key={i} style={{ ["--i" as string]: i } as CSSProperties} />
                  ))}
                </span>
              )}
              <HudEmblem tone="pass" />
              <span className="hh-btn-txt hh-pass-txt">{t("pass.button")}</span>
              {passClaimable > 0 && <span className="hh-badge is-pass">{passClaimable}</span>}
            </button>
          )}
          {onToggleMissions && (
            <button onClick={onToggleMissions} className={`hh-btn${hud.missionsClaimable > 0 ? " is-live" : ""}`} data-testid="missions-button" title={t("hud.missionsTooltip")}>
              <HudEmblem tone="missions" />
              <span className="hh-btn-txt">{t("missions.button")}</span>
              {hud.missionsClaimable > 0 && <span className="hh-badge">{hud.missionsClaimable}</span>}
            </button>
          )}
          {onToggleExpeditions && (
            <button onClick={onToggleExpeditions} className={`hh-btn${hud.expeditions.ready > 0 ? " is-live" : ""}`} data-testid="expeditions-button" title={t("expeditions.tooltip")}>
              <HudEmblem tone="expeditions" />
              <span className="hh-btn-txt">{t("expeditions.button")}</span>
              {hud.expeditions.ready > 0 && <span className="hh-badge">{hud.expeditions.ready}</span>}
            </button>
          )}
          {onToggleForge && (
            <button onClick={onToggleForge} className={`hh-btn${hud.expeditions.forgeReady ? " is-live" : ""}`} data-testid="forge-button" title={t("expeditions.forgeTooltip")}>
              <HudEmblem tone="forge" />
              <span className="hh-btn-txt">{t("expeditions.forgeButton")}</span>
              {hud.expeditions.forgeReady && <span className="hh-badge">1</span>}
            </button>
          )}
          {onToggleEternal && hud.eternal.active && (
            <button onClick={onToggleEternal} className="hh-btn hh-rift hh-eternal-btn" data-testid="eternal-button" title={t("eternal.tooltip")}>
              <HudEmblem tone="eternal" />
              <span className="hh-btn-txt">{t("eternal.button")}</span>
              {hud.eternal.contractsReady > 0 && <span className="hh-badge is-rift">{hud.eternal.contractsReady}</span>}
            </button>
          )}
          {onToggleTalents && (
            <button onClick={onToggleTalents} className={`hh-btn${hud.talents.free > 0 ? " is-live" : ""}`} data-testid="talents-button" title={t("talents.tooltip")}>
              <HudEmblem tone="talents" />
              <span className="hh-btn-txt">{t("talents.button")}</span>
              {hud.talents.free > 0 && <span className="hh-badge">{hud.talents.free}</span>}
            </button>
          )}
          {onToggleRift && (
            <button onClick={onToggleRift} className={`hh-btn hh-rift${hud.rift.charges > 0 && !hud.rift.armed && !hud.rift.active ? " is-ready is-live" : ""}`} data-testid="rift-button" title={t("rift.tooltip")}>
              <HudEmblem tone="rift" />
              <span className="hh-btn-txt">{t("rift.button")}</span>
              {hud.rift.charges > 0 && <span className="hh-badge is-rift">{hud.rift.charges}</span>}
            </button>
          )}
          {onToggleCity && (
            <button onClick={onToggleCity} className={`hh-btn${Object.keys(hud.city.burning).length > 0 ? " is-live is-alarm" : ""}`} data-testid="city-button" title={t("hud.cityTooltip")}>
              <HudEmblem tone="city" />
              <span className="hh-btn-txt">{t("city.button")}</span>
              {Object.keys(hud.city.burning).length > 0 && <span className="hh-badge is-fire">{Object.keys(hud.city.burning).length}</span>}
            </button>
          )}
          {onToggleGarrison && (
            <button
              onClick={onToggleGarrison}
              className={`hh-btn${hud.garrison && hud.garrison.nextCost !== null && hud.gold >= hud.garrison.nextCost && hud.garrison.level === 0 ? " is-live" : ""}`}
              data-testid="garrison-button"
              title={t("garrison.tooltip")}
            >
              <HudEmblem tone="garrison" />
              <span className="hh-btn-txt">{t("garrison.button")}</span>
              {hud.garrison && hud.garrison.level > 0 && <span className="hh-badge">{hud.garrison.level}</span>}
            </button>
          )}
          {onToggleBestiary && (
            <button onClick={onToggleBestiary} className="hh-btn" data-testid="bestiary-button" title={t("bestiary.tooltip")}>
              <HudEmblem tone="bestiary" />
              <span className="hh-btn-txt">{t("bestiary.button")}</span>
            </button>
          )}
          <button onClick={onOpenInventory} className="hh-btn" title={t("hud.inventoryTooltip")}>
            <HudEmblem tone="inventory" />
            <span className="hh-btn-txt">{t("inventory.button")}</span>
          </button>
          <span className="hh-divider" aria-hidden="true" />
          <MapBrightnessControl />
          <SfxControl />
        </div>
      </div>
    </div>
  );
}

type Translate = ReturnType<typeof useLanguage>["t"];

/** The plain-language line that says what is happening right now. */
function statusLine(hud: HudSnapshot, t: Translate): { text: string; color: string } {
  switch (hud.phase) {
    case "RUNNING":
      return {
        text: hud.enemiesLeft === 1 ? t("hud.status.runningOne") : t("hud.status.running", { n: hud.enemiesLeft }),
        color: PALETTE.success,
      };
    case "WAVE_TRANSITION":
      return { text: hud.nextWaveInS !== null ? t("hud.status.transition", { s: Math.max(1, hud.nextWaveInS) }) : t("hud.phase.WAVE_TRANSITION"), color: PALETTE.gold };
    case "BOSS_INTRO":
      return { text: t("hud.status.bossIntro"), color: PALETTE.danger };
    case "BOSS_BATTLE":
      return { text: t("hud.status.bossBattle"), color: PALETTE.danger };
    case "VICTORY":
      return { text: t("hud.status.victory"), color: PALETTE.gold };
    case "PROGRESSION_STOPPED":
      return { text: t("hud.status.stopped"), color: PALETTE.danger };
    case "DEPLOY":
      return { text: t("hud.status.deploy"), color: "#7fb6ff" };
    default:
      return { text: t(`hud.phase.${hud.phase}`), color: PALETTE.uiTextDim };
  }
}

/** What is coming: the mini-boss or the region's boss, with how many waves are left. */
const ELEMENT_COLORS: Record<WaveElement, string> = { FIRE: "#ff7a2a", ICE: "#8fe6ff", STORM: "#c49bff", NATURE: "#9adf6a" };
const ELEMENT_TOWER_NAME: Record<WaveElement, string> = { FIRE: "Inferno", ICE: "Frostborn", STORM: "Stormcaller", NATURE: "Ironwood" };

/** ELEMENTO DA ONDA — this wave's element and which tower it favours, the next wave's, and any blessing. */
/** The element's symbol in a small glowing coin, before its name in the HUD. */
function ElementDot({ el }: { el: WaveElement }) {
  return (
    <span
      aria-hidden="true"
      className="hn-glow"
      style={{ display: "inline-block", marginRight: 4, fontSize: 11, ["--hn-glow" as string]: ELEMENT_COLORS[el] }}
    >
      {ELEMENT_GLYPH[el]}
    </span>
  );
}

function ElementLine({ hud, t }: { hud: HudSnapshot; t: Translate }) {
  const name = (el: WaveElement) => t(`hud.element.names.${el}` as TranslationKey);
  return (
    <span className="hh-threat" style={{ display: "inline-flex", gap: 10 }}>
      {hud.waveElement && (
        <span key={`w${hud.wave}`} className="hn-pop" style={{ color: ELEMENT_COLORS[hud.waveElement] }}>
          <ElementDot el={hud.waveElement} />
          {t("hud.element.wave", { el: name(hud.waveElement), tower: ELEMENT_TOWER_NAME[counterOf(hud.waveElement)] })}
        </span>
      )}
      {!hud.waveElement && hud.nextWaveElement && <span key={`n${hud.wave}`} className="hn-pop" style={{ color: ELEMENT_COLORS[hud.nextWaveElement] }}><ElementDot el={hud.nextWaveElement} />{t("hud.element.next", { el: name(hud.nextWaveElement) })}</span>}
      {hud.blessing && <span key={`b${hud.blessing.element}${hud.blessing.untilWave}`} className="hn-pop" style={{ color: ELEMENT_COLORS[hud.blessing.element] }}><span className="hn-glow" style={{ display: "inline-block", ["--hn-glow" as string]: ELEMENT_COLORS[hud.blessing.element] }}>✦</span> {t("hud.element.blessed", { el: name(hud.blessing.element), wave: hud.blessing.untilWave })}</span>}
    </span>
  );
}

function threatLine(hud: HudSnapshot, t: Translate): { text: string; color: string } | null {
  if (hud.rift.active && hud.rift.active.wave === hud.wave) {
    return { text: t("rift.threat", { pct: riftRewardPct(hud.rift.active.mods) }), color: "#d5b3ff" };
  }
  if (hud.rift.armed) return { text: t("rift.threatArmed"), color: "#d5b3ff" };
  if (hud.bossSiege && hud.bossSiege.wavesUntilBoss > 0) {
    return { text: t("hud.threat.bossReturns", { wave: hud.bossSiege.wave, n: hud.bossSiege.wavesUntilBoss }), color: "#ff8a7a" };
  }
  const phase = getPhaseForWave(hud.wave);
  if (isMainBossWave(hud.wave)) return { text: t("hud.threat.bossNow"), color: "#ff8a7a" };
  if (isMiniBossWaveInPhase(hud.wave)) return { text: t("hud.threat.miniNow"), color: "#ffb36b" };
  const nextMini = phase.miniBossWaves.find((w) => w > hud.wave);
  const bossIn = phase.endWave - hud.wave;
  if (nextMini !== undefined && nextMini - hud.wave <= 3) {
    return { text: t("hud.threat.miniIn", { wave: nextMini, n: nextMini - hud.wave }), color: "#ffb36b" };
  }
  return { text: bossIn === 1 ? t("hud.threat.bossNext") : t("hud.threat.bossIn", { wave: phase.endWave, n: bossIn }), color: PALETTE.uiAccent };
}

/** Map brightness: Sombrio / Normal / Claro, a per-device display choice (rendering/mapBrightness.ts). */
function MapBrightnessControl() {
  const [level, setLevel] = useState(getMapBrightness);
  const { t } = useLanguage();
  return (
    <button
      onClick={() => setLevel(cycleMapBrightness())}
      title={t("mapBrightness.title")}
      aria-label={`${t("mapBrightness.title")}: ${t(`mapBrightness.${level}`)}`}
      className="hh-btn"
      data-testid="map-brightness"
    >
      <span className="hh-btn-txt">{t("mapBrightness.label")}:</span>{t(`mapBrightness.${level}`)}
    </button>
  );
}

/** Audio spec section 13 — SFX Volume (0/25/50/75/100%) + a separate Mute toggle, persisted via audio/audioSettings.ts. No music control — none exists yet. */
function SfxControl() {
  const [volume, setVolume] = useState(getSfxVolume);
  const [muted, setMuted] = useState(isSfxMuted);
  const { t } = useLanguage();

  const cycleVolume = () => {
    const currentIndex = SFX_VOLUME_STEPS.indexOf(volume as (typeof SFX_VOLUME_STEPS)[number]);
    const next = SFX_VOLUME_STEPS[(currentIndex + 1) % SFX_VOLUME_STEPS.length]!;
    setSfxVolume(next);
    setVolume(next);
  };

  return (
    <div className="hh-pair">
      <button onClick={() => setMuted(toggleSfxMuted())} title={t("audio.muteSfx")} aria-label={t("audio.muteSfx")} className="hh-btn hh-btn-icon">
        <SpeakerIcon size={13} muted={muted} />
      </button>
      <button onClick={cycleVolume} title={t("audio.sfxVolume")} className="hh-btn">
        {Math.round(volume * 100)}%
      </button>
    </div>
  );
}

const GOLD_GAIN_DISPLAY_MS = 900;

/**
 * CORREÇÃO DE REQUISITOS (SEASON COMPETITIVA) — Gold feedback fix. Previously,
 * a Gold gain spawned a world-space canvas popup (rendering/vfx.ts's old
 * spawnGoldPopup) anchored to an enemy's death position or the castle gate —
 * exactly why it read as "behind/near the castle" instead of a clean HUD
 * readout. This replaces that entirely with a small, fixed, HUD-anchored
 * indicator: no canvas, no world-space coordinates, no camera shake, and the
 * exact same "aggregate into one +N instead of many simultaneous texts"
 * behavior (every gain within GOLD_GAIN_DISPLAY_MS of the last one adds onto
 * the same pending total and resets the timer, rather than stacking separate
 * badges). Purely presentational — reads hud.gold, never touches it.
 */
function GoldGainIndicator({ gold }: { gold: number }) {
  const prevGoldRef = useRef(gold);
  const [pending, setPending] = useState(0);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const delta = gold - prevGoldRef.current;
    prevGoldRef.current = gold;
    if (delta > 0) {
      setPending((prev) => prev + delta);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      clearTimerRef.current = setTimeout(() => setPending(0), GOLD_GAIN_DISPLAY_MS);
    }
  }, [gold]);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    };
  }, []);

  if (pending <= 0) return null;
  return (
    <div style={goldGainStyle} aria-live="polite">
      +{pending}
    </div>
  );
}

/**
 * SISTEMA DE FASES — "a UI deve deixar claro... progresso dentro das 10
 * ondas". Ten small ticks, filled up to the current onda-within-the-fase;
 * the last tick reads as the fase's own closing beat (onda 10). Purely
 * presentational — reads only `waveInPhase`'s already-computed value.
 */
function PhaseWaveProgress({ onda }: { onda: number }) {
  return (
    <div className="hh-ticks" aria-hidden="true">
      {Array.from({ length: WAVES_PER_PHASE }, (_, i) => {
        const step = i + 1;
        return <span key={step} className={`hh-tick${step < onda ? " is-done" : step === onda ? " is-now" : ""}`} />;
      })}
    </div>
  );
}

/** Wraps the two Gem balances in one button to the Store (or renders them plainly when there's no Store link). */
function GemsLink({ onOpenStore, title, children }: { onOpenStore?: () => void; title: string; children: ReactNode }) {
  if (!onOpenStore) return <>{children}</>;
  return (
    <button type="button" onClick={onOpenStore} title={title} aria-label={title} style={gemsLinkStyle} data-testid="hud-gems">
      {children}
    </button>
  );
}

function Stat({
  icon,
  label,
  value,
  valueColor,
  title,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  valueColor?: string;
  /** Native browser tooltip on hover — used to spell out the Gem Shard conversion rate without cluttering the stat itself. */
  title?: string;
}) {
  return (
    <div className="hh-stat" title={title}>
      <span className="hh-stat-icon">{icon}</span>
      <div>
        <div className="hh-lbl">{label}</div>
        <div className="hh-val" style={valueColor ? { color: valueColor } : undefined}>{value}</div>
      </div>
    </div>
  );
}

const goldGainStyle: CSSProperties = {
  position: "absolute",
  top: -6,
  left: "calc(100% - 4px)",
  padding: "1px 6px",
  borderRadius: 8,
  background: "rgba(232,193,90,0.16)",
  border: `1px solid ${PALETTE.gold}`,
  color: PALETTE.gold,
  fontSize: 10.5,
  fontWeight: 700,
  whiteSpace: "nowrap",
  pointerEvents: "none",
};

const gemsLinkStyle: CSSProperties = {
  display: "flex",
  gap: 18,
  alignItems: "center",
  padding: "2px 6px",
  margin: "-2px -6px",
  borderRadius: 8,
  border: "1px solid transparent",
  background: "none",
  color: "inherit",
  font: "inherit",
  textAlign: "left",
  cursor: "pointer",
};

/*
 * The in-game top bar. Same family as the site's top bar (nav.tn): dark
 * leather-brown ground, a gold hairline with a small diamond at its centre,
 * gold for what you own, the castle's life as a filled bar, and a thinner
 * second strip that says in words what is happening. Scoped under .hh.
 */
const HUD_CSS = `
.hh { position: relative; z-index: 2; color: ${PALETTE.uiText};
  background: linear-gradient(180deg, #2b1d11 0%, #1f150c 100%);
  box-shadow: 0 3px 16px rgba(0,0,0,0.55); }
.hh::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 1px;
  background: linear-gradient(90deg, transparent, ${PALETTE.uiAccent}99 18%, ${PALETTE.uiAccent} 50%, ${PALETTE.uiAccent}99 82%, transparent); }
.hh::before { content: ""; position: absolute; left: 50%; bottom: -4px; width: 7px; height: 7px; margin-left: -3.5px;
  transform: rotate(45deg); background: ${PALETTE.uiAccent}; box-shadow: 0 0 8px ${PALETTE.uiAccent}; z-index: 1; }
.hh button { font-family: inherit; }
.hh-main { display: flex; align-items: center; gap: 26px; padding: 9px 22px 8px; flex-wrap: wrap; row-gap: 8px; }
.hh-brand { display: flex; align-items: center; background: none; border: none; padding: 0; cursor: pointer; }
div.hh-brand { cursor: default; }
.hh-lbl { font-size: 9.5px; letter-spacing: 1.2px; color: ${PALETTE.uiTextDim}; text-transform: uppercase; line-height: 1.2; }
.hh-val { font-size: 16px; font-weight: 700; color: ${PALETTE.uiText}; line-height: 1.25; font-variant-numeric: tabular-nums; }
.hh-stat { display: flex; align-items: center; gap: 7px; min-width: 70px; }
.hh-stat-icon { opacity: 0.9; display: flex; }

.hh-wave { min-width: 190px; cursor: help; }
.hh-wave-top { display: flex; align-items: baseline; gap: 8px; white-space: nowrap; }
.hh-eternal { align-self: center; padding: 1px 6px; border-radius: 4px; border: 1px solid #8a5cc8; background: rgba(140,90,210,0.22); color: #e3cdff; font-size: 10px; font-weight: 800; letter-spacing: 0.8px; }
.hh-wave-phase { font-family: Georgia, 'Times New Roman', serif; font-size: 17px; font-weight: 700; color: ${PALETTE.uiAccentBright}; letter-spacing: 0.4px; }
.hh-wave-onda { font-size: 13px; font-weight: 700; color: ${PALETTE.uiText}; }
.hh-wave-place { font-size: 10px; color: ${PALETTE.uiTextDim}; margin-top: 3px; white-space: nowrap; }
.hh-ticks { display: flex; gap: 3px; margin-top: 4px; }
.hh-tick { width: 15px; height: 4px; border-radius: 1px; background: rgba(255,255,255,0.13); transition: background 150ms ease; }
.hh-tick.is-done { background: ${PALETTE.uiAccent}; }
.hh-tick.is-now { background: ${PALETTE.uiAccentBright}; box-shadow: 0 0 6px ${PALETTE.uiAccent}; }

.hh-castle { min-width: 190px; cursor: help; }
.hh-castle-head { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.hh-castle-num { margin-left: auto; font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; }
.hh-castle-bar { margin-top: 5px; height: 8px; border-radius: 2px; background: rgba(0,0,0,0.45);
  border: 1px solid rgba(255,214,140,0.22); overflow: hidden; box-shadow: inset 0 1px 2px rgba(0,0,0,0.6); }
.hh-castle-fill { height: 100%; transition: width 250ms ease; box-shadow: inset 0 1px 0 rgba(255,255,255,0.25); }

.hh-wallet { display: flex; align-items: center; gap: 18px; margin-left: auto; }

.hh-sub { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 6px 22px 7px;
  background: rgba(0,0,0,0.28); border-top: 1px solid rgba(255,214,140,0.08); flex-wrap: wrap; row-gap: 6px; }
.hh-status { display: flex; align-items: center; gap: 9px; min-width: 0; font-size: 12.5px; flex-wrap: wrap; row-gap: 2px; }
.hh-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.hh-status-text { font-weight: 700; color: ${PALETTE.uiText}; white-space: nowrap; }
.hh-threat { font-weight: 600; white-space: nowrap; }
.hh-record { white-space: nowrap; cursor: help; }
.hh-sep { width: 1px; height: 12px; background: rgba(255,214,140,0.22); }

.hh-controls { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; row-gap: 6px; }
.hh-speed { display: flex; align-items: center; gap: 2px; padding: 2px 3px 2px 7px; border-radius: 7px;
  border: 1px solid ${PALETTE.uiPanelBorder}; background: rgba(0,0,0,0.3); margin-right: 4px; }
.hh-speed-btn { padding: 3px 9px; border-radius: 5px; border: 1px solid transparent; background: none;
  color: ${PALETTE.uiTextDim}; font-weight: 700; font-size: 11.5px; cursor: pointer; transition: background 120ms ease, color 120ms ease; }
.hh-speed-btn:hover { color: ${PALETTE.uiText}; }
.hh-speed-btn.is-on { background: rgba(255,210,87,0.18); border-color: ${PALETTE.uiAccent}; color: ${PALETTE.uiAccentBright}; }
/* every button wears its function's colour: a tinted enamel body, a bright edge of that colour, a lit top */
.hh-btn { position: relative; display: flex; align-items: center; gap: 7px; height: 32px; padding: 0 13px 0 4px; border-radius: 17px 8px 8px 17px;
  border: 1px solid color-mix(in srgb, var(--btn-tone, #d6a85c) 70%, #f3d79a);
  background:
    linear-gradient(180deg, rgba(255,236,190,0.16) 0%, rgba(255,226,170,0) 46%),
    radial-gradient(120% 140% at 18% 0%, color-mix(in srgb, var(--btn-tone, #d6a85c) 34%, transparent), transparent 70%),
    linear-gradient(180deg, color-mix(in srgb, var(--btn-tone, #d6a85c) 22%, #3e2b18) 0%, #2a1c0f 58%, #1a1109 100%);
  box-shadow: inset 0 1px 0 rgba(255,236,190,0.3), inset 0 -2px 0 color-mix(in srgb, var(--btn-tone, #d6a85c) 45%, transparent), 0 2px 5px rgba(0,0,0,0.5);
  color: #fbecc8; font-weight: 800; font-size: 11px; letter-spacing: 0.9px; text-transform: uppercase; cursor: pointer; white-space: nowrap;
  text-shadow: 0 1px 1px rgba(0,0,0,0.8);
  transition: border-color 160ms ease, color 160ms ease, transform 180ms cubic-bezier(.2,.8,.2,1), box-shadow 220ms ease, background 220ms ease; }
.hh-btn:not(:has(.hh-emb)) { padding: 0 10px; border-radius: 7px; }
.hh-btn:hover { transform: translateY(-2px); color: #fff3d2; border-color: color-mix(in srgb, var(--btn-tone, #e8b04b) 80%, #ffe2a0);
  box-shadow: inset 0 1px 0 rgba(255,232,180,0.3), inset 0 -1px 0 rgba(0,0,0,0.5), 0 6px 14px rgba(0,0,0,0.5), 0 0 14px color-mix(in srgb, var(--btn-tone, #e8b04b) 35%, transparent); }
.hh-btn:active { transform: translateY(0) scale(0.97); transition-duration: 60ms; }
.hh-btn::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: 0;
  background: linear-gradient(105deg, transparent 35%, rgba(255,240,205,0.28) 50%, transparent 65%); background-size: 260% 100%; background-position: 130% 0; }
.hh-btn:hover::after { opacity: 1; animation: hh-sweep 700ms ease-out; }
@keyframes hh-sweep { from { background-position: 130% 0; } to { background-position: -40% 0; } }
.hh-btn:has(.hh-emb-missions) { --btn-tone: #e8b45a; } .hh-btn:has(.hh-emb-expeditions) { --btn-tone: #62b85a; }
.hh-btn:has(.hh-emb-forge) { --btn-tone: #ff6a22; } .hh-btn:has(.hh-emb-talents) { --btn-tone: #ffc93a; }
.hh-btn:has(.hh-emb-rift) { --btn-tone: #a96bff; } .hh-btn:has(.hh-emb-eternal) { --btn-tone: #58d2c8; }
.hh-btn:has(.hh-emb-city) { --btn-tone: #6aa6ff; } .hh-btn:has(.hh-emb-bestiary) { --btn-tone: #ff3f35; }
.hh-btn:has(.hh-emb-inventory) { --btn-tone: #c98a4e; } .hh-btn:has(.hh-emb-garrison) { --btn-tone: #9aaabb; }
/* something waiting: the whole button breathes in its colour */
.hh-btn.is-live { animation: hh-live 2.2s ease-in-out infinite; }
@keyframes hh-live { 0%, 100% { box-shadow: inset 0 1px 0 rgba(255,236,190,0.3), inset 0 -2px 0 color-mix(in srgb, var(--btn-tone, #d6a85c) 45%, transparent), 0 2px 5px rgba(0,0,0,0.5), 0 0 0 color-mix(in srgb, var(--btn-tone, #e8b04b) 0%, transparent); }
  50% { box-shadow: inset 0 1px 0 rgba(255,236,190,0.36), inset 0 -2px 0 color-mix(in srgb, var(--btn-tone, #d6a85c) 70%, transparent), 0 2px 5px rgba(0,0,0,0.5), 0 0 16px color-mix(in srgb, var(--btn-tone, #e8b04b) 60%, transparent); } }

/* PASSE — the crown jewel of the bar: a gold-leaf body, an edge of light running round it, a shine sweeping
   across, and when rewards wait, sparks rising off it and a glow that pulses until they're claimed */
.hh-pass { --btn-tone: #ffc24a; isolation: isolate; padding-right: 15px; border: 1px solid transparent; color: #2a1604; text-shadow: 0 1px 0 rgba(255,240,200,0.6);
  background:
    linear-gradient(180deg, #fff1c4 0%, #f2c45a 38%, #c98a1e 72%, #9a5e10 100%) padding-box,
    conic-gradient(from var(--hh-pass-a, 0deg), #fff6d6, #b8760f 25%, #fff0b8 50%, #8a540a 75%, #fff6d6) border-box;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -2px 0 rgba(120,60,0,0.45), 0 3px 8px rgba(0,0,0,0.5), 0 0 14px rgba(255,190,70,0.35);
  animation: hh-pass-edge 5s linear infinite; }
.hh-pass .hh-pass-txt { font-size: 11.5px; letter-spacing: 1.2px; font-weight: 900; }
.hh-pass .hh-emb { filter: drop-shadow(0 1px 2px rgba(80,40,0,0.7)) drop-shadow(0 0 6px rgba(255,220,120,0.9)); }
.hh-pass:hover { color: #1e0f02; border-color: transparent;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.8), inset 0 -2px 0 rgba(120,60,0,0.45), 0 8px 18px rgba(0,0,0,0.5), 0 0 26px rgba(255,200,80,0.7); }
.hh-pass-shine { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; z-index: -1; }
.hh-pass-shine::before { content: ""; position: absolute; top: -20%; bottom: -20%; width: 40%; left: -60%;
  background: linear-gradient(100deg, transparent, rgba(255,255,255,0.85), transparent); transform: skewX(-18deg); animation: hh-pass-shine 3.2s ease-in-out infinite; }
.hh-pass.is-claimable { animation: hh-pass-edge 2.4s linear infinite, hh-pass-pulse 1.4s ease-in-out infinite; }
.hh-pass.is-claimable .hh-emb { animation: hh-pass-crown 1.4s ease-in-out infinite; }
.hh-pass-sparks { position: absolute; inset: 0; pointer-events: none; }
.hh-pass-sparks i { position: absolute; bottom: 40%; left: calc(14% + var(--i) * 14%); width: 4px; height: 4px; border-radius: 50%;
  background: radial-gradient(circle, #fff, #ffd25a 55%, transparent 70%); opacity: 0; animation: hh-pass-spark 1.6s ease-out infinite; animation-delay: calc(var(--i) * -0.27s); }
.hh-badge.is-pass { background: linear-gradient(180deg, #ff6a4a, #c8201a); color: #fff; border: 1px solid #ffd0a0; text-shadow: none; }
@property --hh-pass-a { syntax: "<angle>"; initial-value: 0deg; inherits: false; }
@keyframes hh-pass-edge { to { --hh-pass-a: 360deg; } }
@keyframes hh-pass-shine { 0%, 55% { left: -60%; } 100% { left: 130%; } }
@keyframes hh-pass-pulse { 0%, 100% { box-shadow: inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -2px 0 rgba(120,60,0,0.45), 0 3px 8px rgba(0,0,0,0.5), 0 0 12px rgba(255,190,70,0.45); }
  50% { box-shadow: inset 0 1px 0 rgba(255,255,255,0.8), inset 0 -2px 0 rgba(120,60,0,0.45), 0 3px 8px rgba(0,0,0,0.5), 0 0 30px rgba(255,200,80,0.95), 0 0 60px rgba(255,150,40,0.35); } }
@keyframes hh-pass-crown { 0%, 100% { transform: translateY(0) rotate(0); } 50% { transform: translateY(-2px) rotate(-8deg) scale(1.08); } }
@keyframes hh-pass-spark { 0% { opacity: 0; transform: translateY(0) scale(0.6); } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(-26px) scale(1.2); } }
@media (prefers-reduced-motion: reduce) {
  .hh-pass, .hh-pass.is-claimable, .hh-pass-shine::before, .hh-pass .hh-emb, .hh-pass-sparks i, .hh-btn.is-live { animation: none !important; }
}

/* the emblem: an enamel disc in the function's colour, in a bronze rim */
.hh-emb { position: relative; flex: none; width: 30px; height: 30px; margin-left: -3px; display: inline-flex; line-height: 0;
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.7)); transition: transform 260ms cubic-bezier(.34,1.56,.64,1), filter 220ms ease; }
.hh-btn:hover .hh-emb { transform: scale(1.16) rotate(-6deg); filter: drop-shadow(0 1px 2px rgba(0,0,0,0.7)) drop-shadow(0 0 6px var(--emb)); }
/* something waiting: a ring of light turns around the emblem */
.hh-emb::before { content: ""; position: absolute; inset: -3px; border-radius: 50%; opacity: 0; pointer-events: none;
  background: conic-gradient(from 0deg, transparent 0 55%, var(--emb) 75%, #fff6d8 82%, transparent 90%);
  -webkit-mask: radial-gradient(circle, transparent 14.5px, #000 15px); mask: radial-gradient(circle, transparent 14.5px, #000 15px); }
.hh-btn.is-live .hh-emb::before { opacity: 1; animation: hni-turn 1.6s linear infinite; }
.hh-btn.is-live .hh-emb { filter: drop-shadow(0 1px 2px rgba(0,0,0,0.7)) drop-shadow(0 0 5px var(--emb)); }
.hh-btn.is-alarm { border-color: rgba(255,90,70,0.8); }

/* moving parts of the icons */
.hn-med-glyph * { transform-box: fill-box; }
.hni-flag { transform-origin: 0% 50%; }
.hni-needle { transform-origin: 50% 50%; transform-box: view-box !important; }
.hh-btn:hover .hni-needle, .hh-btn.is-live .hni-needle { animation: hni-seek 1.4s cubic-bezier(.4,0,.2,1) infinite; }
@keyframes hni-seek { 0%,100% { transform: rotate(0); } 25% { transform: rotate(38deg); } 55% { transform: rotate(-24deg); } 80% { transform: rotate(10deg); } }
.hh-btn:hover .hni-flag, .hh-btn.is-live .hni-flag { animation: hni-wave 0.8s ease-in-out infinite; }
@keyframes hni-wave { 0%,100% { transform: skewY(0) scaleX(1); } 50% { transform: skewY(-8deg) scaleX(0.88); } }
.hni-hammer { transform-origin: 100% 0%; }
.hh-btn:hover .hni-hammer, .hh-btn.is-live .hni-hammer { animation: hni-strike 0.62s cubic-bezier(.55,0,.75,0) infinite; }
@keyframes hni-strike { 0%,100% { transform: rotate(-30deg); } 55% { transform: rotate(10deg); } 64% { transform: rotate(4deg); } }
.hni-sparks { opacity: 0; transform-origin: 50% 100%; }
.hh-btn:hover .hni-sparks, .hh-btn.is-live .hni-sparks { animation: hni-spark 0.62s ease-out infinite; }
@keyframes hni-spark { 0%,52% { opacity: 0; transform: scale(0.3) translateY(2px); } 60% { opacity: 1; transform: scale(1.1); } 100% { opacity: 0; transform: scale(1.5) translateY(-3px); } }
.hni-star { transform-origin: 50% 50%; }
.hh-btn:hover .hni-star, .hh-btn.is-live .hni-star { animation: hni-twinkle 1.1s ease-in-out infinite; }
.hh-btn:hover .hni-star-a, .hh-btn.is-live .hni-star-a { animation-name: hni-twinkle-big; animation-duration: 2.2s; }
.hni-star-b { animation-delay: 0.2s !important; } .hni-star-c { animation-delay: 0.45s !important; }
@keyframes hni-twinkle { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(0.45); opacity: 0.4; } }
@keyframes hni-twinkle-big { 0% { transform: rotate(0) scale(1); } 50% { transform: rotate(90deg) scale(0.86); } 100% { transform: rotate(180deg) scale(1); } }
.hni-spin { transform-origin: 50% 50%; transform-box: view-box !important; animation: hni-turn 8s linear infinite; }
.hh-btn:hover .hni-spin, .hh-btn.is-live .hni-spin { animation-duration: 1.3s; }
@keyframes hni-turn { to { transform: rotate(360deg); } }
.hni-core { transform-origin: 50% 50%; }
.hh-btn:hover .hni-core, .hh-btn.is-live .hni-core { animation: hni-twinkle 1s ease-in-out infinite; }
.hni-flip { transform-origin: 50% 50%; transform-box: view-box !important; }
.hh-btn:hover .hni-flip, .hh-btn.is-live .hni-flip { animation: hni-hourglass 1.6s cubic-bezier(.65,0,.35,1) infinite; }
@keyframes hni-hourglass { 0%,45% { transform: rotate(0); } 60%,100% { transform: rotate(180deg); } }
.hh-btn:hover .hni-eye, .hh-btn.is-live .hni-eye { animation: hni-eyes 0.9s ease-in-out infinite; }
@keyframes hni-eyes { 0%,100% { fill: #c4140c; } 50% { fill: #ffd04a; filter: drop-shadow(0 0 1.5px #ff6a2a); } }
.hni-scroll { transform-origin: 50% 50%; transform-box: view-box !important; }
.hh-btn:hover .hni-scroll, .hh-btn.is-live .hni-scroll { animation: hni-rock 0.9s ease-in-out infinite; }
@keyframes hni-rock { 0%,100% { transform: rotate(-8deg); } 50% { transform: rotate(8deg) translateY(-1px); } }
.hni-seal { transform-origin: 50% 50%; }
.hh-btn.is-live .hni-seal { animation: hni-twinkle 1.2s ease-in-out infinite; }
.hni-pennant { transform-origin: 0% 50%; }
.hh-btn:hover .hni-pennant, .hh-btn.is-live .hni-pennant { animation: hni-wave 0.6s ease-in-out infinite; }
.hni-bag { transform-origin: 50% 100%; transform-box: view-box !important; }
.hh-btn:hover .hni-bag { animation: hni-bounce 0.55s cubic-bezier(.34,1.56,.64,1) infinite alternate; }
@keyframes hni-bounce { from { transform: scale(1, 1); } to { transform: scale(1.06, 0.92) translateY(1px); } }

/* a badge means "something waiting for you": it breathes */
.hh-badge { z-index: 1; box-shadow: 0 1px 3px rgba(0,0,0,0.6); animation: hh-badge-pulse 1.8s ease-in-out infinite; }
@keyframes hh-badge-pulse { 0%,100% { transform: scale(1); box-shadow: 0 1px 3px rgba(0,0,0,0.6), 0 0 0 0 rgba(255,200,90,0.6); } 50% { transform: scale(1.15); box-shadow: 0 1px 3px rgba(0,0,0,0.6), 0 0 0 5px rgba(255,200,90,0); } }
.hh-badge.is-rift { animation-name: hh-badge-pulse-rift; }
@keyframes hh-badge-pulse-rift { 0%,100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(180,124,255,0.6); } 50% { transform: scale(1.15); box-shadow: 0 0 0 5px rgba(180,124,255,0); } }
.hh-rift.is-ready { animation: hh-rift-glow 2.2s ease-in-out infinite; }
@keyframes hh-rift-glow { 0%,100% { box-shadow: inset 0 1px 0 rgba(255,232,180,0.22), 0 0 6px rgba(169,107,255,0.3); } 50% { box-shadow: inset 0 1px 0 rgba(255,232,180,0.22), 0 0 16px rgba(169,107,255,0.65); } }
.hh-btn-icon { padding: 5px 7px; }
.hh-pair { display: flex; gap: 3px; }
.hh-divider { width: 1px; height: 18px; background: rgba(255,214,140,0.18); margin: 0 4px; }
.hh-badge { position: absolute; top: -7px; right: -7px; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 8px;
  background: ${PALETTE.gold}; color: #2b1906; font-size: 10px; font-weight: 800; line-height: 16px; text-align: center; }
.hh-badge.is-fire { background: ${PALETTE.danger}; color: #fff; }
.hh-badge.is-rift { background: #b47cff; color: #1a0f24; }
.hh-talent-glyph { color: ${PALETTE.uiAccentBright}; font-size: 12px; line-height: 1; }
.hh-rift-glyph { color: #c99cff; font-size: 12px; line-height: 1; }
.hh-rift.is-ready { border-color: #8a5cc8; box-shadow: 0 0 10px rgba(180,124,255,0.35); }
.hh button:focus-visible { outline: 2px solid ${PALETTE.uiAccentBright}; outline-offset: 2px; }

@media (max-width: 1100px) {
  .hh-main { gap: 18px; }
  .hh-wallet { margin-left: 0; }
}
@media (max-width: 720px) {
  .hh-main { padding: 7px 12px 6px; gap: 10px 16px; }
  .hh-brand { flex: 0 0 100%; justify-content: center; }
  .hh-wave, .hh-castle { min-width: 0; flex: 1 1 140px; }
  .hh-wallet { flex: 0 0 100%; gap: 12px; flex-wrap: wrap; }
  .hh-sub { padding: 5px 12px 6px; }
  .hh-status { font-size: 11.5px; }
  .hh-controls { flex-wrap: nowrap; overflow-x: auto; max-width: 100%; padding: 6px 2px 2px; scrollbar-width: none; -webkit-mask-image: linear-gradient(90deg, #000 85%, transparent); mask-image: linear-gradient(90deg, #000 85%, transparent); }
  /* the row scrolls sideways on phones: in the Eternal castle its own button comes right after the speed */
  .hh-controls > * { order: 1; }
  .hh-controls > :first-child { order: -2; }
  .hh-controls > .hh-eternal-btn { order: -1; }
  .hh-controls::-webkit-scrollbar { display: none; }
  .hh-hide-sm { display: none; }
}
/*
 * PHONES — the HUD gives the map its room. Portrait: the logo (the way home)
 * shares the first row with the wallet (icons and numbers, no labels), the
 * wave and castle share the second, the place line goes. A phone held
 * sideways (short screen): everything on one slim row, then status + buttons
 * on another.
 */
@media (max-width: 720px) {
  .hh-main { padding: 6px 10px 5px; gap: 6px 12px; }
  .hh-brand { flex: 0 0 auto; order: 0; }
  .hh-brand img { height: 16px !important; }
  .hh-wallet { flex: 1 1 auto; order: 1; justify-content: flex-end; gap: 10px; flex-wrap: nowrap; margin-left: auto; }
  .hh-wallet .hh-lbl { display: none; }
  .hh-wallet .hh-stat { min-width: 0; gap: 4px; }
  .hh-wallet .hh-val { font-size: 14px; }
  .hh-wave, .hh-castle { order: 2; }
  .hh-wave-place { display: none; }
  .hh-wave-phase { font-size: 15px; }
  .hh-sub { padding: 4px 10px 5px; row-gap: 3px; }
  .hh-status { flex-wrap: nowrap; min-width: 0; max-width: 100%; }
  .hh-threat { overflow: hidden; text-overflow: ellipsis; min-width: 0; }
  .hh-controls { padding-top: 2px; }
  .hh-btn { height: 34px; }
  .hh-speed-btn { padding: 6px 10px; }
}
@media (max-height: 520px) {
  .hh-main { flex-wrap: nowrap; padding: 4px 10px 3px; gap: 14px; }
  .hh-brand { flex: 0 0 auto; order: 0; }
  .hh-brand img { height: 15px !important; }
  .hh-wave, .hh-castle { order: 1; flex: 1 1 0; min-width: 0; }
  .hh-wave-place, .hh-ticks { display: none; }
  .hh-wave-phase { font-size: 14px; }
  .hh-castle-bar { margin-top: 3px; height: 6px; }
  .hh-wallet { order: 2; flex: 0 0 auto; gap: 10px; flex-wrap: nowrap; margin-left: 0; }
  .hh-wallet .hh-lbl { display: none; }
  .hh-wallet .hh-stat { min-width: 0; gap: 4px; }
  .hh-wallet .hh-val { font-size: 13px; }
  .hh-sub { flex-wrap: nowrap; padding: 3px 10px 4px; gap: 10px; }
  .hh-status { flex: 0 1 auto; flex-wrap: nowrap; min-width: 0; font-size: 11px; }
  .hh-threat, .hh-status .hh-sep { display: none; }
  .hh-controls { flex: 1 1 0; min-width: 0; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding: 2px; -webkit-mask-image: linear-gradient(90deg, #000 88%, transparent); mask-image: linear-gradient(90deg, #000 88%, transparent); }
  .hh-controls::-webkit-scrollbar { display: none; }
  .hh-btn { height: 30px; }
}
/* CELULAR DEITADO — the whole HUD becomes one slim strip: where you are, the castle and the wallet, then the buttons scrolling sideways */
@media (orientation: landscape) and (max-height: 520px) {
  .hh { display: flex; flex-direction: row; align-items: center; padding-left: env(safe-area-inset-left); }
  .hh-main { flex: 0 0 auto; gap: 12px; padding: 3px 8px 3px 10px; border-bottom: 0; }
  .hh-castle { flex: 0 0 120px; }
  .hh-castle .hh-lbl { display: none; }
  .hh-wave { flex: 0 0 auto; }
  .hh-wave .hh-wave-onda { font-size: 12px; }
  .hh-wallet { gap: 8px; }
  .hh-sub { flex: 1 1 0; min-width: 0; padding: 3px 8px 3px 0; border-top: 0; }
  /* the combat status rides on the map's upper-right corner, next to the tower column */
  .hh-status { position: absolute; top: calc(100% + 6px); right: calc(172px + 8px + env(safe-area-inset-right)); max-width: 46vw; z-index: 3; pointer-events: none;
    padding: 3px 9px; border-radius: 999px; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    background: rgba(18,12,7,0.82); border: 1px solid rgba(255,214,140,0.22); }
  .hh-btn { height: 28px; }
}
/* CELULAR EM PÉ — a compact top so the (turned) map gets the screen: the buttons become icons scrolling sideways */
@media (orientation: portrait) and (max-width: 600px) {
  .hh-main { padding: 6px 10px 4px; gap: 6px 10px; }
  .hh-brand img { height: 15px !important; }
  .hh-wave-place, .hh-ticks { display: none; }
  .hh-wave-phase { font-size: 14px; }
  .hh-castle .hh-lbl { display: none; }
  .hh-castle-bar { margin-top: 3px; height: 6px; }
  .hh-wallet .hh-val { font-size: 14px; }
  .hh-sub { padding: 3px 8px 5px; gap: 6px; }
  .hh-status { font-size: 11px; }
  .hh-threat, .hh-status .hh-sep { display: none; }
  .hh-controls { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding: 2px; -webkit-mask-image: linear-gradient(90deg, #000 90%, transparent); mask-image: linear-gradient(90deg, #000 90%, transparent); }
  .hh-controls::-webkit-scrollbar { display: none; }
  .hh-btn-txt { display: none; }
  .hh-btn { height: 34px; padding-left: 5px !important; padding-right: 5px !important; flex: 0 0 auto; }
}
@media (prefers-reduced-motion: reduce) {
  .hh-castle-fill, .hh-tick, .hh-speed-btn, .hh-btn { transition: none; }
  .hh-btn, .hh-btn:hover, .hh-emb, .hh-btn:hover .hh-emb { transform: none !important; }
  .hh-btn::after, .hh-badge, .hh-rift.is-ready, .hh-emb::before, .hn-med-glyph *, .hni-spin { animation: none !important; }
}
`;
