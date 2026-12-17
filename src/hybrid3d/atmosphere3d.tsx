import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { WORLD_SIZE } from "@/config/gameBalance";
import { worldToLocalGround } from "@/rendering3d/enemyProjection";
import { timeOfDay } from "@/rendering/ambientLight";
import { RENDER_PROFILE } from "@/rendering/performanceProfile";

/**
 * ATMOSFERA 3D (Dec 2026, "melhorar os gráficos") — the 3D layer used one
 * neutral light for every map at every hour, so towers, castle, city and
 * bosses looked pasted on top of the painted ground. Here:
 *
 *  - BiomeLights: the same sun / fill / rim rig, tinted per biome (a hot
 *    orange rim over the volcano, cold blue over the tundra, violet in the
 *    abyss…) and dimmed toward moonlight at night, following the same day
 *    cycle as the 2D lighting (ambientLight.timeOfDay).
 *  - AirParticles: each biome's floating particles (rising embers, falling
 *    snow, drifting spores, blowing sand…) drawn ABOVE the 3D bodies, so the
 *    air reads in front of everything. One GPU draw call: every particle's
 *    path is computed in the vertex shader from its seed and the time.
 */

export interface BiomeMood {
  sky: string;
  ground: string;
  sun: string;
  rim: string;
  rimIntensity: number;
}

const DEFAULT_MOOD: BiomeMood = { sky: "#c4d0e0", ground: "#4a3e2c", sun: "#ffe0b8", rim: "#ffd0a0", rimIntensity: 1.1 };

const MOODS: Record<string, BiomeMood> = {
  ANCIENT_FOREST: { sky: "#c6d8c0", ground: "#3a4226", sun: "#fff0c8", rim: "#d8ffa8", rimIntensity: 1.0 },
  MOON_GARDENS: { sky: "#c0cce8", ground: "#2e3a40", sun: "#e8ecff", rim: "#b8d0ff", rimIntensity: 1.1 },
  VOLCANIC_WASTES: { sky: "#dcb8a4", ground: "#5a2414", sun: "#ffd2a4", rim: "#ff6a28", rimIntensity: 2.0 },
  ASHEN_VALLEY: { sky: "#cfbcb0", ground: "#4a2a1e", sun: "#ffd8b8", rim: "#ff8a48", rimIntensity: 1.6 },
  FROZEN_TUNDRA: { sky: "#cfe2ff", ground: "#46566c", sun: "#f2f8ff", rim: "#88ccff", rimIntensity: 1.5 },
  CURSED_DESERT: { sky: "#eedab8", ground: "#6a4e2c", sun: "#ffe4ac", rim: "#ffb85a", rimIntensity: 1.3 },
  LOST_SUN_TEMPLE: { sky: "#f0dcb4", ground: "#6a4a26", sun: "#ffe8b0", rim: "#ffcc5a", rimIntensity: 1.5 },
  DARK_RUINS: { sky: "#b8bcd0", ground: "#2c2a34", sun: "#e4e0f0", rim: "#a8b4ff", rimIntensity: 1.2 },
  DEFILED_CATHEDRAL: { sky: "#c4b0c8", ground: "#301c2c", sun: "#f0dce8", rim: "#ff5a7a", rimIntensity: 1.5 },
  ABYSS: { sky: "#b4a8d8", ground: "#24183a", sun: "#e0d0ff", rim: "#a868ff", rimIntensity: 1.8 },
  ABYSSAL_FORTRESS: { sky: "#b0a4cc", ground: "#221630", sun: "#dccaff", rim: "#c060ff", rimIntensity: 1.8 },
  DWARVEN_UNDERCITY: { sky: "#d6bea0", ground: "#3a2818", sun: "#ffcc8a", rim: "#ff9a3a", rimIntensity: 1.6 },
  COLOSSUS_GRAVEYARD: { sky: "#c8c6bc", ground: "#3a3830", sun: "#f0e8d0", rim: "#dccc90", rimIntensity: 1.1 },
  FLOATING_ISLES: { sky: "#d0e2ff", ground: "#4a5a6c", sun: "#fff4dc", rim: "#ffe6a0", rimIntensity: 1.2 },
  CRYSTAL_SEA: { sky: "#b8e0e8", ground: "#24464a", sun: "#e8fbff", rim: "#5ae0ff", rimIntensity: 1.6 },
  LEVIATHAN_COAST: { sky: "#b8d4dc", ground: "#263c44", sun: "#e8f6ff", rim: "#6ac8e0", rimIntensity: 1.3 },
};

