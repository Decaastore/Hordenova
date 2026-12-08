import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { frameDue, renderFrameMs } from "@/rendering/performanceProfile";

/**
 * DESEMPENHO — for a <Canvas frameloop="demand">: asks for a new frame on the
 * screen's own refresh, but no more often than the current quality allows
 * (30 fps on phones, 60 on computers — a 120–144 Hz screen no longer draws the
 * 3D twice as often). useFrame still gets the real elapsed time.
 */
export function FrameCap() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let raf = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) return;
      if (!frameDue(now, last, renderFrameMs(now))) return;
      last = now;
      invalidate();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [invalidate]);
  return null;
}
