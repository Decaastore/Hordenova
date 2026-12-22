import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { castleDressingFor } from "@/rendering/castleSprites";

/**
 * MONSTROS 3D — the animated creatures (Mixamo characters, compressed into
 * public/models/enemies/mixamo/) and which game enemy each one plays. Every
 * Mixamo character shares the same skeleton, so one walk cycle drives them
 * all; a character that came with its own walk uses it.
 *
 * Kills play one of the Mixamo death clips (DEATH_FILES — animation only, no
 * mesh), picked at random so a pile of dead monsters doesn't fall in step;
 * a model without them falls procedurally (see `Creature.fall`).
 */

export const CREATURE_FILES = {
  warrok: "/models/enemies/mixamo/warrok.glb",
  parasite: "/models/enemies/mixamo/parasite.glb",
  vampire: "/models/enemies/mixamo/vampire.glb",
  mutant: "/models/enemies/mixamo/mutant.glb",
  brute2: "/models/enemies/mixamo/brute2.glb",
  pumpkin: "/models/enemies/mixamo/pumpkin.glb",
  yaku: "/models/enemies/mixamo/yaku.glb",
  goblin: "/models/enemies/mixamo/goblin.glb",
  mremireh: "/models/enemies/mixamo/mremireh.glb",
} as const;
/**
 * CHEFES NOVOS (Dec 2026) — eight more of the owner's Mixamo characters, used
 * only as Bosses and Mini-Bosses. They are not needed until a boss walks in,
 * so they load in the background after the battle starts (see
 * `loadExtraCreature`) instead of holding up the battle's loading.
 */
export const EXTRA_CREATURE_FILES = {
  clown: "/models/enemies/mixamo/clown.glb",
  warlord: "/models/enemies/mixamo/warlord.glb",
  demon: "/models/enemies/mixamo/demon.glb",
  raider: "/models/enemies/mixamo/raider.glb",
  ghoul: "/models/enemies/mixamo/ghoul.glb",
  executioner: "/models/enemies/mixamo/executioner.glb",
  gladiator: "/models/enemies/mixamo/gladiator.glb",
  sorceress: "/models/enemies/mixamo/sorceress.glb",
} as const;
type BaseCreatureId = keyof typeof CREATURE_FILES;
export type ExtraCreatureId = keyof typeof EXTRA_CREATURE_FILES;
export type CreatureId = BaseCreatureId | ExtraCreatureId;
export const EXTRA_CREATURE_IDS = Object.keys(EXTRA_CREATURE_FILES) as ExtraCreatureId[];
/** Death animations (no mesh), shared by every creature through the common Mixamo skeleton. */
const DEATH_FILES = ["/models/enemies/mixamo/death1.glb", "/models/enemies/mixamo/death2.glb"];
/** One-off moves (no mesh): the boss's roar, its punch at the castle gate, the run when it is enraged. */
const MOVE_FILES = { roar: "/models/enemies/mixamo/roar.glb", punch: "/models/enemies/mixamo/punch.glb", run: "/models/enemies/mixamo/run.glb" } as const;
type MoveId = keyof typeof MOVE_FILES;
const MOVE_IDS = Object.keys(MOVE_FILES) as MoveId[];
/** Everything the creature layer loads: the characters, then the death clips, then the moves. */
export const CREATURE_URLS = [...Object.values(CREATURE_FILES), ...DEATH_FILES, ...Object.values(MOVE_FILES)];
const IDS = Object.keys(CREATURE_FILES) as BaseCreatureId[];

/**
 * ANDAR DE CADA BICHO — every body walks in the gait that suits it, borrowed
 * from whichever character recorded it (all share the Mixamo skeleton):
 * warrok's heavy hunched stride for the hulks and the axeman, mremireh's
 * arms-out shamble for the dead, goblin's bouncy swagger for the berserker
 * and the clown, parasite's crouched prowl for the raider, vampire's upright
 * glide for the sorceress, and the plain march the new characters came with
 * for the warlord and the demon. A body not listed keeps its own walk (or
 * warrok's, if it came with none).
 */
const GAIT: Partial<Record<CreatureId, CreatureId>> = {
  yaku: "mremireh",
  ghoul: "mremireh",
  executioner: "warrok",
  gladiator: "goblin",
  clown: "goblin",
  raider: "parasite",
  sorceress: "vampire",
};
/** Bodies whose own file holds a run (used when it is enraged) instead of a walk. */
const OWN_RUN: Partial<Record<CreatureId, true>> = { clown: true };

