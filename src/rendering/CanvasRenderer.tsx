import { canvasDpr, createFrameGovernor, frameDue, frameSlot, minFrameMs, noteUserInteraction, RENDER_PROFILE, renderFrameMs, setSceneCalm } from "./performanceProfile";
import { PROPS_3D } from "@/hybrid3d/mapProps3d";
import { drawSkinImpacts } from "@/rendering/skinShotFx";
import { footprints } from "./footprints";
import { getViewTransform, getZoom, panBy, screenToWorld, setViewHeadroom, viewMatrix, worldToScreen, zoomAt } from "./viewCamera";
import { bossOnScreen } from "./bossScreen";
import { deathImpact } from "./deathImpact";
import { elementDeaths } from "./elementDeaths";
import { bossEntrance } from "./bossEntrance";
import { lastElementHit, lastHitAt } from "./hitMemory";
import { BOSS_SHEETS } from "./bossSheets";
import { activeKillFx, drawKillFx } from "./duelLooks";
import { LootFx } from "./lootFx";
import type { ProjectileInstance } from "@/entities/Projectile";
import { CombatFx, preloadCombatFxArt } from "./combatFx";
import { drawCloudShadows, drawCorruption, drawGrimGrade, drawGroundMist, drawLightningFlash, drawWeather, drawFireflies, drawLighting, drawSkyLife, drawSunShafts, rgbOf, timeOfDay, type LightSource } from "./ambientLight";
import { getMapDecorations } from "./mapDecorations";
import { drawCity } from "./citySprites";
import { getCityPlots } from "@/data/cityPlots";
import { builtBuildings, type CityBuildingId } from "@/config/city";
import { useEffect, useRef, type MutableRefObject, type RefObject } from "react";
import type { GameEngine, RenderSnapshot } from "@/engine/GameEngine";
import { BOSS_ALERT_BADGE_MS } from "@/config/bossFury";
import type { EnemyInstance } from "@/entities/Enemy";
import type { CombatVfxEvent } from "@/engine/CombatVfxEvents";
import type { TowerType } from "@/config/towerStats";
import { getMapLayout, type BuildSite, type MapLayout } from "@/data/mapLayouts";
import { createTowerInstance, type TowerInstance } from "@/entities/Tower";
import { WORLD_SIZE } from "@/config/gameBalance";
import { distance, type Vector2 } from "@/utils/geometry";
import { getEquippedSkinGameplayEffect, getTowerStats } from "@/entities/Tower";
import { PALETTE, TOWER_THEME, ARCHETYPE_VISUAL_SCALE, ENEMY_DISPLAY_SCALE } from "./theme";
import { getCreatureVfxProfile } from "@/config/creatureVfxProfile";
import { getBiome } from "./biomes";
import { drawGarrison2D } from "./garrison2d";
import { getActiveMapLayout } from "@/data/mapLayouts";
import { collectSiegeWarnings } from "@/engine/BossManager";
import { setMapTurned, upright } from "./mapOrientation";
import { getMapBrightness } from "./mapBrightness";
import { blessedShotType, type WaveElement } from "@/config/waveElements";
import { isPurchasedSkinLook } from "@/config/towerSkins";
import { drawDesertAmbience, drawFrozenAmbience, drawVolcanicAmbience } from "./mapAmbience";
import { drawWorldAmbience, hasWorldAmbience } from "./worldAmbience";
import { drawWaterSurface, hasWaterSurface } from "./waterSurface";
import { drawBakedGround, drawEmissiveHalos, drawWaterMotion, drawGroundEmissive, getGroundBake, hasGroundBake, withoutLavaPools, withoutRoadPastGate, withoutStrayScenery } from "./groundBakes";
import { drawRealisticAtmosphere } from "./atmosphere";
import { emergenceProgress } from "./riftPortal";
import { pruneTowerAims, steerTowerAim } from "./towerSprites";
import { findPrimaryTarget } from "@/engine/CombatSystem";
import {
  drawAmbientParticles,
  drawBackground,
  drawDecorations,
  drawFog,
  drawPath,
  drawPathEndpoints,
  getPortalAnchor,
  getFortressAnchor,
  drawRangeCircle,
  drawSlot,
  drawVignette,
} from "./MapRenderer";
import { drawBossAura, drawEliteAura, drawEnemy, drawEnemyHpBar, drawEnrageShieldRing, drawProjectile, drawTower, getEnemyVfxProfile, drawBossFury, drawTowerStun, drawTowerRelic, drawEnemyMark, drawTowerBossAlert } from "./EntityRenderer";
import { AURA_RADIUS } from "@/config/itemRolls";
import { VfxManager } from "./vfx";
import { SpecialVfxLayer } from "./specialVfx";
import { setSpriteBiome } from "./enemySprites";
import { getTowerSpecialAtLevel } from "@/config/towerStats";
import { INFERNO_SPECIAL } from "@/config/towerSpecials";
import type { EnemyType } from "@/config/enemyStats";
import { getCastleHpTier } from "@/config/castleConfig";
import type { RunPhase } from "@/engine/types";
import type { DecorationKind } from "./mapDecorations";

/** World units a main boss (horns and raised weapon included) reaches above the road it walks on. */
const BOSS_HEADROOM = 105;

const SLOT_HIT_RADIUS = 22;
const TOWER_HIT_RADIUS = 20;

/**
 * MUNDO 3D — FASE 2: while the 3D world layer is active, TREE/ROCK/RUIN
 * decorations get a real 3D counterpart (`rendering3d/world/worldVegetation.ts`,
 * built from that same biome's decoration layout) — these three kinds
 * are the ones skipped here so nothing is ever drawn twice. GRASS/FLOWER/
 * WATER/TORCH/ROOT/CRYSTAL stay 2D either way.
 */
const WORLD_LAYER_3D_DECORATION_KINDS: ReadonlySet<DecorationKind> = new Set(["TREE", "ROCK", "RUIN"]);

interface Transform {
  scale: number;
  offsetX: number;
  offsetY: number;
  /** CELULAR EM PÉ — the map is turned (rendering/viewCamera.ts). */
  rotated?: boolean;
}

interface CanvasRendererProps {
  engine: GameEngine;
  pendingTowerType: TowerType | null;
  onSlotClick: (slotId: string) => void;
  onTowerClick: (towerId: string) => void;
  onBackgroundClick: () => void;
  /**
   * INIMIGOS 3D — ids currently covered by the 3D enemy overlay (see
   * `src/rendering3d/`), read fresh each frame so their 2D sprite is never
   * drawn underneath it. Optional and defaults to nothing hidden, so a
   * caller that never passes this (or an environment where the 3D overlay
   * never mounts — no WebGL, load error) leaves 2D enemy rendering
   * byte-for-byte identical to before this prop existed.
   */
  hidden3DEnemyIds?: RefObject<ReadonlySet<string>>;
  /**
   * MUNDO 3D — FASE 3 gameplay-integration test: id of the ONE tower
   * currently covered by `WorldGameplayTestLayer`'s 3D body (IRONWOOD
   * only, at most one at a time in this test), read fresh each frame so
   * its 2D sprite is never drawn underneath it. The tower's range circle
   * (drawn separately, right after this) is NEVER skipped — selection
   * feedback always stays visible even for the 3D-covered tower. Optional,
   * defaults to nothing hidden — same fallback contract as
   * `hidden3DEnemyIds`.
   */
  hidden3DTowerIds?: RefObject<ReadonlySet<string>>;
  /**
   * MAP LAYOUTS — the benched tower about to be placed (DEPLOY), or null.
   * While placing (this, or a tower type chosen in the palette), hovering a
   * site previews the tower's range there, the stretch of road it would
   * cover and that share as a percentage.
   */
  placingTower?: TowerInstance | null;
  /** Already-translated strings for the placement preview ("{pct}" is replaced). */
  previewLabels?: { highGround: string; altar: string };
  /**
   * MUNDO 3D — true while the background 3D terrain/atmosphere layer
   * (`src/rendering3d/world/`) is mounted and rendering behind this
   * canvas. Skips ONLY the flat 2D `drawBackground` fill (and makes the
   * canvas element's own CSS background transparent) so the 3D layer
   * shows through where the 2D canvas used to paint solid ground/sky —
   * every other 2D draw call (path, decorations, towers, enemies, HP
   * bars, fog, vignette, the castle's HP-tier visuals) is untouched and
   * keeps drawing exactly as before, on top of the 3D backdrop. Optional,
   * defaults to false, so a caller that never passes this (or an
   * environment where the 3D layer never mounts — no WebGL, load error)
   * leaves 2D rendering byte-for-byte identical to before this prop
   * existed — the same fallback contract `hidden3DEnemyIds` already
   * established.
   */
  worldLayerActive?: boolean;
  /**
   * CAMPO DE BATALHA 3D (prévia) — filled with this canvas's own click and
   * hover handling, keyed by world position, so a layer drawn on top (the 3D
   * battlefield) can turn a tap on its ground into exactly the same action a
   * click here would take.
   */
  pointerBridge?: MutableRefObject<MapPointerBridge | null>;
  /** HÍBRIDO (prévia) — a live 3D castle is drawn over the map, so skip the whole 2D fortress. */
  hideCastle?: boolean;
}


/** How far before the gate a creature starts walking in (shrinking and fading). */
const GATE_ENTRY_DISTANCE = 46;

