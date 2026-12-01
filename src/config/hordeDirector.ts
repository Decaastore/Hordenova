import type { EnemyType } from "./enemyStats";

/**
 * DIRETOR DA HORDA — the horde reads how a run is going and pushes back.
 *
 * After every normal wave it looks at two things the player can see for
 * themselves: did anything get through, and how far along the road the
 * horde died on average. A defense that keeps crushing the horde early
 * raises the INVESTIDA (pressure) one level; a breach lowers it. Each
 * level of pressure makes the next waves bigger and pays more gold for
 * holding them clean, and at the top level an Elite joins the wave.
 *
 * Fairness (the game is competitive): it's one fixed, public rule for every
 * player. It never makes the game easier for anyone and never looks at who
 * the player is, what they bought or how much they spent — only at the
 * waves they just played. Fully deterministic: same play, same pressure.
 *
 * Bosses take part too (engine side): a boss's siege blow goes for the
 * tower that has hurt it the most, not just the nearest one.
 */

/** First wave the Director reads (the opening stays plain while a new player learns). */
export const DIRECTOR_START_WAVE = 15;
/** Average point of the road where the horde died, as a fraction of the road: below this, the wave was crushed. */
export const DIRECTOR_DOMINANT_PROGRESS = 0.45;
/** Crushed waves in a row (no breach) needed to raise the pressure one level. */
export const DIRECTOR_DOMINANT_STREAK = 2;
/** Highest pressure level. */
export const DIRECTOR_MAX_PRESSURE = 3;
/** Extra enemies per pressure level, as a fraction of the wave. */
export const DIRECTOR_EXTRA_PER_LEVEL = 0.15;
/** Extra gold, per pressure level, on the gold a pressured wave paid — only when it's held without a breach. */
export const DIRECTOR_GOLD_BONUS_PER_LEVEL = 0.15;
/** Pressure level from which an Elite joins every pressured wave. */
export const DIRECTOR_ELITE_LEVEL = 3;

export interface HordeDirector {
  /** 0 = plain waves, up to DIRECTOR_MAX_PRESSURE. */
  pressure: number;
  /** Crushed waves in a row since the pressure last moved. */
  streak: number;
}

export function createHordeDirector(): HordeDirector {
  return { pressure: 0, streak: 0 };
}

/** What the Director saw in one finished wave. */
export interface WaveReading {
  wave: number;
  /** Anything reached the castle. */
  breached: boolean;
  /** Ordinary (non-boss) enemies killed, and the sum of road fraction (0..1) where they died. */
  kills: number;
  progressSum: number;
}

export type DirectorChange = "UP" | "DOWN" | null;

/** Folds one finished wave into the Director. Pure and deterministic. */
export function directorAfterWave(prev: HordeDirector, r: WaveReading): { director: HordeDirector; change: DirectorChange } {
  if (r.wave < DIRECTOR_START_WAVE) return { director: prev, change: null };
  if (r.breached) {
    const pressure = Math.max(0, prev.pressure - 1);
    return { director: { pressure, streak: 0 }, change: pressure < prev.pressure ? "DOWN" : null };
  }
  if (r.kills <= 0) return { director: prev, change: null };
  const crushed = r.progressSum / r.kills < DIRECTOR_DOMINANT_PROGRESS;
  if (!crushed) return { director: { pressure: prev.pressure, streak: 0 }, change: null };
  const streak = prev.streak + 1;
  if (streak >= DIRECTOR_DOMINANT_STREAK && prev.pressure < DIRECTOR_MAX_PRESSURE) {
    return { director: { pressure: prev.pressure + 1, streak: 0 }, change: "UP" };
  }
  return { director: { pressure: prev.pressure, streak: Math.min(streak, DIRECTOR_DOMINANT_STREAK) }, change: null };
}

/** How many enemies the Investida adds to a wave of `size`. */
export function directorExtraCount(size: number, pressure: number): number {
  return Math.round(size * DIRECTOR_EXTRA_PER_LEVEL * Math.max(0, Math.min(DIRECTOR_MAX_PRESSURE, pressure)));
}

/** The wave's spawn queue with the Investida's extra enemies woven in (same mix as the wave, spread through it). */
export function withDirectorExtra(queue: readonly EnemyType[], pressure: number): EnemyType[] {
  const extra = directorExtraCount(queue.length, pressure);
  if (extra <= 0 || queue.length === 0) return [...queue];
  const out = [...queue];
  for (let i = 0; i < extra; i++) {
    const src = queue[Math.floor((i * queue.length) / extra)]!;
    out.splice(Math.min(out.length, 3 + i * 2), 0, src);
  }
  return out;
}

/** Bonus gold for holding a pressured wave without a breach. */
export function directorGoldBonus(waveKillGold: number, pressure: number): number {
  return Math.round(Math.max(0, waveKillGold) * DIRECTOR_GOLD_BONUS_PER_LEVEL * Math.max(0, Math.min(DIRECTOR_MAX_PRESSURE, pressure)));
}

/** Restores a saved Director, tolerating missing/garbage fields from older saves. */
export function sanitizeHordeDirector(raw: unknown): HordeDirector {
  const r = (raw ?? {}) as Partial<Record<keyof HordeDirector, unknown>>;
  const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
  return { pressure: int(r.pressure, DIRECTOR_MAX_PRESSURE), streak: int(r.streak, DIRECTOR_DOMINANT_STREAK) };
}