/** Which creature plays each enemy type (bosses: see BOSS_CREATURE). */
const FOR_TYPE: Record<string, CreatureId> = {
  BRUTE: "warrok",
  CRAWLER: "parasite",
  SWARMLING: "mremireh",
  RUNNER: "goblin",
  DISABLER: "vampire",
  SHIELDBEARER: "brute2",
  IRONCLAD: "mutant",
  REGENERATOR: "yaku",
};

/**
 * CHEFES — every Boss and Mini-Boss is one of the owner's Mixamo monsters,
 * spread so that neighbouring regions never show the same body and a
 * region's Mini-Boss never looks like its Boss. (Bigger, armoured, tinted
 * and glowing on top — that's what sets a boss apart from the horde.)
 */
export const BOSS_CREATURE: Record<string, CreatureId> = {
  // region bosses, in the order of the regions — every one its own body
  "hollow-warden": "warrok",
  "molten-colossus": "mutant",
  "glacial-sovereign": "sorceress",
  "sand-devourer": "parasite",
  "grave-tyrant": "warlord",
  "abyssal-maw": "demon",
  "iron-burrower-sovereign": "executioner",
  "ancestral-colossus": "pumpkin",
  "aether-drake-elder": "mremireh",
  "raithar-ascendant": "gladiator",
  "crystal-behemoth-prime": "brute2",
  "abyssal-warden-eternal": "vampire",
  "ashen-colossus-forsaken": "raider",
  "moonroot-matriarch-elder": "ghoul",
  "cathedral-abomination-apex": "clown",
  "leviathan-elder": "goblin",
  // mini-bosses — every one its own body too, never the one of its region's boss or of the regions beside it
  "ashfen-warlord": "raider",
  "briar-summoner": "ghoul",
  "mossback-regenerator": "pumpkin",
  "gloom-jammer": "clown",
  "stonebound-sentinel": "brute2",
  "ferocious-berserker": "gladiator",
  "iron-burrower": "goblin",
  "colossus-spawn": "warrok",
  "aether-drake": "vampire",
  raithar: "yaku",
  "crystal-behemoth": "mutant",
  "abyssal-warden": "executioner",
  "ashen-colossus": "demon",
  "moonroot-matriarch": "sorceress",
  "cathedral-abomination": "parasite",
  "leviathan-spawn": "mremireh",
};

/** While a new body is still downloading, the boss walks in the body it had before (one already loaded). */
export const CREATURE_STAND_IN: Record<ExtraCreatureId, BaseCreatureId> = {
  clown: "yaku",
  warlord: "vampire",
  demon: "mutant",
  raider: "goblin",
  ghoul: "mremireh",
  executioner: "warrok",
  gladiator: "brute2",
  sorceress: "vampire",
};

export function creatureFor(type: string, boss: boolean, mainBoss = false, bossId?: string): CreatureId {
  if (boss) return (bossId && BOSS_CREATURE[bossId]) || (mainBoss ? "mutant" : "pumpkin");
  return FOR_TYPE[type] ?? IDS[(type.charCodeAt(0) + type.length) % IDS.length]!;
}

/**
 * Relative height of each enemy type, the same ratios as the 2D creature sheets
 * (CRAWLER 23 … BRUTE 33 world units, normalised to 27), so a 3D creature keeps
 * the proportions of its kind.
 */
const TYPE_HEIGHT: Record<string, number> = {
  CRAWLER: 0.85,
  SWARMLING: 0.89,
  RUNNER: 1,
  REGENERATOR: 1,
  DISABLER: 0.96,
  SHIELDBEARER: 1.11,
  IRONCLAD: 1.07,
  BRUTE: 1.22,
};
export function heightFactor(type: string): number {
  return TYPE_HEIGHT[type] ?? 1;
}

/** Size multipliers by rank — exactly the 2D renderer's (elite 1.3×, mini-boss 1.4×, boss 1.9×). */
export function rankScale(elite: boolean, boss: { isMainBoss: boolean } | undefined): number {
  return boss ? (boss.isMainBoss ? 1.9 : 1.4) : elite ? 1.3 : 1;
}

