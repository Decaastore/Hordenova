/**
 * Where the main boss stands on screen right now (CSS px, relative to the battle canvas), written
 * by the renderer every frame — so HUD pieces drawn over the map (the boss plate at the top) can
 * step out of the way when the boss walks underneath them. `height` is how tall it stands, in px.
 */
export const bossOnScreen = { x: 0, y: 0, height: 0, visible: false };
