/**
 * DUELO EM PÉ — the arena, Clash-style: the arena's rendered ground (public/sprites/duel3d/<biome>.webp,
 * made in Blender from the same layout), and on it, in real 3D, the two castles, the stone plinths,
 * every tower (the game's own tower models, by level), every creature (the animated monsters, walking
 * the road, flinching, freezing, falling), the shots flying, the spells and the blows on the castles.
 *
 * Read-only: it draws a DuelEngine snapshot and turns taps into board points; the match runs elsewhere.
 */
import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Creature, CREATURE_URLS, creatureFor, heightFactor, prepareCreatures, availableCreature, type CreatureId, type CreatureKit } from "@/battlefield3d/creatures";
import { Effects } from "@/battlefield3d/fx";
import { buildCastleModel } from "@/battlefield3d/models/castleModel";
import { buildTowerModel, type TowerModel } from "@/battlefield3d/models/towerModel";
import { castleDressingFor } from "@/rendering/castleSprites";
import { tuneRenderer } from "@/rendering3d/rendererDefaults";
import { RENDER_PROFILE } from "@/rendering/performanceProfile";
import { TOWER_PRESENTATION_SCALE } from "@/config/towerStats";
import { DUEL_CASTLE_HP, MAX_DUEL_TOWER_LEVEL } from "@/config/duel";
import { CASTLE_AT, LANE_SLOTS, slotPos, type DuelSnapshot, type Pt, type Side } from "@/engine/DuelEngine";
import { levelEmblem, EMBLEM_H, EMBLEM_W } from "@/rendering/levelEmblem";
import { TILT_COS as TILT_COS_, boardDirToYaw, boardToGround, cameraPos, fitBoard, screenToBoard, TALL, type BoardView, type DuelLayout } from "./duelView";

/** The layout being drawn (one board is on screen at a time). */
let LAY: DuelLayout = TALL;
const toBoard = (p: Pt): Pt => LAY.toBoard(p);
const fromBoard = (b: Pt): Pt => LAY.fromBoard(b);
const dirToBoard = (side: Side, d: Pt): Pt => LAY.dirToBoard(side, d);

/** Everything in the Duel is drawn a size up from the main map, so it reads on a phone. */
const UNIT_H = 54;
const TOWER_K = 2.2;
const CASTLE_W = 175;

export interface DuelBoardInput {
  /** The snapshot to draw (refreshed every frame by the match loop). */
  snap: MutableRefObject<DuelSnapshot>;
  /** A tower card is picked: light the plinths it can go on. */
  placing: MutableRefObject<{ tower: string | null; slots: readonly number[] }>;
  /** An aimed spell: where it would land, its radius, and whether it can go there. */
  aim: MutableRefObject<{ x: number; y: number; radius: number; ok: boolean } | null>;
}

const groundCache = new Map<string, HTMLImageElement>();
function groundUrl(biome: string): string {
  return `${(import.meta.env?.BASE_URL ?? "/").replace(/\/?$/, "/")}sprites/duel3d/${biome.toLowerCase()}.webp`;
}

/** The whole board: the picture, the 3D layer on it, and taps → DuelEngine points. */
export function DuelBoard3D({
  biome,
  input,
  onTap,
  onHover,
  testId = "duel-canvas",
  layout = TALL,
}: {
  layout?: DuelLayout;
  testId?: string;
  biome: string;
  input: DuelBoardInput;
  onTap: (p: Pt) => void;
  onHover: (p: Pt | null) => void;
}) {
  LAY = layout;
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<BoardView>(() => fitBoard(layout, 400, 800));
  const viewRef = useRef(view);
  viewRef.current = view;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setView(fitBoard(layout, el.clientWidth || 1, el.clientHeight || 1)));
    ro.observe(el);
    setView(fitBoard(layout, el.clientWidth || 1, el.clientHeight || 1));
    return () => ro.disconnect();
  }, [layout]);
  useEffect(() => {
    if (!groundCache.has(biome)) {
      const im = new Image();
      im.src = groundUrl(biome);
      groundCache.set(biome, im);
    }
  }, [biome]);
  const pt = (ev: { clientX: number; clientY: number }): Pt | null => {
    const el = box.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const b = screenToBoard(viewRef.current, ev.clientX - r.left, ev.clientY - r.top);
    return fromBoard(b);
  };
  const pic = {
    left: view.w / 2 + (layout.picture.x0 - view.cx) * view.s,
    top: view.h / 2 + (layout.picture.y0 - view.cy) * view.s,
    width: (layout.picture.x1 - layout.picture.x0) * view.s,
    height: (layout.picture.y1 - layout.picture.y0) * view.s,
  };
  return (
    <div
      ref={box}
      className="d3-board"
      style={{ position: "absolute", inset: 0, overflow: "hidden", touchAction: "manipulation" }}
      onClick={(e) => {
        const p = pt(e);
        if (p) onTap(p);
      }}
      onMouseMove={(e) => onHover(pt(e))}
      onMouseLeave={() => onHover(null)}
      data-testid={testId}
    >
      <img src={groundUrl(biome + layout.suffix)} alt="" draggable={false} style={{ position: "absolute", ...pic, pointerEvents: "none", userSelect: "none" }} />
      <Canvas
        orthographic
        shadows={RENDER_PROFILE.shadows ? "soft" : false}
        dpr={RENDER_PROFILE.lowPower ? [1, 1.25] : [1, 2]}
        camera={{ near: 0.1, far: 8000 }}
        gl={{ alpha: true, antialias: RENDER_PROFILE.antialias, powerPreference: RENDER_PROFILE.lowPower ? "low-power" : "default" }}
        onCreated={({ gl }) => {
          tuneRenderer(gl);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 0.95;
        }}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <Rig view={view} />
        <Arena key={layout.id} biome={biome} view={view} input={input} />
      </Canvas>
    </div>
  );
}