export interface CreatureKit {
  scene: THREE.Object3D;
  height: number;
  walk: THREE.AnimationClip;
  /** Death clips to pick from when it dies (empty: a procedural fall). */
  deaths: THREE.AnimationClip[];
  /** Roar, punch and run, when loaded. */
  moves: Partial<Record<MoveId, THREE.AnimationClip>>;
}

/** A walk that stays in place: the hips keep their height and sway but never travel forward. */
function inPlace(clip: THREE.AnimationClip): THREE.AnimationClip {
  const c = clip.clone();
  for (const t of c.tracks) {
    if (!/Hips\.position$/.test(t.name)) continue;
    const v = t.values;
    const x0 = v[0]!;
    const z0 = v[2]!;
    for (let i = 0; i < v.length; i += 3) {
      v[i] = x0;
      v[i + 2] = z0;
    }
  }
  return c;
}

/**
 * A death clip was recorded on a character of another size: its hip
 * positions are rescaled to this body's own hip height, so the fall lands
 * where the creature stands instead of flinging it away.
 */
function fitHips(clip: THREE.AnimationClip, scene: THREE.Object3D): THREE.AnimationClip {
  const hips = scene.getObjectByName("mixamorigHips") ?? scene.getObjectByName("mixamorig:Hips");
  const c = clip.clone();
  for (const t of c.tracks) {
    if (!/Hips\.position$/.test(t.name) || !hips) continue;
    const v = t.values;
    const k = Math.abs(v[1]!) > 1e-6 ? hips.position.y / v[1]! : 1;
    const x0 = v[0]!, z0 = v[2]!;
    for (let i = 0; i < v.length; i += 3) {
      v[i] = hips.position.x + (v[i]! - x0) * k;
      v[i + 1] = v[i + 1]! * k;
      v[i + 2] = hips.position.z + (v[i + 2]! - z0) * k;
    }
  }
  return c;
}

/** The clips every body shares, kept once the base creatures are prepared so a body loaded later gets them too. */
interface SharedClips {
  walks: Partial<Record<CreatureId, THREE.AnimationClip>>;
  deaths: THREE.AnimationClip[];
  moves: Partial<Record<MoveId, THREE.AnimationClip>>;
}
let shared: SharedClips | null = null;

function ownClip(g: GLTF, name: string): THREE.AnimationClip | undefined {
  return g.animations.find((a) => a.name === name);
}

function buildKit(id: CreatureId, g: GLTF, clips: SharedClips): CreatureKit {
  g.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
    }
  });
  g.scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g.scene);
  // the gait: borrowed from the body that suits it (resized to this body's hips), else its own walk, else warrok's
  const from = GAIT[id];
  const borrowed = from ? clips.walks[from] : undefined;
  const own = OWN_RUN[id] ? undefined : ownClip(g, "Walk");
  const walk = borrowed ? fitHips(borrowed, g.scene) : own ?? fitHips(clips.walks.warrok!, g.scene);
  const kit: CreatureKit = { scene: g.scene, height: Math.max(0.01, box.max.y - box.min.y), walk: inPlace(walk), deaths: clips.deaths.map((d) => fitHips(d, g.scene)), moves: {} };
  for (const m of MOVE_IDS) {
    const clip = m === "run" && OWN_RUN[id] ? ownClip(g, "Run") ?? clips.moves.run : clips.moves[m];
    // every move stays on the spot: the game moves the body, the clip only animates it
    if (clip) kit.moves[m] = inPlace(fitHips(clip, g.scene));
  }
  return kit;
}

export function prepareCreatures(gltfs: readonly GLTF[]): Record<CreatureId, CreatureKit> {
  const byId = Object.fromEntries(IDS.map((id, i) => [id, gltfs[i]!])) as Record<BaseCreatureId, GLTF>;
  const moveClips = gltfs.slice(IDS.length + DEATH_FILES.length);
  const clips: SharedClips = {
    walks: {},
    deaths: gltfs.slice(IDS.length, IDS.length + DEATH_FILES.length).flatMap((g) => g.animations.slice(0, 1)),
    moves: {},
  };
  for (const id of IDS) {
    const w = ownClip(byId[id], "Walk");
    if (w) clips.walks[id] = w;
  }
  clips.walks.warrok ??= byId.warrok.animations[0]!;
  MOVE_IDS.forEach((m, i) => {
    const clip = moveClips[i]?.animations[0];
    if (clip) clips.moves[m] = clip;
  });
  shared = clips;
  const out = {} as Record<CreatureId, CreatureKit>;
  for (const id of IDS) out[id] = buildKit(id, byId[id], clips);
  return out;
}

