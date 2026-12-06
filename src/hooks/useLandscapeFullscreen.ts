import { useEffect } from "react";
import { RENDER_PROFILE } from "@/rendering/performanceProfile";
import { isImmersive } from "@/ui/immersiveMode";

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

    const onTap = (event: Event) => {
      if (!landscape.matches || playerLeft || document.fullscreenElement) return;
      // the full-screen button handles its own taps (it may be turning full screen off)
      if ((event.target as Element | null)?.closest?.("[data-testid=immersive-toggle]")) return;
      root
        .requestFullscreen({ navigationUI: "hide" })
        .then(() => {
          ours = true;
          if (!isImmersive()) document.exitFullscreen().catch(() => {});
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