function Rig({ view }: { view: BoardView }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.left = -size.width / 2;
    cam.right = size.width / 2;
    cam.top = size.height / 2;
    cam.bottom = -size.height / 2;
    cam.near = 0.1;
    cam.far = 8000;
    cam.position.set(...cameraPos(3000));
    cam.up.set(0, 1, 0);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
  }, [camera, size, view]);
  return null;
}

// ─────────────────────────────────────────────────────────────── the scene
interface LiveUnit {
  c: Creature;
  obj: THREE.Object3D;
  h: number;
  shadow: THREE.Mesh;
  bar: { bg: THREE.Sprite; fill: THREE.Sprite };
  born: number;
  dying: number;
  yaw: number;
  lastHp: number;
  shield?: THREE.Mesh;
}
interface LiveTower {
  key: string;
  level: number;
  obj: THREE.Object3D;
  kit: TowerModel;
  turret: THREE.Object3D | null;
  badge: THREE.Sprite;
  aimYaw: number;
  built: number;
}

const towerKits = new Map<string, TowerModel>();
function towerKit(type: string, level: number, skin: string): TowerModel {
  // duel levels 1..3 show the tower as it grows: stages 2, 4 and 6
  const stage = Math.min(6, Math.max(1, Math.round((level / MAX_DUEL_TOWER_LEVEL) * 6)));
  const key = `${type}|${stage}|${skin}`;
  let k = towerKits.get(key);
  if (!k) {
    k = buildTowerModel(type, stage, skin);
    k.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.castShadow = m.receiveShadow = true;
    });
    towerKits.set(key, k);
  }
  return k;
}

const SHOT_COL: Record<string, string> = { IRONWOOD: "#ffe2a0", INFERNO: "#ff7a28", FROSTBORN: "#96e1ff", STORMCALLER: "#c496ff" };

let softTex: THREE.Texture | null = null;
function soft(): THREE.Texture {
  if (softTex) return softTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.55, "rgba(255,255,255,0.45)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  softTex = new THREE.CanvasTexture(c);
  return softTex;
}
let whiteTex: THREE.Texture | null = null;
function white(): THREE.Texture {
  if (whiteTex) return whiteTex;
  const c = document.createElement("canvas");
  c.width = c.height = 4;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 4, 4);
  whiteTex = new THREE.CanvasTexture(c);
  return whiteTex;
}

function Arena({ biome, view, input }: { biome: string; view: BoardView; input: DuelBoardInput }) {
  const world = useRef<THREE.Group>(null);
  const fx = useMemo(() => new Effects(), []);
  const { gl } = useThree();
  const loc = (b: Pt, y = 0) => {
    const [x, , z] = boardToGround(b, view.cx, view.cy);
    return new THREE.Vector3(x, y, z);
  };
  useFrame((_, dt) => {
    const g = world.current;
    if (!g) return;
    g.scale.setScalar(view.s);
    fx.setOrthoScale(view.s * gl.getPixelRatio());
    fx.update(dt);
  }, -1);
  // light from the upper left, as in the arena picture; a soft fill so nothing is black
  const sun = useMemo(() => {
    const l = new THREE.DirectionalLight("#fff1dc", 2.4);
    l.position.set(500, 900, -300);
    l.castShadow = !!RENDER_PROFILE.shadows;
    l.shadow.mapSize.set(2048, 2048);
    const sc = l.shadow.camera as THREE.OrthographicCamera;
    sc.left = -520;
    sc.right = 520;
    sc.top = 1100;
    sc.bottom = -1100;
    sc.near = 10;
    sc.far = 3000;
    l.shadow.bias = -0.0008;
    l.shadow.normalBias = 0.6;
    return l;
  }, []);
  return (
    <group ref={world}>
      <hemisphereLight args={["#dfe8ff", "#4a3e2e", 1.3]} />
      {/* soft fill from the viewer's side, so faces turned to the camera are never black */}
      <directionalLight color="#ffe8cc" intensity={1.6} position={[-120, 300, -600]} />
      <Env />
      <primitive object={sun} />
      <primitive object={sun.target} />
      {/* catches the 3D shadows on the picture's ground */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]} receiveShadow>
        <planeGeometry args={[1200, 2600]} />
        <shadowMaterial transparent opacity={0.38} />
      </mesh>
      <primitive object={fx.root} />
      <River biome={biome} loc={loc} />
      <Plinths loc={loc} input={input} />
      <Castles biome={biome} loc={loc} snap={input.snap} fx={fx} />
      <Towers loc={loc} snap={input.snap} fx={fx} />
      <Shots loc={loc} snap={input.snap} fx={fx} />
      <Spells loc={loc} snap={input.snap} fx={fx} aim={input.aim} />
      <Suspense fallback={null}>
        <Units biome={biome} loc={loc} snap={input.snap} fx={fx} />
      </Suspense>
    </group>
  );
}

