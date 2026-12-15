import { WORLD_SIZE } from "@/config/gameBalance";
import { castleDressingFor } from "./castleSprites";

/**
 * PEGADAS — footprints pressed into the ground. They are drawn by the 2D map
 * renderer right after the ground and BEFORE any creature, so a print always
 * lies under every creature (2D sprites and the 3D layer alike) and never
 * shows on top of the one walking over it. Anything that knows where a foot
 * came down calls `footprints.stamp(...)` in world units; this module keeps
 * the prints, ages them and draws them.
 *
 * Each map prints into its own ground: dark mud in the forest, pressed snow
 * on the ice, sand in the desert, ash with a dying ember in the volcano, a
 * faint violet glow in the Abyss.
 */

const MAX_PRINTS = 600;
/** The ground layer's resolution (pixels per world unit), so tracks stay crisp when zoomed in. */
const BAKE_RES = 2.5;
/** How the pressed-in tracks fade: a wash this strong this often — about two minutes to half strength. */
const WASH_EVERY_MS = 2000;
const WASH_ALPHA = 0.012;

/** How heavy the step is. "foot": an ordinary creature. "claw": an Elite, pressed deeper. "boss": a Mini-Boss or Boss, so heavy that a giant's step cracks the ground. */
export type PrintKind = "foot" | "claw" | "boss";

/**
 * WHAT LEFT THE PRINT (owner's call, Dec 2026: "as pegadas dos chefes têm que
 * ser compatíveis com cada um e marcar como se estivesse andando de verdade").
 * Each 3D body leaves the sole it really has — looked up from its model:
 *   paw     — Warrok: a beast's paw, broad heel pad, thick toes, hooked claws
 *   giant   — Mutant: a huge bare foot, wide, five stubby toes, no claws
 *   talon   — Brute: a lean bare foot whose five toes end in claw points
 *   bare    — Parasite, Goblin: a bare foot with long toes, big toe apart
 *   boot    — Yaku: a combat boot, lugged sole and a separate heel block
 *   wrap    — Vampire: a strapped sandal, the toes pressing through at the front
 *   sneaker — Pumpkin Hulk: a trainer's rounded sole with a wavy tread
 *   shoe    — Mremireh: a huge round-toed shoe, smooth sole, grooved heel
 *   sole    — the ordinary 2D creatures' simple sole
 */
export type PrintShape = "paw" | "giant" | "talon" | "bare" | "boot" | "wrap" | "sneaker" | "shoe" | "sole";

/** Width of each print against its length (the real feet's proportions). */
const SHAPE_ASPECT: Record<PrintShape, number> = { paw: 0.72, giant: 0.6, talon: 0.46, bare: 0.4, boot: 0.4, wrap: 0.42, sneaker: 0.42, shoe: 0.52, sole: 0.55 };
/** Giants crack the ground round a boss's step; the lighter bodies only press deep. */
const CRACKS: Partial<Record<PrintShape, boolean>> = { paw: true, giant: true, sneaker: true, shoe: true };

/**
 * How a print sits in each ground. Two passes, so the ground's own texture
 * shows through the hole instead of a flat stamp:
 *  - `floor` and `wall` MULTIPLY the ground (the floor of the hole, and the
 *    wall turned from the light, deeper in shade);
 *  - `lit` and `lip` SCREEN onto it (the wall facing the light, and the rim
 *    of mud / sand / snow pushed up round the hole).
 */