export function moodFor(biomeId: string): BiomeMood {
  return MOODS[biomeId] ?? DEFAULT_MOOD;
}

const NIGHT_SKY = new THREE.Color("#5a6a98");
const NIGHT_SUN = new THREE.Color("#9ab0e0");

/** The 3D light rig, in the colours of the map and the hour. */
export function BiomeLights({ biomeId }: { biomeId: string }) {
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const mood = moodFor(biomeId);
  const base = useMemo(
    () => ({ sky: new THREE.Color(mood.sky), ground: new THREE.Color(mood.ground), sun: new THREE.Color(mood.sun), rim: new THREE.Color(mood.rim) }),
    [mood],
  );
  const lastNight = useRef(-1);
  useEffect(() => {
    const s = sun.current!;
    s.target.position.set(0, 0, 0);
    s.target.updateMatrixWorld();
    lastNight.current = -1;
  }, [biomeId]);
  useFrame(() => {
    const night = Math.round(timeOfDay(Date.now()).night * 50) / 50; // changes slowly: only touch the lights when it moves
    if (night === lastNight.current) return;
    lastNight.current = night;
    if (hemi.current) {
      hemi.current.color.copy(base.sky).lerp(NIGHT_SKY, night * 0.35);
      hemi.current.groundColor.copy(base.ground);
      hemi.current.intensity = 1.25 * (1 - 0.25 * night);
    }
    if (sun.current) {
      sun.current.color.copy(base.sun).lerp(NIGHT_SUN, night * 0.4);
      sun.current.intensity = 1.9 * (1 - 0.3 * night);
    }
    if (rim.current) {
      rim.current.color.copy(base.rim);
      // the rim is the map's own glow (lava, crystals, the void…): it holds up at night and reads even more
      rim.current.intensity = mood.rimIntensity * (1 + 0.25 * night);
    }
    if (fill.current) fill.current.intensity = 1.5 * (1 - 0.35 * night);
  });
  return (
    <>
      <hemisphereLight ref={hemi} args={[mood.sky, mood.ground, 1.25]} />
      <directionalLight
        ref={sun}
        color={mood.sun}
        intensity={1.9}
        position={[420, 520, 40]}
        castShadow
        shadow-mapSize-width={RENDER_PROFILE.shadowMapSize}
        shadow-mapSize-height={RENDER_PROFILE.shadowMapSize}
        shadow-camera-left={-620}
        shadow-camera-right={620}
        shadow-camera-top={520}
        shadow-camera-bottom={-520}
        shadow-camera-near={50}
        shadow-camera-far={2000}
        shadow-bias={-0.0006}
        shadow-normalBias={0.8}
      />
      <directionalLight color="#8fb0d8" intensity={0.6} position={[400, 200, 500]} />
      {/* soft fill from the viewer's side, so faces turned to the camera are never black */}
      <directionalLight ref={fill} color="#ffe8cc" intensity={1.5} position={[-120, 300, -600]} />
      {/* the rim from behind in the map's own colour, so silhouettes stand out of the ground with real volume */}
      <directionalLight ref={rim} color={mood.rim} intensity={mood.rimIntensity} position={[60, 240, 700]} />
      {/* an invisible floor that only shows the shadows the 3D things cast onto the 2D map */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.05} receiveShadow>
        <planeGeometry args={[1400, 1200]} />
        <shadowMaterial transparent opacity={0.2} />
      </mesh>
    </>
  );
}

// ----------------------------------------------------------------- particles in the air

type Motion = 0 | 1 | 2 | 3; // 0 rise, 1 fall, 2 drift with the wind, 3 wander (fireflies, spores, motes)