type Loc = (b: Pt, y?: number) => THREE.Vector3;

/** A soft studio reflection so stone and metal read as stone and metal. */
function Env() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.6;
    pmrem.dispose();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene]);
  return null;
}

// ─────────────────────────────────────────────────────────────── the river
/** Light rippling across the river (lava crawling, for the volcano; a cold sheen over the ice). */
const RIVER_LOOK: Record<string, { color: string; opacity: number; speed: number; scale: number; lava?: boolean }> = {
  ANCIENT_FOREST: { color: "#bfe6ee", opacity: 0.16, speed: 6, scale: 280 },
  VOLCANIC_WASTES: { color: "#ff9a4a", opacity: 0.8, speed: 4, scale: 120, lava: true },
  FROZEN_TUNDRA: { color: "#d8ecff", opacity: 0.14, speed: 1.5, scale: 320 },
  ABYSS: { color: "#b070ff", opacity: 0.3, speed: 3, scale: 300 },
  CRYSTAL_SEA: { color: "#78eaff", opacity: 0.3, speed: 4, scale: 280 },
};
function River({ biome, loc }: { biome: string; loc: Loc }) {
  const look = RIVER_LOOK[biome] ?? RIVER_LOOK.ANCIENT_FOREST!;
  const mesh = useMemo(() => {
    const base = (import.meta.env?.BASE_URL ?? "/").replace(/\/?$/, "/");
    const tex = new THREE.TextureLoader().load(`${base}${look.lava ? "textures/lava/lava_flow.webp" : "textures/water/ripple.webp"}`);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    // fades out toward both banks, so no edge is ever drawn
    const R = LAY.river;
    const across = LAY.id === "wide"; // the river runs up the screen: fade across x
    // the mask: the river's width fading out at both banks, and a hole where the bridge crosses
    const c = document.createElement("canvas");
    const MW = 256;
    const MH = Math.max(8, Math.round((MW * (R.y1 - R.y0)) / (R.x1 - R.x0)));
    c.width = MW;
    c.height = MH;
    const g = c.getContext("2d")!;
    const gr = across ? g.createLinearGradient(0, 0, MW, 0) : g.createLinearGradient(0, 0, 0, MH);
    gr.addColorStop(0, "#000");
    gr.addColorStop(0.25, "#fff");
    gr.addColorStop(0.75, "#fff");
    gr.addColorStop(1, "#000");
    g.fillStyle = gr;
    g.fillRect(0, 0, MW, MH);
    const B = LAY.bridge;
    const sx = MW / (R.x1 - R.x0);
    const sy = MH / (R.y1 - R.y0);
    g.filter = "blur(2px)";
    g.fillStyle = "#000";
    // texture rows run bottom-up on the plane (board y grows toward the camera)
    g.fillRect((B.x0 - R.x0) * sx, (R.y1 - B.y1) * sy, (B.x1 - B.x0) * sx, (B.y1 - B.y0) * sy);
    g.filter = "none";
    const alpha = new THREE.CanvasTexture(c);
    const W = R.x1 - R.x0;
    const D = R.y1 - R.y0;
    tex.repeat.set(W / look.scale, D / look.scale);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D / TILT_COS_),
      new THREE.MeshBasicMaterial({ map: tex, alphaMap: alpha, color: look.color, transparent: true, opacity: look.opacity, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.copy(loc({ x: (R.x0 + R.x1) / 2, y: (R.y0 + R.y1) / 2 }, 0.2));
    m.renderOrder = 1;
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biome]);
  useFrame((_, dt) => {
    const map = (mesh.material as THREE.MeshBasicMaterial).map!;
    map.offset.x += (dt * look.speed) / look.scale;
    map.offset.y += (dt * look.speed * 0.35) / look.scale;
  });
  return <primitive object={mesh} />;
}

// ─────────────────────────────────────────────────────────────── plinths
function Plinths({ loc, input }: { loc: Loc; input: DuelBoardInput }) {
  const group = useRef<THREE.Group>(null);
  const items = useMemo(() => {
    const geo = new THREE.CylinderGeometry(25, 28, 7, 8);
    const top = new THREE.CylinderGeometry(21, 21, 1, 8);
    const out: { side: Side; i: number; base: THREE.Mesh; cap: THREE.Mesh; glow: THREE.Mesh }[] = [];
    for (const side of [0, 1] as Side[])
      LANE_SLOTS.forEach((_, i) => {
        const p = loc(toBoard(slotPos(side, i)));
        const base = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#7d7366", roughness: 0.92, metalness: 0.02 }));
        base.position.copy(p).setY(3.5);
        base.rotation.y = Math.PI / 8;
        base.castShadow = base.receiveShadow = true;
        const cap = new THREE.Mesh(top, new THREE.MeshStandardMaterial({ color: "#958a7b", roughness: 0.85, emissive: "#ffcf6a", emissiveIntensity: 0 }));
        cap.position.copy(p).setY(7.2);
        cap.rotation.y = Math.PI / 8;
        cap.receiveShadow = true;
        // a soft pool of light round a plinth you can build on (no drawn outline)
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ map: soft(), color: "#ffd36a", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
        glow.rotation.x = -Math.PI / 2;
        glow.position.copy(p).setY(0.4);
        glow.renderOrder = 2;
        out.push({ side, i, base, cap, glow });
      });
    return out;
    // the board never moves; loc only changes with the view centre, which is fixed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    for (const it of items) g.add(it.base, it.cap, it.glow);
  }, [items]);
  useFrame(() => {
    const pl = input.placing.current;
    const t = performance.now() / 1000;
    for (const it of items) {
      const on = it.side === 0 && pl.tower !== null && pl.slots.includes(it.i);
      const m = it.cap.material as THREE.MeshStandardMaterial;
      const k = on ? 0.55 + 0.35 * Math.sin(t * 5) : 0;
      m.emissiveIntensity += (k - m.emissiveIntensity) * 0.25;
      const gm = it.glow.material as THREE.MeshBasicMaterial;
      gm.opacity += ((on ? 0.5 + 0.2 * Math.sin(t * 5) : 0) - gm.opacity) * 0.25;
    }
  });
  return <group ref={group} />;
}

// ─────────────────────────────────────────────────────────────── castles
function Castles({ biome, loc, snap, fx }: { biome: string; loc: Loc; snap: MutableRefObject<DuelSnapshot>; fx: Effects }) {
  const group = useRef<THREE.Group>(null);
  const castles = useMemo(() => {
    const dressing = castleDressingFor(biome).toUpperCase();
    return ([0, 1] as Side[]).map((side) => {
      const model = buildCastleModel(dressing, 3, "");
      for (const n of ["mound", "yard"]) model.root.getObjectByName(n)?.removeFromParent();
      const loose: THREE.Object3D[] = [];
      model.root.traverse((o) => {
        if (o.name === "groundDressing") loose.push(o);
        const m = o as THREE.Mesh;
        if (m.isMesh) m.castShadow = m.receiveShadow = true;
      });
      for (const o of loose) o.removeFromParent();
      const bb = new THREE.Box3().setFromObject(model.root);
      const scale = CASTLE_W / Math.max(1, bb.max.x - bb.min.x);
      // the gate looks back up the road the creatures walk in on
      const end = toBoard({ x: CASTLE_AT.x + side * 640, y: CASTLE_AT.y });
      const face = LAY.castleFace(side);
      const yaw = boardDirToYaw(face);
      const holder = new THREE.Group();
      holder.add(model.root);
      model.root.scale.setScalar(scale);
      holder.rotation.y = yaw;
      const at = loc(end);
      const gate = model.anchors.gate;
      const back = gate ? new THREE.Vector3(gate.x, 0, gate.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiplyScalar(scale) : new THREE.Vector3();
      holder.position.copy(at).sub(back);
      return { side, holder, model, scale, rock: { a: 0, v: 0 }, seen: new Set<number>(), gateAt: at };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biome]);
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    for (const c of castles) g.add(c.holder);
    return () => {
      for (const c of castles) g.remove(c.holder);
    };
  }, [castles]);
  useFrame((_, dt) => {
    const s = snap.current;
    for (const c of castles) {
      // a creature got in: the castle rocks, stones and dust burst from the gate
      for (const b of s.breaches) {
        if (b.side !== c.side || c.seen.has(b.at)) continue;
        if (s.timeMs - b.at > 600) {
          c.seen.add(b.at);
          continue;
        }
        c.seen.add(b.at);
        c.rock.v += 0.5 + b.dmg * 0.25;
        const at = c.gateAt.clone().setY(14);
        fx.smoke.emit(at, { count: 14, color: "#7a7064", colorEnd: "#2a2622", size: 12, life: 1.1, speed: 45, up: 18, grow: 2, alpha: 0.6, radius: 8 });
        fx.glow.emit(at, { count: 26, color: "#fff0c0", colorEnd: "#ff4a1a", size: 2.6, life: 0.7, speed: 80, up: 30, gravity: 120 });
        fx.smoke.emit(at, { count: 12, color: "#4a4038", colorEnd: "#4a4038", size: 2, life: 0.9, speed: 70, up: 50, alpha: 0.95, drag: 0.4, gravity: 160 });
      }
      c.rock.v += -c.rock.a * 60 * dt - c.rock.v * 6 * dt;
      c.rock.a += c.rock.v * dt;
      c.holder.rotation.z = c.rock.a * 0.05;
      // badly hurt, it burns
      const hp = s.players[c.side]?.castle ?? DUEL_CASTLE_HP;
      const hurt = 1 - hp / DUEL_CASTLE_HP;
      if (hurt > 0.35 && Math.random() < hurt * 0.5) {
        const p = c.holder.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * CASTLE_W * 0.6, 30 + Math.random() * 40, (Math.random() - 0.5) * 40));
        fx.flame(p, 1.2 * hurt, "#ff5a14");
        if (Math.random() < 0.3) fx.smokePuff(p.clone().setY(p.y + 10), 0.8 + hurt);
      }
    }
  });
  return <group ref={group} />;
}

