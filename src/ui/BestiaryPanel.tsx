import { useState, type CSSProperties, type ReactNode } from "react";
import { PALETTE } from "@/rendering/theme";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/translate";
import { ENEMY_TYPES } from "@/config/enemyStats";
import { ENEMY_VOICE_FAMILY } from "@/config/enemyVoice";
import {
  ACHIEVEMENTS,
  BESTIARY_STARS,
  bestiaryStars,
  bestiaryStats,
  type AchievementId,
  type AchievementStats,
  type BestiaryKills,
} from "@/config/achievements";
import { BossPortrait, CREATURE_PORTRAIT_CSS, CreaturePortrait } from "./CreaturePortrait";
import { GlowEdge, Sparks } from "./ItemAura";
import { ALL_BOSSES, BOSS_STARS, bossBestiaryStats, bossStars, type BossKills } from "@/config/bossBestiary";
import { PHASES } from "@/config/phaseConfig";
import { canHuntPhase, HUNT_BREACH_MULT, HUNT_HP_MULT, HUNT_SPEED_MULT } from "@/config/hunt";
import { MAIN_BOSSES, type BossDefinition } from "@/config/bossConfig";
import { ENEMY_DEFINITIONS, type EnemyType } from "@/config/enemyStats";
import { BOUNTY_ALL_BONUS, BOSS_STAR_REWARDS, CREATURE_STAR_REWARDS, type BountyView } from "@/config/bestiaryRewards";
import { BundleLabel } from "./RewardsPanels";
import type { RewardBundle } from "@/config/rewardBundle";

interface BestiaryPanelProps {
  kills: Readonly<BestiaryKills>;
  /** BESTIÁRIO DOS CHEFES — defeats per boss id. */
  bossKills: Readonly<BossKills>;
  /** CAÇADA — the Season castle's record and current wave (what decides which phases can be hunted and how strong the hunt is). */
  hunt: { seasonBestWave: number; seasonWave: number; wins: Readonly<Record<string, number>>; activePhase: number | null };
  onStartHunt: (phaseIndex: number) => void;
  stats: AchievementStats;
  unlocked: readonly AchievementId[];
  title: AchievementId | null;
  onEquipTitle: (id: AchievementId | null) => void;
  /** CAÇADAS DA SEMANA — the week's bounties and how to claim them (absent: the block is not shown). */
  bounties?: { list: BountyView[]; bonusReady: boolean; bonusClaimed: boolean; endsAtMs: number };
  onClaimBounty?: (id: string | "bonus") => boolean;
  onClose: () => void;
}

const STAR_COLORS = ["#c08a4a", "#cfd6e0", "#ffcf5e"];

