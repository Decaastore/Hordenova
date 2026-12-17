import type { DamageElement } from "./vfx";

/**
 * What last hit each enemy and when (real tower hits only, never a burn
 * tick). The 2D renderer writes it from the combat events; the element
 * deaths read it to pick how a creature dies, and the 3D creatures read it
 * to flinch and flash the moment a blow lands.
 */
export const lastElementHit = new Map<string, DamageElement>();
export const lastHitAt = new Map<string, { at: number; element: DamageElement | undefined; crit: boolean }>();