// ─────────────────────────────────────────────────────────────── towers
function Towers({ loc, snap, fx }: { loc: Loc; snap: MutableRefObject<DuelSnapshot>; fx: Effects }) {
  const group = useRef<THREE.Group>(null);
  const live = useRef(new Map<string, LiveTower>());
  const seenShot = useRef(new Set<string>());
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const s = snap.current;
    const now = performance.now() / 1000;
    const keep = new Set<string>();
    for (const tw of s.towers) {
      const key = `${tw.side}-${tw.slot}`;
      keep.add(key);
      let e = live.current.get(key);
      if (e && e.level !== tw.level) {
        g.remove(e.obj, e.badge);
        live.current.delete(key);
        // levelling up: a burst of light where it stands
        fx.glow.emit(e.obj.position.clone().setY(20), { count: 40, color: "#ffffff", colorEnd: SHOT_COL[tw.card.tower] ?? "#fff", size: 3, life: 0.9, speed: 60, up: 40, drag: 2, radius: 10 });
        e = undefined;
      }
      if (!e) {
        const kit = towerKit(tw.card.tower, tw.level, tw.inst.equippedSkinId ?? "");
        const obj = kit.root.clone(true);
        const p = loc(toBoard(slotPos(tw.side, tw.slot)), 7.6);
        obj.position.copy(p);
        obj.scale.setScalar(TOWER_PRESENTATION_SCALE * TOWER_K);
        // stands facing the river (your towers look up the board, the foe's down it)
        obj.rotation.y = boardDirToYaw(LAY.towerFace(tw.side));
        // the clone's turret: the same place in the tree as the kit's
        let turret: THREE.Object3D | null = null;
        if (kit.turret) {
          const path: number[] = [];
          for (let o: THREE.Object3D | null = kit.turret; o && o !== kit.root; o = o.parent) path.unshift(o.parent ? o.parent.children.indexOf(o) : 0);
          let n: THREE.Object3D | undefined = obj;
          for (const i of path) n = n?.children[i];
          turret = n ?? null;
        }
        const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: emblemTex(tw.level, tw.card.tower), transparent: true, depthTest: false, depthWrite: false }));
        badge.renderOrder = 20;
        badge.scale.set(26 * (EMBLEM_W / EMBLEM_H), 26, 1);
        badge.position.copy(p).add(new THREE.Vector3(-26, 6, 6));
        g.add(obj, badge);
        e = { key, level: tw.level, obj, kit, turret, badge, aimYaw: obj.rotation.y, built: now };
        live.current.set(key, e);
        fx.smoke.emit(p.clone().setY(4), { count: 16, color: "#8a7a64", colorEnd: "#2a221c", size: 12, life: 1, speed: 40, up: 10, grow: 2, alpha: 0.5, drag: 2.4, radius: 8 });
      }
      // rises out of the plinth when built
      const k = Math.min(1, (now - e.built) / 0.35);
      e.obj.scale.setScalar(TOWER_PRESENTATION_SCALE * TOWER_K * (0.4 + 0.6 * (1 - (1 - k) * (1 - k))));
      // jammed by a Disabler: sparks crackle on it
      if (tw.stunnedUntil > s.timeMs && Math.random() < 0.4) fx.glow.emit(e.obj.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 20, 20 + Math.random() * 25, (Math.random() - 0.5) * 20)), { count: 2, color: "#ffffff", colorEnd: "#9a5cff", size: 1.6, life: 0.3, speed: 40, drag: 2 });
      // raging: heat shimmer and embers rising off it
      if (s.players[tw.side]?.raging && Math.random() < 0.35) fx.glow.emit(e.obj.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 24, 6 + Math.random() * 30, (Math.random() - 0.5) * 24)), { count: 1, color: "#ffd27a", colorEnd: "#ff2a0a", size: 2, life: 0.8, speed: 6, up: 26, drag: 0.6 });
      // turn the turret toward its last target
      if (e.turret && e.kit.turretMode === "yaw") {
        const d = e.aimYaw - e.obj.rotation.y;
        const cur = e.turret.rotation.y;
        const want = Math.atan2(Math.sin(d), Math.cos(d));
        e.turret.rotation.y = cur + Math.atan2(Math.sin(want - cur), Math.cos(want - cur)) * Math.min(1, dt * 10);
      }
    }
    for (const [k, e] of live.current)
      if (!keep.has(k)) {
        g.remove(e.obj, e.badge);
        live.current.delete(k);
      }
    // aim at each new shot's target
    for (const sh of s.shots) {
      const id = `${sh.side}:${sh.at}:${sh.from.x}:${sh.to.x.toFixed(1)}`;
      if (seenShot.current.has(id)) continue;
      seenShot.current.add(id);
      const slot = LANE_SLOTS.findIndex((_, i) => {
        const p = slotPos(sh.side, i);
        return Math.abs(p.x - sh.from.x) < 1 && Math.abs(p.y - sh.from.y) < 1;
      });
      const e = live.current.get(`${sh.side}-${slot}`);
      if (e) {
        const a = toBoard(sh.from);
        const b = toBoard(sh.to);
        e.aimYaw = boardDirToYaw({ x: b.x - a.x, y: b.y - a.y });
      }
    }
    if (seenShot.current.size > 400) seenShot.current.clear();
  });
  return <group ref={group} />;
}

