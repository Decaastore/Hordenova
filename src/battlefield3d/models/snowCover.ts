import * as THREE from "three";

/**
 * NEVE NOS TELHADOS — on the snowy map, snow settles on whatever faces the sky: roof slopes,
 * battlements, ledges and sills turn white, walls stay bare. Patched into a material's shader
 * (keeps any patch already there). The edge of the snow is broken up with a little noise so it
 * never reads as a painted line.
 */
export const SNOW_COLOR = new THREE.Color("#e4ebf3");

export function addSnowCover(mat: THREE.MeshStandardMaterial, amount = 1): void {
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    sh.uniforms.uSnowCol = { value: SNOW_COLOR };
    sh.uniforms.uSnowAmt = { value: amount };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSnowN;\nvarying vec3 vSnowP;")
      .replace(
        "#include <beginnormal_vertex>",
        "#include <beginnormal_vertex>\nvSnowN = normalize(mat3(modelMatrix) * objectNormal);",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSnowP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vSnowN;
varying vec3 vSnowP;
uniform vec3 uSnowCol;
uniform float uSnowAmt;
float snH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float snN(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(snH(i), snH(i + vec2(1, 0)), f.x), mix(snH(i + vec2(0, 1)), snH(i + vec2(1, 1)), f.x), f.y); }`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
{
  float n = snN(vSnowP.xz * 0.35) * 0.6 + snN(vSnowP.xz * 1.3) * 0.4;
  float s = smoothstep(0.42, 0.72, normalize(vSnowN).y + (n - 0.5) * 0.35) * uSnowAmt;
  diffuseColor.rgb = mix(diffuseColor.rgb, uSnowCol * (0.9 + 0.1 * n), s);
}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.82, smoothstep(0.42, 0.72, normalize(vSnowN).y) * uSnowAmt);`,
      );
  };
  mat.customProgramCacheKey = () => `${prevKey()}|snow`;
  mat.needsUpdate = true;
}