export interface MapPointerBridge {
  click(world: Vector2): void;
  hover(world: Vector2 | null): void;
}

interface PrevEnemyState {
  hp: number;
  position: Vector2;
  type: EnemyType;
  direction: Vector2;
  /** World-clock timestamp (rAF time) this enemy was last hit — drives the Crawler hit-flash. */
  lastHitTimestamp: number;
  /** A boss/mini-boss death gets the same premium burst treatment as the Crawler proof piece — an event, not a routine kill. */
  isBoss: boolean;
  /** True while a FULL freeze (SlowEffect.percent === 1, see entities/Enemy.ts's Frostborn Deep Freeze) was active last frame — drives the SHATTER VFX the instant it naturally expires (spec section 11: "SHATTER quando o freeze terminar"). Purely a render-side read of gameplay state; never influences it. */
  wasFrozen: boolean;
  /** Snapshot of the full EnemyInstance the last time it was seen alive — reused as-is by the FASE 3 death-collapse animation below so it can call the real drawEnemy with the exact body/pose the creature had at its last living frame. Optional so existing hand-built test fixtures (CanvasRenderer.detectVfxEvents.test.ts) that don't care about the death-collapse animation don't need one. */
  lastSeen?: EnemyInstance;
}

/**
 * FASE 3 — a short-lived, render-only "corpse" spawned the instant an enemy
 * is detected as having died (see detectVfxEvents' existing prev.hp<=0.01
 * branch, which already reliably tells a real kill apart from reaching the
 * base). Reuses drawEnemy verbatim — same body, same scale, same boss
 * color — under an outer collapse transform, so zero new per-creature art is
 * needed for any of the 50+ creatures this applies to.
 */
interface DeathAnimation {
  enemy: EnemyInstance;
  scale: number;
  bossColor?: string;
  /** The `timeMs` drawEnemy is called with — frozen at the death instant so the body's own idle/gait animation stops exactly at its death pose instead of continuing to animate while it collapses. */
  freezeTimeMs: number;
  startTimestamp: number;
  totalMs: number;
  /** -1/1 — which way a regular creature tips over; irrelevant for the boss sink-in-place treatment. */
  tipSign: number;
}

const DEATH_ANIM_MS_REGULAR = 620;
const DEATH_ANIM_MS_MINIBOSS = 620;
const DEATH_ANIM_MS_BOSS = 900;
// CREATURE PRESENTATION PASS spec section 8 — raised from 6: a real
// multi-kill moment (an upgraded AoE tower or several towers finishing off
// a cluster in the same frame) could exceed 6 simultaneous deaths well
// within this animation's own 420-900ms lifetime, and the (6+1)th kill
// would skip the push below entirely — its body vanishing instantly on the
// same frame its death burst/floating number appear, exactly the "corpo
// desaparece antes do VFX" desync this pass was told to hunt down. Each
// entry is just a short-lived reuse of the real drawEnemy call already
// paid for every live enemy, so this stays cheap even at the 30-50
// concurrent enemy counts this pass was validated against.
const MAX_DEATH_ANIMATIONS = 14;

/** ATMOSFERA — maps whose ground glows by day as well as by night: the glow's strength and the colour of its halo. */
const DAY_GLOW: Record<string, { gain: number; halo: number; rgb: readonly [number, number, number] }> = {
  VOLCANIC_WASTES: { gain: 0.3, halo: 0.55, rgb: [255, 100, 24] },
  CRYSTAL_SEA: { gain: 0.25, halo: 0.45, rgb: [80, 220, 255] },
};

/**
 * Owns the <canvas>. Runs its own requestAnimationFrame draw loop reading
 * engine.getRenderSnapshot() directly — this never goes through React
 * state/re-renders, so the visual frame rate is independent of how often
 * the HUD (a separate component) re-renders.
 *
 * It also owns a VfxManager (see ./vfx) that is fed by diffing this
 * frame's snapshot against the previous one — a purely cosmetic layer
 * (damage numbers, death bursts, build/upgrade/gold feedback) with no
 * connection back to GameEngine.
 */
/** Last seen Mastery level per tower id — render-side diff for the Mastery level-up burst. */
const prevTowerMastery = new Map<string, number>();

/**
 * Turns a turreted tower (Ironwood's ballista) towards the enemy it is really
 * shooting at — the same "furthest along the path within range" pick the
 * combat system uses — at a limited turn speed, so it visibly tracks its
 * prey; with nothing in range it slowly scans back and forth. Purely visual.
 */
function updateTurretAim(tower: RenderSnapshot["towers"][number], enemies: readonly EnemyInstance[], timestamp: number, frameDt: number): void {
  const target = findPrimaryTarget(tower.position, getTowerStats(tower).range, enemies);
  steerTowerAim(tower.id, tower.position, target?.position ?? null, timestamp, frameDt);
}