interface Style {
  floor: string;
  wall: string;
  lit: string;
  lip: string;
  /** Strength of the light pass (snow and sand show it most). */
  light: number;
  /** The ground's own colour, for the clods round a boss's step. */
  soil: string;
  /** Darker colour for a boss's cracks. */
  crack: string;
  glow?: string;
  glowMs?: number;
}
const STYLES: Record<string, Style> = {
  ancient_forest: { floor: "#6e5c4c", wall: "#2e2218", lit: "#8a7258", lip: "#7a6448", light: 0.55, soil: "#6a5034", crack: "#1e140c" },
  volcanic_wastes: { floor: "#5e4c46", wall: "#22180f", lit: "#7a6458", lip: "#6a5a50", light: 0.45, soil: "#4a3a32", crack: "#140b07", glow: "#ff6a1a", glowMs: 1400 },
  frozen_tundra: { floor: "#9ab0c8", wall: "#5a7090", lit: "#ffffff", lip: "#ffffff", light: 0.8, soil: "#eef4fa", crack: "#6a84a0" },
  cursed_desert: { floor: "#b0926e", wall: "#6a4c2c", lit: "#f0d8a4", lip: "#f4dcb0", light: 0.6, soil: "#c8a46a", crack: "#5a3c1c" },
  dark_ruins: { floor: "#6a6866", wall: "#262422", lit: "#8a8682", lip: "#7a7672", light: 0.4, soil: "#4a4642", crack: "#0e0e0e" },
  abyss: { floor: "#6a5a80", wall: "#24123a", lit: "#8a74a8", lip: "#7a6896", light: 0.45, soil: "#3a2a48", crack: "#1e0a30", glow: "#b06aff", glowMs: 2200 },
};

interface Print {
  x: number;
  y: number;
  angle: number;
  length: number;
  left: boolean;
  bornMs: number;
  kind: PrintKind;
  shape: PrintShape;
  seed: number;
  /** Already pressed into the ground layer; kept only while its glow still burns. */
  baked?: boolean;
}

