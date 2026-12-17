import type { CSSProperties } from "react";
import { getRarityDefinition, type Rarity } from "@/config/rarity";

/**
 * VITRINE DOS ITENS · ANIMADA (Dec 2026) — the life around an item, scaled by its rarity:
 *
 *  - ItemEdge: a light that keeps running around the border (every rarity; faster and brighter
 *    the rarer, Mythic gets a second runner going the other way);
 *  - ItemAura: sparks drifting up around the item (a couple for Common, more the rarer) and, for Mythic, a slow
 *    breathing glow behind it.
 *
 * Pure CSS (one rotating gradient + a handful of tiny dots) so it stays light on phones, and
 * everything holds still for players who turned animations off.
 */
const EDGE: Partial<Record<Rarity, { speed: number; double: boolean; dim?: number }>> = {
  COMMON: { speed: 10, double: false, dim: 0.45 },
  UNCOMMON: { speed: 8.5, double: false, dim: 0.7 },
  RARE: { speed: 7, double: false },
  EPIC: { speed: 5, double: false },
  LEGENDARY: { speed: 3.8, double: false },
  MYTHIC: { speed: 3, double: true },
};
const SPARKS: Partial<Record<Rarity, number>> = { COMMON: 2, UNCOMMON: 2, RARE: 3, EPIC: 4, LEGENDARY: 6, MYTHIC: 9 };

export function ItemEdge({ rarity, radius = 9 }: { rarity: Rarity; radius?: number }) {
  const edge = EDGE[rarity];
  if (!edge) return null;
  return <GlowEdge color={getRarityDefinition(rarity).color} speed={edge.speed} radius={radius} dim={edge.dim} second={edge.double ? "#ffcf5e" : undefined} />;
}

/** The running border light on its own, for any frame (bestiary portraits use it with their star's metal). */
export function GlowEdge({ color, speed, radius = 9, dim = 1, second }: { color: string; speed: number; radius?: number; dim?: number; second?: string }) {
  const style = { "--ec": color, "--es": `${speed}s`, borderRadius: radius, opacity: dim } as CSSProperties;
  return (
    <>
      <style>{EDGE_CSS}</style>
      <span aria-hidden className="hn-edge" style={style} />
      {second && <span aria-hidden className="hn-edge hn-edge-rev" style={{ ...style, "--ec": second } as CSSProperties} />}
    </>
  );
}

/** Sparks drifting up inside a frame, in any colour. */
export function Sparks({ color, count, spread = 1 }: { color: string; count: number; spread?: number }) {
  if (!count) return null;
  return (
    <span aria-hidden className="hn-aura" style={{ "--ac": color } as CSSProperties}>
      <style>{AURA_CSS}</style>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="hn-spark"
          style={{ left: `${14 + ((i * 61) % 72)}%`, width: 3 * spread, height: 3 * spread, animationDelay: `${((i * 0.73) % 2.6).toFixed(2)}s`, animationDuration: `${(2.4 + ((i * 0.37) % 1.4)).toFixed(2)}s`, "--dx": `${(i % 2 ? 1 : -1) * 5 * spread}px`, "--rise": `${-40 * spread}px` } as CSSProperties}
        />
      ))}
    </span>
  );
}

