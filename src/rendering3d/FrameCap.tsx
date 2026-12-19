import { useEffect } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { frameDue, frameSlot, renderFrameMs } from "@/rendering/performanceProfile";

/**
 * DESEMPENHO — for a <Canvas frameloop="demand">: asks for a new frame on the
 * screen's own refresh, but no more often than the current quality allows
 * (30 fps on phones, 60 on computers — a 120–144 Hz screen no longer draws the
 * 3D twice as often). useFrame still gets the real elapsed time.
 */
export function FrameCap({ warm = false, onWarm }: { warm?: boolean; onWarm?: () => void }) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let raf = 0;
    let last: number | null = null;
    // ABRIR O MAPA SEM TRAVAR — with `warm`, the first frame waits until the scene's shaders have
    // been compiled in parallel (KHR_parallel_shader_compile) and its textures sent to the GPU a few
    // per frame; drawing it all at once froze the page for a second or more on Play.
    let ready = !warm;
    let off = false;
    if (warm) {
      const settle = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
      void (async () => {
        // let the castle, towers and props mount first
        for (let i = 0; i < 3; i++) await settle();
        try {
          await Promise.race([gl.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 4000))]);
        } catch {
          /* compile at draw time instead */
        }
        const textures = new Set<THREE.Texture>();
        scene.traverse((o) => {
          const mats = (o as THREE.Mesh).material;
          for (const m of Array.isArray(mats) ? mats : mats ? [mats] : []) {
            for (const v of Object.values(m as unknown as Record<string, unknown>)) if (v instanceof THREE.Texture) textures.add(v);
          }
        });
        const list = [...textures];
        for (let i = 0; i < list.length && !off; i++) {
          gl.initTexture(list[i]!);
          if (i % 3 === 2) await settle();
        }
        ready = true;
        onWarm?.();
      })();
    }
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || !ready) return;
      if (!frameSlot(now) || !frameDue(now, last, renderFrameMs(now))) return;
      last = now;
      invalidate();
    };
    raf = requestAnimationFrame(tick);
    return () => {
      off = true;
      cancelAnimationFrame(raf);
    };
  }, [invalidate, warm, gl, scene, camera]);
  return null;
}
