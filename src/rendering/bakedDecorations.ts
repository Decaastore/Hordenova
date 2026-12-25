import type { Decoration, DecorationKind } from "./mapDecorations";

/**
 * BAKED SCENERY — exactly where the rocks, ruins, trees, pools… painted into
 * each biome's ground image (public/sprites/ground/*.webp, baked 2026-10-29)
 * stand. Generated from the decoration layout of that bake; never edit by
 * hand. The live map reads these so everything it places itself (torches,
 * crystals, 3D pools) keeps clear of the painted scenery, and any painted
 * piece the newer roads, build sites or castle now cover is painted over
 * (rendering/groundBakes.ts withoutStrayScenery).
 */
export const BAKED_KINDS: Readonly<Record<string, readonly DecorationKind[]>> = {"ANCIENT_FOREST":["TREE","ROCK","ROOT","RUIN","GRASS","FLOWER","WATER"],"VOLCANIC_WASTES":["ROCK","RUIN","FISSURE","WATER"],"FROZEN_TUNDRA":["ROCK","RUIN","GRASS","FISSURE"],"CURSED_DESERT":["ROCK","RUIN","GRASS"],"DARK_RUINS":["ROCK","RUIN","GRASS"],"ABYSS":["ROCK","RUIN"],"DWARVEN_UNDERCITY":["ROCK","RUIN"],"COLOSSUS_GRAVEYARD":["ROCK","ROOT","RUIN","GRASS"],"FLOATING_ISLES":["TREE","ROCK","GRASS","FLOWER","WATER"],"LOST_SUN_TEMPLE":["ROCK","RUIN"],"CRYSTAL_SEA":["ROCK","WATER"],"ABYSSAL_FORTRESS":["ROCK","RUIN"],"ASHEN_VALLEY":["ROCK","ROOT","RUIN","GRASS"],"MOON_GARDENS":["TREE","ROOT","GRASS","FLOWER"],"DEFILED_CATHEDRAL":["ROCK","RUIN"],"LEVIATHAN_COAST":["ROCK","RUIN","GRASS","WATER"]};

// [kind, x, y, scale, rotation, variant]
type Row = [DecorationKind, number, number, number, number, number];
const RAW: Record<string, Row[]> = {
  ANCIENT_FOREST: [],
  VOLCANIC_WASTES: [],
  FROZEN_TUNDRA: [],
  CURSED_DESERT: [],
  DARK_RUINS: [],
  ABYSS: [],
  DWARVEN_UNDERCITY: [],
  COLOSSUS_GRAVEYARD: [],
  FLOATING_ISLES: [],
  LOST_SUN_TEMPLE: [],
  CRYSTAL_SEA: [],
  ABYSSAL_FORTRESS: [],
  ASHEN_VALLEY: [],
  MOON_GARDENS: [],
  DEFILED_CATHEDRAL: [],
  LEVIATHAN_COAST: [],
};