/** A sole seen from above, toes towards +x, in white on transparent (alpha = shape). */
function soleShape(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.filter = "blur(1.5px)";
  g.beginPath();
  g.ellipse(30, 32, 18, 15, 0, 0, Math.PI * 2); // heel
  g.fill();
  g.beginPath();
  g.ellipse(72, 32, 20, 19, 0, 0, Math.PI * 2); // ball
  g.fill();
  g.fillRect(30, 22, 42, 20); // arch
  for (const [x, y, r] of [
    [100, 12, 7],
    [108, 26, 7.5],
    [108, 40, 7.5],
    [100, 53, 7],
  ] as const) {
    g.beginPath();
    g.ellipse(x, y, r, r * 0.75, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(x + r - 1, y - 2.5);
    g.lineTo(x + r + 7, y + (y - 32) * 0.08);
    g.lineTo(x + r - 1, y + 2.5);
    g.fill();
  }
  return c;
}

/** A canvas for a print shape (toes towards +x), white on transparent, softened like a real edge in soil. */
function shapeCanvas(w: number, h: number, blur: number, draw: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.strokeStyle = "#fff";
  g.filter = `blur(${blur}px)`;
  draw(g);
  return c;
}
function blob(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
  g.fill();
}
/**
 * The outline of a sole seen from above, toes towards +x, the inner (big-toe)
 * side at the top: a round heel, the arch pinched in on the inner side only
 * (the outer edge carries the weight, as on a real foot), and the broad ball.
 */
interface SoleSpec {
  heelX: number;
  heelR: number;
  ballX: number;
  ballR: number;
  /** 0 = flat-footed, 1 = a high arch that lifts the inner edge right off the ground. */
  pinch: number;
}
function solePath(g: CanvasRenderingContext2D, cy: number, o: SoleSpec, inset = 0) {
  const hx = o.heelX;
  const hr = o.heelR - inset;
  const bx = o.ballX;
  const br = o.ballR - inset;
  g.beginPath();
  g.moveTo(hx - hr, cy);
  g.bezierCurveTo(hx - hr, cy - hr * 0.55, hx - hr * 0.55, cy - hr, hx, cy - hr);
  g.bezierCurveTo(hx + (bx - hx) * 0.35, cy - hr * (1 - o.pinch), bx - br * 1.2, cy - br * (1 - o.pinch * 0.6), bx - br * 0.15, cy - br);
  g.bezierCurveTo(bx + br * 0.5, cy - br * 1.04, bx + br * 0.9, cy - br * 0.72, bx + br * 0.92, cy - br * 0.25);
  g.bezierCurveTo(bx + br * 0.95, cy + br * 0.15, bx + br * 0.85, cy + br * 0.62, bx + br * 0.55, cy + br * 0.86);
  g.bezierCurveTo(bx - br * 0.55, cy + br * 1.02, hx + (bx - hx) * 0.4, cy + hr * 1.06, hx, cy + hr);
  g.bezierCurveTo(hx - hr * 0.55, cy + hr, hx - hr, cy + hr * 0.55, hx - hr, cy);
  g.closePath();
}
/** One toe: an oval set round the front of the ball at angle `a` (degrees; negative = inner side), its long axis along that angle. */
interface ToeSpec {
  a: number;
  d: number;
  rx: number;
  ry: number;
  /** A claw raked ahead of the toe, this long (0 = none). */
  claw?: number;
}
function toesAt(g: CanvasRenderingContext2D, bx: number, cy: number, br: number, toes: ToeSpec[]) {
  for (const t of toes) {
    const a = (t.a * Math.PI) / 180;
    const x = bx + Math.cos(a) * br * t.d;
    const y = cy + Math.sin(a) * br * t.d * 0.95;
    g.save();
    g.translate(x, y);
    g.rotate(a * 0.7);
    blob(g, 0, 0, t.rx, t.ry);
    if (t.claw) {
      // a tapering gouge: wide where it leaves the toe, a hairline at the tip, hooked a little inward
      g.beginPath();
      g.moveTo(t.rx * 0.55, -t.ry * 0.42);
      g.quadraticCurveTo(t.rx + t.claw * 0.55, -t.ry * 0.3, t.rx + t.claw, t.ry * 0.12);
      g.quadraticCurveTo(t.rx + t.claw * 0.5, t.ry * 0.2, t.rx * 0.55, t.ry * 0.42);
      g.fill();
    }
    g.restore();
  }
}
/** Carve the tread into a shod sole — kept inside a margin so the sole's own edge stays whole. */
function tread(g: CanvasRenderingContext2D, cy: number, o: SoleSpec, margin: number, cut: (g: CanvasRenderingContext2D) => void) {
  g.save();
  solePath(g, cy, o, margin);
  g.clip();
  g.globalCompositeOperation = "destination-out";
  g.filter = "blur(0.6px)";
  g.lineCap = "round";
  g.lineJoin = "round";
  cut(g);
  g.restore();
}

const BARE: SoleSpec = { heelX: 26, heelR: 14, ballX: 90, ballR: 19, pinch: 0.6 };
const GIANT: SoleSpec = { heelX: 34, heelR: 25, ballX: 100, ballR: 33, pinch: 0.15 };
const TALON: SoleSpec = { heelX: 26, heelR: 13, ballX: 84, ballR: 18, pinch: 0.45 };
const BOOT: SoleSpec = { heelX: 28, heelR: 17, ballX: 108, ballR: 24, pinch: 0.22 };
const SANDAL: SoleSpec = { heelX: 26, heelR: 15, ballX: 96, ballR: 20, pinch: 0.3 };
const SNEAKER: SoleSpec = { heelX: 28, heelR: 18, ballX: 110, ballR: 26, pinch: 0.18 };
const SHOE: SoleSpec = { heelX: 32, heelR: 24, ballX: 118, ballR: 36, pinch: 0.08 };

const SHAPE_BUILDERS: Record<PrintShape, () => HTMLCanvasElement> = {
  sole: () => soleShape(),
  // a beast's paw: a broad, three-lobed heel pad; four thick toe pads close in front, the inner one smaller and set back; long hooked claws
  paw: () =>
    shapeCanvas(170, 112, 1.1, (g) => {
      const cy = 56;
      g.beginPath();
      g.moveTo(20, cy);
      g.bezierCurveTo(18, cy - 30, 48, cy - 34, 66, cy - 22);
      g.bezierCurveTo(74, cy - 12, 76, cy + 12, 68, cy + 24);
      g.bezierCurveTo(52, cy + 36, 22, cy + 32, 20, cy);
      g.fill();
      toesAt(g, 56, cy, 30, [
        { a: -58, d: 1.32, rx: 9.5, ry: 8, claw: 13 },
        { a: -22, d: 1.5, rx: 12, ry: 10, claw: 16 },
        { a: 12, d: 1.5, rx: 12, ry: 10, claw: 16 },
        { a: 46, d: 1.36, rx: 10.5, ry: 9, claw: 14 },
      ]);
    }),
  // a huge bare foot: flat, wide, five fat toes crowded against the ball
  giant: () =>
    shapeCanvas(176, 96, 1.2, (g) => {
      solePath(g, 48, GIANT);
      g.fill();
      toesAt(g, GIANT.ballX, 48, GIANT.ballR, [
        { a: -42, d: 1.34, rx: 13, ry: 11 },
        { a: -15, d: 1.42, rx: 10, ry: 9 },
        { a: 9, d: 1.4, rx: 9.5, ry: 8.5 },
        { a: 31, d: 1.32, rx: 8.8, ry: 7.8 },
        { a: 52, d: 1.18, rx: 8, ry: 7 },
      ]);
    }),
  // a lean bare foot whose five toes end in claw points
  talon: () =>
    shapeCanvas(160, 72, 1, (g) => {
      solePath(g, 36, TALON);
      g.fill();
      toesAt(g, TALON.ballX, 36, TALON.ballR, [
        { a: -40, d: 1.42, rx: 8, ry: 5.6, claw: 11 },
        { a: -14, d: 1.5, rx: 7, ry: 4.8, claw: 11 },
        { a: 8, d: 1.48, rx: 6.6, ry: 4.6, claw: 10 },
        { a: 28, d: 1.38, rx: 6, ry: 4.3, claw: 9 },
        { a: 47, d: 1.22, rx: 5.4, ry: 4, claw: 8 },
      ]);
    }),
  // a bare foot: high arch, long toes, the big toe set apart from the rest
  bare: () =>
    shapeCanvas(150, 64, 1.1, (g) => {
      solePath(g, 32, BARE);
      g.fill();
      toesAt(g, BARE.ballX, 32, BARE.ballR, [
        { a: -40, d: 1.52, rx: 9, ry: 7 },
        { a: -12, d: 1.52, rx: 5.6, ry: 4.6 },
        { a: 8, d: 1.46, rx: 5, ry: 4.2 },
        { a: 26, d: 1.34, rx: 4.6, ry: 3.9 },
        { a: 44, d: 1.18, rx: 4.2, ry: 3.6 },
      ]);
    }),
  // combat boot: the sole's whole outline, a separate heel block and a few bold chevron lugs
  boot: () =>
    shapeCanvas(150, 64, 0.8, (g) => {
      solePath(g, 32, BOOT);
      g.fill();
      tread(g, 32, BOOT, 4, (c) => {
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(52, 0);
        c.lineTo(50, 64);
        c.stroke();
        c.lineWidth = 3;
        for (const x of [66, 80, 94, 108, 122]) {
          c.beginPath();
          c.moveTo(x, 6);
          c.lineTo(x + 7, 32);
          c.lineTo(x, 58);
          c.stroke();
        }
        for (const x of [22, 36]) {
          c.beginPath();
          c.moveTo(x, 12);
          c.lineTo(x, 52);
          c.stroke();
        }
      });
    }),
  // strapped sandal: the flat sole, thin lines where the straps' edges press in, the toe tips just past its front
  wrap: () =>
    shapeCanvas(150, 64, 1, (g) => {
      solePath(g, 32, SANDAL);
      g.fill();
      toesAt(g, SANDAL.ballX, 32, SANDAL.ballR, [
        { a: -34, d: 1.18, rx: 7, ry: 5.6 },
        { a: -8, d: 1.22, rx: 5, ry: 4.2 },
        { a: 14, d: 1.16, rx: 4.6, ry: 3.9 },
        { a: 34, d: 1.04, rx: 4.2, ry: 3.6 },
      ]);
      tread(g, 32, SANDAL, 3, (c) => {
        c.lineWidth = 1.6;
        for (const x of [44, 78]) {
          c.beginPath();
          c.moveTo(x - 4, 4);
          c.quadraticCurveTo(x + 4, 32, x - 4, 60);
          c.stroke();
        }
      });
    }),
  // a trainer: a full rounded sole, fine wavy tread inside a smooth rim
  sneaker: () =>
    shapeCanvas(156, 68, 0.8, (g) => {
      solePath(g, 34, SNEAKER);
      g.fill();
      tread(g, 34, SNEAKER, 5, (c) => {
        c.lineWidth = 1.8;
        for (let x = 14; x < 146; x += 8) {
          c.beginPath();
          c.moveTo(x, 4);
          for (let y = 4; y <= 64; y += 5) c.lineTo(x + ((y / 5) % 2 ? 2.4 : -2.4), y);
          c.stroke();
        }
      });
    }),
  // a huge round-toed shoe: a smooth broad sole, a separate grooved heel
  shoe: () =>
    shapeCanvas(170, 96, 1.1, (g) => {
      solePath(g, 48, SHOE);
      g.fill();
      tread(g, 48, SHOE, 4, (c) => {
        c.lineWidth = 3.6;
        c.beginPath();
        c.moveTo(60, 10);
        c.quadraticCurveTo(66, 48, 60, 86);
        c.stroke();
        c.lineWidth = 2.2;
        for (const x of [22, 34, 46]) {
          c.beginPath();
          c.moveTo(x, 30);
          c.lineTo(x, 66);
          c.stroke();
        }
      });
    }),
};

/** The part of `shape` NOT covered by itself shifted by (dx, dy): the inner wall of a hole on that side. */
function wallOf(shape: HTMLCanvasElement, dx: number, dy: number, color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = shape.width;
  c.height = shape.height;
  const g = c.getContext("2d")!;
  g.drawImage(shape, 0, 0);
  g.globalCompositeOperation = "destination-out";
  g.drawImage(shape, dx, dy);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

function tinted(shape: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = shape.width;
  c.height = shape.height;
  const g = c.getContext("2d")!;
  g.drawImage(shape, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/** One print shape, pre-tinted for both passes. */
interface PrintSet {
  floor: HTMLCanvasElement;
  wall: HTMLCanvasElement;
  lit: HTMLCanvasElement;
  lip: HTMLCanvasElement;
  glow: HTMLCanvasElement | null;
}

/** The floor of the print, deeper at the heel where the weight lands first and fading towards the toes' push-off. */
function floorOf(shape: HTMLCanvasElement, st: Style): HTMLCanvasElement {
  const c = tinted(shape, st.floor);
  const g = c.getContext("2d")!;
  g.globalCompositeOperation = "source-atop";
  const grad = g.createLinearGradient(0, 0, c.width, 0);
  grad.addColorStop(0, st.wall);
  grad.addColorStop(0.45, "rgba(0,0,0,0)");
  grad.addColorStop(0.8, "rgba(0,0,0,0)");
  grad.addColorStop(1, st.wall);
  g.globalAlpha = 0.38;
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/** The soil pushed up round the print, thickest ahead of the toes where the foot pushed off. */
function pushedRimOf(shape: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = shape.width;
  c.height = shape.height;
  const g = c.getContext("2d")!;
  for (const [dx, dy] of [
    [-2, 0],
    [5, 0],
    [3, -2],
    [3, 2],
    [0, -3],
    [0, 3],
  ] as const)
    g.drawImage(shape, dx, dy);
  g.globalCompositeOperation = "destination-out";
  g.drawImage(shape, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

function printSet(shape: HTMLCanvasElement, st: Style, wallShift: number): PrintSet {
  return {
    floor: floorOf(shape, st),
    // the wall nearest the light is in shade, the far wall catches it
    wall: wallOf(shape, wallShift, wallShift * 0.8, st.wall),
    lit: wallOf(shape, -wallShift * 0.8, -wallShift * 0.7, st.lit),
    lip: pushedRimOf(shape, st.lip),
    glow: st.glow ? tinted(shape, st.glow) : null,
  };
}

type Pass = "dark" | "light";

class FootprintStore {
  prints: Print[] = [];
  private look = "";
  private style: Style = STYLES.ancient_forest!;
  private sets: Partial<Record<PrintShape, PrintSet>> = {};
  private ready = false;
  /**
   * The ground itself: every print, once its foot has lifted, is pressed into
   * these world-sized layers (one that darkens the ground, one that lightens
   * it) and stays exactly where it was made, fading only very slowly over the
   * stage — like real tracks in mud, sand or snow.
   */
  private layers: Record<Pass, { c: HTMLCanvasElement; g: CanvasRenderingContext2D } | null> = { dark: null, light: null };
  private lastWash = 0;

  private ensure(biomeId: string) {
    if (typeof document === "undefined") return false;
    const look = castleDressingFor(biomeId);
    if (look === this.look && this.ready) return true;
    this.look = look;
    this.style = STYLES[look] ?? STYLES.ancient_forest!;
    this.sets = {};
    this.ready = true;
    // a new map: its ground starts clean
    this.wipe();
    return true;
  }

  /**
   * A foot came down at world (x, y), the creature heading along `angle`
   * (radians, world axes: 0 = +x, π/2 = +y). `length` in world units.
   */
  stamp(x: number, y: number, angle: number, length: number, left: boolean, kind: PrintKind = "foot", shape: PrintShape = kind === "foot" ? "sole" : "paw") {
    this.prints.push({ x, y, angle, length, left, bornMs: performance.now(), kind, shape, seed: (Math.random() * 1e9) | 0 });
    if (this.prints.length > MAX_PRINTS) this.prints.splice(0, this.prints.length - MAX_PRINTS);
  }

  clear() {
    this.prints = [];
    this.wipe();
  }

  private wipe() {
    for (const l of Object.values(this.layers)) l?.g.clearRect(0, 0, l.c.width, l.c.height);
  }

  private layer(pass: Pass) {
    let l = this.layers[pass];
    if (!l) {
      const c = document.createElement("canvas");
      c.width = WORLD_SIZE.width * BAKE_RES;
      c.height = WORLD_SIZE.height * BAKE_RES;
      const g = c.getContext("2d");
      if (!g) return null;
      g.setTransform(BAKE_RES, 0, 0, BAKE_RES, 0, 0);
      l = this.layers[pass] = { c, g };
    }
    return l;
  }

  /** Each body's print, built the first time it walks on this map. */
  private setFor(shape: PrintShape): PrintSet {
    let s = this.sets[shape];
    if (!s) s = this.sets[shape] = printSet(SHAPE_BUILDERS[shape](), this.style, shape === "sole" || shape === "bare" || shape === "talon" ? 4 : 6);
    return s;
  }

  /** Press a print into the ground for good (full strength, no glow). */
  private bake(p: Print) {
    for (const pass of ["dark", "light"] as const) {
      const l = this.layer(pass);
      if (l) this.drawPrint(l.g, p, 1, 0, pass);
    }
  }

  /** Tracks fade very slowly: a light wash over the ground layers every couple of seconds. */
  private wash(now: number) {
    if (now - this.lastWash < WASH_EVERY_MS) return;
    this.lastWash = now;
    for (const l of Object.values(this.layers)) {
      if (!l) continue;
      l.g.save();
      l.g.setTransform(1, 0, 0, 1, 0, 0);
      l.g.globalCompositeOperation = "destination-out";
      l.g.globalAlpha = WASH_ALPHA;
      l.g.fillRect(0, 0, l.c.width, l.c.height);
      l.g.restore();
    }
  }

  /** Draws the tracks in world space (the caller's transform is the map's): the ground layers, then the prints still settling. */
  draw(ctx: CanvasRenderingContext2D, biomeId: string) {
    if (!this.ensure(biomeId)) return;
    const now = performance.now();
    this.wash(now);
    ctx.save();
    for (const pass of ["dark", "light"] as const) {
      const l = this.layers[pass];
      if (!l) continue;
      ctx.globalCompositeOperation = pass === "dark" ? "multiply" : "screen";
      ctx.globalAlpha = pass === "dark" ? 1 : this.style.light;
      ctx.drawImage(l.c, 0, 0, WORLD_SIZE.width, WORLD_SIZE.height);
    }
    ctx.restore();
    if (!this.prints.length) return;
    const st = this.style;
    const keep: Print[] = [];
    for (const p of this.prints) {
      const age = now - p.bornMs;
      const settle = p.kind === "foot" ? 450 : 120;
      if (!p.baked && age >= settle) {
        this.bake(p);
        p.baked = true;
      }
      const glowMs = st.glowMs ?? 0;
      const glowA = glowMs && age < glowMs * 1.4 ? Math.pow(1 - age / (glowMs * 1.4), 1.5) * 0.85 : 0;
      if (!p.baked) {
        // still settling: fades in where the foot lifts
        const f = p.kind === "foot" ? (age < 250 ? 0 : (age - 250) / 200) : age / 120;
        for (const pass of ["dark", "light"] as const) {
          ctx.save();
          ctx.globalCompositeOperation = pass === "dark" ? "multiply" : "screen";
          this.drawPrint(ctx, p, f * (pass === "light" ? st.light : 1), 0, pass);
          ctx.restore();
        }
      }
      if (glowA > 0) this.drawPrint(ctx, p, 0, glowA, "light");
      if (!p.baked || glowA > 0) keep.push(p);
    }
    this.prints = keep;
  }

  /** One print, for one pass, at strength `f`; plus its glow at `glowA` (light pass only). */
  private drawPrint(ctx: CanvasRenderingContext2D, p: Print, f: number, glowA: number, pass: Pass) {
    const set = this.setFor(p.shape);
    const L = p.length;
    const W = L * SHAPE_ASPECT[p.shape];
    const boss = p.kind === "boss" && !!CRACKS[p.shape];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    if (p.left) ctx.scale(1, -1);
    const prevOp = ctx.globalCompositeOperation;
    if (f > 0) {
      if (pass === "dark") {
        ctx.globalAlpha = f;
        ctx.drawImage(set.floor, -L / 2, -W / 2, L, W);
        ctx.globalAlpha = f * (p.kind === "foot" ? 0.75 : p.kind === "boss" ? 1 : 0.9);
        ctx.drawImage(set.wall, -L / 2, -W / 2, L, W);
      } else {
        ctx.globalAlpha = f;
        ctx.drawImage(set.lit, -L / 2, -W / 2, L, W);
        ctx.globalAlpha = f * 0.85;
        ctx.drawImage(set.lip, -L / 2, -W / 2, L, W);
      }
      if (boss) this.bossMarks(ctx, p, L, W, f, pass);
    }
    if (set.glow && glowA > 0) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = glowA;
      ctx.drawImage(set.glow, -L / 2, -W / 2, L, W);
      ctx.globalCompositeOperation = prevOp;
    }
    ctx.restore();
  }

  /** A boss's weight cracks the ground round its step (dark pass) and throws up clods (light pass). */
  private bossMarks(ctx: CanvasRenderingContext2D, p: Print, L: number, W: number, f: number, pass: Pass) {
    const st = this.style;
    let s = p.seed;
    const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    if (pass === "dark") {
      // a few hairline cracks running out from the deep heel and ball, never a drawn star
      ctx.globalAlpha = 0.45 * f;
      ctx.strokeStyle = st.crack;
      ctx.lineWidth = Math.max(0.3, L * 0.01);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 0; i < 3; i++) {
        const a = Math.PI * (0.55 + r() * 0.9) * (r() < 0.5 ? 1 : -1);
        let x = -L * 0.2 + Math.cos(a) * L * 0.2,
          y = Math.sin(a) * W * 0.3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        const steps = 2 + Math.floor(r() * 2);
        for (let k = 0; k < steps; k++) {
          const aa = a + (r() - 0.5) * 1.1;
          x += Math.cos(aa) * L * (0.05 + r() * 0.05);
          y += Math.sin(aa) * L * (0.04 + r() * 0.04);
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else {
      // small clods thrown out, mostly ahead of the toes and to the sides where the foot pushed off
      for (let i = 0; i < 5; i++) {
        const a = (r() - 0.5) * Math.PI * 1.4;
        const d = 0.62 + r() * 0.25;
        const rad = L * (0.008 + r() * 0.012);
        ctx.globalAlpha = 0.7 * f;
        ctx.fillStyle = st.soil;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * L * d * 0.6, Math.sin(a) * W * d * 0.75, rad, rad * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export const footprints = new FootprintStore();