const emblemCache = new Map<string, THREE.Texture>();
function emblemTex(level: number, type: string): THREE.Texture {
  const key = `${type}:${level}`;
  let t = emblemCache.get(key);
  if (!t) {
    const c = levelEmblem(level, type as "IRONWOOD");
    t = c ? new THREE.CanvasTexture(c) : white();
    t.colorSpace = THREE.SRGBColorSpace;
    emblemCache.set(key, t);
  }
  return t;
}

// ─────────────────────────────────────────────────────────────── shots
interface Flying {
  type: string;
  from: THREE.Vector3;
  to: THREE.Vector3;
  ground: THREE.Vector3;
  t: number;
  dur: number;
  head: THREE.Sprite;
  arc: number;
}
function Shots({ loc, snap, fx }: { loc: Loc; snap: MutableRefObject<DuelSnapshot>; fx: Effects }) {
  const group = useRef<THREE.Group>(null);
  const seen = useRef(new Set<string>());
  const flying = useRef<Flying[]>([]);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const s = snap.current;
    for (const sh of s.shots) {
      const id = `${sh.side}:${sh.at}:${sh.from.x}:${sh.to.x.toFixed(1)}`;
      if (seen.current.has(id)) continue;
      seen.current.add(id);
      if (s.timeMs - sh.at > 400) continue;
      const top = TOWER_PRESENTATION_SCALE * TOWER_K * 38;
      const from = loc(toBoard(sh.from), top);
      const to = loc(toBoard(sh.to), UNIT_H * 0.55);
      const ground = loc(toBoard(sh.to), 0.5);
      fx.muzzle(from, SHOT_COL[sh.type] ?? "#fff", sh.type === "INFERNO");
      if (sh.type === "STORMCALLER") {
        // lightning is instant: a bolt to the target, then on along the chain
        fx.bolts.bolt(from, to, "#c9a8ff", 0.18, 9);
        fx.impact("STORMCALLER", to, false, ground);
        let last = to;
        for (const hp of sh.hops ?? []) {
          const nx = loc(toBoard(hp), UNIT_H * 0.55);
          fx.bolts.bolt(last, nx, "#c9a8ff", 0.16, 7);
          fx.impact("STORMCALLER", nx, false, loc(toBoard(hp), 0.5));
          last = nx;
        }
        continue;
      }
      const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: SHOT_COL[sh.type] ?? "#fff", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      head.scale.setScalar(sh.type === "INFERNO" ? 14 : 8);
      head.renderOrder = 8;
      g.add(head);
      const dist = from.distanceTo(to);
      flying.current.push({ type: sh.type, from, to, ground, t: 0, dur: Math.min(0.45, 0.12 + dist / 900), head, arc: sh.type === "INFERNO" ? 40 : sh.type === "IRONWOOD" ? 14 : 6 });
    }
    if (seen.current.size > 600) seen.current.clear();
    flying.current = flying.current.filter((f) => {
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      const p = f.from.clone().lerp(f.to, k);
      p.y += Math.sin(k * Math.PI) * f.arc;
      f.head.position.copy(p);
      fx.trail(f.type, p, false);
      if (k >= 1) {
        fx.impact(f.type, f.to, false, f.ground);
        g.remove(f.head);
        (f.head.material as THREE.Material).dispose();
        return false;
      }
      return true;
    });
  });
  return <group ref={group} />;
}