export function CanvasRenderer({
  engine,
  pendingTowerType,
  onSlotClick,
  onTowerClick,
  onBackgroundClick,
  hidden3DEnemyIds,
  hidden3DTowerIds,
  worldLayerActive = false,
  placingTower = null,
  previewLabels,
  pointerBridge,
  hideCastle = false,
}: CanvasRendererProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** THE AIR LAYER — a second canvas over the 3D layer for shots, hits, damage numbers and HP bars. */
  const airRef = useRef<HTMLCanvasElement>(null);
  const transformRef = useRef<Transform>({ scale: 1, offsetX: 0, offsetY: 0 });
  const cssSizeRef = useRef({ w: WORLD_SIZE.width, h: WORLD_SIZE.height });
  /** ZOOM — a press that turns into a drag pans the map and must not also click. */
  const dragRef = useRef<{ x: number; y: number; moved: boolean; id: number } | null>(null);
  const suppressClickRef = useRef(false);
  /** Fingers on the map right now, and the distance between two of them while pinching. */
  const touchesRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef(0);
  const latestSnapshotRef = useRef<RenderSnapshot | null>(null);
  const pendingTowerTypeRef = useRef<TowerType | null>(pendingTowerType);
  pendingTowerTypeRef.current = pendingTowerType;
  const placingTowerRef = useRef<TowerInstance | null>(placingTower);
  placingTowerRef.current = placingTower;
  const previewLabelsRef = useRef(previewLabels);
  previewLabelsRef.current = previewLabels;
  /** Pointer position in world units (null when the pointer is off the map). */
  const hoverWorldRef = useRef<Vector2 | null>(null);
  const worldLayerActiveRef = useRef(worldLayerActive);
  const hideCastleRef = useRef(hideCastle);
  hideCastleRef.current = hideCastle;
  worldLayerActiveRef.current = worldLayerActive;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // THE AIR LAYER — shots, impacts, blasts, damage numbers, HP bars and loot are drawn on their own
    // canvas stacked ABOVE the 3D layer (towers, creatures, rocks, trees, lava pools), so nothing on
    // the map can ever hide a shot or a hit (owner's call, Dec 2026: "os danos da torre passam por
    // baixo das coisas em certos mapas, incluindo a lava").
    const air = airRef.current;
    const actx = air?.getContext("2d") ?? ctx;

    let rafId: number;
    const vfx = new VfxManager();
    // REALISTIC COMBAT EFFECTS (rendering/combatFx.ts) — each landed shot gets its own tower's impact.
    const combatFx = new CombatFx();
    const lootFx = new LootFx();
    preloadCombatFxArt();
    // Owner's call (Dec 2026): the screen no longer shakes when monsters take damage — hits keep their flashes and sparks.
    combatFx.onShake = null;
    let flyingProjectiles = new Map<string, ProjectileInstance>();
    // TOWER MAGIC VFX — see specialVfx.ts. `seenSpecialIds` makes each
    // special projectile spawn its signature effect exactly once (rebuilt
    // every frame from the live projectiles, so it never grows).
    const specialVfx = new SpecialVfxLayer();
    let seenSpecialIds = new Set<string>();
    let prevEnemies = new Map<string, PrevEnemyState>();
    let prevTowerLevels = new Map<string, number>();
    let prevTowerHp = new Map<string, number>();
    let prevTowerCooldowns = new Map<string, number>();
    const towerAttackTimestamps = new Map<string, number>();
    let prevPhase: RunPhase | null = null;
    let lastFrameTimestamp: number | null = null;
    // FASE 3 — real curve-following heading (spec sections 3/8): the path's
    // raw tangent changes in small discrete steps (ENEMY_PATH is a densely
    // sampled but still piecewise-straight Catmull-Rom spline), so rotating
    // straight to it every frame can read as a snap on a tight curve. This
    // map holds each enemy's own smoothed facing angle, turned toward the
    // raw tangent at a bounded max radians/ms (heavier creatures turn
    // slower) instead of jumping to it — rebuilt fresh every frame like
    // `prevEnemies` above so a despawned enemy's entry is simply never
    // recreated (no manual cleanup needed).
    let headingState = new Map<string, number>();
    // FASE 3 — client-only death-collapse animations (spec section 11): a
    // brief "corpo tombando" pose reusing the enemy's OWN real draw function
    // (drawEnemy) frozen at its death instant, under a collapse transform.
    // Purely a rendering tail after the engine has already removed the
    // enemy — zero effect on kill timing, gold, drops, or wave state.
    let deathAnimations: DeathAnimation[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = canvasDpr();
      const cssWidth = parent.clientWidth;
      const cssHeight = parent.clientHeight;

      canvas.width = cssWidth * dpr;
      canvas.height = cssHeight * dpr;
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;
      if (air) {
        air.width = canvas.width;
        air.height = canvas.height;
        air.style.width = `${cssWidth}px`;
        air.style.height = `${cssHeight}px`;
      }

      cssSizeRef.current = { w: cssWidth, h: cssHeight };
      applyView();
    };
    // ZOOM — the world→screen transform comes from the shared view camera (fit-the-map at zoom 1)
    const applyView = () => {
      const dpr = canvasDpr();
      const v = getViewTransform(cssSizeRef.current.w, cssSizeRef.current.h);
      transformRef.current = { scale: v.scale * dpr, offsetX: v.offsetX * dpr, offsetY: v.offsetY * dpr, rotated: v.rotated };
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);


    // O CASTELO VIRA CIDADE — remembers which buildings already stood, so only a newly raised one plays its rise.
    let cityKnown: Set<CityBuildingId> | null = null;
    const cityRaisedAt = new Map<CityBuildingId, number>();
    // DESEMPENHO NO CELULAR — on phones the battle is drawn at most 30 times a second
    const governor = createFrameGovernor(() => resize());
    let lastDrawnAt: number | null = null;
    const draw = (timestamp: number) => {
      if (!frameSlot(timestamp) || !frameDue(timestamp, lastDrawnAt, renderFrameMs(timestamp))) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      lastDrawnAt = timestamp;
      // a calm scene draws slowly on purpose — that must never read as "this device can't keep up"
      if (renderFrameMs(timestamp) === minFrameMs()) governor.sample(timestamp);
      const frameDt = lastFrameTimestamp === null ? 16 : Math.min(timestamp - lastFrameTimestamp, 100);
      lastFrameTimestamp = timestamp;

      const snapshot = engine.getRenderSnapshot();
      // CALMA — nothing on the road and nothing in the air: draw less often until something moves (performanceProfile.ts)
      setSceneCalm(snapshot.enemies.length === 0 && snapshot.projectiles.length === 0 && pendingTowerTypeRef.current === null && placingTowerRef.current === null);
      const hud = engine.getHudSnapshot();
      // MAP LAYOUTS — road and build sites come from the map being played.
      const layout = getMapLayout(snapshot.mapLayoutId);
      const roadPath = layout.path;
      // a road hugging the top edge gets headroom above the map, so tall bosses there stay on screen
      let roadTop = Infinity;
      for (const p of roadPath) roadTop = Math.min(roadTop, p.y);
      setViewHeadroom(BOSS_HEADROOM - roadTop);
      const gateHomePosition = roadPath[roadPath.length - 1]!;
      const portalAnchor = getPortalAnchor(roadPath);
      latestSnapshotRef.current = snapshot;
      lootFx.sync(snapshot.lootDrops, timestamp);

      const castleHpPercent = hud.maxBaseHp > 0 ? hud.baseHp / hud.maxBaseHp : 1;
      const biome = getBiome(snapshot.biomeId);
      setSpriteBiome(biome.id);
      // CORREÇÃO DE REQUISITOS (SEASON COMPETITIVA — Gold feedback fix): Gold
      // gain no longer spawns a world-space canvas popup here — it read as
      // "behind/near the castle" because its spawn position was always a
      // kill location or the castle gate, never a fixed, legible spot. The
      // feedback moved entirely to a HUD-anchored React indicator (see
      // ui/HUD.tsx's GoldGainIndicator) that diffs hud.gold itself — no
      // canvas involvement, no camera shake, same aggregated "+N" text,
      // zero change to the actual Gold value/economy.
      detectVfxEvents(
        snapshot,
        castleHpPercent,
        hud.phase,
        prevPhase,
        vfx,
        prevEnemies,
        prevTowerLevels,
        prevTowerHp,
        gateHomePosition,
        engine.drainCombatVfxEvents(),
        deathAnimations,
        biome.palette.accentGlow,
        timestamp,
      );
      prevPhase = hud.phase;

      // Attack detection: a tower's cooldown only ever counts down during
      // normal play — it can only go UP when an attack just reset it. That
      // jump is the one reliable "this tower just fired" signal available
      // from the engine's own data, no extra event plumbing needed.
      for (const tower of snapshot.towers) {
        const prevCooldown = prevTowerCooldowns.get(tower.id);
        if (prevCooldown !== undefined && tower.cooldownRemainingMs > prevCooldown + 50) {
          towerAttackTimestamps.set(tower.id, timestamp);
        }
      }
      prevTowerCooldowns = new Map(snapshot.towers.map((t) => [t.id, t.cooldownRemainingMs]));

      prevEnemies = new Map(
        snapshot.enemies.map((e) => {
          const prior = prevEnemies.get(e.id);
          const hit = prior !== undefined && e.hp < prior.hp;
          return [
            e.id,
            {
              hp: e.hp,
              position: e.position,
              type: e.type,
              direction: e.direction,
              lastHitTimestamp: hit ? timestamp : (prior?.lastHitTimestamp ?? -Infinity),
              isBoss: e.boss !== undefined,
              wasFrozen: e.slow?.percent === 1,
              lastSeen: e,
            },
          ];
        }),
      );
      prevTowerLevels = new Map(snapshot.towers.map((t) => [t.id, t.level]));
      prevTowerHp = new Map(snapshot.towers.map((t) => [t.id, t.siegeHitSeq ?? 0]));
      vfx.update(frameDt);
      combatFx.update(frameDt);
      {
        const now = new Map<string, ProjectileInstance>();
        for (const p of snapshot.projectiles) now.set(p.id, p);
        let impacts = 0;
        for (const [id, p] of flyingProjectiles) {
          if (now.has(id) || impacts >= 30) continue;
          if (p.isSpecial && (p.towerType === "INFERNO" || p.towerType === "FROSTBORN")) continue; // their special has its own sequence
          impacts += 1;
          const vp = blessedShot(p, snapshot.blessingElement);
          combatFx.impact(vp.towerType, p.from, p.to, p.chainTargets, p.isSpecial);
        }
        for (const p of snapshot.projectiles) {
          const k = p.totalMs > 0 ? 1 - p.remainingMs / p.totalMs : 1;
          combatFx.trail(blessedShot(p, snapshot.blessingElement).towerType, { x: p.from.x + (p.to.x - p.from.x) * k, y: p.from.y + (p.to.y - p.from.y) * k });
        }
        flyingProjectiles = now;
      }

      const liveSpecialIds = new Set<string>();
      for (const projectile of snapshot.projectiles) {
        if (!projectile.isSpecial) continue;
        liveSpecialIds.add(projectile.id);
        if (seenSpecialIds.has(projectile.id)) continue;
        // The caster: nearest tower of the same type to the projectile's muzzle origin.
        let caster = null as (typeof snapshot.towers)[number] | null;
        let best = Infinity;
        for (const t of snapshot.towers) {
          if (t.type !== projectile.towerType) continue;
          const d = distance(t.position, projectile.from);
          if (d < best) {
            best = d;
            caster = t;
          }
        }
        let radius = 0;
        if (caster && projectile.towerType === "INFERNO") {
          const special = getTowerSpecialAtLevel("INFERNO", caster.level, getEquippedSkinGameplayEffect(caster));
          if (special.type === "INFERNO") radius = special.aoeRadius * INFERNO_SPECIAL.radiusMultiplier;
        } else if (caster && projectile.towerType === "FROSTBORN") {
          radius = getTowerStats(caster).range;
        }
        // the big fire and ice specials are full particle sequences (rendering/combatFx.ts)
        if (projectile.towerType === "INFERNO") combatFx.firestorm(projectile.to, radius, projectile.power ?? 1);
        else if (projectile.towerType === "FROSTBORN") combatFx.frostStrike(projectile.to, 70, projectile.power ?? 1);
        specialVfx.spawn({
          type: projectile.towerType,
          towerPosition: caster?.position ?? projectile.from,
          from: projectile.from,
          to: projectile.to,
          chainTargets: projectile.chainTargets,
          radius,
          power: projectile.power ?? 1,
        });
      }
      seenSpecialIds = liveSpecialIds;
      specialVfx.update(frameDt);

      applyView();
      const view = transformRef.current;
      {
        const mb = snapshot.enemies.find((en) => en.boss?.isMainBoss);
        if (mb) {
          const cssView = getViewTransform(cssSizeRef.current.w, cssSizeRef.current.h);
          const sp = worldToScreen(cssView, mb.position.x, mb.position.y);
          bossOnScreen.x = sp.x;
          bossOnScreen.y = sp.y;
          bossOnScreen.height = BOSS_HEADROOM * cssView.scale;
          bossOnScreen.visible = true;
        } else bossOnScreen.visible = false;
      }
      const { scale, offsetX, offsetY } = view;
      const shake = vfx.getShakeOffset();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const [ma, mb, mc, md, me, mf] = viewMatrix(view);
      setMapTurned(!!view.rotated);
      ctx.setTransform(ma, mb, mc, md, me + shake.x * scale, mf + shake.y * scale);
      if (actx !== ctx) {
        actx.setTransform(1, 0, 0, 1, 0, 0);
        actx.clearRect(0, 0, canvas.width, canvas.height);
        actx.setTransform(ma, mb, mc, md, me + shake.x * scale, mf + shake.y * scale);
      }

      // Visible world-space rectangle (letterbox margins included) — lets the
      // background and vignette fill the whole screen instead of leaving
      // empty bars beside the map on non-5:3 screens.
      const c0 = screenToWorld(view, 0, 0);
      const c1 = screenToWorld(view, canvas.width, canvas.height);
      const visibleBounds = {
        x0: Math.min(c0.x, c1.x),
        y0: Math.min(c0.y, c1.y),
        x1: Math.max(c0.x, c1.x),
        y1: Math.max(c0.y, c1.y),
      };
      const worldLayerOn = worldLayerActiveRef.current;
      // Baked ground (terrain + road + static scenery pre-rendered with real
      // light/shadow) replaces the live ground/road/scenery drawing for the
      // biomes that have one; the 3D terrain layer stands down for them too.
      // every road ends at the castle gate now: the painted stretch past the castle comes out of the ground image
      const loadedBake = getGroundBake(biome.id);
      const rawBake = loadedBake ? withoutStrayScenery(withoutRoadPastGate(loadedBake, biome), biome) : null;
      // with the 3D lava pools showing, the painted ones come out of the ground image
      const groundBake = rawBake && PROPS_3D.active && biome.liquidGlows ? withoutLavaPools(rawBake, biome) : rawBake;
      // the hybrid 3D layer builds the light towers and lava pools itself: leave the flat ones out
      const with3dProps = (base: ReadonlySet<DecorationKind> | undefined) =>
        PROPS_3D.active ? new Set<DecorationKind>([...(base ?? []), "TORCH", ...(biome.liquidGlows ? (["WATER"] as const) : [])]) : base;
      if (groundBake && LITE_GROUND) {
        // PHONES — the ground, its scenery and the cold colour grade don't move: draw them once into a
        // screen-sized image and blit it every frame (refreshed when the view changes, and every few
        // seconds so lava/crystal glows still breathe). Saves ~6 full-screen blend passes a frame.
        const key = `${biome.id}|${scale.toFixed(4)}|${offsetX.toFixed(1)}|${offsetY.toFixed(1)}|${canvas.width}x${canvas.height}|${snapshot.depth}|${PROPS_3D.active}|${getMapBrightness()}`;
        if (!groundCache) groundCache = document.createElement("canvas");
        if (key !== groundCacheKey || timestamp - groundCacheAt > 2500) {
          if (groundCache.width !== canvas.width || groundCache.height !== canvas.height) {
            groundCache.width = canvas.width;
            groundCache.height = canvas.height;
          }
          const gc = groundCache.getContext("2d");
          if (gc) {
            gc.setTransform(1, 0, 0, 1, 0, 0);
            gc.clearRect(0, 0, groundCache.width, groundCache.height);
            gc.setTransform(ma, mb, mc, md, me, mf);
            drawBakedGround(gc, groundBake, biome, visibleBounds, timestamp);
            drawDecorations(gc, biome, timestamp, with3dProps(groundBake.skipKinds));
            drawGrimGrade(gc, biome, visibleBounds);
            drawCorruption(gc, visibleBounds, snapshot.depth, timestamp);
          }
          groundCacheKey = key;
          groundCacheAt = timestamp;
        }
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, shake.x * scale, shake.y * scale);
        ctx.drawImage(groundCache, 0, 0);
        ctx.restore();
      } else if (groundBake) {
        drawBakedGround(ctx, groundBake, biome, visibleBounds, timestamp);
        drawDecorations(ctx, biome, timestamp, with3dProps(groundBake.skipKinds));
      } else {
        const world3dTerrain = worldLayerOn && !hasGroundBake(biome.id);
        if (!world3dTerrain) drawBackground(ctx, biome, visibleBounds);
        drawDecorations(ctx, biome, timestamp, with3dProps(world3dTerrain ? WORLD_LAYER_3D_DECORATION_KINDS : undefined));
        drawPath(ctx, roadPath, biome, world3dTerrain);
      }
      // NEVE VIVA — chimney smoke and glints on the frozen lakes over the still snowfield picture
      if (groundBake && biome.id === "FROZEN_TUNDRA") drawFrozenAmbience(ctx, timestamp, 1 - timeOfDay(Date.now()).night, LITE_GROUND);
      if (groundBake && biome.id === "VOLCANIC_WASTES") drawVolcanicAmbience(ctx, timestamp, LITE_GROUND);
      if (groundBake && biome.id === "CURSED_DESERT") drawDesertAmbience(ctx, timestamp, LITE_GROUND);
      if (groundBake && biome.id === "ANCIENT_FOREST") drawFrozenAmbience(ctx, timestamp, 1 - timeOfDay(Date.now()).night, LITE_GROUND, "ANCIENT_FOREST");
      if (groundBake && hasWaterSurface(biome.id)) drawWaterSurface(ctx, timestamp, LITE_GROUND, biome.id);
      if (groundBake && hasWorldAmbience(biome.id)) drawWorldAmbience(ctx, timestamp, 1 - timeOfDay(Date.now()).night, LITE_GROUND, biome.id);
      // ROLLBACK NOTE — this used to pass `worldLayerOn` as `skipCastleBody`
      // so the 2D fortress body would hide whenever the 3D world layer's
      // now-removed `TestCastleLayer` was standing in for it (FASE 3). That
      // 3D castle has been rolled back per user direction, so the 2D
      // fortress always draws its full body again — omitted here, which
      // keeps the parameter at its default (false).
      const emergingIds: string[] = [];
      for (const e of snapshot.enemies) if (emergenceProgress(e.distanceTraveled) < 1) emergingIds.push(e.id);
      const cityPlots = getCityPlots(layout);
      const cityBuilt = new Set(builtBuildings(hud.seasonBestWave).map((b) => b.id));
      if (cityKnown === null) cityKnown = new Set(cityBuilt);
      for (const id of cityBuilt) if (!cityKnown.has(id)) { cityKnown.add(id); cityRaisedAt.set(id, timestamp); }
      for (const id of cityKnown) if (!cityBuilt.has(id)) { cityKnown.delete(id); cityRaisedAt.delete(id); }
      const cityState = { built: cityBuilt, burning: hud.city.burning, raisedAt: cityRaisedAt };
      const castleBaseY = getFortressAnchor(roadPath).position.y;
      // the 3D view builds the city (and its townsfolk) itself: hybrid3d/city3d.tsx
      if (!hideCastleRef.current) drawCity(ctx, biome.id, cityPlots, castleBaseY, cityState, timestamp, false);
      drawPathEndpoints(ctx, roadPath, biome, timestamp, castleHpPercent, hideCastleRef.current ? "all" : false, { emergingIds, rimBaked: groundBake !== null });
      if (!hideCastleRef.current) drawCity(ctx, biome.id, cityPlots, castleBaseY, cityState, timestamp, true);

      const occupiedSlotIds = new Set(snapshot.towers.map((t) => t.slotId));
      pruneTowerAims(new Set(snapshot.towers.map((t) => t.id)));
      layout.sites.forEach((slot, index) => {
        drawSlot(
          ctx,
          slot,
          index,
          occupiedSlotIds.has(slot.id),
          pendingTowerTypeRef.current !== null || placingTowerRef.current !== null,
          biome,
          timestamp,
          groundBake !== null,
        );
      });

      drawPlacementPreview(ctx, layout, snapshot.towers, snapshot.phase, pendingTowerTypeRef.current, placingTowerRef.current, hoverWorldRef.current, previewLabelsRef.current, timestamp);

      // Magic ground layer (rune circles, scorched crater, frozen ground) — under towers and enemies.
      specialVfx.drawGround(ctx, timestamp);
      combatFx.drawGround(ctx);

      for (const tower of snapshot.towers) {
        const attackFlashMs = timestamp - (towerAttackTimestamps.get(tower.id) ?? -Infinity);
        if (tower.type === "IRONWOOD") updateTurretAim(tower, snapshot.enemies, timestamp, frameDt);
        // MUNDO 3D — FASE 3: the ONE tower `WorldGameplayTestLayer` is
        // currently rendering a 3D body for skips its 2D sprite here — the
        // range circle below is drawn unconditionally regardless, so
        // selection feedback is never lost for it.
        // a 3D layer drawing this tower's body still leaves its ring, level badge and mana bar to the 2D map
        // (celular em pé: the tower's sprite, level badge and mana bar stay upright on a turned map)
        ctx.save();
        upright(ctx, tower.position.x, tower.position.y);
        drawTower(ctx, tower, tower.id === snapshot.selectedTowerId, timestamp, attackFlashMs, false, !!hidden3DTowerIds?.current?.has(tower.id));
        if (!hidden3DTowerIds?.current?.has(tower.id)) {
          drawTowerStun(ctx, tower, timestamp);
          drawTowerRelic(ctx, tower, timestamp, AURA_RADIUS);
        }
        ctx.restore();
        if (tower.id === snapshot.selectedTowerId) {
          drawRangeCircle(ctx, tower.position, getTowerStats(tower).range);
        }
      }
      // ATAQUES CONTRA AS TORRES — 2D map only (the 3D layer draws its own): a closing ring on the tower about to be hit.
      for (const w of collectSiegeWarnings(snapshot.enemies)) {
        if (hidden3DTowerIds?.current?.has(w.towerId)) continue;
        const tw = snapshot.towers.find((x) => x.id === w.towerId);
        if (tw) drawSiegeWarning(ctx, tw.position, w.progress, w.style, timestamp);
      }

      // FASE 3 — heading smoothing (spec sections 3/8): turn each enemy's
      // facing angle TOWARD the path's raw tangent at a bounded max
      // radians/ms instead of snapping straight to it every frame, so a
      // curve reads as the body gradually turning. Heavier creatures (boss >
      // mini-boss/elite > regular) get a slower max turn rate, which is also
      // the concrete "sensação de massa/inércia" the boss curve-following
      // rule (section 8) asks for. Rebuilt fresh each frame like
      // `prevEnemies` — a despawned enemy's entry simply isn't recreated.
      const nextHeadingState = new Map<string, number>();
      for (const enemy of snapshot.enemies) {
        const rawAngle = Math.atan2(enemy.direction.y, enemy.direction.x);
        const prevAngle = headingState.get(enemy.id);
        if (prevAngle === undefined) {
          nextHeadingState.set(enemy.id, rawAngle);
          continue;
        }
        let diff = rawAngle - prevAngle;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // shortest signed angle, wraps at ±π
        const turnRatePerMs = enemy.boss ? 0.0022 : enemy.elite ? 0.0055 : 0.009;
        const maxStep = turnRatePerMs * frameDt;
        const step = Math.max(-maxStep, Math.min(maxStep, diff));
        nextHeadingState.set(enemy.id, prevAngle + step);
      }
      headingState = nextHeadingState;

      deathImpact.drawGround(ctx, timestamp);
      drawWaterMotion(ctx, biome, timestamp, LITE_GROUND);
      bossEntrance.drawGround(ctx, timestamp);
      // footprints lie on the ground, under every creature
      if (!LITE_GROUND) footprints.draw(ctx, biome.id); // PHONES: trails are two full-screen blend passes a frame
      // HÍBRIDO — with the 3D castle standing on the road, a creature that has reached the castle is
      // inside it: it is no longer drawn (nor its health bar), instead of walking on out the far side.
      const castleEndLeft = hideCastleRef.current ? Math.hypot(roadPath[roadPath.length - 1]!.x - getFortressAnchor(roadPath).position.x, roadPath[roadPath.length - 1]!.y - getFortressAnchor(roadPath).position.y) : -1;
      const insideCastle = (e: { distanceTraveled: number }) => castleEndLeft >= 0 && layout.length - e.distanceTraveled < castleEndLeft + 6;
      for (const enemy of snapshot.enemies) {
        if (insideCastle(enemy)) continue;
        const hitFlashMs = timestamp - (prevEnemies.get(enemy.id)?.lastHitTimestamp ?? -Infinity);
        // CHEFE MAIOR — "Void Colossus" identity: the main boss's body/aura
        // recolor per the active terrain biome's own accent color, instead
        // of one fixed palette, the same way the castle already does. The
        // mini-boss now shares this exact body language (see
        // drawMiniBossColossus) and gets the SAME per-biome color, so the
        // two read as the same creature family within a given biome, not
        // just "two bosses that happen to both be purple."
        const bossColor = enemy.boss ? biome.palette.accentGlow : undefined;
        if (enemy.boss) drawBossAura(ctx, enemy, timestamp, bossColor);
        // the roar's cracks and dust are on the ground, under any 3D creature; the 3D layer draws its own barrier
        if (enemy.boss) drawBossFury(ctx, enemy, timestamp, !!hidden3DEnemyIds?.current?.has(enemy.id));
        else if (enemy.elite) drawEliteAura(ctx, enemy, timestamp);
        const archetypeScale = ARCHETYPE_VISUAL_SCALE[enemy.type] ?? 1;
        // VISUAL POLISH (fase 260 feedback) — regular creatures read as tiny
        // specks next to the towers, so every tier renders ~25% larger; the
        // relative hierarchy (regular < elite < mini-boss < boss) is kept.
        const scale = ENEMY_DISPLAY_SCALE * (enemy.boss ? (enemy.boss.isMainBoss ? 1.9 : 1.4) : enemy.elite ? 1.3 : archetypeScale);
        const smoothedAngle = headingState.get(enemy.id);
        const rawAngleNow = Math.atan2(enemy.direction.y, enemy.direction.x);
        const turnRate =
          smoothedAngle !== undefined && frameDt > 0
            ? Math.atan2(Math.sin(rawAngleNow - smoothedAngle), Math.cos(rawAngleNow - smoothedAngle)) / frameDt
            : 0;
        // INIMIGOS 3D — the only skip in this whole loop. Boss/elite aura
        // above and the separate HP-bar pass below are untouched for every
        // enemy either way; the slow/burn status rings ARE drawn inside
        // drawEnemy itself, so a 3D-covered enemy loses that specific
        // debuff-ring feedback in this pilot — a disclosed, known
        // limitation (see rendering3d/'s report), not an oversight.
        if (!hidden3DEnemyIds?.current?.has(enemy.id)) {
          const rise = emergenceProgress(enemy.distanceTraveled);
          if (rise < 1) {
            // Climbing out of the rift: drawn at the rift's centre, rising
            // up from below and growing to full size as it pulls itself out.
            const k = rise * rise * (3 - 2 * rise);
            const shown = { ...enemy, position: portalAnchor };
            ctx.save();
            ctx.globalAlpha = 0.25 + 0.75 * k;
            ctx.translate(portalAnchor.x, portalAnchor.y + (1 - k) * 8);
            ctx.scale(0.55 + 0.45 * k, 0.4 + 0.6 * k);
            ctx.translate(-portalAnchor.x, -portalAnchor.y);
            drawEnemy(ctx, shown, timestamp, hitFlashMs, scale, bossColor, smoothedAngle, turnRate);
            ctx.restore();
          } else {
            // THE GATE — the road ends at the castle: over its last stretch a
            // creature walks in through the gate, shrinking into the doorway
            // and fading out of sight, then it is gone.
            const toGate = getActiveMapLayout().length - enemy.distanceTraveled;
            if (toGate < GATE_ENTRY_DISTANCE) {
              const k = Math.max(0, toGate / GATE_ENTRY_DISTANCE);
              const e = k * k * (3 - 2 * k);
              ctx.save();
              ctx.globalAlpha = e;
              ctx.translate(enemy.position.x, enemy.position.y);
              ctx.scale(0.55 + 0.45 * e, 0.55 + 0.45 * e);
              ctx.translate(-enemy.position.x, -enemy.position.y);
              drawEnemy(ctx, enemy, timestamp, hitFlashMs, scale, bossColor, smoothedAngle, turnRate);
              ctx.restore();
            } else {
              drawEnemy(ctx, enemy, timestamp, hitFlashMs, scale, bossColor, smoothedAngle, turnRate);
            }
          }
        }
        // SHIELD DURANTE O MODO ENFURECIDO — drawn on top of the body itself
        // (unlike drawBossAura's glow-behind treatment), reading the same
        // real `enemy.boss.enraged` flag the damage math uses.
        if (enemy.boss?.enraged) drawEnrageShieldRing(ctx, enemy, timestamp);
      }
      // GUARNIÇÃO — the castle's archers and their arrows (the 3D castle has its own)
      if (!hideCastleRef.current) drawGarrison2D(ctx, getFortressAnchor(roadPath).position, getCastleHpTier(castleHpPercent), snapshot, timestamp);
      for (const projectile of snapshot.projectiles) drawProjectile(actx, blessedShot(projectile, snapshot.blessingElement));
      drawSkinImpacts(actx);
      combatFx.drawSolid(actx);
      // Magic air layer (piercing lance, firestorm, frost nova, sky strikes) — over units, under damage numbers.
      specialVfx.drawAir(actx, timestamp);

      // FASE 3 — death-collapse animations (spec section 11): drawn after
      // live enemies/projectiles so a fresh corpse never sits underneath
      // anything, using the EXACT same drawEnemy call every living enemy
      // above just used, under a collapse transform. Ages and prunes here,
      // right before drawing, so a finished collapse never renders one
      // extra frame.
      deathAnimations = deathAnimations.filter((d) => timestamp - d.startTimestamp < d.totalMs);
      for (const anim of deathAnimations) {
        // a creature drawn by a 3D layer plays its own fall there
        if (hidden3DEnemyIds?.current?.has(anim.enemy.id)) continue;
        const progress = Math.min(1, (timestamp - anim.startTimestamp) / anim.totalMs);
        const eased = 1 - Math.pow(1 - progress, 2);
        // MORTES COM IMPACTO — the body is thrown back off its own heading
        // with a small hop, and only fades in the second half, so the kill
        // reads as a blow landing rather than a sprite disappearing.
        const back = anim.enemy.boss ? 0 : 16 * eased;
        const dir = anim.enemy.direction;
        const dl = Math.hypot(dir.x, dir.y) || 1;
        const hop = anim.enemy.boss ? 0 : Math.sin(Math.min(1, progress * 2.2) * Math.PI) * 7;
        ctx.save();
        ctx.globalAlpha = progress < 0.45 ? 1 : 1 - (progress - 0.45) / 0.55;
        ctx.translate(anim.enemy.position.x - (dir.x / dl) * back, anim.enemy.position.y - (dir.y / dl) * back - hop);
        if (anim.enemy.boss) {
          // Heavy creatures sink/settle in place rather than comically
          // tipping over — a squash toward the ground plus a slight fade.
          ctx.scale(1 + eased * 0.08, 1 - eased * 0.55);
        } else {
          ctx.rotate(eased * (Math.PI / 2.1) * anim.tipSign);
          ctx.scale(1, 1 - eased * 0.35);
        }
        ctx.translate(-anim.enemy.position.x, -anim.enemy.position.y);
        // a white flash on the killing blow (drawEnemy's own hit-flash, held for the first instant)
        drawEnemy(ctx, anim.enemy, anim.freezeTimeMs, progress < 0.18 ? 0 : Infinity, anim.scale, anim.bossColor);
        ctx.restore();
        const fx = activeKillFx();
        if (fx) drawKillFx(actx, fx, anim.enemy.position.x, anim.enemy.position.y, progress, anim.startTimestamp % 997, !!anim.enemy.boss);
      }

      deathImpact.drawAir(actx, timestamp);
      elementDeaths.draw(actx, timestamp);
      bossEntrance.drawAir(actx, timestamp);

      // LUZ E CICLO DO DIA (rendering/ambientLight.ts) — dusk dims the map a
      // little and every light source cuts its pool out of the dark; sun
      // shafts by day, a flock crossing now and then, fireflies at night.
      {
        const tod = timeOfDay(Date.now());
        // CLIMA SOMBRIO — grade the world cold and heavy first; lights and effects drawn after stay vivid.
        // (PHONES: the grade is already in the cached ground; mist and sun shafts are skipped — full-screen passes)
        const liteCached = LITE_GROUND && groundBake !== null;
        if (!liteCached) {
          drawGrimGrade(ctx, biome, visibleBounds);
          drawCorruption(ctx, visibleBounds, snapshot.depth, timestamp);
        }
        if (!LITE_GROUND) {
          drawGroundMist(ctx, visibleBounds, tod, timestamp);
          drawSunShafts(ctx, biome, visibleBounds, tod, timestamp);
          drawCloudShadows(ctx, biome, visibleBounds, tod, timestamp);
        }
        const lights: LightSource[] = [];
        const flick = (seed: number) => 0.85 + 0.15 * Math.sin(timestamp / 90 + seed) * Math.sin(timestamp / 37 + seed * 2);
        for (const d of getMapDecorations(biome)) {
          if (d.kind === "TORCH") lights.push({ x: d.position.x, y: d.position.y + 4 * d.scale, r: 95, rgb: [255, 160, 70], intensity: flick(d.position.x) });
        }
        const castle = getFortressAnchor(roadPath).position;
        lights.push({ x: castle.x, y: castle.y - 30, r: 190, rgb: [255, 170, 90], intensity: 0.9 * Math.max(0.35, castleHpPercent) });
        lights.push({ x: portalAnchor.x, y: portalAnchor.y, r: 130, rgb: [180, 110, 255], intensity: 0.85 });
        for (const plot of cityPlots) {
          if (!cityBuilt.has(plot.id)) continue;
          const burning = (hud.city.burning[plot.id] ?? 0) > 0;
          lights.push(
            burning
              ? { x: plot.position.x, y: plot.position.y - 20, r: 120, rgb: [255, 120, 40], intensity: flick(plot.position.y) }
              : { x: plot.position.x, y: plot.position.y - 12, r: 62, rgb: [255, 190, 110], intensity: 0.6 },
          );
        }
        for (const tower of snapshot.towers) {
          lights.push({ x: tower.position.x, y: tower.position.y - 10, r: 82, rgb: rgbOf(TOWER_THEME[tower.type].glow), intensity: 0.62 });
        }
        for (const p of snapshot.projectiles) {
          const k = p.totalMs > 0 ? 1 - p.remainingMs / p.totalMs : 1;
          lights.push({ x: p.from.x + (p.to.x - p.from.x) * k, y: p.from.y + (p.to.y - p.from.y) * k, r: p.isSpecial ? 80 : 36, rgb: rgbOf(TOWER_THEME[blessedShot(p, snapshot.blessingElement).towerType].glow), intensity: 0.55 });
        }
        for (const e of snapshot.enemies) {
          if (e.boss) lights.push({ x: e.position.x, y: e.position.y, r: 110, rgb: rgbOf(biome.palette.accentGlow), intensity: 0.55 });
          else if (e.burn) lights.push({ x: e.position.x, y: e.position.y, r: 34, rgb: [255, 130, 50], intensity: 0.5 });
          else if (e.elite) lights.push({ x: e.position.x, y: e.position.y, r: 40, rgb: [255, 220, 160], intensity: 0.35 });
        }
        lights.push(...combatFx.lights());
        lights.push(...lootFx.lights(timestamp));
        lightFrame += 1;
        drawLighting(ctx, biome, visibleBounds, tod, lights, !LITE_GROUND || lightFrame % 3 === 0);
        // ATMOSFERA — lava, icy cracks and glowing water shine by day too (softer), and light the ground around them
        const dayGlow = DAY_GLOW[biome.id];
        const glowGain = Math.max(tod.night * 0.85, dayGlow ? dayGlow.gain : 0);
        if (groundBake && glowGain > 0.02) drawGroundEmissive(ctx, groundBake, biome, timestamp, glowGain);
        if (dayGlow) drawEmissiveHalos(ctx, biome, timestamp, dayGlow.rgb, dayGlow.halo * (1 + 0.6 * tod.night));
        // TIROS QUE ILUMINAM — by day the light map is off, so each shot still throws a soft glow on the ground
        // as it flies and a flash where it lands (at night the light map above already does it)
        const dayShot = (1 - tod.night) * 0.5;
        if (dayShot > 0.03) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (const p of snapshot.projectiles) {
            const k = p.totalMs > 0 ? 1 - p.remainingMs / p.totalMs : 1;
            const [r, g, b] = rgbOf(TOWER_THEME[blessedShot(p, snapshot.blessingElement).towerType].glow);
            const px = p.from.x + (p.to.x - p.from.x) * k;
            const py = p.from.y + (p.to.y - p.from.y) * k;
            const rad = (p.isSpecial ? 46 : 20) * (k > 0.8 ? 1 + (k - 0.8) * 4 : 1);
            const a = dayShot * (p.isSpecial ? 0.55 : 0.32) * (k > 0.8 ? 1.4 : 1);
            const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
            grad.addColorStop(0, `rgba(${r},${g},${b},${a})`);
            grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
            ctx.fillStyle = grad;
            ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
          }
          ctx.restore();
        }
        drawLightningFlash(ctx, visibleBounds, drawWeather(ctx, biome, visibleBounds, timestamp));
        drawFireflies(ctx, biome, tod, timestamp);
        drawSkyLife(ctx, biome, tod, timestamp);
      }
      combatFx.drawEmissive(actx);
      vfx.draw(actx);

      // BOSS ALERT — towers the main boss just hurt: a red ring and a "!" badge, on the air layer so no 3D body or lava hides it.
      for (const tower of snapshot.towers) {
        if (!tower.bossAlertMs) continue;
        actx.save();
        upright(actx, tower.position.x, tower.position.y);
        drawTowerBossAlert(actx, tower, timestamp, BOSS_ALERT_BADGE_MS);
        actx.restore();
      }

      // AUDITORIA E CORREÇÃO GERAL spec section 33 — HP bars are drawn in
      // their OWN pass, after every projectile/particle/damage-number, so
      // they're never momentarily hidden underneath one (see
      // EntityRenderer.drawEnemyHpBar's own doc comment).
      for (const enemy of snapshot.enemies) {
        if (emergenceProgress(enemy.distanceTraveled) < 1 || insideCastle(enemy)) continue;
        actx.save();
        upright(actx, enemy.position.x, enemy.position.y);
        drawEnemyMark(actx, enemy, timestamp);
        drawEnemyHpBar(actx, enemy);
        actx.restore();
      }

      if (!drawRealisticAtmosphere(ctx, biome, timestamp, visibleBounds)) {
        drawFog(ctx, biome, timestamp);
        drawAmbientParticles(ctx, biome, timestamp);
      }
      if (!(LITE_GROUND && groundBake)) drawVignette(ctx, biome, visibleBounds);
      // loot beams and names sit on top of everything, like Diablo's item labels
      lootFx.draw(actx, timestamp, visibleBounds.y0 + 8);

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [engine]);

  const toWorld = (event: React.MouseEvent<HTMLCanvasElement>): Vector2 | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    // the canvas's own pixel density (it can be lower than the screen's on phones)
    const dpr = rect.width > 0 ? canvas.width / rect.width : 1;
    return screenToWorld(transformRef.current, (event.clientX - rect.left) * dpr, (event.clientY - rect.top) * dpr);
  };

  const handleClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    const worldPoint = toWorld(event);
    if (worldPoint) handleWorldClick(worldPoint);
  };

  function handleWorldClick(worldPoint: Vector2) {
    const snapshot = latestSnapshotRef.current;
    if (!snapshot) return;

    for (const tower of snapshot.towers) {
      if (distance(worldPoint, tower.position) <= TOWER_HIT_RADIUS) {
        onTowerClick(tower.id);
        return;
      }
    }

    for (const slot of getMapLayout(snapshot.mapLayoutId).sites) {
      if (distance(worldPoint, slot.position) <= SLOT_HIT_RADIUS) {
        onSlotClick(slot.id);
        return;
      }
    }

    onBackgroundClick();
  }

  if (pointerBridge) {
    pointerBridge.current = {
      click: handleWorldClick,
      hover: (p) => (hoverWorldRef.current = p),
    };
  }

  return (
    <>
    <canvas
      ref={canvasRef}
      data-tutorial="map"
      onClick={handleClick}
      onMouseMove={(e) => (hoverWorldRef.current = toWorld(e))}
      onMouseLeave={() => (hoverWorldRef.current = null)}
      onWheel={(e) => {
        // ZOOM — the wheel zooms towards the pointer
        const rect = e.currentTarget.getBoundingClientRect();
        zoomAt(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 1.15 : 1 / 1.15, rect.width, rect.height);
      }}
      onPointerDown={(e) => {
        noteUserInteraction();
        if (e.pointerType === "touch") {
          touchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (touchesRef.current.size === 2) {
            // PINCH — two fingers zoom the map; the drag in progress stops
            const [a, b] = [...touchesRef.current.values()];
            pinchRef.current = Math.hypot(a!.x - b!.x, a!.y - b!.y);
            dragRef.current = null;
            return;
          }
        }
        if (e.button !== 0 && e.button !== 1) return;
        suppressClickRef.current = false; // a new gesture: a click swallowed by an old pinch/drag must not eat this one
        dragRef.current = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
      }}
      onPointerMove={(e) => {
        noteUserInteraction();
        if (e.pointerType === "touch" && touchesRef.current.has(e.pointerId)) {
          touchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (touchesRef.current.size === 2 && pinchRef.current) {
            const [a, b] = [...touchesRef.current.values()];
            const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
            const rect = e.currentTarget.getBoundingClientRect();
            if (dist > 0) zoomAt((a!.x + b!.x) / 2 - rect.left, (a!.y + b!.y) / 2 - rect.top, dist / pinchRef.current, rect.width, rect.height);
            pinchRef.current = dist;
            suppressClickRef.current = true;
            return;
          }
        }
        const d = dragRef.current;
        if (!d || d.id !== e.pointerId || getZoom() <= 1) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(dx, dy) < 6) return;
        if (!d.moved) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* a gamepad's virtual pointer can't be captured — dragging still works */
          }
        }
        d.moved = true;
        const rect = e.currentTarget.getBoundingClientRect();
        panBy(dx, dy, rect.width, rect.height);
        d.x = e.clientX;
        d.y = e.clientY;
      }}
      onPointerUp={(e) => {
        touchesRef.current.delete(e.pointerId);
        if (touchesRef.current.size < 2) pinchRef.current = 0;
        const d = dragRef.current;
        if (d && d.id === e.pointerId) {
          if (d.moved) suppressClickRef.current = true;
          dragRef.current = null;
        }
      }}
      onPointerCancel={(e) => {
        dragRef.current = null;
        touchesRef.current.delete(e.pointerId);
        if (touchesRef.current.size < 2) pinchRef.current = 0;
      }}
      style={{
        width: "100%",
        height: "100%",
        display: "block",
        cursor: "pointer",
        // the map handles its own finger gestures (drag to move, pinch to zoom)
        touchAction: "none",
        backgroundColor: worldLayerActive ? "transparent" : PALETTE.mapBackgroundFallback,
      }}
    />
    <canvas ref={airRef} aria-hidden="true" data-testid="map-air-layer" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", zIndex: 2 }} />
    </>
  );
}