/** A body loaded after the base ones (a boss-only character): call after `prepareCreatures`. */
export function prepareExtraCreature(id: ExtraCreatureId, g: GLTF): CreatureKit | null {
  return shared ? buildKit(id, g, shared) : null;
}

/** The body to draw now: the one asked for if it is loaded, else its stand-in. */
export function availableCreature(cid: CreatureId, kits: Partial<Record<CreatureId, CreatureKit>>): CreatureId {
  if (kits[cid]) return cid;
  return CREATURE_STAND_IN[cid as ExtraCreatureId] ?? "warrok";
}

/**
 * Each map dresses its horde in its own colours, like the 2D creature sheets
 * do: the same body is tinted (and given a faint inner glow) per map look.
 */
interface BiomeTint {
  mult: [number, number, number];
  emissive?: string;
  glow?: number;
}
const TINTS: Record<string, BiomeTint> = {
  ancient_forest: { mult: [0.95, 1.02, 0.9] },
  volcanic_wastes: { mult: [1.0, 0.74, 0.64], emissive: "#ff3a0a", glow: 0.1 },
  frozen_tundra: { mult: [0.78, 0.92, 1.18], emissive: "#6ad0ff", glow: 0.1 },
  cursed_desert: { mult: [1.18, 0.98, 0.68] },
  dark_ruins: { mult: [0.78, 0.78, 0.9], emissive: "#7a5aff", glow: 0.07 },
  abyss: { mult: [0.82, 0.7, 1.0], emissive: "#9a5aff", glow: 0.1 },
};
const tintedMaterials = new Map<string, Map<THREE.Material, THREE.Material>>();

function tinted(id: CreatureId, biomeId: string, m: THREE.Material): THREE.Material {
  const look = castleDressingFor(biomeId);
  const key = `${id}|${look}`;
  let cache = tintedMaterials.get(key);
  if (!cache) tintedMaterials.set(key, (cache = new Map()));
  let out = cache.get(m);
  if (out) return out;
  const t = TINTS[look] ?? TINTS.ancient_forest!;
  const c = m.clone() as THREE.MeshStandardMaterial;
  if (c.color) c.color.multiply(new THREE.Color(t.mult[0], t.mult[1], t.mult[2]));
  if (t.emissive && c.emissive) {
    c.emissive.set(t.emissive);
    c.emissiveIntensity = t.glow ?? 0.1;
  }
  out = c;
  cache.set(m, out);
  return out;
}

const OUTLINE_COLOR = new THREE.Color("#140b06");
const outlineMats = new Map<number, THREE.MeshBasicMaterial>();
function outlineMaterial(thickness: number) {
  const key = Math.round(thickness * 1e4);
  let m = outlineMats.get(key);
  if (m) return m;
  m = new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR, side: THREE.BackSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uThick = { value: thickness };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uThick;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed += normalize(normal) * uThick;");
  };
  m.customProgramCacheKey = () => `outline-${key}`;
  outlineMats.set(key, m);
  return m;
}

/** Inverted-hull outline: a slightly fattened, back-facing, ink-coloured copy of every skinned mesh. */
function addOutline(body: THREE.Object3D, relative: number) {
  const meshes: THREE.SkinnedMesh[] = [];
  body.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (m.isSkinnedMesh) meshes.push(m);
  });
  for (const m of meshes) {
    // thickness in the mesh's own (bind-pose) units: a fixed share of its height, whatever units it was exported in
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox!;
    const tall = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z);
    const hull = new THREE.SkinnedMesh(m.geometry, outlineMaterial(tall * relative));
    hull.bind(m.skeleton, m.bindMatrix);
    hull.position.copy(m.position);
    hull.quaternion.copy(m.quaternion);
    hull.scale.copy(m.scale);
    hull.frustumCulled = false;
    hull.userData.outline = true;
    m.parent?.add(hull);
  }
}

/**
 * Ice shell material: a glassy, pale-blue skin pushed a little out along the normals,
 * brightest at the silhouette (fresnel) like light caught in ice. One per creature, so
 * each freezes and thaws on its own.
 */
