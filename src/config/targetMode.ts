/**
 * ALVO DAS TORRES — one choice that tells every tower on the map who to shoot.
 *
 * BOSS_FIRST is how towers always behaved (the main boss, then a mini-boss,
 * then whoever is closest to the castle) and stays the default, so a player
 * who never touches it plays exactly as before. The choice only picks the
 * primary target: splash, chains, burns and the specials still hit everything
 * around it. It is a per-device preference (like the map brightness), kept
 * between runs.
 */
export type TargetMode = "BOSS_FIRST" | "MINIBOSS_FIRST" | "PROTECT_CASTLE" | "TOUGHEST";

export const TARGET_MODES: readonly TargetMode[] = ["BOSS_FIRST", "MINIBOSS_FIRST", "PROTECT_CASTLE", "TOUGHEST"];

export const DEFAULT_TARGET_MODE: TargetMode = "BOSS_FIRST";

const STORAGE_KEY = "hordenova.targetMode.v1";

export function isTargetMode(v: unknown): v is TargetMode {
  return typeof v === "string" && (TARGET_MODES as readonly string[]).includes(v);
}

export function loadTargetMode(): TargetMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return isTargetMode(raw) ? raw : DEFAULT_TARGET_MODE;
  } catch {
    return DEFAULT_TARGET_MODE;
  }
}

export function storeTargetMode(mode: TargetMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    /* best-effort: still applies for this session */
  }
}

/** The mode after this one, in the order the button cycles through. */
export function nextTargetMode(mode: TargetMode): TargetMode {
  return TARGET_MODES[(TARGET_MODES.indexOf(mode) + 1) % TARGET_MODES.length]!;
}