/** Where the build platforms painted into each ground image stand (the sites of that bake). */
export const BAKED_SITES: Readonly<Record<string, readonly { x: number; y: number }[]>> = {
  ANCIENT_FOREST: [{"x":96,"y":160},{"x":280,"y":195},{"x":520,"y":55},{"x":745,"y":210},{"x":572.5,"y":220},{"x":475,"y":340},{"x":442.5,"y":215},{"x":200,"y":390},{"x":320,"y":435},{"x":575,"y":400},{"x":575,"y":520},{"x":728,"y":425},{"x":121,"y":574},{"x":913,"y":126}],
  VOLCANIC_WASTES: [{"x":129,"y":438},{"x":233,"y":430},{"x":374,"y":430},{"x":481,"y":393},{"x":569,"y":558},{"x":689,"y":438},{"x":791,"y":199},{"x":513,"y":118},{"x":369,"y":166},{"x":217,"y":158},{"x":137,"y":230},{"x":268,"y":243},{"x":537,"y":270},{"x":592,"y":432}],
  FROZEN_TUNDRA: [{"x":105,"y":174},{"x":121,"y":382},{"x":249,"y":417},{"x":89,"y":542},{"x":441,"y":478},{"x":337,"y":318},{"x":321,"y":222},{"x":433,"y":134},{"x":513,"y":86},{"x":633,"y":278},{"x":497,"y":310},{"x":545,"y":550},{"x":705,"y":468},{"x":753,"y":222}],
  CURSED_DESERT: [{"x":97,"y":158},{"x":281,"y":142},{"x":185,"y":230},{"x":177,"y":350},{"x":217,"y":486},{"x":369,"y":518},{"x":409,"y":430},{"x":537,"y":358},{"x":409,"y":302},{"x":665,"y":254},{"x":834,"y":236},{"x":681,"y":350},{"x":828,"y":337},{"x":809,"y":566}],
  DARK_RUINS: [{"x":46,"y":273},{"x":105,"y":174},{"x":41,"y":46},{"x":257,"y":142},{"x":497,"y":94},{"x":673,"y":38},{"x":705,"y":142},{"x":241,"y":337},{"x":371,"y":366},{"x":633,"y":214},{"x":817,"y":350},{"x":681,"y":398},{"x":505,"y":567},{"x":617,"y":574}],
  ABYSS: [{"x":177,"y":494},{"x":377,"y":526},{"x":529,"y":518},{"x":761,"y":198},{"x":720,"y":50},{"x":259,"y":167},{"x":145,"y":238},{"x":105,"y":430},{"x":273,"y":470},{"x":449,"y":462},{"x":489,"y":374},{"x":617,"y":454},{"x":568,"y":320},{"x":484,"y":142}],
  DWARVEN_UNDERCITY: [{"x":121,"y":38},{"x":257,"y":118},{"x":369,"y":310},{"x":241,"y":214},{"x":230,"y":390},{"x":129,"y":214},{"x":113,"y":430},{"x":545,"y":470},{"x":545,"y":374},{"x":625,"y":214},{"x":442,"y":180},{"x":681,"y":118},{"x":865,"y":118},{"x":721,"y":214}],
  COLOSSUS_GRAVEYARD: [{"x":121,"y":174},{"x":33,"y":110},{"x":209,"y":134},{"x":289,"y":30},{"x":441,"y":254},{"x":497,"y":390},{"x":297,"y":435},{"x":593,"y":574},{"x":721,"y":510},{"x":793,"y":438},{"x":793,"y":340},{"x":633,"y":270},{"x":561,"y":142},{"x":721,"y":110}],
  FLOATING_ISLES: [{"x":177,"y":502},{"x":273,"y":438},{"x":457,"y":470},{"x":361,"y":278},{"x":401,"y":166},{"x":337,"y":78},{"x":505,"y":110},{"x":649,"y":174},{"x":617,"y":262},{"x":553,"y":446},{"x":657,"y":558},{"x":785,"y":462},{"x":961,"y":358},{"x":801,"y":254}],
  LOST_SUN_TEMPLE: [{"x":513,"y":406},{"x":593,"y":238},{"x":465,"y":70},{"x":457,"y":198},{"x":209,"y":150},{"x":249,"y":238},{"x":225,"y":334},{"x":297,"y":566},{"x":433,"y":462},{"x":593,"y":486},{"x":750,"y":454},{"x":929,"y":542},{"x":873,"y":406},{"x":865,"y":286}],
  CRYSTAL_SEA: [{"x":116,"y":102},{"x":222,"y":76},{"x":353,"y":86},{"x":889,"y":206},{"x":897,"y":558},{"x":881,"y":430},{"x":721,"y":422},{"x":601,"y":414},{"x":289,"y":446},{"x":209,"y":550},{"x":153,"y":371},{"x":427,"y":445},{"x":401,"y":222},{"x":547,"y":175}],
  ABYSSAL_FORTRESS: [{"x":129,"y":422},{"x":209,"y":374},{"x":377,"y":462},{"x":593,"y":550},{"x":497,"y":430},{"x":881,"y":510},{"x":841,"y":406},{"x":731,"y":209},{"x":433,"y":110},{"x":457,"y":230},{"x":321,"y":206},{"x":177,"y":118},{"x":225,"y":230},{"x":417,"y":374}],
  ASHEN_VALLEY: [{"x":273,"y":182},{"x":473,"y":230},{"x":337,"y":262},{"x":353,"y":430},{"x":193,"y":446},{"x":65,"y":566},{"x":265,"y":526},{"x":441,"y":462},{"x":545,"y":318},{"x":665,"y":214},{"x":505,"y":126},{"x":689,"y":118},{"x":817,"y":158},{"x":897,"y":206}],
  MOON_GARDENS: [{"x":137,"y":214},{"x":280,"y":126},{"x":521,"y":110},{"x":673,"y":142},{"x":889,"y":286},{"x":857,"y":382},{"x":777,"y":446},{"x":665,"y":494},{"x":353,"y":486},{"x":169,"y":390},{"x":305,"y":406},{"x":425,"y":353},{"x":521,"y":459},{"x":765,"y":190}],
  DEFILED_CATHEDRAL: [{"x":241,"y":350},{"x":185,"y":238},{"x":97,"y":158},{"x":217,"y":134},{"x":329,"y":142},{"x":409,"y":254},{"x":281,"y":46},{"x":561,"y":126},{"x":689,"y":222},{"x":801,"y":254},{"x":929,"y":230},{"x":625,"y":366},{"x":743,"y":399},{"x":705,"y":526}],
  LEVIATHAN_COAST: [{"x":377,"y":169},{"x":193,"y":206},{"x":337,"y":368},{"x":241,"y":430},{"x":153,"y":390},{"x":81,"y":462},{"x":177,"y":502},{"x":369,"y":494},{"x":641,"y":148},{"x":758,"y":137},{"x":825,"y":206},{"x":867,"y":433},{"x":660,"y":446},{"x":721,"y":518}],
};

export const BAKED_DECORATIONS: Readonly<Record<string, readonly Decoration[]>> = Object.fromEntries(
  Object.entries(RAW).map(([id, rows]) => [id, rows.map(([kind, x, y, scale, rotation, variant]) => ({ kind, position: { x, y }, scale, rotation, variant }))]),
);