function iceMaterial(thick: number) {
  const m = new THREE.MeshStandardMaterial({ color: "#9fd8ff", emissive: "#2a78c0", emissiveIntensity: 0.25, roughness: 0.05, metalness: 0.25, transparent: true, opacity: 0, depthWrite: false });
  const uniforms = { uThick: { value: thick }, uRim: { value: 1 } };
  m.userData.uniforms = uniforms;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uThick = uniforms.uThick;
    sh.uniforms.uRim = uniforms.uRim;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uThick;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed += normalize(objectNormal) * uThick;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uRim;")
      .replace(
        "#include <dithering_fragment>",
        "#include <dithering_fragment>\n  float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);\n  gl_FragColor.rgb += fr * vec3(0.7, 0.92, 1.0) * uRim * 1.3;\n  gl_FragColor.a = clamp(gl_FragColor.a * (0.22 + fr * 1.1), 0.0, 1.0);",
      );
  };
  m.customProgramCacheKey = () => "ice-shell";
  return m;
}

const hipTmp = new THREE.Vector3();

/** One live creature on the field. */
export class Creature {
  readonly obj: THREE.Object3D;
  readonly mixer: THREE.AnimationMixer;
  readonly walk: THREE.AnimationAction;
  /** World height the creature is scaled to. */
  readonly scale: number;
  /** The ankle bones (left, right), for footprints. Empty when a model has none. */
  readonly feet: THREE.Object3D[];
  /** The head bone, for glowing eyes. Null when a model has none. */
  readonly head: THREE.Object3D | null;
  /** The bone at the crown of the head (eyes sit between it and `head`). */
  readonly headTop: THREE.Object3D | null;
  /** Bones that armour hangs on (shoulders, upper back). */
  readonly bones: { lArm: THREE.Object3D | null; rArm: THREE.Object3D | null; spine: THREE.Object3D | null; hips: THREE.Object3D | null };
  private fallT = -1;
  private fallDir = 1;
  private readonly deaths: THREE.AnimationClip[];
  private readonly moves: Partial<Record<MoveId, THREE.AnimationAction>> = {};
  /** The looping gait it is in: walk, or run when enraged. */
  private gait: THREE.AnimationAction;
  /** A one-off move (roar / punch) is playing over the gait. */
  private oneOff: THREE.AnimationAction | null = null;
  /** Playing a real death clip (rather than the procedural tip-over). */
  private clipDeath = false;
  /** The ice shell (built the first time it freezes). */
  private ice: { mat: THREE.MeshStandardMaterial; meshes: THREE.SkinnedMesh[] } | null = null;
  private frost = 0;
  /** APANHANDO — how hard the last blow still shakes it (1 = just landed, 0 = settled). */
  private hitK = 0;
  private hitPower = 1;
  /** A glowing copy of the body that lights up on each blow (built on the first hit). */
  private hitShell: { mat: THREE.MeshBasicMaterial; meshes: THREE.SkinnedMesh[] } | null = null;
  private readonly localH: number;
  /** Where the hips sit on average, in the body's own ground plane (x, z) — undone so it walks on its spot. */
  private readonly centre = new THREE.Vector2();
  private centred = false;