// ─────────────────────────────────────────────────────────────── spells
function Spells({ loc, snap, fx, aim }: { loc: Loc; snap: MutableRefObject<DuelSnapshot>; fx: Effects; aim: DuelBoardInput["aim"] }) {
  const group = useRef<THREE.Group>(null);
  const seen = useRef(new Map<string, { landed: boolean; rock?: THREE.Mesh }>());
  // the aim: a soft pool of light the size of the spell (green where it can go, red where not)
  const aimMesh = useMemo(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: soft(), color: "#8cff9a", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 3;
    m.visible = false;
    return m;
  }, []);
  useEffect(() => {
    group.current?.add(aimMesh);
  }, [aimMesh]);
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const a = aim.current;
    if (a) {
      aimMesh.visible = true;
      aimMesh.position.copy(loc(toBoard({ x: a.x, y: a.y }), 0.6));
      aimMesh.scale.set(a.radius * 1.25, a.radius * 1.25, 1);
      (aimMesh.material as THREE.MeshBasicMaterial).color.set(a.ok ? "#8cff9a" : "#ff6a5a");
    } else aimMesh.visible = false;
    const s = snap.current;
    for (const sp of s.spells) {
      const id = `${sp.side}:${sp.effect}:${sp.castAt}:${sp.at.x.toFixed(0)}`;
      let st = seen.current.get(id);
      const at = loc(toBoard(sp.at), 1);
      if (!st) {
        st = { landed: false };
        seen.current.set(id, st);
        if (sp.effect === "FREEZE") {
          fx.groundBurst(at, "#e8f6ff", "#8ab8d8", sp.radius * 0.8, null, 0.4);
          fx.glow.emit(at.clone().setY(10), { count: 60, color: "#ffffff", colorEnd: "#5fd0ff", size: 3, life: 1.2, speed: sp.radius * 1.2, up: 10, drag: 2.4, radius: sp.radius * 0.3 });
        } else if (sp.effect === "DISRUPT") {
          fx.glow.emit(at.clone().setY(16), { count: 26, color: "#ffffff", colorEnd: "#9a5cff", size: 2.4, life: 0.6, speed: sp.radius * 1.4, drag: 3, radius: 4 });
        } else if (sp.effect === "METEOR") {
          const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(9, 1), new THREE.MeshStandardMaterial({ color: "#3a1a0e", emissive: "#ff5a14", emissiveIntensity: 1.6, roughness: 0.7 }));
          rock.castShadow = true;
          g.add(rock);
          st.rock = rock;
        }
      }
      if (sp.effect === "METEOR" && st.rock) {
        const k = Math.min(1, Math.max(0, 1 - (sp.landAt - s.timeMs) / 550));
        const p = at.clone().add(new THREE.Vector3(-160 * (1 - k), 420 * (1 - k), 60 * (1 - k)));
        st.rock.position.copy(p);
        st.rock.rotation.x += 0.2;
        fx.glow.emit(p, { count: 3, color: "#ffd890", colorEnd: "#ff2a00", size: 9, life: 0.4, speed: 10, grow: 0.5 });
        fx.smoke.emit(p, { count: 1, color: "#2a2220", colorEnd: "#141010", size: 12, life: 0.9, speed: 4, up: 6, grow: 2.2, alpha: 0.4 });
        if (k >= 1 && !st.landed) {
          st.landed = true;
          g.remove(st.rock);
          st.rock = undefined;
          fx.impact("INFERNO", at.clone().setY(8), true, at);
          fx.groundBurst(at, "#6a4a32", "#1e1410", sp.radius * 0.9);
        }
      }
      if (sp.effect === "FREEZE" && s.timeMs < sp.castAt + sp.durationMs && Math.random() < 0.5) {
        const r = sp.radius * Math.sqrt(Math.random());
        const t = Math.random() * Math.PI * 2;
        fx.glow.emit(at.clone().add(new THREE.Vector3(Math.cos(t) * r, 2, Math.sin(t) * r)), { count: 1, color: "#ffffff", colorEnd: "#7fd0ff", size: 1.6, life: 1, speed: 2, up: 8, drag: 0.5 });
      }
    }
    if (seen.current.size > 60) {
      const live = new Set(s.spells.map((sp) => `${sp.side}:${sp.effect}:${sp.castAt}:${sp.at.x.toFixed(0)}`));
      for (const k of seen.current.keys()) if (!live.has(k)) seen.current.delete(k);
    }
  });
  return <group ref={group} />;
}