/**
 * NO SCREEN SHAKE AT ALL (owner's call, Dec 2026: "a tela ainda está tremendo
 * quando os bichos apanham"). The map never moves on its own: not for hits,
 * kills, a boss's entrance, a creature reaching the castle or a siege blow on
 * a tower — each of those has its own flash, burst and sound instead. (The 2D
 * ground shaking under a still 3D layer read as the whole screen trembling.)
 */

/** MORTES POR ELEMENTO — the element of the last hit each living enemy took (render-only, pruned as enemies leave). */

export function detectVfxEvents(
  snapshot: RenderSnapshot,
  castleHpPercent: number,
  phase: RunPhase,
  prevPhase: RunPhase | null,
  vfx: VfxManager,
  prevEnemies: Map<string, PrevEnemyState>,
  prevTowerLevels: Map<string, number>,
  prevTowerHp: Map<string, number>,
  gatePosition: Vector2,
  combatVfxEvents: CombatVfxEvent[] = [],
  /** FASE 3 — out-param this function pushes a fresh DeathAnimation into on every real kill it detects (never on "reached the base"). Optional so any existing direct caller (tests) that doesn't care about the death-collapse animation is unaffected. */
  deathAnimations?: DeathAnimation[],
  bossColor?: string,
  timestamp = 0,
): void {
  // Boss entrance — the moment BOSS_INTRO begins (once, not every frame
  // spent in it) is the one big scripted beat camera shake is meant for.
  // CREATURE VFX & IMPACT PASS spec section 11 pairs this with a small,
  // material-tinted ground impact at the boss's own entry point when it's
  // already present in the snapshot (falls back to skipping the impact,
  // never the shake, if the boss hasn't spawned into the world yet).
  if (phase === "BOSS_INTRO" && prevPhase !== null && prevPhase !== "BOSS_INTRO") {
    const enteringBoss = snapshot.enemies.find((e) => e.boss?.isMainBoss);
    if (enteringBoss) {
      vfx.spawnBossEntranceImpact(enteringBoss.position, getEnemyVfxProfile(enteringBoss).family);
      // ENTRADA DO CHEFE — the ground splits, a column of light, a shockwave
      bossEntrance.start(enteringBoss.position, BOSS_SHEETS[enteringBoss.boss?.bossId ?? ""]?.glow ?? "#ff6a2a", performance.now());
    }
  }

  // Floating Damage Numbers rewrite: numbers are born ONLY from
  // `GameEngine.drainCombatVfxEvents()` — the exact, final, real HP
  // reduction applied by CombatSystem's dealDamage / Enemy.advanceEnemy's
  // burn tick — never from a frame-to-frame hp diff (which used to see a
  // burning enemy losing hp on literally every rendered frame, and could
  // never tell a real crit from a merely large hit). `VfxManager.
  // reportEnemyDamage` does the batching/aggregation and per-enemy cap;
  // this call site just forwards the real events.
  const enemyById = new Map(snapshot.enemies.map((e) => [e.id, e]));
  for (const event of combatVfxEvents) {
    vfx.reportEnemyDamage(event.enemyId, event.position, event.amount, event.isCrit, event.kind, event.towerType);
    // MORTES POR ELEMENTO — remember what hit each enemy last: that is how it will die
    if (event.towerType) lastElementHit.set(event.enemyId, event.towerType);
    // CREATURE VFX & IMPACT PASS spec sections 3/5/7 — every real HIT (not
    // just the old Crawler proof piece) gets a material-specific particle
    // burst, `isCrit` amplifying the SAME family shape rather than a
    // separate effect. It's a particle effect, not a number, so it isn't
    // subject to the floating-text aggregation rules above.
    if (event.kind === "HIT") {
      // APANHANDO — a real blow: the 3D body flinches and flashes on it (HybridOverlay reads this)
      lastHitAt.set(event.enemyId, { at: timestamp, element: event.towerType, crit: event.isCrit });
      const enemy = enemyById.get(event.enemyId);
      if (enemy) {
        vfx.spawnCreatureHit(event.position, getEnemyVfxProfile(enemy).family, event.isCrit, enemy.direction);
      }
    }
  }

  // Enemies still alive: Freeze SHATTER (spec section 11/12) — fires
  // exactly once, the instant a full Frostborn freeze naturally expires
  // (was frozen last frame, isn't anymore, and is still alive — a death
  // while frozen is handled by the normal death-burst branch below, not
  // this one). Pure render-side diffing of gameplay state (entities/
  // Enemy.ts's time-based slow/freeze expiry, untouched here) — never
  // influences it.
  for (const enemy of snapshot.enemies) {
    const prev = prevEnemies.get(enemy.id);
    if (prev?.wasFrozen && enemy.slow?.percent !== 1) {
      vfx.spawnFreezeShatter(enemy.position);
    }
  }

  // Enemies that vanished since last frame: hp<=0 means a kill (engine only
  // removes on hp<=0 OR on reaching the base) — reaching the base normally
  // leaves an enemy with most of its hp intact, so this split is reliable.
  const currentIds = new Set(snapshot.enemies.map((e) => e.id));
  for (const [id, prev] of prevEnemies) {
    if (currentIds.has(id)) continue;
    const killedBy = lastElementHit.get(id);
    lastElementHit.delete(id);
    lastHitAt.delete(id);
    if (prev.hp <= 0.01) {
      // CREATURE VFX & IMPACT PASS spec section 13 — the death burst is now
      // material-specific (crystal shatters, plant disperses as petals,
      // aquatic bursts into droplets, ...) instead of one generic burst
      // recolored per enemy, scaled up by weight class for mini-bosses/bosses.
      const profile = prev.lastSeen ? getEnemyVfxProfile(prev.lastSeen) : getCreatureVfxProfile(prev.type);
      vfx.spawnCreatureDeath(prev.position, profile.family, profile.weight, prev.direction);
      // MORTES COM IMPACTO — scorch mark, soul wisp, shake and combo callout (rendering/deathImpact.ts)
      const ls = prev.lastSeen;
      const rank = ls?.boss ? (ls.boss.isMainBoss ? "BOSS" : "MINIBOSS") : ls?.elite ? "ELITE" : "REGULAR";
      const deathElement = killedBy ?? (ls?.burn ? "INFERNO" : ls?.slow?.percent === 1 ? "FROSTBORN" : "IRONWOOD");
      deathImpact.onKill(prev.position, rank, timestamp, vfx, deathElement);
      elementDeaths.spawn(prev.position, deathElement, rank, timestamp, prev.direction);
      // FASE 3 — death-collapse (spec section 11): reuses the enemy's own
      // last-seen-alive instance (frozen mid-body-pose) under a collapse
      // transform CanvasRenderer's draw loop applies — see DeathAnimation's
      // own doc comment. Capped so a sudden multi-kill (AoE, boss death
      // alongside adds) never stacks unbounded collapsing bodies on screen.
      if (deathAnimations && prev.lastSeen && deathAnimations.length < MAX_DEATH_ANIMATIONS) {
        const lastSeen = prev.lastSeen;
        const isMainBoss = lastSeen.boss?.isMainBoss === true;
        const totalMs = lastSeen.boss ? (isMainBoss ? DEATH_ANIM_MS_BOSS : DEATH_ANIM_MS_MINIBOSS) : DEATH_ANIM_MS_REGULAR;
        const archetypeScale = ARCHETYPE_VISUAL_SCALE[prev.type] ?? 1;
        const scale = ENEMY_DISPLAY_SCALE * (lastSeen.boss ? (isMainBoss ? 1.9 : 1.4) : lastSeen.elite ? 1.3 : archetypeScale);
        deathAnimations.push({
          enemy: lastSeen,
          scale,
          bossColor: lastSeen.boss ? bossColor : undefined,
          freezeTimeMs: timestamp,
          startTimestamp: timestamp,
          totalMs,
          tipSign: Math.random() < 0.5 ? -1 : 1,
        });
      }
    } else {
      // Castle Damage Event VFX (spec section 12/13) — the same "reached
      // the base" instant GameEngine already flags for audio, escalated by
      // the castle's current HP tier (config/castleConfig.ts) so a hit at
      // low HP reads as more dangerous than a scratch at full HP.
      vfx.spawnCastleImpact(gatePosition, getCastleHpTier(castleHpPercent));
    }
  }

  // Towers array only ever grows via an explicit placeTower() call (never
  // pre-populated), so a tower id absent from the previous frame is always
  // a genuine new build, never a startup artifact.
  for (const tower of snapshot.towers) {
    const prevLevel = prevTowerLevels.get(tower.id);
    if (prevLevel === undefined) {
      vfx.spawnBuildRing(tower.position, TOWER_THEME[tower.type].accent);
    } else if (tower.level > prevLevel) {
      vfx.spawnUpgradeBurst(tower.position, TOWER_THEME[tower.type].accent);
    }
    // MAESTRIA — a level bought shows on every tower of that type at once.
    const prevMastery = prevTowerMastery.get(tower.id);
    if (prevMastery !== undefined && tower.masteryLevel > prevMastery) {
      vfx.spawnMasteryBurst(tower.position, tower.masteryLevel);
    }
    prevTowerMastery.set(tower.id, tower.masteryLevel);

    // Boss Siege Attack impact (spec section 13/15) — a tower's HP only
    // ever drops via applySiegeDamage (GameEngine.ts), so this is a
    // reliable "a siege hit just landed on THIS tower" signal, pure
    // render-side diffing exactly like the castle-impact branch above.
    // (keyed on the hit counter, not HP — a burning tower loses HP every tick but only one impact should play per hit)
    const prevHp = prevTowerHp.get(tower.id);
    if (prevHp !== undefined && (tower.siegeHitSeq ?? 0) > prevHp) {
      vfx.spawnTowerSiegeImpact(tower.position);
    }
  }
}