  constructor(kit: CreatureKit, worldHeight: number, tint?: { id: CreatureId; biomeId: string }, opts: { outline?: boolean } = {}) {
    // the model sits inside a pivot so a fall can tip it over its feet
    const body = cloneSkinned(kit.scene);
    if (tint)
      body.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map((mm) => tinted(tint.id, tint.biomeId, mm)) : tinted(tint.id, tint.biomeId, mesh.material);
      });
    this.obj = new THREE.Group();
    this.obj.add(body);
    this.mixer = new THREE.AnimationMixer(body);
    this.deaths = kit.deaths ?? [];
    this.walk = this.mixer.clipAction(kit.walk);
    this.gait = this.walk;
    for (const m of MOVE_IDS) {
      const clip = kit.moves?.[m];
      if (!clip) continue;
      const a = this.mixer.clipAction(clip);
      if (m !== "run") {
        a.setLoop(THREE.LoopOnce, 1);
        a.clampWhenFinished = false;
      }
      this.moves[m] = a;
    }
    this.mixer.addEventListener("finished", (ev) => {
      // a roar or punch is over: back to walking (or running)
      if (ev.action !== this.oneOff || this.fallT >= 0) return;
      this.oneOff = null;
      this.gait.reset().play();
      ev.action.crossFadeTo(this.gait, 0.2, false);
    });
    this.walk.time = Math.random() * kit.walk.duration;
    this.walk.play();
    this.scale = worldHeight / kit.height;
    this.localH = kit.height;
    this.obj.scale.setScalar(this.scale);
    // the same dark ink outline the 2D creature sprites have, so 3D and 2D read as one style
    if (opts.outline !== false) addOutline(body, 0.012);
    const left = body.getObjectByProperty("name", "mixamorigLeftFoot") ?? body.getObjectByProperty("name", "mixamorig:LeftFoot");
    const right = body.getObjectByProperty("name", "mixamorigRightFoot") ?? body.getObjectByProperty("name", "mixamorig:RightFoot");
    this.feet = left && right ? [left, right] : [];
    this.head = body.getObjectByProperty("name", "mixamorigHead") ?? body.getObjectByProperty("name", "mixamorig:Head") ?? null;
    this.headTop = body.getObjectByProperty("name", "mixamorigHeadTop_End") ?? body.getObjectByProperty("name", "mixamorig:HeadTop_End") ?? null;
    const bone = (n: string) => body.getObjectByProperty("name", `mixamorig${n}`) ?? body.getObjectByProperty("name", `mixamorig:${n}`) ?? null;
    this.bones = { lArm: bone("LeftArm"), rArm: bone("RightArm"), spine: bone("Spine2") ?? bone("Spine1"), hips: bone("Hips") };
  }

  /** Whether it can play `move` (the clip loaded). */
  has(move: MoveId) {
    return !!this.moves[move];
  }

  /** Play a roar or a punch once over its gait, `speed`× as fast, then go back to walking. */
  playOnce(move: Exclude<MoveId, "run">, speed = 1) {
    const a = this.moves[move];
    if (!a || this.fallT >= 0) return;
    const from = this.oneOff ?? this.gait;
    a.reset();
    a.timeScale = speed;
    a.play();
    from.crossFadeTo(a, 0.12, false);
    this.oneOff = a;
  }

  /** Switch between walking and running (enraged); `speed` sets the stride rate. */
  setRunning(on: boolean, speed = 1) {
    const run = this.moves.run;
    if (!run || this.fallT >= 0) return;
    const next = on ? run : this.walk;
    next.timeScale = speed;
    if (next === this.gait) return;
    const prev = this.gait;
    this.gait = next;
    if (this.oneOff) return; // the gait takes over when the move ends
    next.reset().play();
    prev.crossFadeTo(next, 0.25, false);
  }

  /** Start the death fall (tips over backwards or sideways, then lies still). */
  fall() {
    if (this.fallT >= 0) return;
    this.fallT = 0;
    if (this.hitShell) for (const m of this.hitShell.meshes) m.visible = false;
    this.hitK = 0;
    this.fallDir = Math.random() < 0.5 ? 1 : -1;
    if (this.deaths.length) {
      const die = this.mixer.clipAction(this.deaths[Math.floor(Math.random() * this.deaths.length)]!);
      die.setLoop(THREE.LoopOnce, 1);
      die.clampWhenFinished = true;
      die.reset().play();
      (this.oneOff ?? this.gait).crossFadeTo(die, 0.18, false);
      this.clipDeath = true;
      return;
    }
    (this.oneOff ?? this.gait).fadeOut(0.25);
  }

  /**
   * Frost on the body, 0..1: from a light rime (slowed) to a full ice shell (frozen). The
   * animation slows to a stop as it freezes, so the creature stands caught in the ice.
   */
  setFrost(k: number) {
    this.frost = k;
    if (k <= 0.002 && !this.ice) return;
    if (!this.ice) {
      const body = this.obj.children[0]!;
      const skinned: THREE.SkinnedMesh[] = [];
      body.traverse((o) => {
        const m = o as THREE.SkinnedMesh;
        if (m.isSkinnedMesh && !m.userData.outline && !m.userData.ice) skinned.push(m);
      });
      let tall = 1;
      for (const m of skinned) {
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        const bb = m.geometry.boundingBox!;
        tall = Math.max(tall, bb.max.y - bb.min.y, bb.max.x - bb.min.x, bb.max.z - bb.min.z);
      }
      const mat = iceMaterial(tall * 0.012);
      const meshes = skinned.map((m) => {
        const shell = new THREE.SkinnedMesh(m.geometry, mat);
        shell.bind(m.skeleton, m.bindMatrix);
        shell.position.copy(m.position);
        shell.quaternion.copy(m.quaternion);
        shell.scale.copy(m.scale);
        shell.frustumCulled = false;
        shell.renderOrder = 2;
        shell.userData.ice = true;
        m.parent?.add(shell);
        return shell;
      });
      this.ice = { mat, meshes };
    }
    this.ice.mat.opacity = Math.min(1, k);
    for (const m of this.ice.meshes) m.visible = k > 0.01;
    this.mixer.timeScale = 1 - 0.97 * Math.min(1, Math.max(0, (k - 0.35) / 0.5));
  }

  get frozenAmount() {
    return this.frost;
  }

  get falling() {
    return this.fallT >= 0;
  }

  /**
   * APANHANDO — a blow just landed: the body flashes with the light of what hit it, jolts back and
   * its torso and head snap backwards, then it recovers. `power` < 1 for heavy bodies (a boss
   * barely rocks); `color` is the hitting element's light.
   */
  hit(color: string, power = 1) {
    if (this.fallT >= 0) return;
    if (!this.hitShell) {
      const body = this.obj.children[0]!;
      const skinned: THREE.SkinnedMesh[] = [];
      body.traverse((o) => {
        const m = o as THREE.SkinnedMesh;
        if (m.isSkinnedMesh && !m.userData.outline && !m.userData.ice && !m.userData.hit) skinned.push(m);
      });
      const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.LessEqualDepth });
      const meshes = skinned.map((m) => {
        const shell = new THREE.SkinnedMesh(m.geometry, mat);
        shell.bind(m.skeleton, m.bindMatrix);
        shell.position.copy(m.position);
        shell.quaternion.copy(m.quaternion);
        shell.scale.copy(m.scale);
        shell.frustumCulled = false;
        shell.renderOrder = 3;
        shell.visible = false;
        shell.userData.hit = true;
        m.parent?.add(shell);
        return shell;
      });
      this.hitShell = { mat, meshes };
    }
    // a hotter flash at the start, cooling to the element's colour
    this.hitShell.mat.color.set(color).lerp(new THREE.Color("#ffffff"), 0.3);
    this.hitPower = power;
    this.hitK = 1;
  }

  update(dt: number) {
    this.mixer.update(dt);
    // PISAR NO CAMINHO — some bodies are modelled (or animated) with their hips off to one side of
    // their own origin, so they walked beside the road instead of on it. The body is slid so its
    // hips stay, on average, right over the point it stands on; the stride's own sway is kept.
    const body0 = this.obj.children[0]!;
    if (this.bones.hips && this.fallT < 0) {
      this.bones.hips.getWorldPosition(hipTmp);
      body0.worldToLocal(hipTmp);
      if (!this.centred) {
        this.centre.set(hipTmp.x, hipTmp.z);
        this.centred = true;
      } else {
        const k = Math.min(1, dt * 1.2);
        this.centre.x += (hipTmp.x - this.centre.x) * k;
        this.centre.y += (hipTmp.z - this.centre.y) * k;
      }
      body0.position.x = -this.centre.x;
      if (this.hitK <= 0) body0.position.z = -this.centre.y;
    }
    if (this.hitK > 0) {
      this.hitK = Math.max(0, this.hitK - dt * 5.5); // ~0.18 s
      const k = this.hitK * this.hitK * (3 - 2 * this.hitK); // snaps in hard, eases back
      const p = this.hitPower;
      const body = this.obj.children[0]!;
      // knocked back a little along its own back
      if (this.fallT < 0) body.position.z = -this.centre.y - k * this.localH * 0.07 * p;
      // the torso and head whip backwards on top of whatever the walk is doing
      if (this.bones.spine) this.bones.spine.rotation.x -= k * 0.32 * p;
      if (this.head) this.head.rotation.x -= k * 0.25 * p;
      if (this.hitShell) {
        this.hitShell.mat.opacity = Math.min(1, this.hitK * 1.4) * 0.45;
        for (const m of this.hitShell.meshes) m.visible = this.hitK > 0.02;
      }
      if (this.hitK === 0 && this.fallT < 0) body.position.z = -this.centre.y;
    }
    if (this.fallT >= 0 && !this.clipDeath) {
      this.fallT += dt;
      const k = Math.min(1, this.fallT / 0.55);
      const e = k * k * (3 - 2 * k);
      const body = this.obj.children[0]!;
      body.rotation.x = -e * 1.45;
      body.rotation.z = e * 0.35 * this.fallDir;
    }
  }
}
