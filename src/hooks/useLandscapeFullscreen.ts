import { useEffect } from "react";
import { RENDER_PROFILE } from "@/rendering/performanceProfile";

/**
 * CELULAR DEITADO — like other phone games, turning the phone sideways during
 * a battle goes full screen (the browser bars disappear) on the next tap; a
 * browser only allows full screen right after a tap. Turning it back upright
 * leaves full screen. If the player leaves full screen on purpose while still
 * sideways, it isn't forced back until the phone is turned again.
 * iPhone Safari has no full screen for pages: there the game goes full screen
 * when opened from the home screen (see site.webmanifest / index.html).
 */
export function useLandscapeFullscreen(enabled = RENDER_PROFILE.lowPower): void {
  useEffect(() => {
    if (!enabled || typeof document === "undefined") return;
    const root = document.documentElement;
    if (typeof root.requestFullscreen !== "function" || typeof window.matchMedia !== "function") return;
    const landscape = window.matchMedia("(orientation: landscape)");
    let ours = false; // we put the page in full screen
    let playerLeft = false; // the player left it on purpose (until the phone turns again)

    const onTap = () => {
      if (!landscape.matches || playerLeft || document.fullscreenElement) return;
      root
        .requestFullscreen({ navigationUI: "hide" })
        .then(() => {
          ours = true;
        })
        .catch(() => {
          /* not allowed here: keep playing as is */
        });
    };
    const onTurn = () => {
      playerLeft = false;
      if (!landscape.matches && ours && document.fullscreenElement) {
        ours = false;
        document.exitFullscreen().catch(() => {});
      }
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && ours) {
        ours = false;
        if (landscape.matches) playerLeft = true;
      }
    };

    window.addEventListener("pointerup", onTap, true);
    landscape.addEventListener("change", onTurn);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      window.removeEventListener("pointerup", onTap, true);
      landscape.removeEventListener("change", onTurn);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      if (ours && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [enabled]);
}