interface AirKind {
  motion: Motion;
  count: number;
  color: string;
  color2: string;
  /** Size in screen pixels (before the device pixel ratio). */
  size: number;
  /** Units per second along the motion. */
  speed: number;
  /** Additive glow (embers, motes) or plain (snow, sand, ash). */
  glow: boolean;
  alpha: number;
  /** How high above the ground they live, in world units. */
  height: number;
}

const EMBERS: AirKind = { motion: 0, count: 220, color: "#fff0b0", color2: "#ff5a10", size: 6, speed: 26, glow: true, alpha: 1, height: 170 };
const ASH: AirKind = { motion: 2, count: 160, color: "#a89a90", color2: "#5a504a", size: 4, speed: 18, glow: false, alpha: 0.6, height: 140 };
const SNOW: AirKind = { motion: 1, count: 260, color: "#ffffff", color2: "#cfe6ff", size: 5, speed: 34, glow: false, alpha: 0.9, height: 220 };
const SPORES: AirKind = { motion: 3, count: 90, color: "#e8ff9a", color2: "#7ad84a", size: 6, speed: 10, glow: true, alpha: 0.9, height: 70 };
const SAND: AirKind = { motion: 2, count: 220, color: "#e8cc98", color2: "#a8804a", size: 3.4, speed: 70, glow: false, alpha: 0.55, height: 60 };
const VOID: AirKind = { motion: 0, count: 120, color: "#e0b0ff", color2: "#7a2aff", size: 6, speed: 14, glow: true, alpha: 0.95, height: 130 };
const MOTES: AirKind = { motion: 3, count: 90, color: "#fff2c0", color2: "#ffc860", size: 5.5, speed: 8, glow: true, alpha: 0.85, height: 110 };
const WISPS: AirKind = { motion: 3, count: 70, color: "#cfe0ff", color2: "#7a90ff", size: 6, speed: 9, glow: true, alpha: 0.7, height: 80 };
const GLINTS: AirKind = { motion: 3, count: 110, color: "#e0ffff", color2: "#40d8ff", size: 5, speed: 10, glow: true, alpha: 0.9, height: 90 };
const BLOOD_EMBERS: AirKind = { ...EMBERS, color: "#ffb0a0", color2: "#c01030", count: 110, speed: 18 };

const AIR: Record<string, AirKind> = {
  ANCIENT_FOREST: SPORES,
  MOON_GARDENS: WISPS,
  VOLCANIC_WASTES: EMBERS,
  ASHEN_VALLEY: ASH,
  FROZEN_TUNDRA: SNOW,
  CURSED_DESERT: SAND,
  LOST_SUN_TEMPLE: MOTES,
  DARK_RUINS: WISPS,
  DEFILED_CATHEDRAL: BLOOD_EMBERS,
  ABYSS: VOID,
  ABYSSAL_FORTRESS: VOID,
  DWARVEN_UNDERCITY: EMBERS,
  COLOSSUS_GRAVEYARD: ASH,
  FLOATING_ISLES: MOTES,
  CRYSTAL_SEA: GLINTS,
  LEVIATHAN_COAST: GLINTS,
};

export function airKindFor(biomeId: string): AirKind | null {
  return AIR[biomeId] ?? null;
}

