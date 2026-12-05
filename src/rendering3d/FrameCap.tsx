import { useEffect } from "react";
import { useThree } from "@react-three/fiber";

/**
 * DESEMPENHO NO CELULAR — for a <Canvas frameloop="demand">: asks for a new
 * frame `fps` times a second, so a 3D layer draws at that rate instead of on
 * every screen refresh (60–120 Hz). useFrame still gets the real elapsed time.
 */
export function FrameCap({ fps }: { fps: number }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (fps <= 0) return;
    const id = window.setInterval(() => invalidate(), 1000 / fps);
    return () => window.clearInterval(id);
  }, [fps, invalidate]);
  return null;
}