// ─────────────────────────────────────────────────────────────── creatures
const BAR_W = 28;
function Units({ biome, loc, snap, fx }: { biome: string; loc: Loc; snap: MutableRefObject<DuelSnapshot>; fx: Effects }) {
  const gltfs = useLoader(GLTFLoader, CREATURE_URLS) as GLTF[];
  const kits = useMemo(() => prepareCreatures(gltfs) as Partial<Record<CreatureId, CreatureKit>>, [gltfs]);
  const group = useRef<THREE.Group>(null);
  const live = useRef(new Map<number, LiveUnit>());
  const shadowGeo = useMemo(() => new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), []);
  const shadowMat = useMemo(() => new THREE.MeshBasicMaterial({ map: soft(), color: "#000", transparent: true, opacity: 0.45, depthWrite: false }), []);
  const shieldGeo = useMemo(() => new THREE.SphereGeometry(1, 24, 16), []);
  useFrame((_, rawDt) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(rawDt, 0.05);
    const s = snap.current;
    const seen = new Set<number>();
    for (const u of s.units) {
      if (u.dist < 0) continue;
      seen.add(u.id);
      let e = live.current.get(u.id);
      if (!e) {
        if (live.current.size >= (RENDER_PROFILE.lowPower ? 26 : 50)) continue;
        const cid = availableCreature(creatureFor(u.inst.type, false), kits);
        const kit = kits[cid];
        if (!kit) continue;
        const h = UNIT_H * heightFactor(u.inst.type) * (u.card.id === "S_IRONCLAD" || u.card.id === "S_BRUTE" ? 1.35 : 1);
        const c = new Creature(kit, h, { id: cid, biomeId: biome }, { outline: false });
        c.obj.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) m.castShadow = true;
        });
        const shadow = new THREE.Mesh(shadowGeo, shadowMat);
        shadow.scale.setScalar(h * 0.32);
        shadow.renderOrder = 1;
        const mk = (color: string) => {
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: white(), color, depthTest: false, depthWrite: false, transparent: true }));
          sp.center.set(0, 0.5);
          sp.renderOrder = 30;
          return sp;
        };
        const bar = { bg: mk("#14100c"), fill: mk(u.side === 0 ? "#ff5a4a" : "#6fe06a") };
        g.add(c.obj, shadow, bar.bg, bar.fill);
        e = { c, obj: c.obj, h, shadow, bar, born: 0, dying: -1, yaw: 0, lastHp: u.hp };
        live.current.set(u.id, e);
        const p = loc(toBoard(u.inst.position), 4);
        fx.glow.emit(p, { count: 10, color: "#ffffff", colorEnd: u.side === 0 ? "#ff7a5a" : "#7ab8ff", size: 4, life: 0.6, speed: 40, up: 26, drag: 2, radius: 6 });
      }
      const pos = loc(toBoard(u.inst.position));
      const dir = dirToBoard(u.side, u.inst.direction);
      const want = boardDirToYaw(dir);
      e.yaw += Math.atan2(Math.sin(want - e.yaw), Math.cos(want - e.yaw)) * Math.min(1, dt * 10);
      if (e.born < 1) {
        e.born = Math.min(1, e.born + dt * 2.2);
        e.obj.scale.setScalar(e.c.scale * (0.3 + 0.7 * e.born));
      }
      e.obj.position.copy(pos);
      e.obj.rotation.y = e.yaw;
      e.shadow.position.copy(pos).setY(0.3);
      // frozen solid, or chilled
      const frozen = u.frozenUntil > s.timeMs;
      e.c.setFrost(frozen ? 1 : u.slowUntil > s.timeMs ? 0.35 : 0);
      e.c.walk.timeScale = frozen ? 0 : (u.slowUntil > s.timeMs ? 0.6 : 1) * Math.min(1.8, Math.max(0.6, u.card.speed / 42));
      if (u.hp < e.lastHp - 0.5) e.c.hit("#ffffff", 0.8);
      e.lastHp = u.hp;
      e.c.update(dt);
      // a warded creature carries a pale shield
      const warded = u.shield > 0 && u.shieldUntil > s.timeMs;
      if (warded && !e.shield) {
        e.shield = new THREE.Mesh(shieldGeo, new THREE.MeshBasicMaterial({ color: "#9fd8ff", transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }));
        g.add(e.shield);
      }
      if (e.shield) {
        e.shield.visible = warded;
        e.shield.position.copy(pos).setY(e.h * 0.5);
        e.shield.scale.setScalar(e.h * 0.62);
      }
      if (u.card.regen && Math.random() < 0.08) fx.mote(pos.clone().setY(e.h * 0.6), "#7dff8a", 6, 10);
      // the life bar over its head
      const frac = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
      const top = pos.clone().setY(e.h * 1.25);
      const w = BAR_W * (u.maxHp > 400 ? 1.4 : 1);
      e.bar.bg.position.copy(top).add(new THREE.Vector3(w / 2 + 0.6, 0, 0));
      e.bar.bg.scale.set(w + 1.2, 3.6, 1);
      e.bar.fill.position.copy(top).add(new THREE.Vector3(w / 2, 0, 0));
      e.bar.fill.scale.set(w * frac, 2.4, 1);
      const show = frac < 0.999;
      e.bar.bg.visible = e.bar.fill.visible = show;
    }
    // gone: fell (a death near it) or broke into the castle
    for (const [id, e] of live.current) {
      if (seen.has(id)) continue;
      if (e.dying < 0) {
        e.dying = 0;
        e.bar.bg.visible = e.bar.fill.visible = false;
        if (e.shield) e.shield.visible = false;
        const near = s.deaths.some((d) => {
          const b = toBoard({ x: d.x, y: d.y });
          const p = loc(b);
          return p.distanceTo(e.obj.position) < 30;
        });
        if (near) {
          e.c.fall();
          fx.death(e.obj.position.clone().setY(e.h * 0.4), false);
        } else {
          fx.glow.emit(e.obj.position.clone().setY(e.h * 0.5), { count: 16, color: "#ffffff", colorEnd: "#ffb050", size: 3, life: 0.5, speed: 40, drag: 2, radius: 4 });
          e.dying = 2; // straight in through the gate
        }
      }
      e.dying += dt;
      e.c.update(dt);
      if (e.dying > 1.6) {
        g.remove(e.obj, e.shadow, e.bar.bg, e.bar.fill);
        if (e.shield) g.remove(e.shield);
        live.current.delete(id);
      } else if (e.dying > 1.0) {
        e.obj.position.y -= dt * 18;
      }
    }
  });
  return <group ref={group} />;
}