const VERT = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform vec4 uBox;      // x0, z0, width, depth of the map on the ground
  uniform float uHeight;
  uniform float uSpeed;
  uniform float uSize;
  uniform float uPx;
  uniform int uMotion;
  varying float vFade;
  varying float vMix;
  void main() {
    float t = uTime;
    vec3 p;
    float life;
    float sp = uSpeed * (0.6 + 0.8 * aSeed.w);
    if (uMotion == 0) {            // rise: up from the ground, swaying, fading at the top
      life = fract(aSeed.y + t * sp / uHeight);
      p = vec3(uBox.x + aSeed.x * uBox.z, life * uHeight, uBox.y + aSeed.z * uBox.w);
      p.x += sin(t * 1.3 + aSeed.w * 40.0) * 10.0 * life;
      p.z += cos(t * 0.9 + aSeed.x * 30.0) * 6.0 * life;
      vFade = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.6, 1.0, life));
    } else if (uMotion == 1) {     // fall: drifting down with a light wind
      life = fract(aSeed.y + t * sp / uHeight);
      p = vec3(uBox.x + fract(aSeed.x + t * 0.004) * uBox.z, (1.0 - life) * uHeight, uBox.y + aSeed.z * uBox.w);
      p.x += sin(t * 0.8 + aSeed.w * 25.0) * 14.0;
      vFade = smoothstep(0.0, 0.15, life) * (1.0 - smoothstep(0.85, 1.0, life));
    } else if (uMotion == 2) {     // drift: blown sideways low over the ground
      life = fract(aSeed.x + t * sp / uBox.z);
      p = vec3(uBox.x + life * uBox.z, (0.15 + 0.85 * aSeed.y) * uHeight + sin(t * 1.7 + aSeed.w * 20.0) * 6.0, uBox.y + aSeed.z * uBox.w);
      vFade = smoothstep(0.0, 0.08, life) * (1.0 - smoothstep(0.92, 1.0, life));
    } else {                       // wander: hovering, slowly circling, blinking
      p = vec3(uBox.x + aSeed.x * uBox.z, (0.2 + 0.8 * aSeed.y) * uHeight, uBox.y + aSeed.z * uBox.w);
      float a = t * sp * 0.05 + aSeed.w * 6.2831;
      p.x += sin(a) * 18.0 + sin(a * 2.3) * 6.0;
      p.z += cos(a * 0.8) * 14.0;
      p.y += sin(t * 0.7 + aSeed.w * 9.0) * 8.0;
      vFade = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(t * (1.2 + aSeed.y) + aSeed.w * 50.0), 3.0);
    }
    vMix = aSeed.w;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPx * (0.6 + 0.8 * fract(aSeed.w * 7.31));
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uColor2;
  uniform float uAlpha;
  uniform bool uGlow;
  varying float vFade;
  varying float vMix;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    if (d > 1.0) discard;
    float core = uGlow ? exp(-d * d * 5.0) : (1.0 - smoothstep(0.55, 1.0, d));
    vec3 col = mix(uColor, uColor2, vMix);
    float a = core * vFade * uAlpha;
    if (uGlow) gl_FragColor = vec4(col * a, a); // additive: light adds to what is behind
    else gl_FragColor = vec4(col, a);
  }
`;

/** The biome's particles in the air, above everything else in the 3D layer. */
export function AirParticles({ biomeId }: { biomeId: string }) {
  const kind = airKindFor(biomeId);
  const { gl } = useThree();
  const points = useMemo(() => {
    if (!kind) return null;
    const count = Math.round(kind.count * (RENDER_PROFILE.lowPower ? 0.5 : 1));
    const seeds = new Float32Array(count * 4);
    let s = 12345;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
    const geo = new THREE.BufferGeometry();
    // positions are computed in the shader; the attribute is only there so three.js knows how many points to draw
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
    const a = worldToLocalGround({ x: -60, y: -60 });
    const b = worldToLocalGround({ x: WORLD_SIZE.width + 60, y: WORLD_SIZE.height + 60 });
    const x0 = Math.min(a[0], b[0]);
    const z0 = Math.min(a[2], b[2]);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: kind.glow ? THREE.CustomBlending : THREE.NormalBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uTime: { value: 0 },
        uBox: { value: new THREE.Vector4(x0, z0, Math.abs(b[0] - a[0]), Math.abs(b[2] - a[2])) },
        uHeight: { value: kind.height },
        uSpeed: { value: kind.speed },
        uSize: { value: kind.size },
        uPx: { value: 1 },
        uMotion: { value: kind.motion },
        uColor: { value: new THREE.Color(kind.color) },
        uColor2: { value: new THREE.Color(kind.color2) },
        uAlpha: { value: kind.alpha },
        uGlow: { value: kind.glow },
      },
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 50; // after the bodies: the air is in front of everything
    return pts;
  }, [kind]);
  useEffect(
    () => () => {
      if (!points) return;
      points.geometry.dispose();
      (points.material as THREE.Material).dispose();
    },
    [points],
  );
  useFrame(({ clock }) => {
    if (!points) return;
    const u = (points.material as THREE.ShaderMaterial).uniforms;
    u.uTime!.value = clock.elapsedTime;
    u.uPx!.value = gl.getPixelRatio();
  });
  return points ? <primitive object={points} /> : null;
}