/**
 * BÊNÇÃO ELEMENTAL (visual) — a normal shot drawn in the blessed element's
 * look (config/waveElements.ts blessedShotType); a purchased skin keeps its
 * own, and Specials keep their tower's own big sequence.
 */
function blessedShot(p: ProjectileInstance, blessed: WaveElement | null | undefined): ProjectileInstance {
  if (!blessed || p.isSpecial) return p;
  const type = blessedShotType(p.towerType, isPurchasedSkinLook(p.skinId), blessed);
  return type === p.towerType ? p : { ...p, towerType: type, skinId: null };
}

/** PHONES (RENDER_PROFILE.lowPower) — the static ground layer is cached; see the draw loop. */
const LITE_GROUND = RENDER_PROFILE.lowPower;
let groundCache: HTMLCanvasElement | null = null;
let groundCacheKey = "";
let groundCacheAt = -Infinity;
let lightFrame = 0;

const SIEGE_WARN_COLOR_2D = { CRUSH: "255,74,42", FREEZE: "111,208,255", BURN: "255,138,26", CURSE: "176,108,255" } as const;

/** A ring closing in on the tower as the hit gets near, pulsing faster at the end. */
function drawSiegeWarning(ctx: CanvasRenderingContext2D, at: Vector2, progress: number, style: keyof typeof SIEGE_WARN_COLOR_2D, timestamp: number): void {
  const rgb = SIEGE_WARN_COLOR_2D[style];
  const pulse = 0.55 + 0.45 * Math.sin(timestamp / (90 - progress * 50));
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = `rgba(${rgb},${0.5 + 0.4 * pulse})`;
  ctx.beginPath();
  ctx.arc(at.x, at.y, 44 - progress * 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = `rgba(${rgb},0.35)`;
  ctx.beginPath();
  ctx.arc(at.x, at.y, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

const PREVIEW_HOVER_RADIUS = 26;
const TRAIT_COLOR = { HIGH_GROUND: "#9fd8ff", RUNE_ALTAR: "#c79bff" } as const;

/**
 * MAP LAYOUTS — placement info, drawn on the ground under the towers.
 * While placing (palette type chosen, or a benched tower during DEPLOY):
 * every special site gets a small marker, and the hovered free site shows
 * the tower's range there plus that site's own bonus, if any. It never
 * rates spots against each other — choosing well is part of the game.
 */
function drawPlacementPreview(
  ctx: CanvasRenderingContext2D,
  layout: MapLayout,
  towers: readonly TowerInstance[],
  phase: RunPhase,
  pendingType: TowerType | null,
  placingTower: TowerInstance | null,
  hover: Vector2 | null,
  labels: { highGround: string; altar: string } | undefined,
  timeMs: number,
): void {
  const placing = pendingType !== null || placingTower !== null || phase === "DEPLOY";
  if (!placing) return;

  // Markers on the special sites.
  for (const site of layout.sites) {
    if (site.trait === "NONE") continue;
    const color = TRAIT_COLOR[site.trait];
    const pulse = 0.65 + 0.35 * Math.sin(timeMs / 420 + site.position.x * 0.05);
    ctx.save();
    ctx.translate(site.position.x, site.position.y - 30);
    ctx.globalAlpha = 0.85 * pulse + 0.15;
    ctx.fillStyle = color;
    if (!RENDER_PROFILE.lowPower) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
    }
    ctx.beginPath();
    if (site.trait === "HIGH_GROUND") {
      ctx.moveTo(0, -5);
      ctx.lineTo(5, 3);
      ctx.lineTo(-5, 3);
    } else {
      ctx.moveTo(0, -5);
      ctx.lineTo(4.5, 0);
      ctx.lineTo(0, 5);
      ctx.lineTo(-4.5, 0);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }


  let target: BuildSite | null = null;
  if (hover) {
    let best = PREVIEW_HOVER_RADIUS;
    for (const site of layout.sites) {
      const d = distance(hover, site.position);
      if (d < best) {
        best = d;
        target = site;
      }
    }
  }
  if (!target) return;
  const occupant = towers.find((t) => t.slotId === target!.id) ?? null;
  const subject: TowerInstance | null = occupant
    ? null
    : pendingType
      ? createTowerInstance("preview", pendingType, target.position, 1)
      : placingTower;
  if (!subject) return;

  // Only the plain facts of this spot: the tower's range circle and the
  // spot's own bonus. No coverage figure or highlighted road — weighing one
  // spot against another is the player's call (competitive game).
  const range = getTowerStats({ ...subject, siteTrait: target.trait }).range;
  drawRangeCircle(ctx, target.position, range);

  const lines: string[] = [];
  if (target.trait === "HIGH_GROUND" && labels) lines.push(labels.highGround);
  if (target.trait === "RUNE_ALTAR" && labels) lines.push(labels.altar);
  if (lines.length === 0) return;
  ctx.save();
  upright(ctx, target.position.x, target.position.y);
  ctx.font = "600 11px system-ui, sans-serif";
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 16;
  const h = 8 + lines.length * 14;
  // keep the label on the map, and clear of the DEPLOY strip along the top
  // edge: flip it under the site when there's no room above
  const x = Math.min(WORLD_SIZE.width - w - 4, Math.max(4, target.position.x - w / 2));
  const above = target.position.y - 44 - h;
  const y = above < 46 ? target.position.y + 30 : above;
  ctx.fillStyle = "rgba(20,14,8,0.88)";
  ctx.strokeStyle = "rgba(232,176,75,0.6)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => {
    ctx.fillStyle = target!.trait === "HIGH_GROUND" ? TRAIT_COLOR.HIGH_GROUND : TRAIT_COLOR.RUNE_ALTAR;
    ctx.fillText(line, x + w / 2, y + 11 + i * 14);
  });
  ctx.restore();
}