export function ItemAura({ rarity, spread = 1 }: { rarity: Rarity; spread?: number }) {
  const count = SPARKS[rarity] ?? 0;
  if (!count) return null;
  const def = getRarityDefinition(rarity);
  return (
    <span aria-hidden className="hn-aura" style={{ "--ac": def.color, opacity: rarity === "COMMON" ? 0.55 : 1 } as CSSProperties}>
      <style>{AURA_CSS}</style>
      {rarity === "MYTHIC" && (
        <>
          {/* MÍTICO — light rays turning slowly behind it, a strong breathing glow */}
          <span className="hn-rays" />
          <span className="hn-aura-breath hn-breath-strong" style={{ background: `radial-gradient(circle, ${def.glow}, rgba(255,180,80,.25) 40%, transparent 68%)` }} />
        </>
      )}
      {Array.from({ length: count }, (_, i) => {
        // spread evenly across the width, each on its own rhythm (deterministic: no reshuffle per render)
        const left = 14 + ((i * 61) % 72);
        const delay = ((i * 0.73) % 2.6).toFixed(2);
        const dur = (2.4 + ((i * 0.37) % 1.4)).toFixed(2);
        const size = 3.5 + (i % 3) * 1.3;
        return (
          <span
            key={i}
            className={rarity === "MYTHIC" && i % 3 === 1 ? "hn-spark hn-spark-gold" : "hn-spark"}
            style={{ left: `${left}%`, width: size * spread, height: size * spread, animationDelay: `${delay}s`, animationDuration: `${dur}s`, "--dx": `${((i % 2 ? 1 : -1) * (4 + (i % 3) * 3)) * spread}px`, "--rise": `${-58 * spread}px` } as CSSProperties}
          />
        );
      })}
    </span>
  );
}

const EDGE_CSS = `
@property --hn-a{syntax:'<angle>';inherits:false;initial-value:0deg}
.hn-edge{position:absolute;inset:-1px;padding:2px;pointer-events:none;z-index:2;
  background:conic-gradient(from var(--hn-a),transparent 0deg,transparent 250deg,var(--ec) 310deg,#fff 330deg,var(--ec) 345deg,transparent 360deg);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);
  animation:hn-edge-spin var(--es) linear infinite;filter:drop-shadow(0 0 4px var(--ec)) drop-shadow(0 0 1px #fff)}
.hn-edge-rev{animation-direction:reverse;opacity:.7}
@keyframes hn-edge-spin{to{--hn-a:360deg}}
@media (prefers-reduced-motion: reduce){.hn-edge{animation:none;--hn-a:300deg;opacity:.6}}
`;

const AURA_CSS = `
.hn-aura{position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:inherit;z-index:0}
.hn-aura-breath{position:absolute;left:10%;right:10%;top:8%;height:70%;border-radius:50%;animation:hn-breath 3.2s ease-in-out infinite}
@keyframes hn-breath{0%,100%{opacity:.35;transform:scale(.9)}50%{opacity:.85;transform:scale(1.08)}}
.hn-rays{position:absolute;left:50%;top:44%;width:190%;aspect-ratio:1;translate:-50% -50%;border-radius:50%;
  background:repeating-conic-gradient(from 0deg,rgba(255,90,110,.24) 0deg 6deg,transparent 9deg 22deg,rgba(255,207,94,.17) 23deg 27deg,transparent 27deg 40deg);
  -webkit-mask:radial-gradient(circle,#000 8%,transparent 62%);mask:radial-gradient(circle,#000 8%,transparent 62%);animation:hn-rays 16s linear infinite}
@keyframes hn-rays{to{rotate:360deg}}
.hn-breath-strong{animation-duration:2.4s}
.hn-spark-gold{background:#ffcf5e;box-shadow:0 0 8px 1px #ffb43a,0 0 3px #fff}
.hn-mythic-name{background:linear-gradient(100deg,#ff4f6a 0%,#ff4f6a 38%,#ffe9a8 50%,#ff4f6a 62%,#ff4f6a 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;animation:hn-mname 3.2s linear infinite;text-shadow:none!important;filter:drop-shadow(0 1px 1px #000)}
@keyframes hn-mname{from{background-position:120% 0}to{background-position:-130% 0}}
.hn-spark{position:absolute;bottom:26%;z-index:2;border-radius:50%;background:var(--ac);box-shadow:0 0 8px 1px var(--ac),0 0 3px #fff;opacity:0;animation:hn-spark 3s ease-out infinite}
@keyframes hn-spark{0%{opacity:0;transform:translate(0,0) scale(.7)}10%{opacity:1}75%{opacity:.9}100%{opacity:0;transform:translate(var(--dx),var(--rise)) scale(.2)}}
@media (prefers-reduced-motion: reduce){.hn-aura-breath,.hn-spark,.hn-rays,.hn-mythic-name{animation:none}.hn-spark{display:none}}
`;