/** BESTIÁRIO E CONQUISTAS — your defeats per creature (with stars) and your account's achievements and titles. Never reset by the Season. */
export function BestiaryPanel({ kills, bossKills, hunt, onStartHunt, stats, unlocked, title, onEquipTitle, bounties, onClaimBounty, onClose }: BestiaryPanelProps) {
  const { t, language } = useLanguage();
  const fmt = (n: number) => n.toLocaleString(language === "ptBR" ? "pt-BR" : "en-US");
  const [tab, setTab] = useState<"bestiary" | "bosses" | "hunts" | "achievements">("bestiary");
  const [open, setOpen] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const b = bestiaryStats(kills);
  const bb = bossBestiaryStats(bossKills);
  const tabLabel = (id: typeof tab) =>
    id === "bestiary"
      ? t("bestiary.tabCreatures", { met: b.met, total: ENEMY_TYPES.length })
      : id === "bosses"
        ? t("bestiary.tabBosses", { met: bb.met, total: ALL_BOSSES.length })
        : id === "hunts"
          ? t("bestiary.tabHunts")
          : t("bestiary.tabAchievements", { n: unlocked.length, total: ACHIEVEMENTS.length });

  return (
    <div className="hn-pop" style={panelStyle} role="dialog" aria-label={t("bestiary.title")} data-testid="bestiary-panel">
      {/* the portraits' own size/walk rules: without them the figures rendered at zero size in the game */}
      <style>{CREATURE_PORTRAIT_CSS}</style>
      <button onClick={onClose} style={closeStyle} aria-label={t("bestiary.close")}>
        ×
      </button>
      <div style={titleStyle}>{t("bestiary.title")}</div>
      <div role="tablist" style={tabsStyle}>
        {(["bestiary", "bosses", "hunts", "achievements"] as const).map((id) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => {
              setTab(id);
              setOpen(null);
            }} style={{ ...tabStyle, ...(tab === id ? tabOnStyle : null) }} data-testid={`bestiary-tab-${id}`}>
            {tabLabel(id)}
          </button>
        ))}
      </div>

      {tab === "bestiary" ? (
        <>
          <div style={subStyle}>{t("bestiary.lead", { a: BESTIARY_STARS[0], b: BESTIARY_STARS[1], c: fmt(BESTIARY_STARS[2]) })}</div>
          <AlbumGoal
            label={t("bestiary.albumCreatures", { stars: fmt(BESTIARY_STARS[1]) })}
            reward={t("castleSkins.VOID_SPIRE.name")}
            have={b.mastered}
            total={ENEMY_TYPES.length}
            onHunt={() => setTab("hunts")}
            huntLabel={t("bestiary.goHunt")}
          />
          <div style={statRow}>
            <span>{t("bestiary.totalKills", { n: fmt(b.total) })}</span>
            <span>{t("bestiary.goldStars", { n: b.goldStars })}</span>
          </div>
          {open && (ENEMY_TYPES as readonly string[]).includes(open) && <CreatureFile type={open as EnemyType} kills={kills[open as EnemyType] ?? 0} fmt={fmt} />}
          <div className="hn-stagger" style={gridStyle}>
            {[...ENEMY_TYPES]
              .sort((x, y) => (kills[y] ?? 0) - (kills[x] ?? 0))
              .map((type) => {
                const n = kills[type] ?? 0;
                const stars = bestiaryStars(n);
                const next = BESTIARY_STARS.find((s) => n < s);
                const met = n > 0;
                return (
                  <div key={type} className="hn-walk-trigger" tabIndex={0} role="button" aria-expanded={open === type} onClick={() => setOpen(open === type ? null : type)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setOpen(open === type ? null : type)} style={{ ...cardStyle, cursor: "pointer", opacity: met ? 1 : 0.85, ...(open === type ? cardOpenStyle : null) }} data-testid={`bestiary-${type}`}>
                    <PortraitFrame stars={stars} met={met}>
                      <CreaturePortrait type={type} size={52} />
                    </PortraitFrame>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: PALETTE.uiText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {met ? t(`enemies.${type}.name` as TranslationKey) : "???"}
                      </div>
                      <div style={{ fontSize: 10, color: PALETTE.uiTextDim }}>{t(`bestiary.family.${ENEMY_VOICE_FAMILY[type]}` as TranslationKey)}</div>
                      {creaturePhase(type) && <div style={whereStyle}>{t("bestiary.foundIn", { place: t(`phases.${creaturePhase(type)!.i18nKey}.name` as TranslationKey) })}</div>}
                      <Stars stars={stars} label={t("bestiary.stars", { n: stars })} />
                      <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim }}>
                        {next ? t("bestiary.killsNext", { n: fmt(n), next: fmt(next) }) : t("bestiary.killsDone", { n: fmt(n) })}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </>
      ) : tab === "bosses" ? (
        <>
          <div style={subStyle}>{t("bestiary.bossLead", { a: BOSS_STARS[0], b: BOSS_STARS[1], c: BOSS_STARS[2] })}</div>
          <AlbumGoal
            label={t("bestiary.albumBosses", { n: BOSS_STARS[1] })}
            reward={t("castleSkins.HUNTER_THRONE.name")}
            have={bb.mastered}
            total={ALL_BOSSES.length}
            onHunt={() => setTab("hunts")}
            huntLabel={t("bestiary.goHunt")}
          />
          <div style={statRow}>
            <span>{t("bestiary.bossTotal", { n: fmt(bb.total) })}</span>
          </div>
          {(() => {
            const sel = open ? ALL_BOSSES.find((x) => x.id === open) : undefined;
            return sel ? <BossFile boss={sel} kills={bossKills[sel.id] ?? 0} fmt={fmt} /> : null;
          })()}
          <div className="hn-stagger" style={gridStyle}>
            {[...ALL_BOSSES]
              .sort((x, y) => Number(y.isMainBoss) - Number(x.isMainBoss) || (bossKills[y.id] ?? 0) - (bossKills[x.id] ?? 0))
              .map((boss) => {
                const n = bossKills[boss.id] ?? 0;
                const stars = bossStars(n);
                const next = BOSS_STARS.find((v) => n < v);
                const met = n > 0;
                return (
                  <div key={boss.id} className="hn-walk-trigger" tabIndex={0} role="button" aria-expanded={open === boss.id} onClick={() => setOpen(open === boss.id ? null : boss.id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setOpen(open === boss.id ? null : boss.id)} style={{ ...cardStyle, cursor: "pointer", opacity: met ? 1 : 0.85, borderColor: boss.isMainBoss ? "rgba(255,120,60,0.45)" : PALETTE.uiPanelBorder, ...(open === boss.id ? cardOpenStyle : null) }} data-testid={`boss-bestiary-${boss.id}`}>
                    <PortraitFrame stars={stars} met={met} boss={boss.isMainBoss}>
                      <BossPortrait bossId={boss.id} size={52} />
                    </PortraitFrame>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: PALETTE.uiText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {met ? t(`bosses.${boss.i18nKey}.name` as TranslationKey) : "???"}
                      </div>
                      <div style={{ fontSize: 10, color: boss.isMainBoss ? "#ff9a6a" : PALETTE.uiTextDim }}>{boss.isMainBoss ? t("bestiary.mainBoss") : t("bestiary.miniBoss")}</div>
                      {bossPhase(boss.id) && <div style={whereStyle}>{t("bestiary.foundIn", { place: t(`phases.${bossPhase(boss.id)!.i18nKey}.name` as TranslationKey) })}</div>}
                      <Stars stars={stars} label={t("bestiary.stars", { n: stars })} />
                      <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim }}>
                        {next ? t("bestiary.killsNext", { n: fmt(n), next: fmt(next) }) : t("bestiary.killsDone", { n: fmt(n) })}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </>
      ) : tab === "hunts" ? (
        <>
          {bounties && onClaimBounty && (
            <Bounties
              data={bounties}
              onClaim={(id) => {
                if (onClaimBounty(id)) setTick((n) => n + 1);
              }}
              fmt={fmt}
            />
          )}
          <div style={subStyle}>{t("bestiary.huntLead")}</div>
          <div style={huntRulesStyle}>
            {t("bestiary.huntRules", { wave: fmt(Math.max(1, hunt.seasonWave)), hp: Math.round((HUNT_HP_MULT - 1) * 100), speed: Math.round((HUNT_SPEED_MULT - 1) * 100), breach: Math.round((HUNT_BREACH_MULT - 1) * 100) })}
          </div>
          <div className="hn-stagger" style={{ display: "grid", gap: 8, marginTop: 10 }}>
            {PHASES.map((phase, i) => {
              const open = canHuntPhase(phase, hunt.seasonBestWave);
              const boss = MAIN_BOSSES[phase.mainBossId];
              const bossN = boss ? (bossKills[boss.id] ?? 0) : 0;
              const wins = hunt.wins[phase.id] ?? 0;
              const active = hunt.activePhase === i;
              return (
                <div key={phase.id} style={{ ...huntRowStyle, opacity: open ? 1 : 0.55, borderColor: active ? PALETTE.uiAccentBright : PALETTE.uiPanelBorder }} data-testid={`hunt-${phase.id}`}>
                  {boss && <BossPortrait bossId={boss.id} size={46} />}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 800 }}>{t(`phases.${phase.i18nKey}.name` as TranslationKey)}</div>
                    <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim }}>
                      {t("bestiary.huntWaves", { from: phase.startWave, to: phase.endWave })}
                      {boss ? ` · ${t(`bosses.${boss.i18nKey}.name` as TranslationKey)} ${"★".repeat(bossStars(bossN))}${"☆".repeat(3 - bossStars(bossN))}` : ""}
                    </div>
                    <div style={{ display: "flex", gap: 4, marginTop: 3, flexWrap: "wrap" }}>
                      {[...new Set(phase.enemyPool)].map((type) => {
                        const st = bestiaryStars(kills[type] ?? 0);
                        return (
                          <span key={type} title={t(`enemies.${type}.name` as TranslationKey)} style={{ ...poolChipStyle, borderColor: st >= 2 ? "#cfd6e0" : PALETTE.uiPanelBorder }}>
                            <CreaturePortrait type={type} size={18} />
                            <span style={{ color: st > 0 ? STAR_COLORS[st - 1] : "rgba(255,255,255,0.25)" }}>{"★".repeat(Math.max(1, st))}</span>
                          </span>
                        );
                      })}
                    </div>
                    {wins > 0 && <div style={{ fontSize: 10, color: PALETTE.uiAccentBright, marginTop: 2 }}>{t("bestiary.huntWins", { n: wins })}</div>}
                  </div>
                  {active ? (
                    <button style={{ ...huntBtnStyle, background: "linear-gradient(180deg,#d8a02a,#8a5a10)", borderColor: "#ffd27a" }} onClick={() => onStartHunt(i)} data-testid={`hunt-resume-${phase.id}`}>
                      {t("bestiary.huntNow")}
                    </button>
                  ) : open ? (
                    <button style={huntBtnStyle} onClick={() => onStartHunt(i)} data-testid={`hunt-start-${phase.id}`}>
                      {t("bestiary.huntStart")}
                    </button>
                  ) : (
                    <span style={{ fontSize: 10.5, color: PALETTE.uiTextDim, maxWidth: 110, textAlign: "right" }}>{t("bestiary.huntLocked", { wave: phase.endWave })}</span>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div style={subStyle}>{t("achievements.lead")}</div>
          <div style={{ ...statRow, alignItems: "center" }}>
            <span>{title ? t("achievements.wearing", { title: t(`achievements.list.${title}.title` as TranslationKey) }) : t("achievements.noTitle")}</span>
            {title && (
              <button onClick={() => onEquipTitle(null)} style={smallBtn}>
                {t("achievements.takeOff")}
              </button>
            )}
          </div>
          <div className="hn-stagger" style={{ display: "grid", gap: 6, marginTop: 8 }}>
            {ACHIEVEMENTS.map((a) => {
              const done = unlocked.includes(a.id);
              const [cur, target] = a.progress(stats);
              const worn = title === a.id;
              return (
                <div key={a.id} style={{ ...achStyle, borderColor: done ? PALETTE.uiAccent : PALETTE.uiPanelBorder, opacity: done ? 1 : 0.8 }} data-testid={`achievement-${a.id}`}>
                  <span style={{ fontSize: 18, color: done ? PALETTE.uiAccentBright : "rgba(255,255,255,0.2)" }} aria-hidden="true">
                    {done ? "♛" : "♔"}
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700 }}>{t(`achievements.list.${a.id}.name` as TranslationKey)}</div>
                    <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim }}>{t(`achievements.list.${a.id}.desc` as TranslationKey)}</div>
                    <div style={{ fontSize: 10.5, color: done ? PALETTE.uiAccentBright : PALETTE.uiTextDim, marginTop: 2 }}>
                      {t("achievements.titleReward", { title: t(`achievements.list.${a.id}.title` as TranslationKey) })}
                    </div>
                    {!done && (
                      <div style={barTrack}>
                        <div style={{ ...barFill, width: `${(cur / target) * 100}%` }} />
                      </div>
                    )}
                    {!done && <div style={{ fontSize: 10, color: PALETTE.uiTextDim, marginTop: 2 }}>{`${fmt(cur)} / ${fmt(target)}`}</div>}
                  </div>
                  {done && (
                    <button onClick={() => onEquipTitle(worn ? null : a.id)} style={{ ...smallBtn, ...(worn ? { borderColor: PALETTE.uiAccent, color: PALETTE.uiAccentBright } : null) }} data-testid={`wear-${a.id}`}>
                      {worn ? t("achievements.worn") : t("achievements.wear")}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/** One line of a page's file: shown once the page has `need` stars, otherwise a lock saying which star opens it. */
function FileRow({ have, need, children }: { have: number; need: number; children: ReactNode }) {
  const { t } = useLanguage();
  const open = have >= need;
  return (
    <div style={{ ...fileRowStyle, borderLeftColor: STAR_COLORS[need - 1] }} data-testid={`file-row-${need}`} data-open={open}>
      <span style={{ color: STAR_COLORS[need - 1], fontSize: 12 }} aria-hidden="true">
        {open ? "★" : "🔒"}
      </span>
      <div style={{ minWidth: 0, flex: 1 }}>{open ? children : <span style={{ color: PALETTE.uiTextDim }}>{t(`bestiaryFile.locked${need}` as TranslationKey)}</span>}</div>
    </div>
  );
}

/** INCENTIVOS DO BESTIÁRIO — a creature's file: each star opens more of it, and shows what each star pays. */
function CreatureFile({ type, kills, fmt }: { type: EnemyType; kills: number; fmt: (n: number) => string }) {
  const { t } = useLanguage();
  const stars = bestiaryStars(kills);
  const d = ENEMY_DEFINITIONS[type];
  return (
    <div style={fileStyle} data-testid="bestiary-file">
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <CreaturePortrait type={type} size={64} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 800 }}>{kills > 0 ? t(`enemies.${type}.name` as TranslationKey) : "???"}</div>
          <Stars stars={stars} label={t("bestiary.stars", { n: stars })} />
          <StarPrizes table={CREATURE_STAR_REWARDS} marks={BESTIARY_STARS.map((n) => fmt(n))} stars={stars} />
        </div>
      </div>
      <FileRow have={stars} need={1}>
        <div>{t(`enemies.${type}.description` as TranslationKey)}</div>
        <div style={{ color: "#9fe08a", marginTop: 2 }}>{t("bestiaryFile.weakness", { w: t(`enemies.${type}.weakness` as TranslationKey) })}</div>
      </FileRow>
      <FileRow have={stars} need={2}>
        <div style={statGrid}>
          <span>{t("bestiaryFile.hp", { n: fmt(d.baseHp) })}</span>
          <span>{t("bestiaryFile.speed", { n: d.baseSpeed })}</span>
          <span>{t("bestiaryFile.armor", { n: Math.round(d.damageReduction * 100) })}</span>
          <span>{t("bestiaryFile.regen", { n: Math.round(d.regenPercentPerSecond * 1000) / 10 })}</span>
          <span>{t("bestiaryFile.gold", { n: d.goldReward })}</span>
        </div>
      </FileRow>
      <FileRow have={stars} need={3}>
        <div style={{ fontStyle: "italic", color: "#ffe6a8" }}>{t(`bestiaryFile.lore.${type}` as TranslationKey)}</div>
      </FileRow>
    </div>
  );
}

/** A boss's file: its ability, then its numbers, then — at gold — the boss itself in motion. */
function BossFile({ boss, kills, fmt }: { boss: BossDefinition; kills: number; fmt: (n: number) => string }) {
  const { t } = useLanguage();
  const stars = bossStars(kills);
  return (
    <div style={fileStyle} data-testid="bestiary-file">
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <BossPortrait bossId={boss.id} size={64} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 800 }}>{kills > 0 ? t(`bosses.${boss.i18nKey}.name` as TranslationKey) : "???"}</div>
          <Stars stars={stars} label={t("bestiary.stars", { n: stars })} />
          <StarPrizes table={BOSS_STAR_REWARDS} marks={BOSS_STARS.map((n) => fmt(n))} stars={stars} />
        </div>
      </div>
      <FileRow have={stars} need={1}>
        <strong>{t(`wiki.abilities.${boss.ability}.name` as TranslationKey)}.</strong>{" "}
        {t(`wiki.abilities.${boss.ability}.description` as TranslationKey, { seconds: Math.round(boss.abilityIntervalMs / 100) / 10 })}
      </FileRow>
      <FileRow have={stars} need={2}>
        <div style={statGrid}>
          <span>{t("bestiaryFile.bossHp", { n: boss.hpMultiplierVsBrute })}</span>
          <span>{t("bestiaryFile.speed", { n: boss.speed })}</span>
          <span>{t("bestiaryFile.resist", { n: Math.round(boss.resistance * 100) })}</span>
          <span>{t("bestiaryFile.gold", { n: boss.goldReward })}</span>
        </div>
      </FileRow>
      <FileRow have={stars} need={3}>
        <div style={{ color: "#ffe6a8", marginBottom: 4 }}>{t("bestiaryFile.trophy")}</div>
        <video src={`/bosses/${boss.id}.mp4`} poster={`/bosses/${boss.id}.webp`} autoPlay loop muted playsInline preload="none" width={1104} height={768} style={{ width: "100%", maxWidth: 320, height: "auto", borderRadius: 8, border: "1px solid #ffd25e", display: "block" }} />
      </FileRow>
    </div>
  );
}

/** What each star of a page pays, the ones already earned marked. */
function StarPrizes({ table, marks, stars }: { table: readonly RewardBundle[]; marks: string[]; stars: number }) {
  const { t } = useLanguage();
  return (
    <div style={{ display: "grid", gap: 3, marginTop: 2 }}>
      {table.map((bundle, i) => (
        <div key={i} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 10.5, opacity: i < stars ? 0.55 : 1 }}>
          <span style={{ color: STAR_COLORS[i], minWidth: 64 }}>{t("bestiaryFile.starAt", { n: marks[i]! })}</span>
          <BundleLabel b={bundle} />
          {i < stars && <span style={{ color: "#9fe08a" }}>✓</span>}
        </div>
      ))}
    </div>
  );
}

/** CAÇADAS DA SEMANA — three bounties, the same for everyone, new every Monday. */
function Bounties({ data, onClaim, fmt }: { data: NonNullable<BestiaryPanelProps["bounties"]>; onClaim: (id: string | "bonus") => void; fmt: (n: number) => string }) {
  const { t } = useLanguage();
  const days = Math.max(0, Math.ceil((data.endsAtMs - Date.now()) / 86400000));
  const label = (b: BountyView) =>
    b.kind === "KILL_TYPE"
      ? t("bounty.killType", { n: fmt(b.target), name: t(`enemies.${b.enemy}.name` as TranslationKey) })
      : t(`bounty.${b.kind}` as TranslationKey, { n: fmt(b.target) });
  return (
    <div style={bountyBoxStyle} data-testid="bestiary-bounties">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
        <div style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 15, fontWeight: 700, color: PALETTE.uiAccentBright }}>{t("bounty.title")}</div>
        <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim }}>{t("bounty.ends", { n: days })}</div>
      </div>
      <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim, marginTop: 2 }}>{t("bounty.lead")}</div>
      <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
        {data.list.map((b) => (
          <div key={b.id} style={{ ...bountyRowStyle, borderColor: b.claimed ? "rgba(159,224,138,0.5)" : b.done ? PALETTE.uiAccentBright : PALETTE.uiPanelBorder }} data-testid={`bounty-${b.kind}`}>
            {b.enemy ? <CreaturePortrait type={b.enemy} size={34} /> : <span style={{ fontSize: 22, width: 34, textAlign: "center" }} aria-hidden="true">{b.kind === "ELITES" ? "⚔" : "☠"}</span>}
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 700 }}>{label(b)}</div>
              <div style={barTrack}>
                <div style={{ ...barFill, width: `${Math.min(100, (b.progress / b.target) * 100)}%`, background: b.done ? "linear-gradient(90deg,#9fe08a,#ffd25e)" : PALETTE.uiAccent }} />
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 3, flexWrap: "wrap" }}>
                <span style={{ fontSize: 10.5, color: PALETTE.uiTextDim }}>{`${fmt(b.progress)} / ${fmt(b.target)}`}</span>
                <BundleLabel b={b.reward} />
              </div>
            </div>
            {b.claimed ? (
              <span style={{ fontSize: 11, color: "#9fe08a", fontWeight: 700 }}>{t("bounty.claimed")}</span>
            ) : (
              <button style={{ ...claimBtnStyle, ...(b.done ? null : claimBtnOffStyle) }} disabled={!b.done} onClick={() => onClaim(b.id)} data-testid={`bounty-claim-${b.kind}`}>
                {t("bounty.claim")}
              </button>
            )}
          </div>
        ))}
        <div style={{ ...bountyRowStyle, borderStyle: "dashed", borderColor: data.bonusReady ? PALETTE.uiAccentBright : PALETTE.uiPanelBorder }}>
          <span style={{ fontSize: 20, width: 34, textAlign: "center" }} aria-hidden="true">
            ♛
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>{t("bounty.bonus")}</div>
            <BundleLabel b={BOUNTY_ALL_BONUS} />
          </div>
          {data.bonusClaimed ? (
            <span style={{ fontSize: 11, color: "#9fe08a", fontWeight: 700 }}>{t("bounty.claimed")}</span>
          ) : (
            <button style={{ ...claimBtnStyle, ...(data.bonusReady ? null : claimBtnOffStyle) }} disabled={!data.bonusReady} onClick={() => onClaim("bonus")} data-testid="bounty-claim-bonus">
              {t("bounty.claim")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Where to find it: the first region whose spawns include this creature. */
function creaturePhase(type: EnemyType) {
  return PHASES.find((p) => p.enemyPool.includes(type)) ?? null;
}
/** Where to find a boss: the region it guards (main boss) or haunts (its own mini-boss). */
function bossPhase(id: string) {
  return PHASES.find((p) => p.mainBossId === id || p.miniBossId === id) ?? null;
}

/**
 * BESTIÁRIO COM MOLDURA (Dec 2026) — each portrait sits in a frame like the inventory's: a light runs
 * round its edge in the metal of the star it has earned (bronze, silver, gold — gold also throws sparks).
 * Not met yet: a dark silhouette with a pale rim, so the player can tell what to look for.
 */
const FRAME_METAL = ["#8a7a66", ...STAR_COLORS];
function PortraitFrame({ stars, met, boss, children }: { stars: number; met: boolean; boss?: boolean; children: ReactNode }) {
  const metal = met ? FRAME_METAL[stars]! : "#4a3d30";
  return (
    <div
      style={{
        position: "relative",
        flex: "none",
        width: 60,
        height: 60,
        borderRadius: 10,
        display: "grid",
        placeItems: "center",
        background: `radial-gradient(ellipse 60% 55% at 50% 45%, ${met ? `${metal}33` : "rgba(255,220,170,.06)"}, transparent 72%), radial-gradient(ellipse 60% 18% at 50% 94%, rgba(0,0,0,.6), transparent 70%), linear-gradient(160deg,#221a12,#0a0705 78%)`,
        border: `1px solid ${met ? `${metal}aa` : "#3a2f24"}`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,.07), inset 0 0 14px rgba(0,0,0,.7)${boss && met ? ", 0 0 10px rgba(255,120,60,.35)" : ""}`,
      }}
    >
      {met && <GlowEdge color={metal} speed={[9, 7, 5.5, 4][stars]!} radius={10} dim={stars === 0 ? 0.45 : 1} second={stars >= 3 ? "#fff3c4" : undefined} />}
      {met && stars >= 3 && <Sparks color={metal} count={4} />}
      <div style={{ position: "relative", zIndex: 1, filter: met ? "drop-shadow(0 2px 2px rgba(0,0,0,.8))" : "brightness(0) drop-shadow(0 0 1px rgba(255,214,160,.8)) drop-shadow(0 0 4px rgba(255,214,160,.25))" }}>
        {children}
      </div>
    </div>
  );
}

function Stars({ stars, label }: { stars: number; label: string }) {
  return (
    <div style={{ display: "flex", gap: 2, margin: "3px 0" }} aria-label={label}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ fontSize: 12, color: i < stars ? STAR_COLORS[i] : "rgba(255,255,255,0.15)" }}>
          ★
        </span>
      ))}
    </div>
  );
}

/** An album's progress towards its castle skin, with a shortcut to the Hunts. */
function AlbumGoal({ label, reward, have, total, onHunt, huntLabel }: { label: string; reward: string; have: number; total: number; onHunt: () => void; huntLabel: string }) {
  const pct = total > 0 ? Math.min(100, (have / total) * 100) : 0;
  return (
    <div style={albumStyle} data-testid="bestiary-album-goal">
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11.5, color: PALETTE.uiText }}>
          {label} <b style={{ color: PALETTE.uiAccentBright }}>{reward}</b>
        </div>
        <div style={barTrack}>
          <div style={{ ...barFill, width: `${pct}%`, background: "linear-gradient(90deg,#cfd6e0,#ffcf5e)" }} />
        </div>
        <div style={{ fontSize: 10.5, color: PALETTE.uiTextDim, marginTop: 2 }}>{`${have} / ${total}`}</div>
      </div>
      <button style={smallBtn} onClick={onHunt}>
        {huntLabel}
      </button>
    </div>
  );
}

const cardOpenStyle: CSSProperties = { borderColor: "#ffd25e", boxShadow: "0 0 0 1px #ffd25e inset" };
const fileStyle: CSSProperties = { display: "grid", gap: 6, marginTop: 10, padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(255,210,94,0.45)", background: "linear-gradient(160deg, rgba(255,210,94,0.08), rgba(0,0,0,0.3))" };
const fileRowStyle: CSSProperties = { display: "flex", gap: 8, alignItems: "flex-start", padding: "6px 8px", borderRadius: 6, borderLeft: "3px solid", background: "rgba(0,0,0,0.25)", fontSize: 11.5, lineHeight: 1.45 };
const statGrid: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "4px 14px", fontWeight: 700 };
const bountyBoxStyle: CSSProperties = { marginTop: 10, padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(255,210,94,0.45)", background: "linear-gradient(160deg, rgba(255,190,70,0.1), rgba(0,0,0,0.3))" };
const bountyRowStyle: CSSProperties = { display: "flex", alignItems: "center", gap: 10, padding: "7px 9px", borderRadius: 8, border: "1px solid", background: "rgba(0,0,0,0.25)" };
const claimBtnStyle: CSSProperties = { padding: "6px 12px", borderRadius: 7, border: "1px solid #ffe6a8", background: "linear-gradient(180deg,#ffe08a,#e8a630)", color: "#2a1604", fontWeight: 800, fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" };
const claimBtnOffStyle: CSSProperties = { filter: "grayscale(0.8) brightness(0.6)", cursor: "not-allowed" };
const albumStyle: CSSProperties = { display: "flex", alignItems: "center", gap: 10, marginTop: 10, padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(255,207,94,0.35)", background: "rgba(255,207,94,0.06)" };
const huntRulesStyle: CSSProperties = { marginTop: 8, padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(255,90,60,0.4)", background: "rgba(255,60,30,0.08)", fontSize: 11, lineHeight: 1.45, color: "#ffd2c0" };
const huntRowStyle: CSSProperties = { display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 8, border: "1px solid", background: "rgba(0,0,0,0.25)" };
const poolChipStyle: CSSProperties = { display: "inline-flex", alignItems: "center", gap: 2, padding: "1px 4px 1px 1px", borderRadius: 6, border: "1px solid", fontSize: 9, background: "rgba(0,0,0,0.25)" };
const huntBtnStyle: CSSProperties = { padding: "7px 14px", borderRadius: 7, border: "1px solid #ff7a4a", background: "linear-gradient(180deg,#c8401e,#7a1e0c)", color: "#fff", fontWeight: 800, fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" };

const panelStyle: CSSProperties = {
  position: "absolute",
  top: 12,
  left: "50%",
  transform: "translateX(-50%)",
  width: 640,
  maxWidth: "calc(100% - 24px)",
  maxHeight: "calc(100% - 24px)",
  overflowY: "auto",
  padding: "16px 16px 14px",
  borderRadius: 12,
  border: `1px solid ${PALETTE.uiPanelBorder}`,
  background: "linear-gradient(160deg, rgba(54,36,22,0.98), rgba(26,17,10,0.99))",
  color: PALETTE.uiText,
  boxShadow: "0 14px 36px rgba(0,0,0,0.6)",
  zIndex: 30,
};
const closeStyle: CSSProperties = { position: "absolute", top: 8, right: 10, background: "transparent", border: "none", color: PALETTE.uiTextDim, fontSize: 18, cursor: "pointer" };
const titleStyle: CSSProperties = { fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 18, fontWeight: 700, color: PALETTE.uiAccentBright };
const subStyle: CSSProperties = { fontSize: 11, color: PALETTE.uiTextDim, marginTop: 8, lineHeight: 1.45 };
const tabsStyle: CSSProperties = { display: "flex", gap: 6, marginTop: 10, borderBottom: `1px solid ${PALETTE.uiPanelBorder}` };
const tabStyle: CSSProperties = { padding: "6px 10px", background: "none", border: "none", borderBottom: "2px solid transparent", color: PALETTE.uiTextDim, fontWeight: 700, fontSize: 12, cursor: "pointer", marginBottom: -1 };
const tabOnStyle: CSSProperties = { color: PALETTE.uiAccentBright, borderBottomColor: PALETTE.uiAccent };
const statRow: CSSProperties = { display: "flex", justifyContent: "space-between", gap: 10, marginTop: 8, fontSize: 12, fontWeight: 700, flexWrap: "wrap" };
const gridStyle: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 8, marginTop: 10 };
const whereStyle: CSSProperties = { fontSize: 10, color: "#c9b38a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };
const cardStyle: CSSProperties = { display: "flex", gap: 8, alignItems: "center", padding: "6px 8px", borderRadius: 8, border: `1px solid ${PALETTE.uiPanelBorder}`, background: "rgba(0,0,0,0.25)" };
const achStyle: CSSProperties = { display: "flex", gap: 10, alignItems: "center", padding: "8px 10px", borderRadius: 8, border: "1px solid", background: "rgba(0,0,0,0.22)" };
const smallBtn: CSSProperties = { padding: "4px 9px", borderRadius: 6, border: `1px solid ${PALETTE.uiPanelBorder}`, background: "rgba(0,0,0,0.3)", color: PALETTE.uiText, fontWeight: 700, fontSize: 11, cursor: "pointer", whiteSpace: "nowrap" };
const barTrack: CSSProperties = { height: 4, borderRadius: 2, background: "rgba(255,255,255,0.1)", marginTop: 4, overflow: "hidden" };
const barFill: CSSProperties = { height: "100%", background: PALETTE.uiAccent };
