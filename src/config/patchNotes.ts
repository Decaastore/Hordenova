import type { LanguageCode } from "@/i18n";

/**
 * Novidades (patch notes) — the single source of truth for the Novidades
 * screen (src/screens/NovidadesScreen.tsx) AND the Home teaser card
 * (src/screens/MainMenu.tsx). Every entry below corresponds to a real,
 * shipped change in this codebase — no invented feature, date, or number.
 * "Não inventar histórico."
 *
 * ONE FILE, BOTH LANGUAGES — every entry carries its own `en`/`ptBR` text
 * inline (title, description, highlights). There is no separate
 * `novidades.entries.*` block in src/i18n/locales/*.ts anymore: this file
 * alone is what you edit to add or change a changelog entry, in both
 * languages at once. Nothing else needs to change for a new entry to show
 * up on both the Novidades page and the Home teaser.
 *
 * THE MANDATORY WORKFLOW (see CLAUDE.md's "Novidades / Changelog" section
 * for the full contract every session — human or AI — follows in this
 * repo): implement → test → validate → ONLY THEN add ONE new PatchNoteEntry
 * here, in the same commit as the validated work. A change that fails its
 * tests, isn't finished, or is purely internal (refactor, file move, test
 * tweak, variable rename) NEVER gets an entry — see CLAUDE.md for the exact
 * player-facing/not-player-facing line. Several related changes from the
 * same piece of work become ONE grouped entry (a title + short description
 * + bullet highlights), never one entry per file touched.
 *
 * `npm run draft:novidades` (scripts/draftNovidades.mjs) is the safety net:
 * it lists every commit since this file was last touched, as a plain
 * review checklist, so nothing player-relevant slips through unnoticed. It
 * never writes here and never auto-publishes — deciding what's real,
 * player-facing news and writing honest copy for it stays a judgment call,
 * not a mechanical transform.
 *
 * Ordering: newest first. `dateIso` is `null` on an early version whose
 * real ship date isn't known (this repo's earliest history was authored
 * inside a single sandboxed session, so those commits don't carry a
 * meaningful individual calendar date) — versions stay ordered newest-first
 * regardless, a missing date never affects ordering. From v4 onward every
 * version's `dateIso` is the real date it shipped.
 */

export type PatchNoteCategory =
  | "CONTENT"
  | "TOWERS"
  | "BOSSES"
  | "CASTLE"
  | "ITEMS"
  | "ASCENSION"
  | "INTERFACE"
  | "SYSTEMS"
  | "BALANCE"
  | "FIXES";

/** Every player-facing string in a patch note entry carries both supported languages inline — see file header. */
export type LocalizedText = Record<LanguageCode, string>;

export interface PatchNoteEntry {
  id: string;
  /** ISO date (YYYY-MM-DD) for a version with a known real ship date, or null — see file header. */
  dateIso: string | null;
  category: PatchNoteCategory;
  /** Short, commercial-changelog-style title, e.g. "New Mini-Boss — Ashfen Warlord". */
  title: LocalizedText;
  /** One clear, plain-language paragraph — never raw engine/commit jargon. */
  description: LocalizedText;
  /** Bullet points with the specific, player-relevant facts of the change. */
  highlights: readonly LocalizedText[];
}

/** Newest first. */
export const PATCH_NOTES: readonly PatchNoteEntry[] = [
  {
    id: "v235",
    dateIso: "2026-12-02",
    category: "SYSTEMS",
    title: {
      en: "Creator Program and Creator Codes",
      ptBR: "Programa de Criadores e Código de Criador",
    },
    description: {
      en: "A new Creators page explains how streamers and video makers will earn a share of what their audience buys, and the Store now has a box to support your favourite creator with their code.",
      ptBR: "Uma nova página Criadores explica como streamers e quem faz vídeo vão ganhar uma parte do que o público deles comprar, e a Loja ganhou um espaço para apoiar o seu criador favorito com o código dele.",
    },
    highlights: [
      {
        en: "Creators page (in the site footer): how it works, the 5% / 10% / 15% monthly share and the rules. Applications open when the online server is on.",
        ptBR: "Página Criadores (no rodapé do site): como funciona, a parte de 5% / 10% / 15% por mês e as regras. As inscrições abrem quando o servidor online for ligado.",
      },
      {
        en: "Using a partner creator's code, or entering through their link, gives you the Supporter Banner and Frame in the Duel.",
        ptBR: "Usar o código de um criador parceiro, ou entrar pelo link dele, dá a você o Estandarte e a Moldura do Apoiador no Duelo.",
      },
    ],
  },
  {
    id: "v234",
    dateIso: "2026-12-25",
    category: "CONTENT",
    title: {
      en: "Duel on a computer: the two roads side by side, full screen",
      ptBR: "Duelo no computador: as duas estradas lado a lado, em tela cheia",
    },
    description: {
      en: "On a computer the Duel now uses the whole screen: your road on the left, the rival's on the right, a river standing up between them with a stone bridge at the top where the creatures cross. Phones held upright keep the Clash-style upright arena.",
      ptBR: "No computador o Duelo agora usa a tela toda: a sua estrada à esquerda, a do rival à direita e um rio em pé entre elas, com uma ponte de pedra no alto por onde os bichos atravessam. No celular em pé continua a arena em pé, estilo Clash.",
    },
    highlights: [
      {
        en: "Five new wide arenas rendered for it (Forest, Volcano, Tundra, Abyss, Crystal Sea), with scenery out to the edges of the screen.",
        ptBR: "Cinco arenas largas novas renderizadas para isso (Floresta, Vulcão, Tundra, Abismo e Mar de Cristal), com paisagem até as bordas da tela.",
      },
      {
        en: "Castles, towers and monsters show much bigger; the score and clock sit in a slim bar on top and the cards and mana bar in the middle at the bottom.",
        ptBR: "Castelos, torres e monstros aparecem bem maiores; o placar e o relógio ficam numa faixa fina em cima e as cartas e a barra de mana no centro, embaixo.",
      },
      {
        en: "The layout is picked by the shape of the window, and changes on its own if you resize it.",
        ptBR: "O formato é escolhido pelo tamanho da janela e muda sozinho se você redimensionar.",
      },
    ],
  },
  {
    id: "v232",
    dateIso: "2026-12-25",
    category: "CONTENT",
    title: {
      en: "The Duel, rebuilt: an upright 3D arena",
      ptBR: "O Duelo refeito: arena em pé, toda em 3D",
    },
    description: {
      en: "The Duel now stands upright like the great card battlers: your rival's castle at the far end, a river with a stone bridge in the middle, your castle right in front of you. Every arena is a real rendered landscape, and everything on it is 3D.",
      ptBR: "O Duelo agora fica em pé, como nos grandes jogos de cartas: o castelo do rival lá no fundo, um rio com uma ponte de pedra no meio e o seu castelo bem na sua frente. Cada arena é uma paisagem renderizada de verdade, e tudo em cima dela é 3D.",
    },
    highlights: [
      {
        en: "Five arenas redone in the realistic style: Forest, Volcano (a lava river), Tundra (a frozen river), Abyss (a chasm crossed by the bridge) and Crystal Sea.",
        ptBR: "Cinco arenas refeitas no estilo realista: Floresta, Vulcão (com rio de lava), Tundra (rio congelado), Abismo (uma fenda atravessada pela ponte) e Mar de Cristal.",
      },
      {
        en: "Real 3D castles that rock and smoke when a creature breaks in and burn when they are badly hurt; your towers and the rival's rise out of stone plinths and grow with their level.",
        ptBR: "Castelos 3D de verdade, que balançam e soltam poeira quando um bicho entra e pegam fogo quando estão muito danificados; as torres sobem de pedestais de pedra e crescem com o nível.",
      },
      {
        en: "Every creature is an animated 3D monster with a life bar: it walks the road, flinches when hit, freezes solid under Freeze and falls when it dies.",
        ptBR: "Todo bicho é um monstro 3D animado com barra de vida: anda pela estrada, sente cada golpe, congela por inteiro com o Congelar e cai quando morre.",
      },
      {
        en: "Shots fly and land with real fire, frost, lightning and arrows; the Meteor falls from the sky; the river moves.",
        ptBR: "Os tiros voam e acertam com fogo, gelo, raios e flechas de verdade; o Meteoro cai do céu; o rio se mexe.",
      },
      {
        en: "New cards: every card has a painted illustration made from the game's own 3D towers, monsters and spells, in a metal frame by tier (steel, bronze-gold, violet, living gold), with the mana cost in a drop. Played cards fly onto the arena, and the mana bar fills smoothly.",
        ptBR: "Cartas novas: toda carta tem uma ilustração feita com as próprias torres, monstros e magias 3D do jogo, numa moldura de metal por nível (aço, bronze-dourado, violeta e ouro vivo), com o custo de mana numa gota. A carta jogada voa até a arena, e a barra de mana enche de forma contínua.",
      },
      {
        en: "On a computer the arena stands in the middle with the score and clock on the left and your cards on the right; on a phone held upright it fills the screen with the cards below. Replays use the new arena too.",
        ptBR: "No computador a arena fica no meio, com o placar e o relógio à esquerda e as suas cartas à direita; no celular em pé ela ocupa a tela, com as cartas embaixo. Os replays também usam a arena nova.",
      },
    ],
  },
  {
    id: "v231",
    dateIso: "2026-12-25",
    category: "TOWERS",
    title: {
      en: "Tower level: a forged metal emblem",
      ptBR: "Nível das torres: um brasão de metal forjado",
    },
    description: {
      en: "The level beside each tower is now a larger, readable heraldic emblem in real metal, showing the tower's element and how far it is inside its tier.",
      ptBR: "O nível ao lado de cada torre agora é um brasão maior e fácil de ler, em metal de verdade, mostrando o elemento da torre e quanto ela já avançou dentro da faixa.",
    },
    highlights: [
      {
        en: "Bronze up to level 19, silver from 20, gold from 40, and at level 60 a glowing gold with a jewelled crown.",
        ptBR: "Bronze até o nível 19, prata a partir do 20, ouro a partir do 40 e, no nível 60, ouro brilhante com uma coroa de joias.",
      },
      {
        en: "The plate is enamelled in the tower's element colour, with its sigil on top: arrow, flame, snow crystal or lightning bolt.",
        ptBR: "A placa é esmaltada na cor do elemento da torre, com o símbolo dela no alto: flecha, chama, cristal de gelo ou raio.",
      },
      {
        en: "Four notches at the bottom light up one by one every 5 levels, so you can see how close the next metal is.",
        ptBR: "Quatro marcas na parte de baixo acendem uma a uma a cada 5 níveis, para ver quanto falta para o próximo metal.",
      },
    ],
  },
  {
    id: "v230",
    dateIso: "2026-12-25",
    category: "FIXES",
    title: {
      en: "Abyss and Abyssal Fortress: no more glowing outlines around the chasms",
      ptBR: "Abismo e Fortaleza Abissal: sem contorno brilhante em volta das fendas",
    },
    description: {
      en: "The chasms of the Abyss and the void moats of the Abyssal Fortress had a bright neon line drawn around them. Now they are plain dark pits with wet rock at the edge, and the light moves inside them instead.",
      ptBR: "As fendas do Abismo e os fossos de vazio da Fortaleza Abissal tinham uma linha neon forte em volta. Agora são buracos escuros, com pedra molhada na borda, e a luz se mexe lá dentro.",
    },
    highlights: [
      {
        en: "The neon outline around every chasm and moat is gone, on both maps.",
        ptBR: "O contorno neon em volta de cada fenda e fosso sumiu, nos dois mapas.",
      },
      {
        en: "The Abyss crystals are tinted violet and dimmer, instead of plain white.",
        ptBR: "Os cristais do Abismo ficaram violeta e menos estourados, em vez de brancos.",
      },
    ],
  },
  {
    id: "v229",
    dateIso: "2026-12-24",
    category: "CONTENT",
    title: {
      en: "All twelve later maps redone in the realistic style, with real light towers",
      ptBR: "Os outros 12 mapas refeitos no estilo realista, com torres de luz de verdade",
    },
    description: {
      en: "Every map from the Dark Ruins on now has the same photographic ground as the first four: real stone, sand, mud and water textures, rendered with light and shadow, each with its own living effects. The light towers by the roads are now real iron street lamps and stone braziers.",
      ptBR: "Todos os mapas a partir das Ruínas Sombrias agora têm o mesmo chão fotográfico dos quatro primeiros: texturas reais de pedra, areia, lama e água, renderizadas com luz e sombra, cada um com seus próprios efeitos vivos. As torres de luz da estrada agora são postes de ferro e braseiros de pedra de verdade.",
    },
    highlights: [
      {
        en: "Dark Ruins: old mossy stone, brick ruins, dead trees, burning fire pits and low mist. Abyss: black chasms with violet light rising from their edges, glowing cracks, rune obelisks and crystals.",
        ptBR: "Ruínas Sombrias: pedra velha com musgo, ruínas de tijolo, árvores mortas, fogueiras acesas e névoa baixa. Abismo: fendas negras com luz violeta subindo das bordas, rachaduras brilhando, obeliscos com runas e cristais.",
      },
      {
        en: "Dwarven Undercity: worked stone floors, dwarven halls, forge lava channels throwing sparks, fire pits and lamps. Colossus Graveyard: dry cracked ground with giant skeletons and dust whirls.",
        ptBR: "Subcidade Anã: piso de pedra trabalhada, salões anões, canais de lava das forjas soltando faíscas, fogueiras e postes. Cemitério dos Colossos: chão seco e rachado com esqueletos gigantes e redemoinhos de poeira.",
      },
      {
        en: "Floating Isles: grass, rock and forest with holes in the ground where you see the sky, clouds drifting far below. Lost Sun Temple: golden sand, temple porticoes and an oasis.",
        ptBR: "Ilhas Flutuantes: grama, rocha e floresta com buracos no chão por onde se vê o céu, com nuvens passando lá embaixo. Templo do Sol Perdido: areia dourada, pórticos de templo e oásis.",
      },
      {
        en: "Crystal Sea: pebbles and ice by a softly glowing sea, crystal clusters catching the light. Abyssal Fortress: walls and towers, void moats lit blue from below, braziers.",
        ptBR: "Mar de Cristal: seixos e gelo à beira de um mar de brilho suave, com cristais que reluzem. Fortaleza Abissal: muralhas e torres, fossos de vazio com luz azul vindo de baixo, braseiros.",
      },
      {
        en: "Ashen Valley: grey mud, embers in the cracks and ash falling from the sky. Moon Gardens: a moonlit garden with silver ponds and fireflies. Defiled Cathedral: gothic ruins, blood pools and red embers. Leviathan Coast: beach sand, tide pools with foam, fishing huts, chests and rocks.",
        ptBR: "Vale das Cinzas: lama cinzenta, brasas nas rachaduras e cinza caindo do céu. Jardins da Lua: jardim à luz da lua com lagos prateados e vaga-lumes. Catedral Profanada: ruínas góticas, poças de sangue e brasas vermelhas. Costa do Leviatã: areia de praia, poças de maré com espuma, cabanas de pescador, baús e pedras.",
      },
      {
        en: "Light towers: a cast-iron street lamp with its lantern glowing behind glass on the lived-in maps, and a stone brazier on a rough plinth with a live fire on the darker ones.",
        ptBR: "Torres de luz: poste de ferro fundido com a lanterna acesa atrás do vidro nos mapas habitados, e braseiro de pedra sobre um pedestal com fogo vivo nos mapas mais sombrios.",
      },
      {
        en: "The water moves: the pools, moats, ponds and the sea have light rippling across them all the time, in each map's own colour — the Forest ponds included — a slow cold sheen glides over the frozen ponds of the Tundra, and the lava pools of the Dwarven Undercity flow under a drifting crust.",
        ptBR: "A água se mexe: lagos, fossos, poças e o mar têm reflexos de luz ondulando o tempo todo, na cor de cada mapa — inclusive as lagoas da Floresta —, um brilho frio desliza devagar sobre os lagos congelados da Tundra, e os lagos de lava da Subcidade Anã escorrem sob uma crosta que se desloca.",
      },
    ],
  },
  {
    id: "v228",
    dateIso: "2026-12-22",
    category: "BOSSES",
    title: {
      en: "Boss attacks look real: cracking ground, dust and rock instead of glowing rings",
      ptBR: "Ataques dos chefes com cara de verdade: chão rachando, poeira e pedra no lugar dos anéis brilhantes",
    },
    description: {
      en: "Every outlined circle and ring around the bosses is gone. Their roars, blows, shields and hits on your towers are now shown as things that physically happen on the battlefield.",
      ptBR: "Todos os círculos e anéis desenhados em volta dos chefes saíram. O rugido, os golpes, os escudos e os ataques nas torres agora aparecem como coisas que acontecem de verdade no campo de batalha.",
    },
    highlights: [
      {
        en: "Roar: while it winds up, the ground splits open around the boss with heat glowing in the cracks and grit jumping off the ground; when it lands, a wall of dust and rock rolls out over the area.",
        ptBR: "Rugido: enquanto ele se prepara, o chão racha em volta do chefe, com calor brilhando nas fendas e pedrinhas pulando do chão; quando o rugido sai, uma onda de poeira e pedra se espalha pela área.",
      },
      {
        en: "Heavy steps and ability blows kick up dust and chips of stone; shields crackle with electric arcs; an enraged boss boils off dark smoke; the barrier is a stream of light instead of a dome.",
        ptBR: "Os passos pesados e os golpes de habilidade levantam poeira e lascas de pedra; o escudo estala com arcos elétricos; o chefe enfurecido solta fumaça escura; a barreira virou um fluxo de luz em vez de uma cúpula.",
      },
      {
        en: "A tower hit by a boss bursts with dust and broken stone, and a stunned tower spits sparks instead of cartoon stars.",
        ptBR: "Uma torre atingida por um chefe solta poeira e pedra quebrada, e uma torre atordoada solta faíscas em vez de estrelinhas de desenho.",
      },
      {
        en: "Fire, ice and special hits from your towers throw flame, frost mist and grit along the ground instead of a flat ring, and many fire hits on a boss no longer white it out.",
        ptBR: "Os golpes de fogo, gelo e especiais das torres espalham chama, névoa de gelo e cascalho pelo chão em vez de um anel chapado, e vários golpes de fogo seguidos num chefe não deixam mais ele sumir num clarão branco.",
      },
    ],
  },
  {
    id: "v227",
    dateIso: "2026-12-22",
    category: "FIXES",
    title: {
      en: "Bosses stay on screen, and the Global Boss card can be folded away",
      ptBR: "Chefes não saem mais da tela, e o cartão do Chefe Global pode ser minimizado",
    },
    description: {
      en: "On maps whose road runs along the top edge, big bosses no longer have their heads cut off, and on the Home page you can now fold the Global Boss card so it doesn't cover the battle.",
      ptBR: "Nos mapas em que a estrada passa colada na borda de cima, os chefes grandes não ficam mais com a cabeça cortada, e na página inicial dá para minimizar o cartão do Chefe Global para ele não cobrir a batalha.",
    },
    highlights: [
      {
        en: "On maps whose road runs near the top (Frozen Tundra, Cursed Desert, Volcanic Wastes) the view now shows some ground above the map, so a boss walking the top of the road is always fully visible.",
        ptBR: "Nos mapas em que a estrada passa perto do topo (Tundra Congelada, Deserto Amaldiçoado e Ermos Vulcânicos), a câmera agora mostra um pouco de chão acima do mapa, então um chefe andando no alto da estrada aparece inteiro.",
      },
      {
        en: "When a boss walks under its health plate at the top of the map, the plate fades out of the way so the boss is never hidden behind it.",
        ptBR: "Quando o chefe passa por baixo do painel de vida no alto do mapa, o painel fica quase transparente para o chefe nunca ficar escondido atrás dele.",
      },
      {
        en: "Creatures whose body sat off to one side of their own feet now walk centred on the road.",
        ptBR: "Criaturas que andavam com o corpo deslocado para o lado agora andam centralizadas na estrada.",
      },
      {
        en: "On very wide screens the ground now runs all the way to the edge instead of ending in a flat band.",
        ptBR: "Em telas bem largas o chão agora vai até a borda, em vez de terminar numa faixa lisa.",
      },
      {
        en: "Home: the \"Global Boss live\" card has a minimize button; it shrinks to a small tag you can click to open it again, and it remembers your choice.",
        ptBR: "Página inicial: o cartão \"Chefe Global ao vivo\" ganhou um botão de minimizar; ele vira uma etiqueta pequena que abre de novo com um clique, e o jogo lembra a sua escolha.",
      },
    ],
  },
  {
    id: "v225",
    dateIso: "2026-12-21",
    category: "CONTENT",
    title: {
      en: "Ancient Forest, Volcanic Wastes and Cursed Desert rebuilt as real landscapes",
      ptBR: "Floresta Antiga, Ermos Vulcânicos e Deserto Amaldiçoado refeitos como paisagens de verdade",
    },
    description: {
      en: "Three more maps were rebuilt in 3D and lit like real places, the same way as the Frozen Tundra. The roads, the build sites and how each map plays are exactly the same; each map also has its own living effects.",
      ptBR: "Mais três mapas foram refeitos em 3D e iluminados como lugares de verdade, do mesmo jeito que a Tundra Congelada. As estradas, os lugares de construir e o jeito de jogar cada mapa continuam exatamente iguais, e cada um ganhou efeitos vivos próprios.",
    },
    highlights: [
      {
        en: "Ancient Forest: meadows, dense woods of broadleaf trees and pines, still ponds, a dirt road with wheel ruts, cabins with smoking chimneys and lanterns that light up at night.",
        ptBR: "Floresta Antiga: campos, mata fechada de árvores e pinheiros, lagos parados, estrada de terra com marcas de roda, cabanas com chaminé soltando fumaça e lampiões que acendem à noite.",
      },
      {
        en: "Volcanic Wastes: ash and black basalt with irregular, natural-shaped lava lakes that really move — the molten surface flows, bubbles and splashes — plus a small volcano in a corner — a real cone with a lava-filled crater and flows running down its slope — that smokes, erupts every few seconds — throwing a fountain of molten droplets that rain back into its crater — and feeds a lava river into the nearest lake.",
        ptBR: "Ermos Vulcânicos: cinza e basalto preto com lagos de lava de formato natural e irregular que se mexem de verdade — a lava escorre, borbulha e respinga — e um pequeno vulcão num canto — um cone de verdade, com a cratera cheia de lava e fluxos escorrendo pela encosta — que solta fumaça, entra em erupção a cada poucos segundos — jogando um chafariz de gotas de lava que caem de volta na cratera — e alimenta um rio de lava até o lago mais próximo.",
      },
      {
        en: "Cursed Desert: sandy ground with wind-carved dune ridges, an old half-buried paved road, sandstone ruins and dead shrubs, with dust devils wandering across the sand.",
        ptBR: "Deserto Amaldiçoado: chão arenoso com cristas de duna esculpidas pelo vento, uma estrada antiga de pedra meio enterrada, ruínas de arenito e arbustos secos, com redemoinhos de poeira passando pela areia.",
      },
      {
        en: "Frozen Tundra: re-rendered so the scenery leaves room for the town exactly where it stands now, plus loose snow blown low across the ground.",
        ptBR: "Tundra Congelada: renderizada de novo para o cenário deixar espaço para a cidade exatamente onde ela fica agora, e com neve solta sendo soprada rente ao chão.",
      },
      {
        en: "Fixed: build sites with bare earth looked like dark holes on some maps.",
        ptBR: "Corrigido: lugares de construir de terra batida pareciam buracos escuros em alguns mapas.",
      },
    ],
  },
  {
    id: "v224",
    dateIso: "2026-12-18",
    category: "SYSTEMS",
    title: {
      en: "Smoother battles on fast PCs",
      ptBR: "Partidas mais lisas em PCs bons",
    },
    description: {
      en: "Battles could stutter even on strong computers, especially with high-refresh monitors and crowds of creatures being hit. The map, the 3D layer and the game itself now move in step, and the heaviest effects cost far less to draw.",
      ptBR: "As partidas podiam dar travadas até em computador bom, principalmente com monitor de alta taxa de atualização e muitos bichos apanhando ao mesmo tempo. Agora o mapa, a camada 3D e o próprio jogo andam no mesmo ritmo, e os efeitos mais pesados ficaram bem mais leves de desenhar.",
    },
    highlights: [
      {
        en: "On 120–165 Hz monitors the map, the 3D towers and castle and the creatures update on the same screen refresh, so nothing judders against the rest.",
        ptBR: "Em monitores de 120 a 165 Hz, o mapa, as torres e o castelo em 3D e os bichos atualizam no mesmo quadro, então nada fica tremendo em relação ao resto.",
      },
      {
        en: "The flash when a creature is hit, the glow of a full mana bar, crystals, flames, snowfall and creature shadows are drawn in a much cheaper way that looks the same.",
        ptBR: "O brilho do bicho apanhando, o brilho da barra de mana cheia, os cristais, as chamas, a neve caindo e as sombras dos bichos são desenhados de um jeito muito mais leve, com o mesmo visual.",
      },
    ],
  },
  {
    id: "v223",
    dateIso: "2026-12-18",
    category: "FIXES",
    title: {
      en: "Frozen Tundra: clean road up to the castle",
      ptBR: "Tundra Congelada: estrada limpa até o castelo",
    },
    description: {
      en: "The road in front of the castle on the new Frozen Tundra had pale patches with straight lines cutting across it. It now runs cleanly up to the gate.",
      ptBR: "A estrada na frente do castelo da nova Tundra Congelada tinha manchas claras com linhas retas atravessando. Agora ela vai limpa até o portão.",
    },
    highlights: [
      {
        en: "Fixed the straight lines and pale patches on the road near the castle.",
        ptBR: "Corrigidas as linhas retas e as manchas claras na estrada perto do castelo.",
      },
    ],
  },
  {
    id: "v222",
    dateIso: "2026-12-18",
    category: "CONTENT",
    title: {
      en: "Frozen Tundra, rebuilt as a real snowfield",
      ptBR: "Tundra Congelada refeita como um campo de neve de verdade",
    },
    description: {
      en: "The Frozen Tundra map was rebuilt in 3D and lit like a real winter day: deep snow, pine forests, frozen lakes, cabins and a road ploughed through it all. The road, the build sites and how the map plays are exactly the same.",
      ptBR: "O mapa da Tundra Congelada foi refeito em 3D e iluminado como um dia de inverno de verdade: neve funda, florestas de pinheiros, lagos congelados, cabanas e uma estrada aberta no meio de tudo. A estrada, os lugares de construir e o jeito de jogar continuam exatamente iguais.",
    },
    highlights: [
      {
        en: "Snow-laden pines casting long shadows, rocks half-buried in snow, banks of ploughed snow along a gravel road with wheel ruts.",
        ptBR: "Pinheiros carregados de neve com sombras longas, pedras meio enterradas na neve e montes de neve dos dois lados de uma estrada de cascalho com marcas de roda.",
      },
      {
        en: "Dark, clear frozen lakes with cracks and frost at the edges that glint in the sun, smoke rising from the cabin chimneys, and road lamps and cabin windows that light the snow at night.",
        ptBR: "Lagos congelados de gelo escuro e transparente, com rachaduras e geada na beira, que brilham no sol, fumaça saindo das chaminés das cabanas, e postes e janelas que iluminam a neve à noite.",
      },
      {
        en: "The town is built of real weathered planks and fieldstone on every map, with darker aged roofs and faded cloth on the market stalls; on the Frozen Tundra its roofs and the castle's roofs and battlements are under snow.",
        ptBR: "A cidade é feita de tábuas envelhecidas e pedra de verdade em todos os mapas, com telhados mais escuros e gastos e pano desbotado nas barracas do mercado; na Tundra Congelada os telhados dela e os telhados e ameias do castelo ficam cobertos de neve.",
      },
      {
        en: "Fixed: two build sites on this map looked like black holes in the snow; they're packed snow now.",
        ptBR: "Corrigido: dois lugares de construir deste mapa pareciam buracos pretos na neve; agora são de neve batida.",
      },
    ],
  },
  {
    id: "v221",
    dateIso: "2026-12-17",
    category: "FIXES",
    title: {
      en: "Play opens the map without freezing",
      ptBR: "Jogar abre o mapa sem travar",
    },
    description: {
      en: "Clicking Play used to freeze the game for a second or more while the 3D castle, towers and creatures were prepared all at once. Now they are prepared in the background and the map opens straight away.",
      ptBR: "Clicar em Jogar travava o jogo por um segundo ou mais enquanto o castelo, as torres e os bichos em 3D eram preparados todos de uma vez. Agora eles são preparados em segundo plano e o mapa abre na hora.",
    },
    highlights: [
      {
        en: "The 3D layer compiles its shaders in parallel and sends its textures to the graphics card a few at a time before its first frame, instead of all in one go.",
        ptBR: "A camada 3D compila os shaders em paralelo e manda as texturas para a placa de vídeo aos poucos antes do primeiro quadro, em vez de tudo de uma vez.",
      },
      {
        en: "While you're on the Home page, the ground of the map you stopped on is already loaded and prepared.",
        ptBR: "Enquanto você está na página inicial, o chão do mapa em que você parou já fica carregado e preparado.",
      },
    ],
  },
  {
    id: "v220",
    dateIso: "2026-12-17",
    category: "CASTLE",
    title: {
      en: "A real castle, and real damage",
      ptBR: "Um castelo de verdade, com estragos de verdade",
    },
    description: {
      en: "The castle on every map now looks like a real stone fortress, and it breaks, burns and smokes like one as it loses HP.",
      ptBR: "O castelo de todos os mapas agora parece uma fortaleza de pedra de verdade, e quebra, pega fogo e solta fumaça como uma quando perde vida.",
    },
    highlights: [
      {
        en: "Weathered slate roofs (clay tile in the desert) instead of bright red ones, battlements in the same old stone as the walls, grey timber galleries, dark wool banners and windows lit like candles deep inside.",
        ptBR: "Telhados de ardósia envelhecida (telha de barro no deserto) no lugar dos vermelhos, ameias da mesma pedra velha das muralhas, galerias de madeira cinza, bandeiras de lã escura e janelas com luz de vela lá dentro.",
      },
      {
        en: "Every castle skin got the same treatment while keeping its own shape and colours: gold and copper roofs are old gilding dulled by weather, marble and ice are a soft weathered stone instead of paper white, and the magic glows like embers in the stone instead of neon. The glowing rings are gone: the Infernal Keep's lava ring is now broken fissures of lava in the ground, the Void Spire's rift is torn open by broken crystal, and the Obsidian Bastion's moat has no glowing line. Fixed: the Infernal Keep's and Obsidian Bastion's front walls looked missing (their stone went black); they're polished basalt and obsidian you can see now.",
        ptBR: "Todas as skins de castelo ganharam o mesmo tratamento, mantendo o formato e as cores de cada uma: os telhados de ouro e cobre viraram douração antiga gasta pelo tempo, o mármore e o gelo viraram pedra envelhecida em vez de branco-papel, e a magia brilha como brasa na pedra em vez de neon. Os anéis brilhantes saíram: o anel de lava do Infernal Keep virou fendas de lava no chão, o portal do Void Spire é rasgado por cristais partidos e o fosso do Obsidian Bastion não tem mais a linha brilhante. Corrigido: o muro da frente do Infernal Keep e do Obsidian Bastion parecia não existir (a pedra ficava preta); agora é basalto e obsidiana polidos que dá para ver.",
      },
      {
        en: "Stones knocked off by blows are real broken rock in stone colours, with a burst of dust where they break away and where they land; the bigger blocks stay as rubble for a while.",
        ptBR: "As pedras arrancadas pelos golpes são pedaços de rocha de verdade, na cor da pedra, com nuvem de poeira onde se soltam e onde caem; os blocos maiores ficam no chão como entulho por um tempo.",
      },
      {
        en: "From 75% HP a window catches fire and smoke rises; flames spread to the towers and roofs as it gets worse, with smoke columns drifting in the wind and a flickering firelight on the stone in place of the old red pulse.",
        ptBR: "A partir de 75% de vida uma janela pega fogo e sobe fumaça; as chamas se espalham pelas torres e telhados conforme piora, com colunas de fumaça levadas pelo vento e uma luz de fogo tremulando na pedra no lugar da antiga pulsação vermelha.",
      },
      {
        en: "The broken tower is a scorched, burnt-out shell inside.",
        ptBR: "A torre quebrada fica chamuscada e queimada por dentro, só a casca.",
      },
    ],
  },
  {
    id: "v219",
    dateIso: "2026-12-17",
    category: "INTERFACE",
    title: {
      en: "Bestiary: every creature's picture, framed, and where to find it",
      ptBR: "Bestiário: a figura de cada bicho, com moldura, e onde encontrá-lo",
    },
    description: {
      en: "The Bestiary inside the game now shows every creature's and boss's picture (they weren't showing), in a frame that lights up in the metal of the star you've earned, and tells you where each one can be found.",
      ptBR: "O Bestiário dentro do jogo agora mostra a figura de cada bicho e chefe (elas não estavam aparecendo), numa moldura que acende no metal da estrela conquistada, e diz onde cada um pode ser encontrado.",
    },
    highlights: [
      {
        en: "Fixed: creature and boss pictures were invisible in the in-game Bestiary, the star medal and the hunt banner.",
        ptBR: "Corrigido: as figuras dos bichos e chefes não apareciam no Bestiário do jogo, na medalha de estrela e no aviso de caçada.",
      },
      {
        en: "Each picture sits in a frame with a light running around its edge in bronze, silver or gold, by the star you've earned; gold also throws sparks.",
        ptBR: "Cada figura fica numa moldura com uma luz correndo pela borda em bronze, prata ou ouro, conforme a estrela conquistada; o ouro ainda solta faíscas.",
      },
      {
        en: "Creatures and bosses you haven't met yet show as a silhouette with a pale rim, and every card says which region it is found in.",
        ptBR: "Bichos e chefes que você ainda não encontrou aparecem como silhueta com contorno claro, e cada cartão diz em que região ele aparece.",
      },
    ],
  },
  {
    id: "v218",
    dateIso: "2026-12-17",
    category: "ITEMS",
    title: {
      en: "Items on display and a Forge with up to 5 anvils",
      ptBR: "Itens em vitrine e Forja com até 5 bigornas",
    },
    description: {
      en: "Items now look like real objects, lit in the colour of their rarity with a light running around their border and sparks around them, Mythics above all. And the Forge can now work on several items at once.",
      ptBR: "Os itens agora parecem objetos de verdade, iluminados na cor da raridade, com uma luz correndo pela borda e faíscas em volta, e os Míticos acima de todos. E a Forja agora trabalha em vários itens ao mesmo tempo.",
    },
    highlights: [
      {
        en: "Inventory tiles show the item much bigger, with engraved corner brackets, the name in its rarity's colour and that copy's quality (80% and up in gold).",
        ptBR: "Os quadrados do inventário mostram o item bem maior, com cantoneiras gravadas, o nome na cor da raridade e a qualidade daquela cópia (de 80% para cima em dourado).",
      },
      {
        en: "Every rarity has a light running around its border and sparks drifting up, from a faint glint on Common items to faster, brighter light the rarer it gets.",
        ptBR: "Toda raridade tem uma luz correndo pela borda e faíscas subindo, de um brilho discreto nos itens Comuns até uma luz mais rápida e forte quanto mais raro o item.",
      },
      {
        en: "Mythic items are in a class of their own: light rays turning behind them, a red and a gold light racing around the border in opposite directions, red and gold embers, a pulsing glow and a golden shine passing over their name.",
        ptBR: "Os itens Míticos são de outra categoria: raios de luz girando atrás deles, uma luz vermelha e outra dourada correndo pela borda em sentidos opostos, brasas vermelhas e douradas, um brilho pulsando e um reflexo dourado passando pelo nome.",
      },
      {
        en: "Opening an item shows it large in a lit showcase with the same effects; the rarity badge is easier to read.",
        ptBR: "Ao abrir um item, ele aparece grande numa vitrine iluminada com os mesmos efeitos, e a etiqueta de raridade ficou mais fácil de ler.",
      },
      {
        en: "The Hourglass of the Immortal and the Eternal Sand have new painted art, matching the other items.",
        ptBR: "A Ampulheta do Imortal e a Areia Eterna ganharam arte pintada nova, no mesmo estilo dos outros itens.",
      },
      {
        en: "Forge: buy more anvils to forge up to 5 items at the same time. Each one is permanent and paid with Purchased Gems: the 2nd costs 250, the 3rd 450, the 4th 750 and the 5th 1,200. Every item still costs its full materials and time.",
        ptBR: "Forja: compre mais bigornas para forjar até 5 itens ao mesmo tempo. Cada uma é permanente e paga com Gemas Compradas: a 2ª custa 250, a 3ª 450, a 4ª 750 e a 5ª 1.200. Cada item continua custando todos os materiais e o tempo.",
      },
    ],
  },
  {
    id: "v217",
    dateIso: "2026-12-17",
    category: "CONTENT",
    title: {
      en: "You can see the monsters taking the hits",
      ptBR: "Dá para ver os bichos apanhando",
    },
    description: {
      en: "Every blow that lands now shows on the monster: its body flashes with the light of the element that hit it and it jolts back, and the last drawn circles on the map became soft light.",
      ptBR: "Cada golpe que acerta agora aparece no bicho: o corpo acende com a luz do elemento que bateu e ele dá um tranco para trás, e os últimos círculos desenhados no mapa viraram luz suave.",
    },
    highlights: [
      {
        en: "3D monsters (elites, mini-bosses and bosses) flash orange for Inferno, icy blue for Frostborn, violet for Stormcaller and warm white for Ironwood, and their torso and head whip back with each blow; critical hits shake them harder.",
        ptBR: "Os bichos 3D (elites, mini-chefes e chefes) acendem laranja no Inferno, azul-gelo no Frostborn, roxo no Stormcaller e branco quente no Ironwood, e o tronco e a cabeça jogam para trás a cada golpe; o crítico sacode mais forte.",
      },
      {
        en: "Heavy bodies barely rock: a boss shrugs a blow off, a small monster is knocked back.",
        ptBR: "Corpos pesados mal balançam: o chefe aguenta o golpe, o bicho pequeno é jogado para trás.",
      },
      {
        en: "Regular monsters flinch further and flash brighter when hit, for a little longer.",
        ptBR: "Os bichos comuns recuam mais e acendem mais forte ao levar o golpe, por um instante a mais.",
      },
      {
        en: "The orange ring under bosses and elites is now a soft glow on the ground, and the freeze, portal and other ground bursts are soft light instead of outlined circles.",
        ptBR: "O anel laranja embaixo de chefes e elites virou uma luz suave no chão, e o congelamento, o portal e os outros estouros no chão agora são luz suave em vez de círculos com contorno.",
      },
    ],
  },
  {
    id: "v216",
    dateIso: "2026-12-17",
    category: "CONTENT",
    title: {
      en: "Boss entrances, living water and shots that light up the map",
      ptBR: "Entrada dos chefes, água viva e tiros que iluminam o mapa",
    },
    description: {
      en: "Region bosses now arrive like an event, the ground keeps a mark of how each monster died, the water ponds move, and shots glow on the ground even in daylight.",
      ptBR: "Os chefes de região agora chegam como um evento, o chão guarda a marca de como cada bicho morreu, as poças de água se mexem e os tiros brilham no chão até de dia.",
    },
    highlights: [
      {
        en: "When a region boss arrives, black cinema bars close in and its name lands big on screen; where it steps in, lightning crashes down, the ground splits with glowing cracks, fire and embers burst out of them and rocks and dust fly.",
        ptBR: "Quando o chefe de região chega, faixas pretas de cinema fecham a tela e o nome dele aparece grande; onde ele pisa, caem raios, o chão racha com fendas brilhando, fogo e brasas saem delas e voam pedras e poeira.",
      },
      {
        en: "Kill marks on the ground depend on the element: burnt with embers (Inferno), a white frost patch (Frostborn), a violet lightning scar (Stormcaller) or churned dirt (Ironwood).",
        ptBR: "A marca no chão depende do elemento: queimado com brasas (Inferno), mancha branca de geada (Frostborn), cicatriz roxa de raio (Stormcaller) ou terra revirada (Ironwood).",
      },
      {
        en: "The water ponds of the Floating Isles, the Crystal Sea and the Leviathan Coast now shimmer with drifting wavelets and glints of light.",
        ptBR: "As poças de água das Ilhas Flutuantes, do Mar de Cristal e da Costa do Leviatã agora brilham, com marolas correndo e reflexos de luz.",
      },
      {
        en: "No more drawn circles: the rings that flashed on hits, combos and boss arrivals are gone, and building or upgrading a tower now gives a soft glow instead; fire deaths have more realistic, flickering flames.",
        ptBR: "Chega de círculos desenhados: os anéis que piscavam nos golpes, nos combos e na chegada dos chefes saíram, e construir ou melhorar uma torre agora dá um brilho suave; as mortes por fogo têm chamas mais realistas, que tremulam.",
      },
      {
        en: "Shots cast a soft glow of their element on the ground during the day too, not just at night.",
        ptBR: "Os tiros jogam um brilho suave da cor do elemento no chão também de dia, não só à noite.",
      },
    ],
  },
  {
    id: "v215",
    dateIso: "2026-12-17",
    category: "CONTENT",
    title: {
      en: "Deaths by element, new damage numbers and a castle that shows its wounds",
      ptBR: "Mortes por elemento, números de dano novos e um castelo que mostra o estrago",
    },
    description: {
      en: "How a monster dies now depends on what killed it, damage numbers take the colour of the tower that dealt them, and the castle visibly burns and crumbles as it loses HP.",
      ptBR: "O jeito que o monstro morre agora depende do que o matou, os números de dano ganham a cor da torre que causou o dano, e o castelo queima e desmorona à vista conforme perde vida.",
    },
    highlights: [
      {
        en: "Inferno burns it away in flames, embers and ash; Frostborn shatters it into flying ice; Stormcaller electrocutes it with crackling arcs and sparks; Ironwood knocks it down in dust and debris.",
        ptBR: "O Inferno queima o bicho em chamas, brasas e cinzas; o Frostborn estilhaça em cacos de gelo; o Stormcaller eletrocuta com arcos e faíscas; o Ironwood derruba com poeira e destroços.",
      },
      {
        en: "Damage numbers have a thick outline and a drop shadow so they read over anything, coloured by element; critical hits pop in gold with a \"!\".",
        ptBR: "Os números de dano têm contorno grosso e sombra, para ler em cima de qualquer coisa, na cor do elemento; o crítico salta em dourado com um \"!\".",
      },
      {
        en: "The castle's cracks no longer heal past the HP it has really lost, its stone darkens with soot, stones come loose and fall, the roofs burn with columns of smoke, and at critical HP a red glow throbs through it.",
        ptBR: "As rachaduras do castelo não se fecham mais além da vida que ele realmente perdeu, a pedra escurece de fuligem, pedras se soltam e caem, os telhados pegam fogo com colunas de fumaça e, com a vida crítica, uma luz vermelha pulsa por dentro dele.",
      },
    ],
  },
  {
    id: "v214",
    dateIso: "2026-12-17",
    category: "SYSTEMS",
    title: {
      en: "The Bestiary now pays along the way",
      ptBR: "O Bestiário agora recompensa no caminho",
    },
    description: {
      en: "Filling the Bestiary used to pay only at the very end. Now every star pays on the spot, each star reveals more of the creature's file, and three new bounties arrive every week.",
      ptBR: "Completar o Bestiário só pagava no final. Agora cada estrela dá prêmio na hora, cada estrela revela mais da ficha do bicho, e chegam três contratos novos toda semana.",
    },
    highlights: [
      {
        en: "Every bronze, silver and gold star of a creature or boss pays Gold, Gem Shards or forge materials, announced in the battle with a medal card.",
        ptBR: "Cada estrela de bronze, prata e ouro de um bicho ou chefe paga Ouro, Fragmentos ou materiais da Forja, com um cartão de medalha na própria partida.",
      },
      {
        en: "Tap a creature or boss to open its file: the bronze star reveals its description and weakness (bosses: their ability), silver its numbers, and gold its story — or, for bosses, the boss itself in motion as a hunter's trophy.",
        ptBR: "Toque num bicho ou chefe para abrir a ficha: a estrela de bronze revela a descrição e a fraqueza (nos chefes, a habilidade), a de prata os números, e a de ouro a história dele — ou, nos chefes, o próprio chefe em movimento, como troféu de caçador.",
      },
      {
        en: "Weekly bounties in the Hunts tab: three contracts, the same for everyone, new every Monday. Defeats in any mode count, and finishing all three pays a bonus.",
        ptBR: "Contratos da semana na aba Caçadas: três contratos, os mesmos para todos, novos toda segunda. Derrotas em qualquer modo contam, e completar os três dá um bônus.",
      },
      {
        en: "Each file also shows what every star of that page pays.",
        ptBR: "Cada ficha também mostra o que cada estrela daquela página paga.",
      },
    ],
  },
  {
    id: "v213",
    dateIso: "2026-12-17",
    category: "BOSSES",
    title: {
      en: "Eight new boss bodies, and every boss its own",
      ptBR: "Oito corpos novos de chefe, e cada chefe com o seu",
    },
    description: {
      en: "The bosses no longer repeat bodies. Eight new monsters joined the roster, every region Boss now has a body of its own, and every Mini-Boss too, each walking in the gait that suits it.",
      ptBR: "Os chefes não repetem mais o corpo. Oito monstros novos entraram no elenco, cada Chefe de região agora tem um corpo só dele, e cada Mini-Chefe também, cada um andando do jeito que combina com ele.",
    },
    highlights: [
      {
        en: "New bodies: a frost sorceress, a hooded warlord, a horned demon, an axe-wielding executioner, a pale gladiator, a masked raider, a ghoul and a ghastly clown.",
        ptBR: "Corpos novos: uma feiticeira de gelo, um senhor da guerra encapuzado, um demônio com chifres, um carrasco com machado, um gladiador pálido, um saqueador mascarado, uma carniçal e um palhaço macabro.",
      },
      {
        en: "Every one of the 16 region Bosses and the 16 Mini-Bosses now looks different from the others.",
        ptBR: "Os 16 Chefes de região e os 16 Mini-Chefes agora têm aparências diferentes entre si.",
      },
      {
        en: "Each body walks its own way: heavy strides for the hulks and the executioner, a shambling walk for the dead, a swagger for the gladiator and the clown, a prowl for the raider and a glide for the sorceress. The clown breaks into a sprint when enraged.",
        ptBR: "Cada corpo anda do seu jeito: passos pesados para os brutamontes e o carrasco, cambaleio para os mortos-vivos, gingado para o gladiador e o palhaço, andar à espreita para o saqueador e passos leves para a feiticeira. O palhaço dispara correndo quando fica enfurecido.",
      },
      {
        en: "The new bodies download in the background during the battle, so the game loads as fast as before.",
        ptBR: "Os corpos novos baixam em segundo plano durante a partida, então o jogo carrega tão rápido quanto antes.",
      },
      {
        en: "The boss videos on the site were redone to show each boss's new body.",
        ptBR: "Os vídeos dos chefes no site foram refeitos com o corpo novo de cada um.",
      },
    ],
  },
  {
    id: "v212",
    dateIso: "2026-12-16",
    category: "CONTENT",
    title: {
      en: "Living maps: light, glow and air in every biome",
      ptBR: "Mapas vivos: luz, brilho e ar em cada bioma",
    },
    description: {
      en: "Every map now has its own atmosphere. Towers, the castle, the city and the bosses are lit in the colours of the biome, lava glows by day and lights the ground around it, and each biome has its own particles drifting through the air.",
      ptBR: "Cada mapa agora tem atmosfera própria. Torres, castelo, cidade e chefes recebem a luz e as cores do bioma, a lava brilha também de dia e ilumina o chão em volta, e cada bioma tem partículas próprias flutuando no ar.",
    },
    highlights: [
      {
        en: "3D lighting per biome: a hot orange rim in the volcano, cold blue on the tundra, violet in the abyss, gold in the temple. It follows the day and night cycle.",
        ptBR: "Luz 3D por bioma: contorno laranja quente no vulcão, azul frio na tundra, roxo no abismo, dourado no templo. Ela acompanha o ciclo de dia e noite.",
      },
      {
        en: "Particles in the air above everything: rising embers, falling snow, forest spores, blowing sand, void sparks, crystal glints and more.",
        ptBR: "Partículas no ar, por cima de tudo: brasas subindo, neve caindo, esporos na floresta, areia ao vento, faíscas do vazio, cintilações de cristal e mais.",
      },
      {
        en: "Lava, icy cracks and glowing water now shine by day too, with a pulsing halo of light on the ground around them.",
        ptBR: "Lava, rachaduras de gelo e água brilhante agora brilham também de dia, com um halo de luz pulsando no chão em volta.",
      },
      {
        en: "On computers, cloud shadows slide slowly across the open-sky maps by day.",
        ptBR: "No computador, sombras de nuvens passam devagar pelos mapas de céu aberto durante o dia.",
      },
      {
        en: "Light on performance: the particles are drawn in a single pass, and phones get half as many.",
        ptBR: "Leve no desempenho: as partículas são desenhadas de uma vez só, e o celular recebe metade delas.",
      },
    ],
  },
  {
    id: "v211",
    dateIso: "2026-12-16",
    category: "INTERFACE",
    title: {
      en: "Game Modes in the top bar, and bosses fully in frame",
      ptBR: "Modos de jogo na barra de cima e chefes inteiros no quadro",
    },
    description: {
      en: "Game Modes now has its own tab in the site's top bar, and the boss videos were redone again so every boss fits in its frame, sharper than before.",
      ptBR: "Os Modos de jogo agora têm uma aba própria na barra de cima do site, e os vídeos dos chefes foram refeitos de novo para todos caberem no quadro, mais nítidos que antes.",
    },
    highlights: [
      {
        en: "New \"Game Modes\" tab: it opens the Season page right at the game modes (Season run, Eternal, Duel and the rest).",
        ptBR: "Nova aba \"Modos de jogo\": abre a página da Season direto nos modos de jogo (Season, Eterno, Duelo e os outros).",
      },
      {
        en: "Bosses and mini-bosses no longer have feet or heads cut off or look oversized, and the videos are now 1104×768.",
        ptBR: "Chefes e mini-chefes não ficam mais com pés ou cabeça cortados nem grandes demais, e os vídeos agora têm 1104×768.",
      },
      {
        en: "On the Season page, the boss's caption now sits below the video instead of covering it.",
        ptBR: "Na página da Season, a legenda do chefe agora fica embaixo do vídeo em vez de cobrir o chefe.",
      },
      {
        en: "The top bar fits on more screen sizes.",
        ptBR: "A barra de cima cabe inteira em mais tamanhos de tela.",
      },
    ],
  },
  {
    id: "v210",
    dateIso: "2026-12-16",
    category: "INTERFACE",
    title: {
      en: "Sharp boss videos and pages that open without flashing",
      ptBR: "Chefes nítidos e páginas que abrem sem piscar",
    },
    description: {
      en: "The moving boss videos on the site were remade in much higher quality, and opening a page for the first time no longer flashes a black screen.",
      ptBR: "Os vídeos dos chefes se mexendo no site foram refeitos com qualidade bem maior, e abrir uma página pela primeira vez não pisca mais a tela de preto.",
    },
    highlights: [
      {
        en: "All 32 bosses and mini-bosses were rendered again from their 3D models at twice the resolution: sharp on phones and high-density screens, bigger in the frame and better lit.",
        ptBR: "Os 32 chefes e mini-chefes foram renderizados de novo a partir dos modelos 3D, com o dobro da resolução: nítidos no celular e em telas de alta densidade, maiores no quadro e com luz melhor.",
      },
      {
        en: "Applies to the Home, the Season screen and the Bosses page.",
        ptBR: "Vale para a Home, a tela da Temporada e a página de Chefes.",
      },
      {
        en: "When a page is still loading, the current one stays on screen with a thin gold bar at the top, instead of a black screen. Pages are also fetched quietly in advance.",
        ptBR: "Quando uma página ainda está carregando, a atual continua na tela com uma barrinha dourada no topo, em vez da tela preta. As páginas também são baixadas antes, em segundo plano.",
      },
      {
        en: "Fixed: on phones, the boss lists further down the Bosses page could stay invisible.",
        ptBR: "Corrigido: no celular, as listas de chefes mais abaixo na página de Chefes podiam ficar invisíveis.",
      },
    ],
  },
  {
    id: "v209",
    dateIso: "2026-12-16",
    category: "BOSSES",
    title: {
      en: "A warning when the Boss hurts your towers",
      ptBR: "Aviso quando o Chefe prejudica suas torres",
    },
    description: {
      en: "Whenever the main Boss stuns, strikes, freezes, burns, curses or knocks down one of your towers, you now get a clear warning right away, and the tower is marked on the map.",
      ptBR: "Sempre que o Chefe principal atordoa, golpeia, congela, queima, amaldiçoa ou derruba uma torre sua, agora aparece um aviso claro na hora, e a torre fica marcada no mapa.",
    },
    highlights: [
      {
        en: "The warning says what happened, to which tower, how much life it has left and how long the effect lasts.",
        ptBR: "O aviso diz o que aconteceu, com qual torre, quanta vida ela ainda tem e quanto tempo dura o efeito.",
      },
      {
        en: "Each tower that was hit gets a red badge with \"!\" and a ring on the map for a few seconds, visible above everything.",
        ptBR: "Cada torre atingida ganha no mapa um escudo vermelho com \"!\" e um anel por alguns segundos, visível por cima de tudo.",
      },
      {
        en: "\"Show the tower\" selects it, and \"Repair\" fixes it right from the warning with run Gold.",
        ptBR: "\"Mostrar a torre\" seleciona a torre, e \"Consertar\" arruma ela direto do aviso com o Ouro da partida.",
      },
    ],
  },
  {
    id: "v208",
    dateIso: "2026-12-16",
    category: "INTERFACE",
    title: {
      en: "The Pass in battle, and brighter battle buttons",
      ptBR: "O Passe dentro da partida e botões mais bonitos",
    },
    description: {
      en: "You can now open the Season Pass in the middle of a run and claim your rewards without leaving the fight. The battle buttons were redone too, each with its own color.",
      ptBR: "Agora dá para abrir o Passe da Temporada no meio da partida e pegar as recompensas sem sair da luta. Os botões da partida também foram refeitos, cada um com a sua cor.",
    },
    highlights: [
      {
        en: "New golden Pass button in the battle bar. It shines and shows how many rewards are waiting when there is something to claim.",
        ptBR: "Novo botão dourado do Passe na barra da partida. Ele brilha e mostra quantas recompensas estão esperando quando há algo para pegar.",
      },
      {
        en: "Claim one level or all of them at once. What you claim goes straight into your run and is kept.",
        ptBR: "Pegue um nível ou todos de uma vez. O que você pega entra direto na partida e fica guardado.",
      },
      {
        en: "Every claim gets a celebration: a burst of golden light with your rewards rising out of it.",
        ptBR: "Cada resgate tem uma comemoração: um clarão dourado com as recompensas subindo dele.",
      },
      {
        en: "The fight keeps going while the panel is open.",
        ptBR: "A luta continua enquanto o painel está aberto.",
      },
      {
        en: "Battle buttons now have a tinted body and border in the color of what they do, so each one is easy to spot.",
        ptBR: "Os botões da partida agora têm fundo e borda na cor da sua função, então cada um é fácil de achar.",
      },
    ],
  },
  {
    id: "v207",
    dateIso: "2026-12-16",
    category: "FIXES",
    title: {
      en: "Smoother Battles: No More Hitches, Shots Always on Top",
      ptBR: "Batalhas mais lisas: sem engasgos e tiros sempre por cima",
    },
    description: {
      en: "A big round against freezes: placing and upgrading towers no longer stalls, long matches no longer get heavier over time, and tower shots stay visible over everything on the map, lava included.",
      ptBR: "Uma rodada grande contra travamentos: colocar e subir torres não engasga mais, partidas longas não ficam mais pesadas com o tempo e os tiros das torres ficam visíveis por cima de tudo no mapa, inclusive a lava.",
    },
    highlights: [
      {
        en: "The graphics for every tower look, upgrade stage, creature and top item are now prepared in the background as the battle loads, so placing a tower or reaching a new stage no longer freezes the game for a moment.",
        ptBR: "Os gráficos de cada visual de torre, estágio de upgrade, monstro e item do topo agora são preparados em segundo plano enquanto a batalha carrega, então colocar uma torre ou chegar a um estágio novo não congela mais o jogo por um instante.",
      },
      {
        en: "Fixed graphics-memory leaks that made long matches heavier and heavier, mainly the ice on creatures frozen by Frostborn, boss armour and upgraded towers' rune circles.",
        ptBR: "Corrigidos vazamentos de memória gráfica que deixavam partidas longas cada vez mais pesadas, principalmente o gelo dos monstros congelados pela Frostborn, a armadura dos chefes e os círculos de runas das torres evoluídas.",
      },
      {
        en: "The automatic quality control no longer lowers the resolution because of a single hiccup. It only steps in if the game stays slow for a few seconds.",
        ptBR: "O controle automático de qualidade não baixa mais a resolução por causa de um único engasgo. Ele só age se o jogo ficar lento por alguns segundos.",
      },
      {
        en: "On computers the battlefield no longer drops to a lower frame rate between waves, so the tower preview follows the mouse smoothly (phones keep the cooler rate).",
        ptBR: "No computador, o campo de batalha não cai mais para menos quadros entre as ondas, então a prévia da torre acompanha o mouse sem atraso (no celular continua o modo mais fresco).",
      },
      {
        en: "Shots, impacts, blasts, damage numbers, health bars and loot are now drawn above the 3D layer, so rocks, trees and lava pools can no longer hide them.",
        ptBR: "Tiros, impactos, explosões, números de dano, barras de vida e itens que caem agora aparecem acima da camada 3D, então pedras, árvores e poças de lava não escondem mais nada disso.",
      },
    ],
  },
  {
    id: "v206",
    dateIso: "2026-12-16",
    category: "TOWERS",
    title: {
      en: "Every Tower's Level, Right Beside It",
      ptBR: "O nível de cada torre, bem ao lado dela",
    },
    description: {
      en: "Each tower now shows its level on a clear shield next to its base, always in front so the tower itself never hides it.",
      ptBR: "Cada torre agora mostra o nível num escudo bem visível ao lado da base, sempre na frente, para a própria torre nunca esconder.",
    },
    highlights: [
      {
        en: "The shield's rim shows the stage at a glance: bronze, silver from level 20, gold from 40 and glowing gold at the maximum level.",
        ptBR: "A borda do escudo mostra o estágio de relance: bronze, prata a partir do nível 20, ouro a partir do 40 e ouro brilhante no nível máximo.",
      },
      {
        en: "A band in the tower's own colour sits on top of the shield, and the selected tower's shield grows a little.",
        ptBR: "Uma faixa na cor da torre fica no topo do escudo, e o escudo da torre selecionada aumenta um pouco.",
      },
    ],
  },
  {
    id: "v205",
    dateIso: "2026-12-16",
    category: "FIXES",
    title: {
      en: "The Screen Never Shakes Anymore",
      ptBR: "A tela não treme mais em nenhum momento",
    },
    description: {
      en: "The last moments that still shook the map are gone, so the battlefield stays perfectly still during combat.",
      ptBR: "Os últimos momentos que ainda faziam o mapa tremer foram removidos, e o campo de batalha fica totalmente firme durante o combate.",
    },
    highlights: [
      {
        en: "No more shake when a boss or elite strikes a tower, when a creature reaches the castle, or when a boss arrives.",
        ptBR: "Sem tremor quando um chefe ou elite golpeia uma torre, quando um monstro chega ao castelo ou quando um chefe entra.",
      },
      {
        en: "Those moments keep their impact bursts, flashes and sounds, so you still feel every hit.",
        ptBR: "Esses momentos continuam com explosões de impacto, brilhos e sons, então você ainda sente cada golpe.",
      },
    ],
  },
  {
    id: "v204",
    dateIso: "2026-12-15",
    category: "CONTENT",
    title: {
      en: "Townsfolk Cross Safely, Bird Shadows Match the Birds",
      ptBR: "Moradores atravessam com cuidado e sombra dos pássaros no formato certo",
    },
    description: {
      en: "The little people of your city no longer wander onto the road or freeze in the middle of it. They wait at the roadside and only cross when no creature is coming. Flying birds now cast a shadow in their own shape.",
      ptBR: "Os moradores da sua cidade não entram mais na estrada à toa nem ficam travados no meio dela. Eles esperam na beira e só atravessam quando não vem nenhum monstro. Os pássaros voando agora projetam uma sombra com o mesmo formato deles.",
    },
    highlights: [
      {
        en: "A villager whose way crosses the road stops at the curb, looks up and down the road, and crosses straight over only once it is clear, giving bosses even more room.",
        ptBR: "Quem precisa atravessar para na beira, olha para os dois lados e só atravessa reto quando a estrada está livre, com distância ainda maior quando é um chefe.",
      },
      {
        en: "A creature showing up mid-crossing sends them running to the nearer side. Anyone caught on the road gets off it, and someone who stops making progress picks another way.",
        ptBR: "Se um monstro aparecer no meio da travessia, o morador corre para o lado mais perto. Quem estiver na estrada sai dela, e quem parar de avançar escolhe outro caminho.",
      },
      {
        en: "Most strolls now stay on their own side of the road, and townsfolk keep their pace when the game runs at a lower frame rate.",
        ptBR: "A maioria dos passeios agora fica do mesmo lado da estrada, e os moradores mantêm o ritmo mesmo quando o jogo roda com menos quadros por segundo.",
      },
      {
        en: "Bird and bat shadows on the ground are the same wing shape as the animal above, flapping with it, instead of a plain oval.",
        ptBR: "A sombra dos pássaros e morcegos no chão tem o mesmo formato de asa do bicho no céu e bate junto com ele, em vez de uma oval simples.",
      },
    ],
  },
  {
    id: "v203",
    dateIso: "2026-12-15",
    category: "BOSSES",
    title: {
      en: "Every Boss Leaves Its Own Real Tracks",
      ptBR: "Cada chefe deixa as próprias pegadas, de verdade",
    },
    description: {
      en: "The tracks bosses, mini-bosses and elites leave now match the feet each one really has, and they fall like a real walk: left and right in turn, a full stride apart, without smearing into a streak.",
      ptBR: "As pegadas que chefes, mini-chefes e elites deixam agora combinam com os pés que cada um realmente tem, e caem como uma caminhada de verdade: esquerda e direita alternadas, um passo inteiro de distância, sem virar um borrão.",
    },
    highlights: [
      {
        en: "Nine different prints, one per body: a beast's clawed paw, a giant bare foot, a lean clawed foot, a bare foot with long toes, a lugged combat boot, a strapped sandal, a sneaker's wavy tread and a huge round-toed shoe.",
        ptBR: "Nove pegadas diferentes, uma para cada corpo: pata de fera com garras, pé gigante descalço, pé magro com garras, pé descalço de dedos longos, bota militar com cravos, sandália de tiras, solado ondulado de tênis e um sapatão de bico redondo.",
      },
      {
        en: "Each print is sized to its creature's foot, turns slightly outward like a real step, and is deeper at the heel, with soil pushed up in front of the toes.",
        ptBR: "Cada pegada tem o tamanho do pé da criatura, vira levemente para fora como num passo real e é mais funda no calcanhar, com a terra empurrada à frente dos dedos.",
      },
      {
        en: "The walk now keeps pace with the ground: feet stay where they land instead of sliding, so the big bosses take slow, heavy steps.",
        ptBR: "A caminhada agora acompanha o chão: o pé fica onde pisou em vez de deslizar, então os chefes grandes dão passos lentos e pesados.",
      },
      {
        en: "Only the heaviest giants crack the ground, and the cracks are fine hairlines instead of drawn stars.",
        ptBR: "Só os gigantes mais pesados racham o chão, e as rachaduras são finas, em vez de estrelas desenhadas.",
      },
    ],
  },
  {
    id: "v202",
    dateIso: "2026-12-09",
    category: "ITEMS",
    title: {
      en: "Epic, Legendary and Mythic Items Worth Hunting",
      ptBR: "Itens Épicos, Lendários e Míticos que valem a caça",
    },
    description: {
      en: "The top items got much stronger and each one now has its own power and look on the map. Every rarity is a clear step up from the one below, and a Legendary or Mythic can no longer come out weak.",
      ptBR: "Os itens mais raros ficaram bem mais fortes, e os do topo ganharam poder próprio e visual no mapa. Cada raridade agora é um salto claro em relação à de baixo, e um Lendário ou Mítico não sai mais fraco.",
    },
    highlights: [
      {
        en: "Crown of the Hollow King (Mythic): +35% damage, +25% vs bosses, +12% attack speed, and an aura that gives every tower around it +10% damage. A gold crown floats over the tower and a soft golden glow on the ground shows how far the aura reaches.",
        ptBR: "Coroa do Rei Oco (Mítico): +35% de dano, +25% em chefes, +12% de velocidade e uma aura que dá +10% de dano a todas as torres em volta. Uma coroa de ouro flutua sobre a torre e um brilho dourado no chão mostra até onde a aura chega.",
      },
      {
        en: "Warden's Eye (Legendary): +20% crit chance, +15% attack speed, and every 5 hits it marks the target: for 3 seconds it takes +25% damage from all your towers. An amber eye watches over the tower and marked enemies glow violet.",
        ptBR: "Olho do Guardião (Lendário): +20% de crítico, +15% de velocidade e, a cada 5 acertos, marca o alvo: por 3 segundos ele leva +25% de dano de todas as suas torres. Um olho de âmbar vigia sobre a torre e o inimigo marcado brilha em violeta.",
      },
      {
        en: "Hollow Sigil (Epic) now gives +10% damage and +25% vs bosses. The Eternal ranking relics also went up: Hourglass of the Immortal +14% damage, +15% vs bosses, +10% speed; Eternal Sand +9% damage, +10% crit.",
        ptBR: "Sigilo Oco (Épico) agora dá +10% de dano e +25% em chefes. As relíquias do ranking Eterno também subiram: Ampulheta do Imortal +14% de dano, +15% em chefes, +10% de velocidade; Areia Eterna +9% de dano, +10% de crítico.",
      },
      {
        en: "Legendary and Mythic copies now roll between 85% and 125% of their listed values (was 60%–140%), so the weakest Mythic still beats the best Legendary. Copies whose old roll falls outside the new range use the listed value.",
        ptBR: "Cópias Lendárias e Míticas agora sorteiam entre 85% e 125% do valor listado (antes 60%–140%), então o Mítico mais fraco ainda supera o melhor Lendário. Cópias cujo sorteio antigo ficou fora da nova faixa passam a usar o valor listado.",
      },
    ],
  },
  {
    id: "v201",
    dateIso: "2026-12-09",
    category: "SYSTEMS",
    title: {
      en: "Terms of Use and Fairer Item Prices",
      ptBR: "Termos de uso e preços de item mais justos",
    },
    description: {
      en: "The site now has a Terms of Use page with the game's rules in plain words, including how selling items for money outside the game works. The minimum price for trading or auctioning an item now follows how hard it really is to get.",
      ptBR: "O site agora tem uma página de Termos de uso com as regras do jogo em palavras simples, incluindo como fica a venda de itens por dinheiro fora do jogo. O preço mínimo para trocar ou leiloar um item agora acompanha o quanto ele é difícil de conseguir.",
    },
    highlights: [
      {
        en: "New Terms page, linked at the bottom of the Home: accounts, Gems and refunds, trading, fair play and contact.",
        ptBR: "Nova página de Termos, com link no rodapé da Home: conta, Gemas e reembolso, trocas, jogo limpo e contato.",
      },
      {
        en: "Items sold for money outside the game are delivered through the in-game Trade, under the same rules as any trade. The game doesn't broker or guarantee those deals.",
        ptBR: "Itens vendidos por dinheiro fora do jogo são entregues pela Troca do jogo, com as mesmas regras de qualquer troca. O jogo não intermedeia nem garante esses negócios.",
      },
      {
        en: "New minimum prices in Purchased Gems: Rare 150, Epic 400, Legendary 1,000 and Mythic 3,000 (Common and Uncommon stay at 20 and 50), with listing fees adjusted to match. Trading and the Marketplace open with the game's servers.",
        ptBR: "Novos preços mínimos em Gemas Compradas: Raro 150, Épico 400, Lendário 1.000 e Mítico 3.000 (Comum e Incomum continuam 20 e 50), com as taxas de anúncio ajustadas junto. A Troca e o Mercado abrem com os servidores do jogo.",
      },
    ],
  },
  {
    id: "v200",
    dateIso: "2026-12-08",
    category: "CONTENT",
    title: {
      en: "A New Look for the Duel Arenas",
      ptBR: "Visual novo das arenas do Duelo",
    },
    description: {
      en: "The Duel arenas got a finished, professional look: a paved stone road, carved tower pads with gold trim, brighter light and clear colours for each side — in HORDE NOVA's dark-and-gold style.",
      ptBR: "As arenas do Duelo ganharam um acabamento profissional: caminho calçado em pedra, plataformas de torre esculpidas com borda dourada, luz mais viva e cores claras para cada lado — no estilo escuro e dourado do HORDE NOVA.",
    },
    highlights: [
      {
        en: "The road is paved with cobbles and curbs, with a faint rune vein down the middle; the tower spots are carved hex pads with an engraved rune ring, and your empty ones glow with a small crystal.",
        ptBR: "O caminho é calçado com pedras e meio-fio, com uma veia de runas bem leve no meio; os lugares de torre são plataformas em hexágono com anel de runas gravado, e os seus vazios brilham com um pequeno cristal.",
      },
      {
        en: "Your creatures, towers and castle stand on gold rings and the opponent's on crimson rings, with health bars in the same colours and a soft shadow under everything.",
        ptBR: "Suas criaturas, torres e castelo ficam sobre anéis dourados e os do adversário sobre anéis carmim, com barras de vida nas mesmas cores e uma sombra suave embaixo de tudo.",
      },
      {
        en: "With the phone upright, the arena has a gold frame and a crossed-swords medallion between the two lanes.",
        ptBR: "Com o celular em pé, a arena tem moldura dourada e um medalhão de espadas cruzadas entre as duas estradas.",
      },
    ],
  },
  {
    id: "v199",
    dateIso: "2026-12-08",
    category: "INTERFACE",
    title: {
      en: "The Duel With the Phone Upright",
      ptBR: "O Duelo com o celular em pé",
    },
    description: {
      en: "With the phone upright the Duel no longer squeezes both arenas into a thin strip: the opponent's arena sits on top and yours below, as wide as the screen and seen closer, with a low card hand at the bottom.",
      ptBR: "Com o celular em pé, o Duelo não espreme mais as duas arenas numa faixa fina: a arena do adversário fica em cima e a sua embaixo, na largura da tela e vistas mais de perto, com a mão de cartas baixa embaixo.",
    },
    highlights: [
      {
        en: "Each arena shows without the outer forest, so the road, the portal and the castle look bigger; a small tag says whose arena is whose.",
        ptBR: "Cada arena aparece sem a floresta das bordas, então o caminho, o portal e o castelo ficam maiores; uma etiqueta pequena mostra de quem é cada arena.",
      },
      {
        en: "Your four cards and the next one sit in one row, with the mana as a long bar under them; chat and Surrender became small buttons in the corners.",
        ptBR: "As suas quatro cartas e a próxima ficam numa linha, com a mana numa barra comprida embaixo; o chat e o Desistir viraram botões pequenos nos cantos.",
      },
      {
        en: "Tapping a tower spot or aiming a spell lands exactly where you touch. With the phone lying down and on computers the Duel is unchanged.",
        ptBR: "Tocar num lugar de torre ou mirar um feitiço cai exatamente onde você toca. Com o celular deitado e no computador o Duelo continua igual.",
      },
    ],
  },
  {
    id: "v198",
    dateIso: "2026-12-08",
    category: "INTERFACE",
    title: {
      en: "No More Screen Shake When Monsters Get Hit",
      ptBR: "A tela não treme mais quando os monstros levam dano",
    },
    description: {
      en: "Hitting monsters no longer shakes the screen — not on critical hits, Specials, Elite or Mini-Boss kills or big kill streaks. Hits keep their flashes and sparks.",
      ptBR: "Acertar os monstros não faz mais a tela tremer — nem em acerto crítico, Especial, morte de Elite ou Mini-Chefe ou sequência de abates. Os acertos continuam com os brilhos e as faíscas.",
    },
    highlights: [
      {
        en: "Applies to the regular battle and to the Colossus fight.",
        ptBR: "Vale para a partida normal e para a luta do Colosso.",
      },
      {
        en: "The short shake stays only for a boss arriving and for blows on your castle and towers.",
        ptBR: "O tremor curto fica só na chegada de um chefe e nos golpes contra o seu castelo e as suas torres.",
      },
    ],
  },
  {
    id: "v197",
    dateIso: "2026-12-08",
    category: "INTERFACE",
    title: {
      en: "Full Screen With the Phone Lying Down: the Whole Arena",
      ptBR: "Tela cheia com o celular deitado: a arena inteira",
    },
    description: {
      en: "In full screen with the phone lying down, the arena now shows whole and as big as the screen height allows, with nothing over its top edge.",
      ptBR: "Em tela cheia com o celular deitado, a arena agora aparece inteira e do maior tamanho que a altura da tela permite, sem nada por cima da parte de cima.",
    },
    highlights: [
      {
        en: "The game info (phase, castle life, gold, status and speed) and the buttons moved to a slim rail on the left; the towers and Specials stay in the column on the right.",
        ptBR: "As informações (fase, vida do castelo, ouro, situação e velocidade) e os botões foram para uma coluna fina à esquerda; as torres e os Especiais continuam na coluna da direita.",
      },
      {
        en: "The few controls left over the map became small icons in its corners.",
        ptBR: "Os poucos controles que ficam sobre o mapa viraram ícones pequenos nos cantos.",
      },
      {
        en: "With the phone upright, the top bar is shorter and its buttons are icons, so the map gets more room.",
        ptBR: "Com o celular em pé, a barra de cima ficou mais baixa e os botões viraram ícones, dando mais espaço ao mapa.",
      },
    ],
  },
  {
    id: "v196",
    dateIso: "2026-12-08",
    category: "INTERFACE",
    title: {
      en: "Phones Run Cooler",
      ptBR: "O celular esquenta menos",
    },
    description: {
      en: "On phones the battle now does much less work every frame, so the game heats the phone less and runs smoother — the 3D stays.",
      ptBR: "No celular a partida agora faz muito menos trabalho a cada quadro, então o jogo esquenta menos o aparelho e roda mais liso — o 3D continua.",
    },
    highlights: [
      {
        en: "The ground, its scenery and its colour are drawn once and reused, instead of being repainted with several full-screen colour passes every frame.",
        ptBR: "O chão, o cenário e a cor do mapa são desenhados uma vez e reaproveitados, em vez de serem repintados com várias camadas de cor na tela inteira a cada quadro.",
      },
      {
        en: "Between waves, with nothing moving on the map, the game draws far fewer frames until something happens; any touch brings the full speed back at once.",
        ptBR: "Entre as ondas, sem nada se mexendo no mapa, o jogo desenha bem menos quadros até algo acontecer; qualquer toque volta a velocidade cheia na hora.",
      },
      {
        en: "Phones show about half the effect particles, fewer 3D monsters at once, a slightly lighter map resolution and no screen-wide mist, sun rays, footprints or dusk wash.",
        ptBR: "No celular aparecem cerca de metade das partículas de efeito, menos monstros 3D ao mesmo tempo, uma resolução de mapa um pouco mais leve e sem névoa, raios de sol, pegadas e luz de entardecer na tela inteira.",
      },
    ],
  },
  {
    id: "v195",
    dateIso: "2026-12-08",
    category: "BALANCE",
    title: {
      en: "The Garrison Costs More and Hits Harder",
      ptBR: "Guarnição mais cara e mais forte",
    },
    description: {
      en: "Training the castle's soldiers is now a real investment: each level costs much more Gold, and the garrison hits much harder and reaches farther.",
      ptBR: "Treinar os soldados do castelo agora é um investimento de verdade: cada nível custa muito mais ouro, e a Guarnição bate muito mais forte e alcança mais longe.",
    },
    highlights: [
      {
        en: "Levels now cost from 800 to about 40,000 Gold (about five times more in all).",
        ptBR: "Os níveis agora custam de 800 até cerca de 40.000 de ouro (cerca de cinco vezes mais no total).",
      },
      {
        en: "Damage per level rose by 75%: a full garrison takes 7% of a boss's life every second near the gate (was 4%).",
        ptBR: "O dano por nível subiu 75%: a Guarnição completa tira 7% da vida de um chefe por segundo perto do portão (antes 4%).",
      },
      {
        en: "The archers reach farther along the road from the gate.",
        ptBR: "Os arqueiros alcançam mais longe pelo caminho a partir do portão.",
      },
    ],
  },
  {
    id: "v194",
    dateIso: "2026-12-08",
    category: "TOWERS",
    title: {
      en: "Blessed Towers Fire the Blessed Element",
      ptBR: "Com a Bênção, as torres atiram no elemento escolhido",
    },
    description: {
      en: "While an Elemental Blessing lasts, every tower's shots take that element's look and colour — fire, ice, lightning or nature — so the whole defence reads as the element you chose.",
      ptBR: "Enquanto a Bênção Elemental dura, os tiros de todas as torres ficam com o visual e a cor daquele elemento — fogo, gelo, raio ou natureza —, então a defesa inteira mostra o elemento que você escolheu.",
    },
    highlights: [
      {
        en: "Towers wearing a skin you bought (with Gems or in a bundle) keep their own shot effects.",
        ptBR: "Torres com uma skin que você comprou (com Gemas ou em pacote) continuam com os efeitos próprios dos tiros.",
      },
      {
        en: "It's only the look: the Blessing's damage bonus is unchanged and still goes to the chosen element's towers.",
        ptBR: "Muda só o visual: o bônus de dano da Bênção continua igual e vale para as torres do elemento escolhido.",
      },
    ],
  },
  {
    id: "v193",
    dateIso: "2026-12-07",
    category: "BOSSES",
    title: {
      en: "Enemies That Strike Your Towers",
      ptBR: "Inimigos que atacam as suas torres",
    },
    description: {
      en: "A new Elite hurls boulders at your towers, Mini-Bosses now strike towers too, and every boss hits in its own style. Common enemies still never touch your towers, a tower is never destroyed, and you can repair it with Gold.",
      ptBR: "Um Elite novo arremessa pedras nas suas torres, os Mini-Chefes agora também atacam torres e cada chefe golpeia do seu jeito. Os inimigos comuns continuam sem tocar nas torres, nenhuma torre é destruída e dá para reparar com ouro.",
    },
    highlights: [
      {
        en: "Elite Thrower: every other Elite wave brings an Elite that throws a boulder at the nearest tower near the road every few seconds.",
        ptBR: "Elite Arremessador: em uma onda de Elite sim, outra não, vem um Elite que arremessa uma pedra na torre mais próxima do caminho a cada poucos segundos.",
      },
      {
        en: "Every hit is announced first, with the attack's own effect gathering around the tower about to be struck: the ground trembles and dust jumps before a heavy blow, frost spirals in before ice, embers whirl up before fire and violet smoke coils before a curse.",
        ptBR: "Todo golpe é avisado antes, com o efeito do próprio ataque se juntando em volta da torre que vai ser atingida: o chão treme e a poeira pula antes do golpe pesado, o gelo gira antes do congelamento, as brasas sobem antes do fogo e a fumaça roxa se enrola antes da maldição.",
      },
      {
        en: "Bosses and Mini-Bosses hit in their own style: ice bosses freeze the tower for a moment, fire bosses leave it burning, dark bosses curse it so it attacks slower for a while, and the rest land one heavy blow.",
        ptBR: "Chefes e Mini-Chefes golpeiam do seu jeito: os de gelo congelam a torre por um momento, os de fogo deixam a torre em chamas, os sombrios amaldiçoam a torre para atacar mais devagar por um tempo, e os outros dão um golpe pesado.",
      },
      {
        en: "A badly hurt tower looks broken: it leans over, its crystals go dark and it pours smoke and sparks. A tower is never destroyed — at 0 HP it only stops for a few seconds.",
        ptBR: "Uma torre muito machucada fica com cara de quebrada: tomba para o lado, os cristais apagam e ela solta fumaça e faíscas. Nenhuma torre é destruída: com a vida zerada, ela só para por alguns segundos.",
      },
      {
        en: "Select a hurt tower and press Repair to restore its HP and put out fire, curse and ice — paid with Gold, never Gems. A golden burst rises from it and it stands straight again.",
        ptBR: "Selecione a torre machucada e toque em Reparar para recuperar a vida e tirar fogo, maldição e gelo — pago com ouro, nunca com Gemas. Sobe um brilho dourado e ela volta a ficar de pé.",
      },
    ],
  },
  {
    id: "v192",
    dateIso: "2026-12-07",
    category: "INTERFACE",
    title: {
      en: "The Site Opens Faster",
      ptBR: "O site abre mais rápido",
    },
    description: {
      en: "Pages open faster, above all from the second visit on: the browser now keeps the game's images and music instead of asking for each one again every time.",
      ptBR: "As páginas abrem mais rápido, principalmente a partir da segunda visita: o navegador agora guarda as imagens e as músicas do jogo em vez de pedir cada uma de novo toda vez.",
    },
    highlights: [
      {
        en: "Images, sounds and videos you already loaded come straight from your browser when you move between pages or come back later.",
        ptBR: "Imagens, sons e vídeos que você já carregou vêm direto do seu navegador quando você troca de página ou volta mais tarde.",
      },
      {
        en: "The Home opens lighter: the full list of News now loads on its own, after the page is up.",
        ptBR: "A Home abre mais leve: a lista completa de Novidades agora carrega à parte, depois que a página já abriu.",
      },
      {
        en: "The music tracks are about 40% smaller, so the first click no longer competes with the page for your connection.",
        ptBR: "As músicas ficaram cerca de 40% menores, então o primeiro clique não disputa mais a internet com a página.",
      },
    ],
  },
  {
    id: "v191",
    dateIso: "2026-12-07",
    category: "INTERFACE",
    title: {
      en: "A Notice When the Game Is Updated",
      ptBR: "Aviso quando o jogo é atualizado",
    },
    description: {
      en: "When a new version comes out while you are playing, a notice at the top of the screen tells you, with a button to load it, so the game never breaks on an old version.",
      ptBR: "Quando sai uma versão nova enquanto você está jogando, um aviso no topo da tela avisa, com um botão para carregar a versão nova, e o jogo não quebra numa versão antiga.",
    },
    highlights: [
      {
        en: "The game checks for new versions every few minutes and whenever you come back to its tab; the notice shows on every screen, battles included.",
        ptBR: "O jogo confere se saiu versão nova a cada poucos minutos e sempre que você volta para a aba dele; o aviso aparece em qualquer tela, inclusive na partida.",
      },
      {
        en: "\"Update now\" loads the new version with your progress saved; \"Later\" hides the notice for a few minutes.",
        ptBR: "\"Atualizar agora\" carrega a versão nova com o seu progresso salvo; \"Depois\" esconde o aviso por alguns minutos.",
      },
      {
        en: "If a screen can't open because it belonged to the old version, you get the same notice instead of a broken screen.",
        ptBR: "Se uma tela não conseguir abrir por ser da versão antiga, aparece o mesmo aviso em vez de uma tela quebrada.",
      },
    ],
  },
  {
    id: "v190",
    dateIso: "2026-12-06",
    category: "INTERFACE",
    title: {
      en: "Lighter on Notebooks",
      ptBR: "Mais leve no notebook",
    },
    description: {
      en: "The site and the battles now ask much less of computers with a modest graphics chip, like most notebooks.",
      ptBR: "O site e as partidas agora pedem bem menos de computadores com placa de vídeo simples, como a maioria dos notebooks.",
    },
    highlights: [
      {
        en: "Notebooks are recognised by their graphics chip and start on a lighter setting: plain shadows instead of soft ones, a sharper limit on resolution and fewer creatures drawn in 3D at once.",
        ptBR: "O notebook é reconhecido pela placa de vídeo e já começa numa configuração mais leve: sombras simples em vez de suaves, um limite de resolução e menos criaturas desenhadas em 3D ao mesmo tempo.",
      },
      {
        en: "Battles on computers run at up to 60 frames a second (a 120–144 Hz screen no longer draws twice as often), and automatic quality now works on computers too: if it still can't keep up, the game lowers its resolution, then the live 3D terrain, then the frame rate.",
        ptBR: "No computador a partida roda a até 60 quadros por segundo (uma tela de 120–144 Hz não desenha mais o dobro de vezes), e a qualidade automática agora vale também no computador: se ainda não der conta, o jogo baixa a resolução, depois o terreno 3D ao vivo, depois os quadros por segundo.",
      },
      {
        en: "An empty 3D layer that was drawn over every battle is gone, the Home's live battle in the background runs at 30 frames a second, and the blurred-glass effects over animated backgrounds were replaced by solid panels that look the same.",
        ptBR: "Uma camada 3D vazia que era desenhada em toda partida saiu, a batalha ao vivo no fundo da Home roda a 30 quadros por segundo, e os efeitos de vidro desfocado sobre fundos animados viraram painéis sólidos com o mesmo visual.",
      },
    ],
  },
  {
    id: "v189",
    dateIso: "2026-12-07",
    category: "ITEMS",
    title: {
      en: "Bought Items Are for Equipping, Not for Fusion",
      ptBR: "Itens comprados são para equipar, não para a Fusão",
    },
    description: {
      en: "Items that come from a purchase with real money can be equipped on your towers but no longer go into the Item Fusion, so money never buys a chance at a better item.",
      ptBR: "Itens que vêm de uma compra com dinheiro podem ser equipados nas torres, mas não entram mais na Fusão de itens, para que dinheiro nunca compre uma chance de ganhar um item melhor.",
    },
    highlights: [
      {
        en: "Store bundle items, the starter pack's item and the items of the paid Season Passes are for equipping only: they can't be fused, sold or traded. The inventory marks them as purchased and the Fusion bench doesn't let you pick them.",
        ptBR: "Os itens dos pacotes da Loja, o item do pacote inicial e os itens dos Passes pagos são só para equipar: não podem ser fundidos, vendidos nem trocados. O inventário marca esses itens como comprados e a bancada da Fusão não deixa escolhê-los.",
      },
      {
        en: "Fusion works exactly as before with every item earned by playing, including the free Season Pass track.",
        ptBR: "A Fusão continua igual com todo item ganho jogando, inclusive os da trilha grátis do Passe da Season.",
      },
      {
        en: "The Store and Pass descriptions were updated to say exactly this.",
        ptBR: "As descrições da Loja e do Passe foram atualizadas para dizer exatamente isso.",
      },
    ],
  },
  {
    id: "v188",
    dateIso: "2026-12-06",
    category: "INTERFACE",
    title: {
      en: "Smooth Phones, Still in 3D, and Full Screen Sideways",
      ptBR: "Partida lisa no celular, ainda em 3D, e tela cheia deitado",
    },
    description: {
      en: "Battles now ask much less of phones and tablets, so they run smoothly and stay cooler, and with the phone sideways the game goes full screen, with a button to turn it off and on.",
      ptBR: "As partidas agora pedem bem menos do celular e do tablet, que rodam liso e esquentam menos, e com o celular deitado o jogo fica em tela cheia, com um botão para ligar e desligar.",
    },
    highlights: [
      {
        en: "On phones and tablets the battle runs in a light mode built to stay smooth, still in 3D: the 3D castle, towers and creatures are drawn without real-time shadows or heavy edge-smoothing, the map at a lighter resolution, everything at up to 30 frames a second, and the map's ground is prepared once instead of every frame. The game plays exactly the same; computers keep full quality.",
        ptBR: "No celular e no tablet a partida roda num modo leve feito para ficar liso, continuando em 3D: o castelo, as torres e as criaturas em 3D são desenhados sem sombras em tempo real e sem a suavização de bordas pesada, o mapa numa resolução mais leve, tudo a até 30 quadros por segundo, e o chão do mapa é preparado uma vez só em vez de a cada quadro. O jogo funciona igualzinho; no computador a qualidade continua máxima.",
      },
      {
        en: "Automatic quality: if a phone still can't keep up, the game lowers the map's resolution on its own, step by step, until the battle runs smoothly.",
        ptBR: "Qualidade automática: se o celular ainda não der conta, o jogo baixa sozinho a resolução do mapa, aos poucos, até a partida rodar lisa.",
      },
      {
        en: "Full screen with the phone sideways: the map fills the screen from top to bottom, the controls float over its top edge and the towers sit in a slim column. A button on the map turns full screen off and on, and your choice is remembered.",
        ptBR: "Tela cheia com o celular deitado: o mapa ocupa a tela de cima a baixo, os controles ficam por cima da borda de cima e as torres numa coluna estreita. Um botão no mapa liga e desliga a tela cheia, e a sua escolha fica salva.",
      },
      {
        en: "Where the browser allows it (Android, iPad, computers) the browser bars disappear too. On iPhone, Safari doesn't allow that for websites: add the game to your home screen to play without the bars — the game shows how, once.",
        ptBR: "Onde o navegador permite (Android, iPad, computador) as barras do navegador também somem. No iPhone o Safari não permite isso para sites: adicione o jogo à Tela de Início para jogar sem as barras — o jogo mostra como, uma vez.",
      },
    ],
  },
  {
    id: "v187",
    dateIso: "2026-12-04",
    category: "TOWERS",
    title: {
      en: "Choose Who Your Towers Shoot, and a New Specials Button",
      ptBR: "Escolha em quem as torres atiram, e um botão de especial novo",
    },
    description: {
      en: "A new button in the corner of the battlefield sets who every tower shoots first, and the specials button was redone with light and effects.",
      ptBR: "Um botão novo no canto do campo de batalha escolhe em quem todas as torres atiram primeiro, e o botão de especial foi refeito com luz e efeitos.",
    },
    highlights: [
      {
        en: "Four choices for every tower at once: Boss first (how towers always played), Mini-boss first, Protect the castle and Most HP. Splash and chains still hit everything around the target.",
        ptBR: "Quatro opções para todas as torres de uma vez: Chefe primeiro (como sempre foi), Mini-chefe primeiro, Proteger o castelo e Mais vida. Ataques em área e correntes continuam acertando tudo em volta do alvo.",
      },
      {
        en: "Tap the button to see each choice explained; T on the keyboard or X on a controller switches to the next one. Your choice is kept for your next runs.",
        ptBR: "Toque no botão para ver cada opção explicada; T no teclado ou X no controle passa para a próxima. A sua escolha fica salva para as próximas partidas.",
      },
      {
        en: "The specials button fills with energy as towers charge, a ring of light runs round it when a special is ready, it burns gold while held and bursts with light when you let them all go.",
        ptBR: "O botão de especial se enche de energia conforme as torres carregam, um anel de luz corre em volta quando há especial pronto, ele fica dourado enquanto você segura e solta um clarão quando você libera tudo.",
      },
    ],
  },
  {
    id: "v186",
    dateIso: "2026-12-03",
    category: "INTERFACE",
    title: {
      en: "A New Look Across the Whole Site",
      ptBR: "Visual novo em todo o site",
    },
    description: {
      en: "The whole site was redesigned around the game's own art — the real battlefield, the towers and the bosses as they appear in battle — and the pages got lighter to open.",
      ptBR: "O site inteiro ganhou um visual novo feito com a arte do próprio jogo — o campo de batalha de verdade, as torres e os chefes como aparecem na batalha — e as páginas ficaram mais leves para abrir.",
    },
    highlights: [
      {
        en: "Home: a new section with the region bosses moving as in the real battle (pick one to see its region and ability), towers on pedestals lit in their own colour and a gallery of real screens.",
        ptBR: "Home: uma seção nova com os chefes das regiões se mexendo como na batalha (escolha um para ver a região e a habilidade), torres em pedestais iluminados na cor de cada uma e uma galeria com telas reais.",
      },
      {
        en: "Season: a bigger header with a Start button, the boss waiting at the end of your phase and your season score beside it.",
        ptBR: "Season: um topo maior com o botão Começar partida, o chefe que espera no fim da sua fase e a sua pontuação na season ao lado.",
      },
      {
        en: "Every page now opens with a scene from one of the game's regions, bigger titles, and its notes and numbers in matching cards.",
        ptBR: "Todas as páginas agora abrem com o cenário de uma das regiões do jogo, títulos maiores e os avisos e números em cartões iguais.",
      },
      {
        en: "Wiki: each tab has its own button, with a piece of the game's art and a colour of its own.",
        ptBR: "Wiki: cada aba ganhou o próprio botão, com uma arte do jogo e uma cor só dela.",
      },
      {
        en: "Lighter pages: item art and page backgrounds now load in much smaller files, so the Season and the Pass open with a fraction of the data they used to.",
        ptBR: "Páginas mais leves: as artes dos itens e os fundos das páginas agora carregam em arquivos bem menores, e a Season e o Passe abrem com uma fração dos dados de antes.",
      },
    ],
  },
  {
    id: "v185",
    dateIso: "2026-12-03",
    category: "INTERFACE",
    title: {
      en: "A Tidier Season Page",
      ptBR: "Página da Season mais organizada",
    },
    description: {
      en: "The Season page now opens with the game modes, bigger and each in its own colour, and the end of the page was reorganised so everything lines up.",
      ptBR: "A página da Season agora abre com os modos de jogo, maiores e cada um com a sua cor, e o final da página foi reorganizado para tudo ficar alinhado.",
    },
    highlights: [
      {
        en: "The game modes come right under the season header, two side by side, with a clear Play button in each mode's colour.",
        ptBR: "Os modos de jogo vêm logo abaixo do topo da Season, dois lado a lado, com um botão Jogar bem visível na cor de cada modo.",
      },
      {
        en: "Season prizes: the table on one side and the prize collection on show on the other, without listing the same prizes twice.",
        ptBR: "Prêmios da Season: a tabela de um lado e a coleção de prêmio em destaque do outro, sem repetir a mesma lista duas vezes.",
      },
      {
        en: "Your bosses, your placement and Prestige now sit in three matching cards, and the Season Pass notes are grouped in one box.",
        ptBR: "Seus chefes, sua colocação e o Prestígio agora ficam em três cartões iguais, e os avisos do Passe da Season ficam juntos num só quadro.",
      },
    ],
  },
  {
    id: "v184",
    dateIso: "2026-12-02",
    category: "INTERFACE",
    title: {
      en: "Play Your Way: Controller, Touch and Zoom",
      ptBR: "Jogue do Seu Jeito: Controle, Toque e Zoom",
    },
    description: {
      en: "HORDE NOVA now plays with a controller (Xbox, PlayStation or generic, wired or Bluetooth) across the game and the whole site, and phones and tablets got pinch-to-zoom and finger dragging on the map. The Home now shows up front where and how you can play.",
      ptBR: "O HORDE NOVA agora funciona com controle (Xbox, PlayStation ou genérico, com fio ou Bluetooth) no jogo e no site inteiro, e no celular e no tablet o mapa ganhou zoom de pinça e arrastar com o dedo. A Home agora mostra logo de cara onde e como dá para jogar.",
    },
    highlights: [
      {
        en: "Controller: a golden cursor appears. Left stick aims, A clicks, B closes the window on top or goes back, Y holds the specials, the right stick scrolls or moves the zoomed map, and the triggers zoom.",
        ptBR: "Controle: aparece uma mira dourada. Analógico esquerdo mira, A clica, B fecha a janela de cima ou volta, Y segura os especiais, o analógico direito rola ou move o mapa com zoom, e os gatilhos dão zoom.",
      },
      {
        en: "Phone and tablet: pinch with two fingers to zoom the map, and drag with one finger to move around it when zoomed in.",
        ptBR: "Celular e tablet: pince com dois dedos para dar zoom no mapa e arraste com um dedo para andar por ele com zoom.",
      },
      {
        en: "The Home shows Computer, Phone, Tablet and Controller badges under the play button, and a new \"Play your way\" band explains each one.",
        ptBR: "A Home mostra os selos Computador, Celular, Tablet e Controle embaixo do botão de jogar, e uma faixa nova \"Jogue do seu jeito\" explica cada um.",
      },
    ],
  },
  {
    id: "v183",
    dateIso: "2026-12-01",
    category: "CONTENT",
    title: {
      en: "The Horde Director",
      ptBR: "O Diretor da Horda",
    },
    description: {
      en: "The horde now reads how your run is going and pushes back. Crush it early and it returns bigger, paying more gold if you hold it clean; let something through and it pulls back. Bosses now aim their siege at the tower that hurt them most. It's one rule, the same for every player.",
      ptBR: "A horda agora lê como a sua partida está indo e reage. Se você esmaga a horda cedo, ela volta maior e paga mais ouro se você segurar sem deixar ninguém passar; se alguém passar, ela recua. Os chefes agora miram o ataque de cerco na torre que mais os feriu. É uma regra só, igual para todos os jogadores.",
    },
    highlights: [
      {
        en: "Investida (from wave 15): two waves in a row crushed before the middle of the road with no breach raise it one level, up to 3. Each level brings +15% enemies and +15% gold for a clean hold; level 3 adds an Elite to every wave.",
        ptBR: "Investida (a partir da onda 15): duas ondas seguidas esmagadas antes da metade do caminho, sem ninguém passar, sobem um nível, até o 3. Cada nível traz +15% de inimigos e +15% de ouro se ninguém passar; no nível 3 vem uma Elite em cada onda.",
      },
      {
        en: "A breach or the castle falling lowers it one level. Boss and Mini-Boss waves are never changed.",
        ptBR: "Deixar alguém passar ou o castelo cair baixa um nível. Ondas de Chefe e de Mini-Chefe nunca são alteradas.",
      },
      {
        en: "A new card in the map's corner shows the level, what the waves carry and each bonus paid. Click it for the full rule.",
        ptBR: "Um cartão novo no canto do mapa mostra o nível, o que as ondas trazem e cada bônus pago. Clique nele para ver a regra completa.",
      },
    ],
  },  {
    id: "v182",
    dateIso: "2026-11-28",
    category: "INTERFACE",
    title: {
      en: "A Living Site",
      ptBR: "Um Site com Mais Vida",
    },
    description: {
      en: "The site now breathes: golden energy motes rise through the top of every page, and each section rises into view the first time you scroll to it. The look and layout stay the same.",
      ptBR: "O site agora tem mais vida: partículas de energia douradas sobem pelo topo de todas as páginas, e cada seção aparece suave na primeira vez que você rola até ela. O visual e a organização continuam os mesmos.",
    },
    highlights: [
      {
        en: "Rising golden motes and a slow warm haze behind the Home and every page's header; the gold diamonds on the dividers glow and fade.",
        ptBR: "Partículas douradas subindo e uma névoa quente e lenta atrás da Home e do topo de cada página; os losangos dourados dos separadores brilham e apagam devagar.",
      },
      {
        en: "Light on the computer and the phone: the effect stops when it's off-screen or the tab is hidden, and it's off if your system asks for reduced motion.",
        ptBR: "Leve no computador e no celular: o efeito para quando sai da tela ou a aba fica escondida, e fica desligado se o seu sistema pede menos movimento.",
      },
    ],
  },

  {
    id: "v181",
    dateIso: "2026-11-27",
    category: "INTERFACE",
    title: {
      en: "A Smoother Store",
      ptBR: "Loja Mais Leve",
    },
    description: {
      en: "The Store's tower skins no longer all turn at once, which made every one of them stutter. They stand still and turn smoothly when you point at their card.",
      ptBR: "As skins de torre da Loja não giram mais todas ao mesmo tempo, o que fazia todas engasgarem. Elas ficam paradas e giram suaves quando você passa o mouse no cartão.",
    },
    highlights: [
      {
        en: "The skin catalogue and the bundles: towers stand in a clean pose and turn at a full frame rate while you point at them.",
        ptBR: "Catálogo de skins e pacotes: as torres ficam numa pose bonita e giram com movimento cheio enquanto o mouse está sobre elas.",
      },
      {
        en: "The skin of the day and the starter pack keep turning, and every 3D picture on the site is drawn with less work for the graphics card.",
        ptBR: "A skin do dia e o pacote inicial continuam girando, e todas as imagens 3D do site são desenhadas com menos trabalho para a placa de vídeo.",
      },
    ],
  },
  {
    id: "v180",
    dateIso: "2026-11-27",
    category: "SYSTEMS",
    title: {
      en: "Fewer Freezes on the Site and in Battle",
      ptBR: "Menos Travamentos no Site e na Batalha",
    },
    description: {
      en: "Opening the Play page, starting a battle and browsing the Store and the Wiki now freeze much less, especially on weaker phones and PCs.",
      ptBR: "Abrir a página de Jogar, começar uma batalha e navegar pela Loja e pela Wiki agora travam bem menos, principalmente em celulares e PCs mais fracos.",
    },
    highlights: [
      {
        en: "The 3D castle builds its stone surfaces about 5× faster: the Play page no longer stalls for seconds the first time it opens.",
        ptBR: "O castelo 3D monta as texturas de pedra cerca de 5× mais rápido: a página de Jogar não fica mais parada por segundos na primeira vez.",
      },
      {
        en: "Castles, towers and the city reuse the images already on the graphics card instead of sending them again for every wall and roof.",
        ptBR: "Castelos, torres e cidade reaproveitam as imagens que já estão na placa de vídeo, em vez de enviá-las de novo para cada parede e telhado.",
      },
      {
        en: "The first visit downloads about a third less code: each page loads its own part when opened, and the Play page and the battle are fetched in the background.",
        ptBR: "A primeira visita baixa cerca de um terço a menos de código: cada página carrega a sua parte quando é aberta, e a página de Jogar e a batalha são baixadas em segundo plano.",
      },
      {
        en: "Battles start without waiting for the graphics card to check each effect, and the Store's castle previews only move while you can see them.",
        ptBR: "A batalha começa sem esperar a placa de vídeo conferir cada efeito, e as prévias de castelo da Loja só se mexem enquanto estão na tela.",
      },
      {
        en: "Store bundles show the name and tower of every skin right under its picture.",
        ptBR: "Os pacotes da Loja mostram o nome e a torre de cada skin logo abaixo do desenho dela.",
      },
    ],
  },
  {
    id: "v179",
    dateIso: "2026-11-27",
    category: "ITEMS",
    title: {
      en: "Bundles Bring Items to Forge",
      ptBR: "Pacotes com Itens para Forjar",
    },
    description: {
      en: "Every skin bundle in the Store now also brings Uncommon and Rare items to forge, and the skin bonus now grows with the skin's tier.",
      ptBR: "Todo pacote de skin da Loja agora também traz itens Incomuns e Raros para forjar, e o bônus das skins passa a crescer com a categoria da skin.",
    },
    highlights: [
      {
        en: "Uncommon items come in trios (one Forge attempt each): 3 in the smallest bundle, up to 9 Uncommon, 3 Rare and 1 Epic in the biggest.",
        ptBR: "Os itens Incomuns vêm em trios (uma tentativa de Forja cada): 3 no pacote menor, até 9 Incomuns, 3 Raros e 1 Épico no maior.",
      },
      {
        en: "Bundle items stay on your account: equip or forge them, they can't be sold. If the Forge works, the new item can be sold on the Marketplace.",
        ptBR: "Os itens do pacote ficam na sua conta: dá para equipar ou forjar, mas não vender. Se a Forja der certo, o item novo pode ser vendido no Mercado.",
      },
      {
        en: "Skin reward bonus per tower type: +2% Gold and Gem Shards with a basic skin, +3% with an intermediate one, +5% with a premium or exclusive one (up to +20%).",
        ptBR: "Bônus de skin por tipo de torre: +2% de ouro e fragmentos com skin básica, +3% com intermediária e +5% com premium ou exclusiva (até +20%).",
      },
    ],
  },
  {
    id: "v178",
    dateIso: "2026-11-26",
    category: "INTERFACE",
    title: {
      en: "Bosses Page: The Monsters Move",
      ptBR: "Página Bosses: Os Monstros se Mexem",
    },
    description: {
      en: "Every boss on the Bosses page is now alive: its own 3D monster plays a short loop instead of a still picture.",
      ptBR: "Todo chefe da página Bosses agora está vivo: o próprio monstro 3D dele aparece num loop curto, em vez de uma foto parada.",
    },
    highlights: [
      {
        en: "Region bosses roar, mini-bosses stalk; each one in its region's colours, the way it looks in battle.",
        ptBR: "Os chefes de região rugem e os mini-chefes andam; cada um nas cores da sua região, do jeito que aparece na batalha.",
      },
      {
        en: "A clip only loads and plays while its card is on screen (about 100 KB each), so the page stays light, also on phones.",
        ptBR: "Cada vídeo só carrega e toca enquanto o cartão está na tela (cerca de 100 KB cada), então a página continua leve, inclusive no celular.",
      },
      {
        en: "On a computer, pointing at a card lifts it, lights its border in the boss's colour and brings the monster closer.",
        ptBR: "No computador, ao passar o mouse, o cartão sobe, a borda acende na cor do chefe e o monstro chega mais perto.",
      },
      {
        en: "If your device is set to reduce motion, the cards keep a still picture.",
        ptBR: "Se o seu aparelho estiver com animações reduzidas, os cartões continuam com a imagem parada.",
      },
    ],
  },
  {
    id: "v177",
    dateIso: "2026-11-26",
    category: "FIXES",
    title: {
      en: "The Game Opens on iPhone and Mac",
      ptBR: "O Jogo Abre no iPhone e no Mac",
    },
    description: {
      en: "On iPhone, iPad and Mac (Safari), the Play page could stay blank or reload, and the Play button seemed to do nothing. The site used more image memory than Safari allows; it now uses a fraction of it.",
      ptBR: "No iPhone, iPad e Mac (Safari), a página de Jogar podia ficar em branco ou recarregar, e o botão Jogar parecia não fazer nada. O site usava mais memória de imagem do que o Safari permite; agora usa só uma fração disso.",
    },
    highlights: [
      {
        en: "Image memory on a phone: Home from ~270 MB to ~40 MB, the Play page from ~780 MB to ~110 MB, a battle to ~220 MB (Safari's limit on iPhone is about 384 MB).",
        ptBR: "Memória de imagem no celular: a Home caiu de ~270 MB para ~40 MB, a página de Jogar de ~780 MB para ~110 MB e a batalha ficou em ~220 MB (o limite do Safari no iPhone é cerca de 384 MB).",
      },
      {
        en: "The 3D castle looks the same: on phones and Safari its stone is kept at a lighter size, and the frozen/burning tints of creatures are only made when a creature is actually frozen or burning.",
        ptBR: "O castelo 3D continua igual: no celular e no Safari as pedras ficam num tamanho mais leve, e o brilho de gelo e fogo das criaturas só é criado quando uma criatura está mesmo congelada ou queimando.",
      },
      {
        en: "Older Safari versions (iPhones and Macs that can't update) also draw the battle now, and a sound problem can no longer stop the Play button.",
        ptBR: "Versões mais antigas do Safari (iPhones e Macs que não atualizam mais) também desenham a batalha agora, e um problema de som não trava mais o botão Jogar.",
      },
      {
        en: "First visit in your language: the site now starts in Portuguese on a Portuguese browser and in English on an English one, instead of always in English. You can still switch at any time.",
        ptBR: "Primeira visita no seu idioma: o site agora começa em português num navegador em português e em inglês num navegador em inglês, em vez de sempre em inglês. Você ainda pode trocar quando quiser.",
      },
      {
        en: "The 7-day reward no longer pops up over the Home: it now waits for you at the top of the Play page (and in your Account) whenever today's reward is ready.",
        ptBR: "A recompensa de 7 dias não abre mais por cima da Home: agora ela fica no alto da página de Jogar (e na sua Conta) sempre que a recompensa do dia estiver pronta.",
      },
      {
        en: "Home now says it plainly: play on PC and on your phone, right in the browser, nothing to install.",
        ptBR: "A Home agora diz com todas as letras: jogue no PC e no celular, direto no navegador, sem instalar nada.",
      },
    ],
  },
  {
    id: "v176",
    dateIso: "2026-11-26",
    category: "BOSSES",
    title: {
      en: "Global Boss: Every Slot Fights From the First Second",
      ptBR: "Chefe Global: Toda Vaga Luta Desde o Primeiro Segundo",
    },
    description: {
      en: "Towers on the slots near the Core used to wait up to about 40 seconds before the Serpent came into range. Now, while no part of it is in range, your tower fires long shots at the nearest part of its body.",
      ptBR: "As torres nas vagas perto do Núcleo esperavam até cerca de 40 segundos até a Serpente entrar no alcance. Agora, enquanto nenhuma parte dela está ao alcance, sua torre dá tiros de longo alcance na parte do corpo mais próxima.",
    },
    highlights: [
      {
        en: "Long shots deal 40% of the damage and never get the head's weak-point bonus, so having the Serpent in range is still better.",
        ptBR: "Os tiros de longo alcance causam 40% do dano e nunca ganham o bônus da cabeça (ponto fraco), então ter a Serpente ao alcance continua sendo melhor.",
      },
      {
        en: "A message tells you when your tower is on long shots, and the Star Strike button warns you it would only deal 40% from there.",
        ptBR: "Um aviso mostra quando a sua torre está nos tiros de longo alcance, e o botão do Golpe Estelar avisa que dali ele só causaria 40%.",
      },
      {
        en: "Every slot is still worth the same total damage over a full attempt.",
        ptBR: "Toda vaga continua valendo o mesmo dano total numa tentativa completa.",
      },
    ],
  },
  {
    id: "v175",
    dateIso: "2026-11-26",
    category: "BOSSES",
    title: {
      en: "Global Boss Reworked: Two Laps and a Real Finale",
      ptBR: "Chefe Global Refeito: Duas Voltas e um Final de Verdade",
    },
    description: {
      en: "The Serpent of the Eclipse no longer stops at the end of the road and stands there. It now crawls the spiral twice, slower on the second lap, fights back against your towers and dives into the Eclipse Core when time runs out.",
      ptBR: "A Serpente do Eclipse não chega mais ao fim da estrada para ficar parada. Agora ela percorre a espiral duas vezes, mais devagar na segunda volta, ataca as suas torres e mergulha no Núcleo do Eclipse quando o tempo acaba.",
    },
    highlights: [
      {
        en: "Two laps: the first takes about 1 minute; then the head goes through the Core, comes back out of the rift and makes a slower second lap until the end. Its body covers more than half the road, so from the second lap on every slot has the Serpent in range.",
        ptBR: "Duas voltas: a primeira leva cerca de 1 minuto; depois a cabeça atravessa o Núcleo, volta a sair da fenda e faz uma segunda volta mais lenta até o fim. O corpo cobre mais da metade da estrada, então a partir da segunda volta todas as vagas têm a Serpente ao alcance.",
      },
      {
        en: "Venom (from 10 s): marked towers are poisoned for 6 s and shoot at half speed. Move away in time to dodge it.",
        ptBR: "Veneno (a partir de 10 s): as torres marcadas ficam envenenadas por 6 s e atiram na metade da velocidade. Mude de vaga a tempo para desviar.",
      },
      {
        en: "Tail lash (from about 52 s): the tail sweeps 3 slots side by side, knocks those towers down for 2.5 s and costs them half their Star Strike charge.",
        ptBR: "Golpe de cauda (a partir de cerca de 52 s): a cauda varre 3 vagas vizinhas, derruba essas torres por 2,5 s e tira metade da carga do Golpe Estelar delas.",
      },
      {
        en: "Falling stars still stun for 5 s, the Eclipse darkens the sky and raises scale shields every 14 s; head shots are marked as the weak point.",
        ptBR: "As estrelas continuam atordoando por 5 s, o Eclipse escurece o céu e ergue escudos de escamas a cada 14 s; a cabeça aparece marcada como ponto fraco.",
      },
      {
        en: "Banners for each phase, the second lap and the final dive, plus a countdown in the last 15 s to spend your Star Strike.",
        ptBR: "Avisos na tela em cada fase, na segunda volta e no mergulho final, mais uma contagem nos últimos 15 s para você gastar o Golpe Estelar.",
      },
      {
        en: "The result screen now also shows how much of the Serpent's world life is left.",
        ptBR: "A tela de resultado agora também mostra quanto resta da vida da Serpente no mundo.",
      },
    ],
  },
  {
    id: "v174",
    dateIso: "2026-11-26",
    category: "BOSSES",
    title: {
      en: "Every Boss Has Its Own Monster",
      ptBR: "Cada Chefe com o Seu Próprio Monstro",
    },
    description: {
      en: "Region bosses and mini-bosses no longer share the same two bodies. They now use nine different monsters, and the Bosses page shows each one's real numbers and portrait.",
      ptBR: "Os chefes de região e os mini-chefes não dividem mais os mesmos dois corpos. Agora eles usam nove monstros diferentes, e a página Bosses mostra os números e o retrato de cada um.",
    },
    highlights: [
      {
        en: "Nine monsters spread over the 16 region bosses and 16 mini-bosses: neighbouring regions never repeat a boss, and each region's mini-boss is different from its boss.",
        ptBR: "Nove monstros distribuídos entre os 16 chefes de região e os 16 mini-chefes: regiões vizinhas nunca repetem o chefe, e o mini-chefe de cada região é diferente do chefe dela.",
      },
      {
        en: "Each card on the Bosses page has a portrait of the monster you actually fight.",
        ptBR: "Cada cartão da página Bosses tem o retrato do monstro que você enfrenta de verdade.",
      },
      {
        en: "Region boss cards show their real life at their wave, their weak tower (+30%), speed, resistance, regeneration, gold and drops with their odds.",
        ptBR: "Os cartões dos chefes de região mostram a vida real na onda deles, a torre que é o ponto fraco (+30%), velocidade, resistência, regeneração, ouro e os drops com as chances.",
      },
    ],
  },
  {
    id: "v173",
    dateIso: "2026-11-26",
    category: "INTERFACE",
    title: {
      en: "New Questions Page and an In-Game Gallery",
      ptBR: "Nova Página de Perguntas e Galeria do Jogo",
    },
    description: {
      en: "Straight answers to what new players ask most, and real screenshots of the game in the Wiki.",
      ptBR: "Respostas diretas para o que os jogadores novos mais perguntam e imagens reais do jogo na Wiki.",
    },
    highlights: [
      {
        en: "Questions page (link at the bottom of Home): installing, cost, phone, saving, what resets each Season, Free vs Purchased Gems, real money, Global Boss, rankings and support.",
        ptBR: "Página de Perguntas (link no rodapé da Home): instalação, preço, celular, progresso salvo, o que zera a cada Temporada, Gemas Grátis x Compradas, dinheiro real, Chefe Global, rankings e suporte.",
      },
      {
        en: "\"Inside the game\" in the Wiki: 7 screenshots (battle, Forge, city, Garrison, Expeditions, Bestiary, Global Boss). Click one to see it large, and use the arrows or Esc.",
        ptBR: "\"Por dentro do jogo\" na Wiki: 7 imagens (batalha, Forja, cidade, Guarnição, Expedições, Bestiário, Chefe Global). Clique numa para ver em tamanho grande e use as setas ou Esc.",
      },
    ],
  },
  {
    id: "v172",
    dateIso: "2026-11-26",
    category: "FIXES",
    title: {
      en: "Expeditions Open at Wave 30",
      ptBR: "Expedições Abrem na Onda 30",
    },
    description: {
      en: "Expeditions now open as soon as you beat the first region's boss at wave 30, as the site and the missions say. Before this fix they only opened at wave 31.",
      ptBR: "As Expedições agora abrem assim que você vence o chefe da primeira região na onda 30, como o site e as missões dizem. Antes da correção, elas só abriam na onda 31.",
    },
    highlights: [
      {
        en: "Every later expedition region also opens on beating its region's last wave.",
        ptBR: "As outras regiões de expedição também abrem ao vencer a última onda da região.",
      },
    ],
  },
  {
    id: "v171",
    dateIso: "2026-11-25",
    category: "BOSSES",
    title: {
      en: "New Page: Bosses",
      ptBR: "Página Nova: Bosses",
    },
    description: {
      en: "A page of its own in the menu for every boss in the game: the weekly Global Boss, how bosses fight, and every region boss and mini-boss with your own stars.",
      ptBR: "Uma página própria no menu com todos os chefes do jogo: o Chefe Global da semana, como os chefes lutam e cada chefe de região e mini-chefe com as suas estrelas.",
    },
    highlights: [
      {
        en: "Global Boss: the Serpent of the Eclipse live — its shared life, time left, your attempts today, the room and prize rules, its three acts and a button straight into the raid.",
        ptBR: "Chefe Global: a Serpente do Eclipse ao vivo — a vida compartilhada, o tempo que falta, as suas tentativas de hoje, as regras da sala e dos prêmios, os três atos e um botão direto para o raide.",
      },
      {
        en: "How bosses fight: the Stun Roar, the Phase Barrier, the mini-bosses' Hardened Hide and Fury, with their real numbers.",
        ptBR: "Como os chefes lutam: o Rugido Atordoante, a Barreira de Fase, o Couro Endurecido dos mini-chefes e a Fúria, com os números de verdade.",
      },
      {
        en: "All 16 region bosses in the order you meet them (region and wave) and all 16 mini-bosses, each with its ability and your 1 / 3 / 10-kill stars.",
        ptBR: "Os 16 chefes de região na ordem em que você os encontra (região e onda) e os 16 mini-chefes, cada um com a sua habilidade e as suas estrelas de 1 / 3 / 10 abates.",
      },
      {
        en: "The Global Boss preview now also runs lighter: at most ~30 frames a second, and not at all while off screen.",
        ptBR: "A animação do Chefe Global também ficou mais leve: no máximo ~30 quadros por segundo, e parada quando está fora da tela.",
      },
    ],
  },
  {
    id: "v170",
    dateIso: "2026-11-25",
    category: "FIXES",
    title: {
      en: "The Site Opens Fast, Even on Weak PCs",
      ptBR: "O Site Abre Rápido, Até em PC Fraco",
    },
    description: {
      en: "Fixed the freeze when opening the site (the \"page not responding\" warning on some laptops) and made the whole site lighter for weaker computers.",
      ptBR: "Corrigido o travamento ao abrir o site (o aviso de \"página sem resposta\" em alguns notebooks) e o site inteiro ficou mais leve para computadores mais fracos.",
    },
    highlights: [
      {
        en: "The cause of the freeze: working out where the city's buildings stand took tens of seconds on load. It now takes a fraction of a second, with exactly the same result.",
        ptBR: "A causa do travamento: calcular onde ficam as construções da cidade levava dezenas de segundos ao abrir. Agora leva uma fração de segundo, com exatamente o mesmo resultado.",
      },
      {
        en: "3D tower and castle previews build one at a time, redraw only when something moves (about 30 times a second instead of every frame) and reuse their stone and metal textures.",
        ptBR: "As vitrines 3D de torres e castelos são montadas uma de cada vez, só se redesenham quando algo se mexe (cerca de 30 vezes por segundo em vez de todo quadro) e reaproveitam as texturas de pedra e metal.",
      },
      {
        en: "On a weak computer (or one that can't keep up), the Home battle and the 3D previews switch to a lighter mode on their own: lower resolution and fewer frames per second.",
        ptBR: "Num computador fraco (ou que não dá conta), a batalha da Home e as vitrines 3D passam sozinhas para um modo mais leve: menos resolução e menos quadros por segundo.",
      },
      {
        en: "The Home music (2.4 MB) is only downloaded after your first click — browsers keep it silent until then anyway.",
        ptBR: "A música da Home (2,4 MB) só é baixada depois do seu primeiro clique — o navegador já a deixava muda até lá.",
      },
    ],
  },
  {
    id: "v169",
    dateIso: "2026-11-23",
    category: "FIXES",
    title: {
      en: "No Building on the Creatures' Road",
      ptBR: "Nenhuma Construção na Estrada dos Monstros",
    },
    description: {
      en: "City buildings now always keep off the road the creatures walk and off the build platforms, with the same free strip of ground as the rest of the map.",
      ptBR: "As construções da cidade agora sempre ficam fora da estrada por onde os monstros passam e fora das plataformas de torre, com a mesma faixa de chão livre do resto do mapa.",
    },
    highlights: [
      {
        en: "The rule is never loosened: on maps where the ground round the castle is tight, the town spreads further out instead of crowding onto the road.",
        ptBR: "A regra nunca é afrouxada: nos mapas com pouco espaço em volta do castelo, a cidade se espalha mais para longe em vez de invadir a estrada.",
      },
      {
        en: "Checked on all 16 maps: every map still fits all 8 buildings.",
        ptBR: "Conferido nos 16 mapas: todos continuam com espaço para as 8 construções.",
      },
    ],
  },
  {
    id: "v168",
    dateIso: "2026-11-23",
    category: "FIXES",
    title: {
      en: "The City Stands on Clear Ground",
      ptBR: "A Cidade em Chão Livre",
    },
    description: {
      en: "The city follows the maps' spacing rule too: each building gets its own patch of ground away from rocks, ruins and lava, and stands planted in a trodden yard instead of looking pasted on the map.",
      ptBR: "A cidade também segue a regra de distância dos mapas: cada construção tem o seu pedaço de chão longe de rochas, ruínas e lava, e fica firme num terreiro de terra batida em vez de parecer colada no mapa.",
    },
    highlights: [
      {
        en: "No building rises on a rock, a ruin or a lava pool any more (the Farm on the Volcanic Wastes used to sit in the lava).",
        ptBR: "Nenhuma construção nasce mais em cima de rocha, ruína ou lago de lava (a Fazenda das Terras Vulcânicas ficava dentro da lava).",
      },
      {
        en: "The city's ground is kept free from the start: torches and crystals never stand where a building will rise later in the Season.",
        ptBR: "O chão da cidade fica livre desde o começo: tochas e cristais nunca ficam onde uma construção vai aparecer mais tarde na Season.",
      },
      {
        en: "When a building is raised, its yard is laid flat on the ground at once and only the building itself grows up out of it, so it reads as fixed in place.",
        ptBR: "Quando uma construção aparece, o terreiro já surge assentado no chão e só a construção cresce a partir dele, então ela parece fixa no lugar.",
      },
    ],
  },
  {
    id: "v167",
    dateIso: "2026-11-23",
    category: "FIXES",
    title: {
      en: "Tidier Maps: Nothing Sits on a Rock",
      ptBR: "Mapas Arrumados: Nada em Cima de Rocha",
    },
    description: {
      en: "On every map, torches, crystals and the other scenery now follow one spacing rule: nothing touches the road, a build site, the castle, the rift, a rock or anything else. Leftovers from older layouts are gone.",
      ptBR: "Em todos os mapas, tochas, cristais e o resto do cenário agora seguem uma regra só de distância: nada encosta na estrada, numa base de torre, no castelo, no portal, numa rocha ou em qualquer outra coisa. As sobras de layouts antigos sumiram.",
    },
    highlights: [
      {
        en: "Torches and crystals no longer stand on top of rocks — they keep a strip of free ground from every painted rock, ruin, tree and pool.",
        ptBR: "Tochas e cristais não ficam mais em cima de rochas — eles mantêm uma faixa de chão livre de toda rocha, ruína, árvore e lago do mapa.",
      },
      {
        en: "Rocks, ruins and pools that ended up under the castle, on a build site or by the road after the castles moved to the end of the road are painted over with the ground around them.",
        ptBR: "Rochas, ruínas e lagos que tinham ficado embaixo do castelo, numa base de torre ou na beira da estrada depois que os castelos foram para o fim da estrada foram cobertos pelo chão ao redor.",
      },
      {
        en: "Old build platforms left behind where a site used to be (on 13 of the 16 maps) are gone, so every platform you see is a real build site.",
        ptBR: "Plataformas velhas que tinham ficado onde antes havia uma base (em 13 dos 16 mapas) sumiram — toda plataforma que aparece agora é uma base de verdade.",
      },
    ],
  },
  {
    id: "v166",
    dateIso: "2026-11-23",
    category: "CASTLE",
    title: {
      en: "Castle Skins, Modernised",
      ptBR: "Skins de Castelo Modernizadas",
    },
    description: {
      en: "Every castle skin got the same modern finish as the new towers: the old timber balconies are gone, replaced by slim metal galleries with a lit underside, a glowing ring at each tower's foot and a slow orbit of light above it.",
      ptBR: "Toda skin de castelo ganhou o mesmo acabamento moderno das torres novas: as varandas de madeira antigas saíram e entraram galerias de metal finas com luz por baixo, um anel brilhando no pé de cada torre e uma órbita de luz girando devagar acima dela.",
    },
    highlights: [
      {
        en: "Applies to all 18 castle skins — Store, packs, collection, Prestige and ranking prizes — each in its own colours. The biome's own castle keeps its classic look.",
        ptBR: "Vale para as 18 skins de castelo — Loja, pacotes, coleção, Prestígio e prêmios de ranking — cada uma nas suas cores. O castelo padrão do bioma continua com o visual clássico.",
      },
      {
        en: "In the Store and collection previews the castle now stands on a cut octagonal plinth with lit trim, like the tower bases.",
        ptBR: "Nas vitrines da Loja e da coleção o castelo agora fica sobre uma base octogonal lapidada com frisos de luz, como as bases das torres.",
      },
      {
        en: "Purely visual: soldiers still stand on the galleries exactly where they did, and no skin changes HP or damage.",
        ptBR: "Só visual: os soldados continuam nas galerias no mesmo lugar, e nenhuma skin muda vida ou dano.",
      },
    ],
  },
  {
    id: "v165",
    dateIso: "2026-11-23",
    category: "INTERFACE",
    title: {
      en: "See the Items You Win",
      ptBR: "Veja os Itens que Você Ganha",
    },
    description: {
      en: "The Season Pass and the Store packs now show the real picture and the name of each item they give, instead of a generic rune.",
      ptBR: "O Passe da Season e os pacotes da Loja agora mostram a imagem de verdade e o nome de cada item que dão, em vez de uma runa genérica.",
    },
    highlights: [
      {
        en: "Each item reward reads like \"Rare: Ancient Core\", with that item's own art in its rarity frame — on the Pass track, the pass cards, the next-reward box and every pack.",
        ptBR: "Cada item aparece como \"Raro: Núcleo Ancestral\", com a arte do próprio item na moldura da raridade — na trilha do Passe, nos cartões dos passes, na próxima recompensa e em todos os pacotes.",
      },
      {
        en: "A castle-skin reward now shows the castle itself in 3D.",
        ptBR: "Uma recompensa de skin de castelo agora mostra o próprio castelo em 3D.",
      },
    ],
  },
  {
    id: "v164",
    dateIso: "2026-11-23",
    category: "INTERFACE",
    title: {
      en: "Made for Phones",
      ptBR: "Feito para o Celular",
    },
    description: {
      en: "The game and the site were reviewed screen by screen on phones, upright and sideways. The map gets far more room, every window opens as a sheet with all its buttons in reach, and the Duel can now be played with the phone sideways.",
      ptBR: "O jogo e o site foram revisados tela por tela no celular, em pé e deitado. O mapa ganhou muito mais espaço, toda janela abre como uma gaveta com todos os botões ao alcance, e o Duelo agora dá para jogar com o celular deitado.",
    },
    highlights: [
      {
        en: "Phone held sideways: the battle HUD and tower bar shrink to slim strips and the map fills the screen (before, only a thin strip of map was left). Held upright, the map is about twice as tall.",
        ptBR: "Celular deitado: o topo da batalha e a barra de torres viram faixas finas e o mapa ocupa a tela (antes sobrava só uma faixa fina de mapa). Em pé, o mapa ficou cerca de duas vezes mais alto.",
      },
      {
        en: "Every in-game window — the tower panel, Missions, Expeditions, Forge, Talents, Rift, City, Garrison, Bestiary — opens as a sheet from the bottom (upright) or from the side (sideways), so Upgrade, Train and the other buttons are never hidden.",
        ptBR: "Toda janela do jogo — painel da torre, Missões, Expedições, Forja, Talentos, Fenda, Cidade, Guarnição, Bestiário — abre como gaveta de baixo (em pé) ou de lado (deitado), então Evoluir, Treinar e os outros botões nunca ficam escondidos.",
      },
      {
        en: "Duel with the phone sideways: your hand moves to a column on the right and the battlefield fills the rest of the screen.",
        ptBR: "Duelo com o celular deitado: a mão de cartas vai para uma coluna à direita e o campo de batalha ocupa o resto da tela.",
      },
      {
        en: "Site on phones: a slimmer header (logo and buttons on one row), tables that no longer cut text, the 7-day login in two rows, and finger-sized buttons and links everywhere.",
        ptBR: "Site no celular: cabeçalho mais baixo (logo e botões numa linha só), tabelas que não cortam mais o texto, login de 7 dias em duas fileiras e botões e links do tamanho do dedo em todo lugar.",
      },
    ],
  },
  {
    id: "v163",
    dateIso: "2026-11-23",
    category: "BOSSES",
    title: {
      en: "Boss Fury: Stunning Roars and Phase Barriers",
      ptBR: "Fúria dos Chefes: Rugido Atordoante e Barreira de Fase",
    },
    description: {
      en: "Bosses and mini-bosses now fight back: they roar to stun your towers, and bosses raise a barrier mid-fight. Every move is announced on the ground first, so you can see it coming.",
      ptBR: "Chefes e mini-chefes agora revidam: rugem para atordoar suas torres, e os chefes erguem uma barreira no meio da luta. Cada golpe é avisado no chão antes, para você ver chegando.",
    },
    highlights: [
      {
        en: "Stunning Roar (every boss and mini-boss): a red ring the exact size of its reach fills on the ground, then the roar lands with a shockwave and stuns the nearest towers inside it — up to 4 for 2.2 s from a boss, up to 3 for 1.4 s from a mini-boss (30% longer when enraged). Stunned towers show golden stars.",
        ptBR: "Rugido Atordoante (todo chefe e mini-chefe): um anel vermelho do tamanho exato do alcance se enche no chão, então o rugido cai com uma onda de choque e atordoa as torres mais próximas dentro dele — até 4 por 2,2 s no chefe, até 3 por 1,4 s no mini-chefe (30% a mais enfurecido). Torres atordoadas mostram estrelas douradas.",
      },
      {
        en: "No stun-lock: a tower just stunned by a roar can't be stunned by the next one for a few seconds.",
        ptBR: "Sem travamento: uma torre recém-atordoada por um rugido não pode ser atordoada pelo próximo por alguns segundos.",
      },
      {
        en: "Phase Barrier: at 60% life a boss raises a golden dome that blocks almost all damage for 3.5 s, calls two guards and roars at once. Mini-bosses harden their hide for 2.2 s at half life.",
        ptBR: "Barreira de Fase: com 60% de vida o chefe ergue uma cúpula dourada que bloqueia quase todo o dano por 3,5 s, chama dois guardas e ruge na hora. Os mini-chefes endurecem a pele por 2,2 s com metade da vida.",
      },
    ],
  },
  {
    id: "v162",
    dateIso: "2026-11-23",
    category: "SYSTEMS",
    title: {
      en: "Ranking Prizes: Exclusive Collections, Relics and Titles",
      ptBR: "Prêmios de Ranking: Coleções Exclusivas, Relíquias e Títulos",
    },
    description: {
      en: "The Eternal (yearly), Duel (monthly) and Season rankings now have prizes that can't be bought anywhere: three exclusive collections of tower and castle skins, unique relics, Duel looks and champion titles, plus Free Gems. Prizes are paid from the final online ranking.",
      ptBR: "Os rankings do Eterno (anual), do Duelo (mensal) e da Season agora têm prêmios que não se compram em lugar nenhum: três coleções exclusivas de skins de torre e de castelo, relíquias únicas, visuais do Duelo e títulos de campeão, além de Gemas Grátis. Os prêmios são pagos pelo ranking online final.",
    },
    highlights: [
      {
        en: "Three collections, each a castle plus all four towers, never sold: Eternity (the tower floats on an amethyst island under a golden hourglass), Arena Crown (inside its own little colosseum) and Royal Standard (on a stepped royal dais). Each of the 12 tower skins has its own shot, impact and aura, and their crests move.",
        ptBR: "Três coleções, cada uma com castelo e as quatro torres, nunca vendidas: Eternidade (a torre flutua sobre uma ilha de ametista sob uma ampulheta dourada), Coroa da Arena (dentro do seu próprio mini-coliseu) e Estandarte Real (sobre um pedestal real em degraus). Cada uma das 12 skins de torre tem tiro, impacto e aura próprios, e os enfeites se movem.",
      },
      {
        en: "Eternal ranking (once a year): the top 10 win the Eternity collection, the Stardust kill effect and 800 to 2,500 Free Gems; #1 also wins the Hourglass of the Immortal and #2–3 the Eternal Sand — account-bound relics that exist nowhere else.",
        ptBR: "Ranking do Eterno (uma vez por ano): o top 10 ganha a coleção Eternidade, o efeito de abate Poeira de Estrelas e de 800 a 2.500 Gemas Grátis; o 1º ganha também a Ampulheta do Imortal e o 2º e o 3º a Areia Eterna — relíquias presas à conta que não existem em nenhum outro lugar.",
      },
      {
        en: "Duel ranking (every month): the top 10 win the Arena Crown collection, the Arena Crown frame, 300 to 1,500 Duel Coins and 180 to 600 Free Gems; the top 3 also get the Victor's Laurels kill effect and #1 the Banner of the Arena King.",
        ptBR: "Ranking do Duelo (todo mês): o top 10 ganha a coleção Coroa da Arena, a moldura Coroa da Arena, de 300 a 1.500 Moedas do Duelo e de 180 a 600 Gemas Grátis; o top 3 ganha também o efeito de abate Louros do Vencedor e o 1º o Estandarte do Rei da Arena.",
      },
      {
        en: "Season ranking (every Season): prizes now go to the top 20 — the Royal Standard collection for the top 5, its castle for places 6–10, and 80 to 500 Free Gems. Finishing a Season you played still pays 150 Free Gems for taking part.",
        ptBR: "Ranking da Season (toda Season): os prêmios agora vão até o 20º — a coleção Estandarte Real para o top 5, o castelo dela do 6º ao 10º e de 80 a 500 Gemas Grátis. Terminar uma Season em que você jogou ainda paga 150 Gemas Grátis de participação.",
      },
      {
        en: "Champion titles (Immortal, Arena Champion, Season Sovereign and more) appear next to your name, and your profile keeps a trophy for every placement and shows each collection, lit where you own it.",
        ptBR: "Títulos de campeão (Imortal, Campeão da Arena, Soberano da Season e outros) aparecem ao lado do seu nome, e o seu perfil guarda um troféu de cada colocação e mostra cada coleção, acesa onde você já tem.",
      },
      {
        en: "Fix: a Season that ended while playing offline used to count you as #1 and pay the top prize. Places now come only from the online ranking.",
        ptBR: "Correção: uma Season que terminava jogando offline te contava como 1º lugar e pagava o prêmio máximo. As colocações agora vêm só do ranking online.",
      },
      {
        en: "The News page was redesigned: the latest update up front, search, category filters and the full version history.",
        ptBR: "A página de Novidades foi refeita: a atualização mais recente em destaque, busca, filtros por categoria e o histórico completo de versões.",
      },
    ],
  },
  {
    id: "v161",
    dateIso: "2026-11-23",
    category: "SYSTEMS",
    title: {
      en: "Exclusive Bundles, Fairer Trading and VIP with Gems",
      ptBR: "Pacotes Exclusivos, Trocas Equilibradas e VIP com Gemas",
    },
    description: {
      en: "Six bundles with tower and castle skins that exist only in them, each skin with its own attacks and effects. Trading between players got fair, balanced rules, and the VIP can now also be bought with Purchased Gems.",
      ptBR: "Seis pacotes com skins de torre e de castelo que só existem neles, cada skin com ataques e efeitos próprios. As trocas entre jogadores ganharam regras justas e equilibradas, e o VIP agora também pode ser comprado com Gemas Compradas.",
    },
    highlights: [
      {
        en: "Six bundles from R$ 19,90 to R$ 299,90 (Ember, Winter, Sentinel, Crimson Storm, Eclipse and Sovereign). Each one carries exclusive tower skins, a matching exclusive castle, Purchased Gems and Rare items; the Sovereign bundle also brings an Epic item. Everything inside is shown before buying, once per account. Purchases open together with real-money payments.",
        ptBR: "Seis pacotes de R$ 19,90 a R$ 299,90 (Brasa, Inverno, Sentinela, Tempestade Rubra, Eclipse e Soberano). Cada um traz skins de torre exclusivas, um castelo exclusivo que combina, Gemas Compradas e itens Raros; o Soberano traz também um item Épico. Tudo o que vem dentro aparece antes da compra, uma vez por conta. As compras abrem junto com os pagamentos em dinheiro.",
      },
      {
        en: "Eight bundle tower skins built with their own sculpted 3D pieces — a molten heart in a gold cage, a crown of ice, an emerald set in the trunk, a crimson storm, an eclipse, a marble colonnade with golden wings — never sold for Gems or in the daily shop.",
        ptBR: "Oito skins de torre de pacote com peças 3D próprias — coração de lava numa gaiola de ouro, coroa de gelo, esmeralda cravada no tronco, tempestade carmesim, eclipse, colunata de mármore com asas douradas — nunca vendidas por Gemas nem na loja do dia.",
      },
      {
        en: "Every bundle skin fires its own shot: its own trail, its own impact (fire shockwaves, ice shatter with frost mist, emerald shards, forked crimson lightning, a black eclipse with a golden corona, a column of golden light) and its own aura around the tower. No other skin uses them.",
        ptBR: "Cada skin de pacote tem tiro próprio: rastro próprio, impacto próprio (ondas de choque de fogo, gelo estilhaçando com névoa, lascas de esmeralda, raios carmesim ramificados, eclipse negro com coroa dourada, coluna de luz dourada) e aura própria em volta da torre. Nenhuma outra skin usa esses efeitos.",
      },
      {
        en: "Auction house: VIP only, fees in Purchased Gems only, 10% tax on each sale. Direct trades: open to VIPs and to anyone who has cleared phase 5, Purchased Gems only, with the same minimum price, fee and weekly limit as the auction house (10 sales a week with VIP, 3 without; 20% tax without VIP). Free Gems never enter trading. Trading opens with the online mode.",
        ptBR: "Leilão: só para VIP, taxas só em Gemas Compradas e 10% de imposto por venda. Troca direta: aberta para VIPs e para quem já venceu a fase 5, só com Gemas Compradas, com o mesmo preço mínimo, a mesma taxa e o mesmo limite semanal do leilão (10 vendas por semana com VIP, 3 sem; 20% de imposto sem VIP). Gemas Grátis nunca entram nas trocas. As trocas abrem com o modo online.",
      },
      {
        en: "VIP can now be bought with 400 Purchased Gems for 30 days. A VIP bought with Gems pays its daily gift in Free Gems; days paid with money keep paying Purchased Gems.",
        ptBR: "O VIP agora também pode ser comprado com 400 Gemas Compradas, por 30 dias. O VIP comprado com Gemas paga o presente diário em Gemas Grátis; os dias pagos com dinheiro continuam rendendo Gemas Compradas.",
      },
      {
        en: "Fix: Prestige and Duel skins could no longer be obtained for free through the shop.",
        ptBR: "Correção: skins de Prestígio e do Duelo não podem mais ser obtidas de graça pela loja.",
      },
    ],
  },
  {
    id: "v160",
    dateIso: "2026-11-23",
    category: "INTERFACE",
    title: {
      en: "3D Towers Everywhere, New Game Modes Page and Marketplace Page",
      ptBR: "Torres em 3D em Todo Lugar, Página de Modos e Página do Marketplace Novas",
    },
    description: {
      en: "Towers now show in true 3D in the Wiki, Store, Pass, Home, Duel and the tower panel. The game modes page was redone, the Marketplace page now explains how it will work, and the Wiki was updated with the new towers, store and skins.",
      ptBR: "As torres agora aparecem em 3D de verdade na Wiki, Loja, Passe, Home, Duelo e no painel da torre. A página de modos de jogo foi refeita, a página do Marketplace agora explica como ele vai funcionar, e a Wiki foi atualizada com as torres, a loja e as skins novas.",
    },
    highlights: [
      {
        en: "Tower pictures use the same 3D model as the battlefield, with its skin, slowly turning. In the tower panel, tapping a skin opens its 3D preview right under its name.",
        ptBR: "As imagens das torres usam o mesmo modelo 3D do campo de batalha, com a skin, girando devagar. No painel da torre, tocar numa skin abre a prévia 3D logo abaixo do nome.",
      },
      {
        en: "Game modes: every mode in a card of the same shape with the same buttons, the Season and Eternal castles in 3D, and a new Hunts card to pick the phase to hunt in.",
        ptBR: "Modos de jogo: todos os modos em cartões do mesmo formato e com os mesmos botões, os castelos da Season e do Eterno em 3D, e um cartão novo das Caçadas para escolher a fase.",
      },
      {
        en: "Marketplace page: how auctions and trades will work, with each rarity's minimum bid and fee, who can use it and when it opens.",
        ptBR: "Página do Marketplace: como vão funcionar o leilão e as trocas, com lance mínimo e taxa de cada raridade, quem pode usar e quando abre.",
      },
      {
        en: "Wiki: skins list what each one changes in play, and the Store page covers VIP, the daily gift, moment offers, castle skins and every use of Gems.",
        ptBR: "Wiki: as skins mostram o que cada uma muda no jogo, e a página da Loja cobre VIP, presente diário, ofertas do momento, skins de castelo e todos os usos das Gemas.",
      },
      {
        en: "The top menu no longer cuts off on medium screens.",
        ptBR: "O menu do topo não corta mais em telas médias.",
      },
    ],
  },
  {
    id: "v159",
    dateIso: "2026-11-23",
    category: "CONTENT",
    title: {
      en: "The City in 3D, with Townsfolk",
      ptBR: "A Cidade em 3D, com Moradores",
    },
    description: {
      en: "The city next to the castle was rebuilt in 3D: realistic houses and buildings, and little townsfolk who walk around, run from fires and fetch water to put them out.",
      ptBR: "A cidade ao lado do castelo foi refeita em 3D: casas e prédios realistas e moradores pequenos que passeiam, fogem do fogo e buscam água para apagá-lo.",
    },
    highlights: [
      {
        en: "Half-timbered houses, a barn with its field, market, smithy, tavern, chapel, mage tower and treasury, each with its own stone, timber, tile and thatch surfaces.",
        ptBR: "Casas de enxaimel, celeiro com plantação, mercado, ferraria, taverna, capela, torre do mago e tesouraria, cada um com pedra, madeira, telha e palha próprias.",
      },
      {
        en: "When a building catches fire, it smokes and burns, townsfolk flee, and others come running with buckets.",
        ptBR: "Quando um prédio pega fogo, ele solta fumaça e queima, os moradores fogem e outros chegam correndo com baldes.",
      },
    ],
  },
  {
    id: "v158",
    dateIso: "2026-11-23",
    category: "CASTLE",
    title: {
      en: "Four-Tower Castle, the Garrison and Roads into the Gate",
      ptBR: "Castelo de Quatro Torres, a Guarnição e Estradas até o Portão",
    },
    description: {
      en: "The castle now has four towers and a Garrison of archers who shoot only bosses and mini-bosses. It looks far more realistic, stands square to the road, and every road now ends at its gate, where the creatures go in.",
      ptBR: "O castelo agora tem quatro torres e uma Guarnição de arqueiros que atiram só em chefes e mini-chefes. Ele ficou muito mais realista, fica reto em relação à estrada, e toda estrada agora termina no portão, onde as criaturas entram.",
    },
    highlights: [
      {
        en: "Garrison: up to 10 levels bought with gold, up to 12 archers on the towers and walls. They hit Bosses and Mini-Bosses near the gate for 0.4% of their life per second per level (half in Hunts), and a boss reaching the castle knocks them down for 3.5 seconds. It resets with the Season and is kept in the Eternal castle.",
        ptBR: "Guarnição: até 10 níveis comprados com ouro, até 12 arqueiros nas torres e muralhas. Eles acertam Chefes e Mini-Chefes perto do portão com 0,4% da vida por segundo por nível (metade nas Caçadas), e um chefe que chega ao castelo derruba os arqueiros por 3,5 segundos. Zera com a Season e fica fixa no castelo do Eterno.",
      },
      {
        en: "Realistic castle: cut stone and slate with depth, weathering and moss, framed windows and timber balconies for the archers.",
        ptBR: "Castelo realista: pedra lavrada e ardósia com relevo, desgaste e musgo, janelas com moldura e sacadas de madeira para os arqueiros.",
      },
      {
        en: "Every map's road now ends in one standard bend and a straight run up into the front of the gate, painted with the map's own road texture. Creatures walk in through the gate and disappear. Build sites that were in the way were moved, keeping each map's difficulty.",
        ptBR: "A estrada de cada mapa agora termina numa curva padrão e numa reta até a frente do portão, pintada com a textura da própria estrada do mapa. As criaturas entram pelo portão e somem. As bases de torre que estavam no caminho foram mudadas de lugar, mantendo a dificuldade de cada mapa.",
      },
    ],
  },
  {
    id: "v157",
    dateIso: "2026-11-23",
    category: "SYSTEMS",
    title: {
      en: "Hunts, Boss Bestiary and More Inventory Room",
      ptBR: "Caçadas, Bestiário dos Chefes e Mais Espaço no Inventário",
    },
    description: {
      en: "A new way to replay phases you have already cleared, much harder, to complete the Bestiary — which is now tougher and has its own boss page. Plus more inventory room for Gems, and an easier-to-find item fusion.",
      ptBR: "Um jeito novo de jogar de novo fases já vencidas, bem mais difíceis, para completar o Bestiário — que ficou mais exigente e ganhou uma página só dos chefes. E mais espaço no inventário com Gemas, e a fusão de itens mais fácil de achar.",
    },
    highlights: [
      {
        en: "Hunts: replay any phase your Season castle has cleared, in a separate castle, with creatures that have 60% more life, are 12% faster and hit the castle 50% harder. Your Season castle stays as it is.",
        ptBR: "Caçadas: jogue de novo qualquer fase que o castelo da Season já venceu, num castelo separado, com criaturas com 60% mais vida, 12% mais rápidas e que batem 50% mais forte no castelo. Seu castelo da Season não muda.",
      },
      {
        en: "Bestiary stars now take 25, 250 and 1,000 kills of each creature, and the album that grants a skin needs two stars on every creature.",
        ptBR: "As estrelas do Bestiário agora pedem 25, 250 e 1.000 abates de cada criatura, e o álbum que dá skin exige duas estrelas em todas.",
      },
      {
        en: "New boss Bestiary: 1, 3 and 10 kills of each boss. Completing it grants the Hunter's Throne castle skin.",
        ptBR: "Bestiário dos chefes novo: 1, 3 e 10 abates de cada chefe. Completar dá a skin de castelo Trono do Caçador.",
      },
      {
        en: "Inventory expansion: +10 slots at a time, up to 10 times, paid with Gems.",
        ptBR: "Expansão de inventário: +10 espaços por vez, até 10 vezes, paga com Gemas.",
      },
      {
        en: "Item fusion now has its own glowing button in the inventory, with a badge when you have three matching items ready to fuse.",
        ptBR: "A fusão de itens agora tem um botão próprio e brilhante no inventário, com um aviso quando você tem três itens iguais prontos para fundir.",
      },
    ],
  },
  {
    id: "v156",
    dateIso: "2026-11-18",
    category: "INTERFACE",
    title: {
      en: "New Ranking Page and Medallion Icons",
      ptBR: "Página de Ranking Nova e Ícones em Medalhão",
    },
    description: {
      en: "The Ranking page was rebuilt with every ranking in the game in one place, and the icons at the top of the game and on the Ranking became bronze-and-enamel medallions.",
      ptBR: "A página de Ranking foi refeita com todos os rankings do jogo num só lugar, e os ícones do topo do jogo e do Ranking viraram medalhões de bronze e esmalte.",
    },
    highlights: [
      {
        en: "Nine rankings, each in its own tab: Season, Eternal, Duel, Global Boss, Record, Prestige, Bosses, Bestiary and Achievements — with what each one measures and how to climb it.",
        ptBR: "Nove rankings, cada um na sua aba: Season, Eterno, Duelo, Chefe Global, Recorde, Prestígio, Chefes, Bestiário e Conquistas — com o que cada um mede e como subir nele.",
      },
      {
        en: "Your own numbers on every board, a \"your record\" card, and your best marks up front. The podium and other players arrive with the online ranking; until then each board honestly lists only you.",
        ptBR: "Seus números em cada placar, um card com o seu recorde, e suas melhores marcas logo no topo. O pódio e os outros jogadores chegam com o ranking online; até lá cada placar mostra só você, sem jogadores inventados.",
      },
      {
        en: "New medallion icons: a bronze rim with studs, coloured enamel and a raised symbol. A band of light sweeps across them on hover, and a medallion glows softly when something is waiting for you.",
        ptBR: "Ícones novos em medalhão: aro de bronze com rebites, esmalte colorido e símbolo em relevo. Uma faixa de luz passa por eles ao passar o mouse, e o medalhão brilha quando tem algo esperando por você.",
      },
    ],
  },
  {
    id: "v155",
    dateIso: "2026-11-18",
    category: "INTERFACE",
    title: {
      en: "New Store, Season Pass Page and Animations Everywhere",
      ptBR: "Loja Nova, Página do Passe Nova e Animações em Tudo",
    },
    description: {
      en: "The Store and the Season Pass page were redesigned, the buttons at the top of the game got proper emblems, and the game and the website now move: panels, cards, buttons and pages all have their own animations.",
      ptBR: "A Loja e a página do Passe da Season foram redesenhadas, os botões do topo do jogo ganharam emblemas de verdade, e o jogo e o site agora se mexem: janelas, cartas, botões e páginas têm animações próprias.",
    },
    highlights: [
      {
        en: "Store: gem balances in their own plates, the daily gift as a treasure chest, offer cards on a lit stage with discount ribbons, gem prices as pills (Free or Purchased), gem packs as piles that grow with the pack, and featured cards for the Starter Pack (with what's inside, item by item) and the VIP (violet and gold, with a crown).",
        ptBR: "Loja: saldos de gemas em plaquinhas próprias, o presente do dia como um baú, ofertas num palco iluminado com faixa de desconto, preços em gemas Grátis ou Compradas, pacotes de gemas como montes que crescem com o tamanho, e cards em destaque para o Pacote Inicial (com o que vem, item por item) e o VIP (violeta e dourado, com coroa).",
      },
      {
        en: "Season Pass page: your level in a medallion with a progress ring, your XP and the next reward up front, the Free, Premium and Supreme passes side by side (Premium shows this Season's two skins), and a new reward track with a picture for every reward, a gold rail up to your level, and ready rewards glowing.",
        ptBR: "Página do Passe: seu nível num medalhão com anel de progresso, seu XP e a próxima recompensa logo no topo, os passes Grátis, Premium e Supremo lado a lado (o Premium mostra as duas skins desta Season), e uma trilha nova com imagem para cada recompensa, um trilho dourado até o seu nível e as recompensas prontas brilhando.",
      },
      {
        en: "The top bar buttons (Missions, Expeditions, Forge, Talents, Rift, Eternal, City, Bestiary, Inventory) now carry a coloured emblem whose icon moves on hover, with a turning ring of light when something is waiting for you.",
        ptBR: "Os botões do topo (Missões, Expedições, Forja, Talentos, Fenda, Eterno, Cidade, Bestiário, Inventário) agora têm um emblema colorido cujo ícone se mexe ao passar o mouse, com um anel de luz girando quando tem algo esperando por você.",
      },
      {
        en: "Duel cards: forged metal frames by card type, they are dealt into your hand with a flip, playable cards sway and catch a glint, and a card you can't afford yet fills up with mana as it charges.",
        ptBR: "Cartas do Duelo: molduras de metal forjado por tipo de carta, elas chegam à mão virando, as cartas jogáveis balançam e ganham um reflexo, e a carta que você ainda não pode pagar vai se enchendo de mana.",
      },
      {
        en: "Panels open with an entrance and their lists arrive one by one; the elemental blessing card shows the elements of the coming waves; the website's pages, menu and sections animate too. Everything stays still if your system is set to reduce motion.",
        ptBR: "As janelas abrem com animação e as listas aparecem uma a uma; o card da bênção mostra os elementos das próximas ondas; as páginas, o menu e as seções do site também ganharam animação. Tudo fica parado se o seu sistema estiver com \"reduzir movimento\" ligado.",
      },
      {
        en: "The Warden Fragment and the Ancient Core have their own art, and item pictures now show in the Forge recipes, on the item being forged, in profiles and in drop tables.",
        ptBR: "O Fragmento do Guardião e o Núcleo Ancestral ganharam arte própria, e as imagens dos itens agora aparecem nas receitas da Forja, no item sendo forjado, nos perfis e nas tabelas de drop.",
      },
    ],
  },
  {
    id: "v154",
    dateIso: "2026-11-18",
    category: "BOSSES",
    title: {
      en: "Fiercer 3D Bosses, Frozen Bodies and a Castle That Fights Back",
      ptBR: "Chefes 3D Mais Ferozes, Corpos Congelados e um Castelo que Revida",
    },
    description: {
      en: "Elites, Mini-Bosses and Bosses are now solid 3D monsters with real animations, new creatures join them, they leave footprints pressed into the ground, the ice tower's freeze traps them in ice, and the castle reacts to every blow of a Boss.",
      ptBR: "Elites, Mini-Chefes e Chefes agora são monstros 3D de verdade, com animações reais, chegam criaturas novas, eles deixam pegadas marcadas no chão, o congelamento da torre de gelo prende o corpo no gelo, e o castelo reage a cada golpe do Chefe.",
    },
    highlights: [
      {
        en: "Bigger and more menacing: glowing eyes, an aura in their rank's colour, armour (pauldrons, horns, back spikes on the Boss), and a red enraged glow when badly hurt.",
        ptBR: "Maiores e mais ameaçadores: olhos brilhando, aura na cor da patente, armadura (ombreiras, chifres e espinhos nas costas do Chefe) e um brilho vermelho de fúria quando estão muito feridos.",
      },
      {
        en: "Real animations: bosses roar as they step out of the rift, punch the castle gate, break into a run when enraged, and fall with real death animations; their bodies stay on the ground a moment before sinking away.",
        ptBR: "Animações de verdade: os chefes rugem ao sair da fenda, socam o portão do castelo, correm quando enfurecidos e caem com animações reais de morte; o corpo fica um tempo no chão antes de afundar.",
      },
      {
        en: "New creatures: the Pumpkin Hulk mini-boss, plus Yaku zombie, goblin and Mremireh elites. Creatures on the ice maps are no longer drawn as black silhouettes.",
        ptBR: "Criaturas novas: o mini-chefe Pumpkin Hulk e os elites zumbi Yaku, goblin e Mremireh. As criaturas dos mapas de gelo não aparecem mais como silhuetas pretas.",
      },
      {
        en: "Footprints are pressed into the ground and stay where they were made, following every step; bosses crack the ground round theirs.",
        ptBR: "As pegadas ficam marcadas no chão, no lugar onde foram feitas, acompanhando cada passo; os chefes racham o chão em volta das deles.",
      },
      {
        en: "When the ice tower freezes a 3D monster, its body is wrapped in clear ice with crystals bursting out and it stands still; the ice shatters when it thaws.",
        ptBR: "Quando a torre de gelo congela um monstro 3D, o corpo fica envolto em gelo transparente com cristais saindo e ele fica parado; o gelo estilhaça quando derrete.",
      },
      {
        en: "Each Boss blow on the gate: the castle rocks, stones break off the gatehouse, cracks spread round the arch, its crystal strikes back with lightning and the defenders pour burning oil on the attacker. These are visual only and do no damage; Mini-Boss blows get a lighter version.",
        ptBR: "A cada golpe do Chefe no portão: o castelo balança, pedras se soltam da guarita, rachaduras se espalham em volta do arco, o cristal revida com raios e os defensores despejam óleo fervendo no atacante. Isso é só visual e não causa dano; os golpes do Mini-Chefe têm uma versão mais leve.",
      },
    ],
  },
  {
    id: "v153",
    dateIso: "2026-11-18",
    category: "TOWERS",
    title: {
      en: "3D Towers on the Map",
      ptBR: "Torres em 3D no Mapa",
    },
    description: {
      en: "Towers are now built in 3D on the battlefield, standing on stone foundations, changing shape as they evolve, and every skin has its own model and its own shot effects.",
      ptBR: "As torres agora são construídas em 3D no campo de batalha, firmes em fundações de pedra, mudando de forma conforme evoluem, e cada skin tem o seu próprio modelo e os seus próprios efeitos de tiro.",
    },
    highlights: [
      {
        en: "Each tower visibly evolves at every stage, with a rune circle at the highest stages.",
        ptBR: "Cada torre evolui de forma visível a cada estágio, com um círculo rúnico nos estágios mais altos.",
      },
      {
        en: "Skins in their element's theme get their own 3D body (including the jade dragon and the Ancient Guardian carved in a glacier); the rest keep the standard tower. Every skin has its own shot trail, impact and aura in its colours.",
        ptBR: "As skins no tema do seu elemento ganham corpo 3D próprio (incluindo o dragão de jade e o Guardião Ancestral esculpido numa geleira); as outras usam a torre padrão. Toda skin tem rastro de tiro, impacto e aura próprios, nas suas cores.",
      },
      {
        en: "Prefer the flat towers? Open the game with ?towers=2d at the end of the address.",
        ptBR: "Prefere as torres planas? Abra o jogo com ?towers=2d no fim do endereço.",
      },
    ],
  },
  {
    id: "v152",
    dateIso: "2026-11-18",
    category: "CONTENT",
    title: {
      en: "Living Light Towers and Real Lava Pits",
      ptBR: "Torres de Luz Vivas e Poços de Lava de Verdade",
    },
    description: {
      en: "The braziers along the road and the lava pools of the volcanic map are now 3D: the braziers burn and light the ground, and the old painted lava gave way to real molten pits.",
      ptBR: "Os braseiros na beira da estrada e as poças de lava do mapa vulcânico agora são 3D: os braseiros queimam e iluminam o chão, e a lava pintada antiga deu lugar a poços de lava derretida de verdade.",
    },
    highlights: [
      {
        en: "Lava pits sink below the ground, ringed by jagged black rock that glows where it meets the melt; crust plates drift on glowing seams, bubbles swell and burst, small flames lick up with smoke rolling off, and the pit lights the ground round it.",
        ptBR: "Os poços de lava ficam abaixo do chão, cercados de rocha preta irregular que brilha onde encosta na lava; placas de crosta flutuam sobre rachaduras em brasa, bolhas crescem e estouram, chamas pequenas sobem soltando fumaça e o poço ilumina o chão em volta.",
      },
    ],
  },
  {
    id: "v151",
    dateIso: "2026-11-18",
    category: "SYSTEMS",
    title: {
      en: "Tower Fusion, Gold Interest and Elemental Waves",
      ptBR: "Fusão de Torres, Juros de Ouro e Ondas Elementais",
    },
    description: {
      en: "Three new ways to plan a run: fuse two towers of different elements into one stronger tower, earn interest on the gold you save, and read each wave's element to pick the right towers, with a blessing to choose every 5 waves.",
      ptBR: "Três jeitos novos de planejar a partida: fundir duas torres de elementos diferentes numa torre mais forte, ganhar juros sobre o ouro guardado e ler o elemento de cada onda para escolher as torres certas, com uma bênção para escolher a cada 5 ondas.",
    },
    highlights: [
      {
        en: "Fusion: two towers at level 10 or more, close to each other and of different elements, become one — 6 combinations, like Steam, Plasma or Fire Arrows. The fused tower deals 50% more damage and adds part of its partner's effect (burn, slow, crit or chain). Pay in gold, or in Free or Purchased gems, as you prefer; you can split it back at any time.",
        ptBR: "Fusão: duas torres no nível 10 ou mais, perto uma da outra e de elementos diferentes, viram uma só — 6 combinações, como Vapor, Plasma ou Flechas em Chamas. A torre fundida causa 50% mais dano e ganha parte do efeito da parceira (queimadura, lentidão, crítico ou corrente). Pague em ouro ou em gemas Grátis ou Compradas, como preferir; dá para separar a qualquer momento.",
      },
      {
        en: "Interest: at the end of each wave, your banked gold earns 2%, never more than half of the gold that wave's kills paid.",
        ptBR: "Juros: no fim de cada onda, o ouro guardado rende 2%, nunca mais que metade do ouro que os abates daquela onda deram.",
      },
      {
        en: "Elemental waves: from wave 6, ordinary waves carry an element (Fire, Ice, Storm or Nature), shown ahead of time. The tower that beats it deals 30% more damage, the same element 25% less. Boss waves have no element.",
        ptBR: "Ondas elementais: a partir da onda 6, as ondas comuns trazem um elemento (Fogo, Gelo, Tempestade ou Natureza), mostrado com antecedência. A torre que vence o elemento causa 30% mais dano, a do mesmo elemento 25% menos. Ondas de chefe não têm elemento.",
      },
      {
        en: "Blessing: every 5 waves you pick an element and its towers deal 15% more damage for the next 5 waves. The card shows the coming waves' elements and how many towers of each element you have.",
        ptBR: "Bênção: a cada 5 ondas você escolhe um elemento e as torres dele causam 15% mais dano pelas próximas 5 ondas. O card mostra os elementos das próximas ondas e quantas torres de cada elemento você tem.",
      },
    ],
  },
  {
    id: "v150",
    dateIso: "2026-11-16",
    category: "FIXES",
    title: {
      en: "The Castle Stands on Every Map",
      ptBR: "O Castelo Firme em Todos os Mapas",
    },
    description: {
      en: "On some maps the 3D castle still looked set down on top of the ground. It now stands on the ground of every map.",
      ptBR: "Em alguns mapas o castelo 3D ainda parecia apoiado por cima do chão. Agora ele fica firme no chão de todos os mapas.",
    },
    highlights: [
      {
        en: "The snow piles on the ice maps and the dunes in the desert, which used to float around the castle, are gone.",
        ptBR: "Os montes de neve nos mapas de gelo e as dunas do deserto, que flutuavam em volta do castelo, foram removidos.",
      },
      {
        en: "The trodden earth under the castle now uses each map's own ground colour, with a softer, irregular edge, instead of a dark patch that looked like a hole on the volcano, the ruins and the Abyss.",
        ptBR: "A terra batida embaixo do castelo agora usa a cor do chão de cada mapa, com uma borda mais suave e irregular, em vez de uma mancha escura que parecia um buraco no vulcão, nas ruínas e no Abismo.",
      },
    ],
  },
  {
    id: "v149",
    dateIso: "2026-11-16",
    category: "INTERFACE",
    title: {
      en: "Map Zoom and Matching Creatures",
      ptBR: "Zoom no Mapa e Monstros na Mesma Escala",
    },
    description: {
      en: "You can now zoom into the battle and move around the map, and the 3D Elites and bosses finally match the rest of the horde in size and style.",
      ptBR: "Agora dá para aproximar a câmera da batalha e andar pelo mapa, e os Elites e chefes em 3D finalmente combinam com o resto da horda em tamanho e estilo.",
    },
    highlights: [
      {
        en: "Mouse wheel zooms in where the pointer is; drag the map to move around. The buttons in the map's corner (or the +, − and 0 keys) zoom in, zoom out and show the whole map again.",
        ptBR: "A roda do mouse aproxima onde o ponteiro está, e arrastar o mapa move a câmera. Os botões no canto do mapa (ou as teclas +, − e 0) aproximam, afastam e voltam a mostrar o mapa inteiro.",
      },
      {
        en: "Everything follows the zoom: towers, creatures, the castle, footprints and effects, and tapping a spot to build works the same zoomed in.",
        ptBR: "Tudo acompanha o zoom: torres, monstros, castelo, pegadas e efeitos, e tocar num lugar para construir funciona igual com o zoom.",
      },
      {
        en: "3D Elites, Mini-Bosses and Bosses now follow the same size rule as the rest of the horde: an Elite is a little bigger than its ordinary kind, a Boss about twice its size, instead of towering over everything.",
        ptBR: "Elites, Mini-Chefes e Chefes em 3D agora seguem a mesma regra de tamanho do resto da horda: um Elite é um pouco maior que o comum do mesmo tipo e um Chefe tem cerca do dobro, em vez de ficarem gigantes.",
      },
      {
        en: "They also got the same dark ink outline as the other creatures, so the whole horde reads as one.",
        ptBR: "Eles também ganharam o mesmo contorno escuro dos outros monstros, então a horda inteira parece uma coisa só.",
      },
    ],
  },
  {
    id: "v148",
    dateIso: "2026-11-16",
    category: "BOSSES",
    title: {
      en: "Bosses Break Down the Gate",
      ptBR: "Chefes Arrombam o Portão",
    },
    description: {
      en: "Elites, Mini-Bosses and Bosses that reach the castle no longer squeeze through a gate far too small for them. Each one stops before the gate and goes in its own way.",
      ptBR: "Elites, Mini-Chefes e Chefes que chegam ao castelo não se espremem mais por um portão pequeno demais para eles. Cada um para diante do portão e entra do seu jeito.",
    },
    highlights: [
      {
        en: "A Boss strikes the gate three times and a Mini-Boss twice. Every blow shakes the castle, throws sparks and stone dust and sends a shockwave along the ground.",
        ptBR: "O Chefe golpeia o portão três vezes e o Mini-Chefe duas. Cada golpe faz o castelo tremer, solta faíscas e pó de pedra e espalha uma onda de impacto pelo chão.",
      },
      {
        en: "Then it darkens and comes apart into a violet mist drawn in through the doorway, ending in a dull blow inside the walls.",
        ptBR: "Depois ele escurece e se desfaz numa névoa roxa puxada para dentro pela porta, e termina com um golpe surdo atrás das muralhas.",
      },
      {
        en: "Elites walk straight up to the open gate and dissolve as they step in.",
        ptBR: "Os Elites vão direto até o portão aberto e se desfazem ao entrar.",
      },
    ],
  },
  {
    id: "v147",
    dateIso: "2026-11-16",
    category: "CASTLE",
    title: {
      en: "Footprints and a Castle on Solid Ground",
      ptBR: "Pegadas e um Castelo no Chão",
    },
    description: {
      en: "The horde now leaves its tracks on the road, and the 3D castle stands on the map's own ground instead of sitting on a platform, with a gate that swings open for the creatures that reach it.",
      ptBR: "A horda agora deixa rastros na estrada, e o castelo 3D fica direto no chão do mapa em vez de em cima de uma plataforma, com um portão que se abre para os monstros que chegam até ele.",
    },
    highlights: [
      {
        en: "Every creature leaves footprints that fade after a few seconds. The 3D ones print exactly where each foot lands; heavy ones raise a little dust.",
        ptBR: "Todo monstro deixa pegadas que somem depois de alguns segundos. Os monstros 3D marcam o chão exatamente onde cada pé pisa, e os pesados levantam um pouco de poeira.",
      },
      {
        en: "Each map takes prints its own way: mud in the forest, pressed snow on the ice, sand in the desert, ash with a dying ember on the volcano, a faint glow in the Abyss.",
        ptBR: "Cada mapa marca do seu jeito: barro na floresta, neve afundada no gelo, areia no deserto, cinza com brasa se apagando no vulcão e um leve brilho no Abismo.",
      },
      {
        en: "The castle stands on packed earth with rubble around its walls, and its shadow falls the same way as every other shadow on the map.",
        ptBR: "O castelo fica sobre terra batida com entulho em volta das muralhas, e a sombra dele cai para o mesmo lado das outras sombras do mapa.",
      },
      {
        en: "A trodden path leads from the road to the gate. When the horde arrives the portcullis rises and two wooden doors swing open.",
        ptBR: "Um caminho de terra leva da estrada até o portão. Quando a horda chega, a grade sobe e duas portas de madeira se abrem.",
      },
      {
        en: "Creatures that get in die inside the walls: dust and a dark burst rise over the castle, and they no longer walk out the far side.",
        ptBR: "Os monstros que entram morrem lá dentro: sobe poeira e uma explosão escura por cima das muralhas, e eles não saem mais pelo outro lado.",
      },
    ],
  },
  {
    id: "v146",
    dateIso: "2026-11-16",
    category: "CONTENT",
    title: {
      en: "3D Castle and Creatures",
      ptBR: "Castelo e Monstros em 3D",
    },
    description: {
      en: "The castle and the horde's strongest are now living 3D models on top of the map you know: the castle moves, opens its gate and takes the hits, and every Elite, Mini-Boss and Boss is a new animated creature.",
      ptBR: "O castelo e os mais fortes da horda agora são modelos 3D vivos sobre o mapa que você já conhece: o castelo se mexe, abre o portão e sente os golpes, e todo Elite, Mini-Chefe e Chefe é um monstro animado novo.",
    },
    highlights: [
      {
        en: "Ordinary enemies keep their usual look. Elites, Mini-Bosses and Bosses are five new animated creatures that really walk, turn and fall, and every map dresses them in its own colours: reddish on the volcano, frosted on the ice, purple in the Abyss.",
        ptBR: "Os inimigos comuns continuam com o visual de sempre. Elites, Mini-Chefes e Chefes são cinco monstros animados novos, que andam, viram e caem de verdade, e cada mapa os veste com as suas cores: avermelhados no vulcão, gelados no gelo, roxos no Abismo.",
      },
      {
        en: "The castle's gate faces the road the horde comes in on. Banners wave, torches burn and the gate crystal pulses.",
        ptBR: "O portão do castelo fica de frente para a estrada por onde a horda chega. As bandeiras balançam, as tochas queimam e o cristal do portão pulsa.",
      },
      {
        en: "When one of them reaches the castle the portcullis rises: it walks in by the gate and is gone, and the castle shakes and throws sparks.",
        ptBR: "Quando um deles chega ao castelo, a grade do portão sobe: ele entra pelo portão e some lá dentro, e o castelo treme e solta faíscas.",
      },
      {
        en: "As it loses HP the castle starts to smoke, then its windows catch fire. Castle skins and each map's castle look carry over.",
        ptBR: "Conforme perde vida, o castelo começa a soltar fumaça e depois pega fogo nas janelas. As skins de castelo e o visual de castelo de cada mapa continuam valendo.",
      },
      {
        en: "These creatures climb out of the rift and cast real shadows on the ground.",
        ptBR: "Esses monstros saem de dentro da fenda e projetam sombras de verdade no chão.",
      },
    ],
  },
  {
    id: "v145",
    dateIso: "2026-11-15",
    category: "INTERFACE",
    title: {
      en: "New Inventory",
      ptBR: "Novo Inventário",
    },
    description: {
      en: "The Inventory was a narrow window that made you scroll for everything. It's now one wide screen: your items on the left, the picked item's details on the right.",
      ptBR: "O Inventário era uma janela estreita em que tudo exigia rolar. Agora é uma tela larga: seus itens à esquerda e os detalhes do item escolhido à direita.",
    },
    highlights: [
      {
        en: "Every slot is drawn, empty ones included, with a bar showing how full your bag is.",
        ptBR: "Todos os espaços aparecem, inclusive os vazios, com uma barra mostrando o quanto a bolsa está cheia.",
      },
      {
        en: "Sort by rarity or by newest, and items worn by a tower are marked \"Equipped\", with the tower's name in the details.",
        ptBR: "Ordene por raridade ou pelos mais novos, e itens usados por uma torre aparecem marcados como \"Equipado\", com o nome da torre nos detalhes.",
      },
      {
        en: "Fusion is now a mode: tap \"Fuse items\", then tap 3 items, or use the 3× button to fill the bench with your weakest copies of a rarity. Items that can't join are dimmed.",
        ptBR: "A Fusão virou um modo: toque em \"Fundir itens\" e escolha 3 itens, ou use o botão 3× para encher a bancada com suas cópias mais fracas de uma raridade. Itens que não podem entrar ficam apagados.",
      },
      {
        en: "Gem Shards turn into Free Gems with one button at the top.",
        ptBR: "Os Fragmentos de Gema viram Gemas Grátis com um botão no topo.",
      },
      {
        en: "On phones the Inventory fills the whole screen; tapping an item opens its details.",
        ptBR: "No celular o Inventário ocupa a tela inteira, e tocar em um item abre os detalhes.",
      },
    ],
  },
  {
    id: "v144",
    dateIso: "2026-11-15",
    category: "BALANCE",
    title: {
      en: "Store: Forge materials cost more, Epic Essence most of all",
      ptBR: "Loja: materiais da Forja mais caros, principalmente Essência Épica",
    },
    description: {
      en: "The daily Forge offers were so cheap that buying beat playing. Playing is the main way to forge again, and the Store is a small shortcut.",
      ptBR: "As ofertas diárias da Forja estavam tão baratas que comprar valia mais que jogar. Jogar volta a ser o caminho principal para forjar, e a Loja é um atalho pequeno.",
    },
    highlights: [
      {
        en: "Splinters: 1 Purchased Gem each (was 0.75).",
        ptBR: "Estilhaços: 1 Gema Comprada cada (antes 0,75).",
      },
      {
        en: "Rare Essence: 10 for 80 Purchased Gems (was 50).",
        ptBR: "Essência Rara: 10 por 80 Gemas Compradas (antes 50).",
      },
      {
        en: "Epic Essence: 2 a day for 160 Purchased Gems (was 3 for 90), now 10 times the price of a Rare Essence.",
        ptBR: "Essência Épica: 2 por dia por 160 Gemas Compradas (antes 3 por 90), agora 10 vezes o preço de uma Essência Rara.",
      },
      {
        en: "Paying with Free Gems still costs 1.5 times as much.",
        ptBR: "Pagar com Gemas Grátis continua custando 1,5 vez mais.",
      },
    ],
  },
  {
    id: "v143",
    dateIso: "2026-11-15",
    category: "INTERFACE",
    title: {
      en: "New Duel lobby: every mode up front, everything else in tabs",
      ptBR: "Novo lobby do Duelo: todos os modos no topo e o resto em abas",
    },
    description: {
      en: "The Duel lobby was one long page. Now the four ways to play sit at the top as big cards, and the rest is one tap away.",
      ptBR: "O lobby do Duelo era uma página comprida. Agora os quatro jeitos de jogar ficam no topo em cartões grandes, e o resto está a um toque.",
    },
    highlights: [
      {
        en: "\"Choose your battle\": Ranked, Event of the day, Weekend Tournament and Weekly Challenge, each with its arena art, colour, status (first win, rounds won, this week's prize) and its own play button.",
        ptBR: "\"Escolha sua batalha\": Ranqueada, Evento do dia, Torneio de Fim de Semana e Desafio Semanal, cada um com a arte da arena, cor própria, situação (primeira vitória, rodadas vencidas, prêmio da semana) e botão de jogar.",
      },
      {
        en: "Tabs below them: Deck, Missions, Rewards, Mastery, History and Shop. The bar stays pinned while you scroll, remembers the last tab, and shows a red count when missions or mastery levels are ready to collect.",
        ptBR: "Abas logo abaixo: Deck, Missões, Recompensas, Mestria, Histórico e Loja. A barra fica fixa ao rolar, lembra a última aba aberta e mostra um número vermelho quando há missões ou níveis de mestria para pegar.",
      },
      {
        en: "On phones the mode cards turn into compact rows so all four fit quickly.",
        ptBR: "No celular os cartões de modo viram fileiras compactas para os quatro caberem rápido.",
      },
    ],
  },
  {
    id: "v142",
    dateIso: "2026-11-14",
    category: "SYSTEMS",
    title: {
      en: "Duel: card collection",
      ptBR: "Duelo: coleção de cartas",
    },
    description: {
      en: "Everyone starts the Duel with the starter deck; the other 8 cards are earned by climbing the arenas, never sold for Gems or money.",
      ptBR: "Todo mundo começa o Duelo com o deck inicial; as outras 8 cartas se ganham subindo de arena, e nunca são vendidas por Gemas ou dinheiro.",
    },
    highlights: [
      {
        en: "Starter deck: the 4 towers plus Crawlers, Runners, Brute and Shieldbearers.",
        ptBR: "Deck inicial: as 4 torres e Rastejantes, Corredores, Bruto e Escudeiros.",
      },
      {
        en: "Each arena frees two cards the moment you first reach it: Volcanic Wastes (Swarm, Rage), Frozen Tundra (Freeze, Ironclad), Abyss (Meteor, Regenerators), Crystal Sea (Disabler, Rune Ward). Losing trophies later never takes them back.",
        ptBR: "Cada arena libera duas cartas na primeira vez que você chega nela: Ermos Vulcânicos (Enxame, Fúria), Tundra Congelada (Congelar, Couraçado), Abismo (Meteoro, Regeneradores), Mar de Cristal (Desativador, Égide Rúnica). Perder troféus depois nunca tira a carta.",
      },
      {
        en: "Can't wait? Unlock a card early with Duel Coins (150 to 800), which are earned only by playing.",
        ptBR: "Não quer esperar? Libere a carta antes com Moedas de Duelo (de 150 a 800), que só se ganham jogando.",
      },
      {
        en: "Draft and Random Decks events still lend every card for the match, so you can try them first. Anything already in one of your decks stays yours.",
        ptBR: "Os eventos Draft e Decks Aleatórios continuam emprestando todas as cartas na partida, então dá para testar antes. O que já estava num deck seu continua seu.",
      },
    ],
  },
  {
    id: "v141",
    dateIso: "2026-11-14",
    category: "BALANCE",
    title: {
      en: "Balance pass: Frostborn and Stormcaller buffs, softer Swarm waves",
      ptBR: "Revisão de equilíbrio: Frostborn e Stormcaller mais fortes, ondas de Enxame mais justas",
    },
    description: {
      en: "We simulated hundreds of hours of Season play with every tower combination. Frostborn and Stormcaller were pulling less weight than the other two, and Swarm waves spiked well above the waves around them.",
      ptBR: "Simulamos centenas de horas de Season com todas as combinações de torres. Frostborn e Stormcaller rendiam menos que as outras duas, e as ondas de Enxame davam um pico muito acima das ondas em volta.",
    },
    highlights: [
      {
        en: "Frostborn: base damage 8 → 12 and slow 25% → 30%. It's still the support tower, but now it hurts too.",
        ptBR: "Frostborn: dano base de 8 para 12 e lentidão de 25% para 30%. Continua sendo a torre de suporte, mas agora também machuca.",
      },
      {
        en: "Stormcaller: base damage 14 → 16.",
        ptBR: "Stormcaller: dano base de 14 para 16.",
      },
      {
        en: "Swarm waves (42, 62, 82…) still bring 60% more enemies, but their total life is now capped at 1.2× a normal wave's: many weaker enemies instead of a wall.",
        ptBR: "As ondas de Enxame (42, 62, 82…) continuam trazendo 60% mais inimigos, mas a vida total agora tem teto de 1,2× a de uma onda normal: muitos inimigos mais fracos em vez de um muro.",
      },
      {
        en: "Ironwood and Inferno are unchanged, and nothing changed for bosses.",
        ptBR: "Ironwood e Inferno não mudaram, e nada mudou nos chefes.",
      },
    ],
  },
  {
    id: "v140",
    dateIso: "2026-11-14",
    category: "CONTENT",
    title: {
      en: "Duel: 3 new cards, the Crystal Sea arena, AI commanders and match MVP",
      ptBR: "Duelo: 3 cartas novas, arena Mar de Cristal, comandantes da IA e MVP da partida",
    },
    description: {
      en: "A big Duel update: new ways to attack, a fifth arena for Legends, a proper match intro and a result screen that shows what each of your cards did.",
      ptBR: "Uma atualização grande do Duelo: novos jeitos de atacar, uma quinta arena para Lendas, uma abertura de partida de verdade e um resultado que mostra o que cada carta sua fez.",
    },
    highlights: [
      {
        en: "Regenerators (4 mana): two creatures that heal 6% of their life every second, so you have to burst them down.",
        ptBR: "Regeneradores (4 de mana): duas criaturas que curam 6% da vida por segundo, então é preciso derrubar de uma vez.",
      },
      {
        en: "Disabler (5 mana): every 3.5s it jams the towers near it for 1.6s; jammed towers crackle with violet static.",
        ptBR: "Desativador (5 de mana): a cada 3,5s trava as torres perto dele por 1,6s; torres travadas soltam faíscas roxas.",
      },
      {
        en: "Rune Ward (3 mana spell): your creatures on the opponent's road get a golden shield worth 40% of their life for 8s.",
        ptBR: "Égide Rúnica (feitiço de 3 de mana): suas criaturas na estrada do adversário ganham um escudo dourado de 40% da vida por 8s.",
      },
      {
        en: "New arena at 2,000 trophies: the Crystal Sea, against Lumen, the Crystal Tyrant, who plays the new cards.",
        ptBR: "Arena nova a partir de 2.000 troféus: Mar de Cristal, contra Lumen, o Tirano de Cristal, que joga com as cartas novas.",
      },
      {
        en: "Every arena now has its own AI commander (Bramble, Cindra, Hoarfang, Vexor, Lumen), always labelled as the AI. Matches open with a VS card and a 3-2-1 countdown.",
        ptBR: "Cada arena agora tem seu comandante da IA (Bramble, Cindra, Hoarfang, Vexor, Lumen), sempre identificado como IA. As partidas abrem com um cartão de VS e uma contagem 3-2-1.",
      },
      {
        en: "The result screen lists your best cards of the match (damage and castle damage) and crowns the MVP.",
        ptBR: "A tela de resultado lista suas melhores cartas da partida (dano e dano no castelo) e marca o MVP.",
      },
    ],
  },
  {
    id: "v139",
    dateIso: "2026-11-14",
    category: "INTERFACE",
    title: {
      en: "Music for the Duel and the Global Boss",
      ptBR: "Música própria do Duelo e do Boss Global",
    },
    description: {
      en: "The Duel and the Global Boss now have their own orchestral music instead of the site theme.",
      ptBR: "O Duelo e o Boss Global agora têm música orquestral própria em vez do tema do site.",
    },
    highlights: [
      {
        en: "Duel: a fast arena battle theme with drums, a string ostinato and a brass melody.",
        ptBR: "Duelo: um tema de batalha rápido, com bateria, cordas em ostinato e melodia nos metais.",
      },
      {
        en: "Global Boss: a dark, heavy cue with choir, war drums, bells and the Serpent's own motif.",
        ptBR: "Boss Global: uma música sombria e pesada, com coral, tambores de guerra, sinos e o tema da própria Serpente.",
      },
      {
        en: "The music changes as you move between Home, the Duel and the Global Boss, and the music button keeps whichever is playing.",
        ptBR: "A música troca quando você vai da Home para o Duelo ou para o Boss Global, e o botão de música mantém a que está tocando.",
      },
    ],
  },
  {
    id: "v138",
    dateIso: "2026-11-13",
    category: "INTERFACE",
    title: {
      en: "The Eternal Merchant is easier to find",
      ptBR: "Mercador Eterno mais fácil de achar",
    },
    description: {
      en: "The Eternal Merchant was tucked behind a small tab inside the Eternal castle. Now there are clearer ways to reach it.",
      ptBR: "O Mercador Eterno ficava escondido numa aba pequena dentro do castelo Eterno. Agora dá para chegar nele por caminhos mais claros.",
    },
    highlights: [
      {
        en: "The Eternal Mode card on the Season page has an \"Eternal Merchant\" button that opens the castle straight on the merchant, and shows your Eternal Marks.",
        ptBR: "O cartão do Modo Eterno na página da Season tem o botão \"Mercador Eterno\", que abre o castelo direto no mercador, e mostra suas Marcas Eternas.",
      },
      {
        en: "The Eternal panel's three tabs (contracts, milestones, merchant) are now clear buttons side by side.",
        ptBR: "As três abas do painel Eterno (contratos, marcos, mercador) agora são botões claros, lado a lado.",
      },
      {
        en: "On phones, the ETERNAL button comes right after the speed buttons in the Eternal castle, and the button row fades at the edge to show it scrolls.",
        ptBR: "No celular, o botão ETERNO vem logo depois dos botões de velocidade no castelo Eterno, e a fileira de botões esmaece na borda para mostrar que rola.",
      },
    ],
  },
  {
    id: "v137",
    dateIso: "2026-11-13",
    category: "INTERFACE",
    title: {
      en: "New game mode picker",
      ptBR: "Nova vitrine de modos de jogo",
    },
    description: {
      en: "The Season page now opens with an illustrated card for each way to play, instead of text boxes further down the page.",
      ptBR: "A página da Season agora abre com um cartão ilustrado para cada jeito de jogar, em vez de caixas de texto mais abaixo na página.",
    },
    highlights: [
      {
        en: "A big Season card with this Season's castle and land, then Eternal Mode, Duel and the Global Boss, each with its own art and colour.",
        ptBR: "Um cartão grande da Season com o castelo e a terra desta Season, e depois Modo Eterno, Duelo e Boss Global, cada um com arte e cor próprias.",
      },
      {
        en: "Each card shows two live figures (your record, rank, the Serpent's life, attempts left) and a play button; clicking the art plays too.",
        ptBR: "Cada cartão mostra dois números ao vivo (seu recorde, patente, vida da Serpente, tentativas que restam) e um botão de jogar; clicar na arte também entra no modo.",
      },
      {
        en: "The Global Boss card shows the Serpent moving live, with a \"Live now\" badge.",
        ptBR: "O cartão do Boss Global mostra a Serpente se mexendo ao vivo, com o selo \"Ao vivo\".",
      },
    ],
  },
  {
    id: "v136",
    dateIso: "2026-11-13",
    category: "INTERFACE",
    title: {
      en: "One pop-up at a time",
      ptBR: "Um pop-up de cada vez",
    },
    description: {
      en: "Pop-ups no longer pile up on top of each other.",
      ptBR: "Os pop-ups não aparecem mais um em cima do outro.",
    },
    highlights: [
      {
        en: "Home and Season show at most one pop-up per visit: the daily reward comes first, and the Global Boss alert waits for your next visit (except in the Serpent's last 24 hours).",
        ptBR: "Home e Season mostram no máximo um pop-up por visita: a recompensa diária vem primeiro, e o aviso do Boss Global espera a próxima visita (menos nas últimas 24 horas da Serpente).",
      },
      {
        en: "New players aren't greeted by the Global Boss alert before they've played a wave.",
        ptBR: "Quem acabou de chegar não recebe o aviso do Boss Global antes de jogar uma onda.",
      },
      {
        en: "In a match, the Roulette prompt waits while a tutorial card is on screen instead of covering it.",
        ptBR: "Na partida, o aviso da Roleta espera enquanto um cartão do tutorial está na tela, em vez de ficar por cima dele.",
      },
    ],
  },
  {
    id: "v135",
    dateIso: "2026-11-13",
    category: "INTERFACE",
    title: {
      en: "Polish pass: Marketplace, pop-ups, phones and first visit",
      ptBR: "Revisão geral: Mercado, pop-ups, celular e primeira visita",
    },
    description: {
      en: "A round of fixes found by going through every page and playing a Season run from the start.",
      ptBR: "Uma rodada de correções encontradas percorrendo todas as páginas e jogando uma partida da Season desde o começo.",
    },
    highlights: [
      {
        en: "Marketplace: Trading can't be unlocked until Horde Nova is online, since there is nobody else to trade with yet, so no Gems get spent on it. The page says so.",
        ptBR: "Mercado: as Trocas não podem ser desbloqueadas até o Horde Nova estar online, já que ainda não há com quem trocar, então nenhuma Gema é gasta nisso. A página avisa.",
      },
      {
        en: "The daily reward and Global Boss pop-ups now close with Esc, and a brand-new player gets a welcome instead of \"thanks for coming back\".",
        ptBR: "Os pop-ups da recompensa diária e do Boss Global agora fecham com Esc, e quem joga pela primeira vez recebe boas-vindas em vez de \"obrigado por voltar\".",
      },
      {
        en: "Phones: the top menu scrolls to the page you're on, a tapped link no longer stays lit, and the Home caption no longer covers the Season banner.",
        ptBR: "Celular: o menu do topo rola até a página em que você está, o link tocado não fica mais aceso, e a legenda da Home não cobre mais o aviso da Season.",
      },
      {
        en: "The Season page's testing tools and the unfinished online-account box are hidden from players.",
        ptBR: "As ferramentas de teste da página da Season e o quadro da conta online, que ainda não existe, ficaram escondidos dos jogadores.",
      },
    ],
  },
  {
    id: "v134",
    dateIso: "2026-11-13",
    category: "CASTLE",
    title: {
      en: "Obsidian Bastion rebuilt as its own fortress",
      ptBR: "Bastião de Obsidiana reconstruído como fortaleza própria",
    },
    description: {
      en: "The Obsidian Bastion looked too much like the Infernal Keep. It's now a different building with its own colour.",
      ptBR: "O Bastião de Obsidiana estava parecido demais com a Fortaleza Infernal. Agora é outra construção, com cor própria.",
    },
    highlights: [
      {
        en: "A squat black-glass bastion with square towers and flat battlements, instead of tall red spires.",
        ptBR: "Um bastião baixo de vidro negro, com torres quadradas e ameias planas, em vez de torres altas e vermelhas.",
      },
      {
        en: "Obsidian shards float over the keep and towers, jade runes glow on the walls, black monoliths stand around it and a still dark moat replaces the lava.",
        ptBR: "Fragmentos de obsidiana flutuam sobre a torre central e as torres, runas de jade brilham nas paredes, monólitos negros cercam o castelo e um fosso escuro e parado substitui a lava.",
      },
      {
        en: "Its living effect is now small black-glass shards drifting up in jade light, instead of embers.",
        ptBR: "O efeito em volta agora são pequenos fragmentos de vidro negro subindo com luz de jade, em vez de brasas.",
      },
    ],
  },
  {
    id: "v133",
    dateIso: "2026-11-13",
    category: "INTERFACE",
    title: {
      en: "Sound in the Duel and the Global Boss, and a Duel that fits on phones",
      ptBR: "Som no Duelo e no Boss Global, e Duelo que cabe no celular",
    },
    description: {
      en: "The Duel and the Global Boss were silent. Now they use the game's sounds, and the Duel match screen fits on a phone.",
      ptBR: "O Duelo e o Boss Global eram mudos. Agora usam os sons do jogo, e a tela da partida do Duelo cabe no celular.",
    },
    highlights: [
      {
        en: "Duel: tower shots, creature deaths, castle hits, builds and upgrades, each spell, double mana, overtime and the result. Your side sounds louder than the opponent's, and emotes pop.",
        ptBR: "Duelo: tiros das torres, mortes de criaturas, golpes no castelo, construções e melhorias, cada feitiço, mana em dobro, prorrogação e o resultado. O seu lado soa mais alto que o do adversário, e os emotes fazem barulho.",
      },
      {
        en: "Global Boss: the Serpent's arrival and each phase, your shots and crits, Star Strikes, falling stars, its shield and the end of the raid. Other players' shots play softly.",
        ptBR: "Boss Global: a chegada da Serpente e cada fase, seus tiros e críticos, o Golpe Estelar, as estrelas caindo, o escudo e o fim do ataque. Os tiros dos outros jogadores tocam baixinho.",
      },
      {
        en: "On phones, the Duel board, both castle bars and your whole hand now fit on screen, and long card names no longer spill out.",
        ptBR: "No celular, o tabuleiro do Duelo, as duas barras de castelo e a mão inteira agora cabem na tela, e nomes longos de carta não vazam mais.",
      },
    ],
  },
  {
    id: "v132",
    dateIso: "2026-11-13",
    category: "CONTENT",
    title: {
      en: "Duel: a new event every day",
      ptBR: "Duelo: um evento novo todo dia",
    },
    description: {
      en: "The Duel lobby has an Event of the day that changes at 00:00 UTC. Events don't move trophies, and the first event win of the day pays 40 Duel Coins.",
      ptBR: "O lobby do Duelo tem um Evento do dia que muda às 00:00 UTC. Eventos não mexem nos troféus, e a primeira vitória em evento do dia paga 40 Moedas de Duelo.",
    },
    highlights: [
      {
        en: "Double Mana: mana fills twice as fast the whole match.",
        ptBR: "Mana Dupla: a mana enche duas vezes mais rápido a partida toda.",
      },
      {
        en: "Draft: build your deck on the spot by picking 1 of 3 cards, eight times.",
        ptBR: "Draft: monte o deck na hora escolhendo 1 de 3 cartas, oito vezes.",
      },
      {
        en: "Mirror: the opponent plays your exact deck. Random Decks: both sides get a random deck.",
        ptBR: "Espelho: o adversário joga com o seu deck exato. Decks Aleatórios: os dois lados recebem um deck aleatório.",
      },
      {
        en: "Event matches show up in your match history with their replay too.",
        ptBR: "As partidas de evento também aparecem no histórico, com replay.",
      },
    ],
  },
  {
    id: "v131",
    dateIso: "2026-11-13",
    category: "SYSTEMS",
    title: {
      en: "Duel: match history with replays, saved decks and card mastery",
      ptBR: "Duelo: histórico com replay, decks salvos e mestria de cartas",
    },
    description: {
      en: "The Duel lobby now keeps your last matches with a replay of each one, holds three decks, and rewards you for winning with each card.",
      ptBR: "O lobby do Duelo agora guarda suas últimas partidas com o replay de cada uma, tem três decks e recompensa as vitórias com cada carta.",
    },
    highlights: [
      {
        en: "Match history: your last 10 matches (ranked, tournament and Weekly Challenge) with the score and trophies. Watch any of them again at 1x, 2x or 4x speed.",
        ptBR: "Histórico: suas últimas 10 partidas (ranqueada, torneio e Desafio Semanal) com o placar e os troféus. Assista qualquer uma de novo em velocidade 1x, 2x ou 4x.",
      },
      {
        en: "Three deck slots, saved as you edit, and the deck's average mana cost.",
        ptBR: "Três espaços de deck, salvos enquanto você monta, e o custo médio de mana do deck.",
      },
      {
        en: "Card mastery: every ranked or tournament win counts for each card in your deck. Five levels per card (3, 10, 25, 50 and 100 wins) pay Duel Coins once and add stars to the card. Mastery never makes a card stronger.",
        ptBR: "Mestria de cartas: cada vitória ranqueada ou de torneio conta para cada carta do seu deck. Cinco níveis por carta (3, 10, 25, 50 e 100 vitórias) pagam Moedas de Duelo uma vez e põem estrelas na carta. A mestria nunca deixa a carta mais forte.",
      },
    ],
  },
  {
    id: "v130",
    dateIso: "2026-11-13",
    category: "CONTENT",
    title: {
      en: "Duel: spells, overtime and emotes",
      ptBR: "Duelo: feitiços, prorrogação e emotes",
    },
    description: {
      en: "The Duel gets a new kind of card, spells, plus overtime when castles are tied and emotes to talk to your opponent during the match.",
      ptBR: "O Duelo ganha um novo tipo de carta, os feitiços, além de prorrogação quando os castelos empatam e emotes para falar com o adversário durante a partida.",
    },
    highlights: [
      {
        en: "Meteor (4 mana): aim it on your road and it hits every creature in the area, harder later in the match. Freeze (3): creatures in the area stop for 2.5s. Rage (3): your towers fire 60% faster for 6s.",
        ptBR: "Meteoro (4 de mana): mire na sua estrada e ele acerta todas as criaturas da área, mais forte no fim da partida. Congelar (3): as criaturas da área param por 2,5s. Fúria (3): suas torres atiram 60% mais rápido por 6s.",
      },
      {
        en: "Spells are optional in a deck (it still needs 2 towers and 2 creatures), and the AI uses them too from the Volcanic Wastes on.",
        ptBR: "Feitiços são opcionais no deck (ele ainda precisa de 2 torres e 2 criaturas), e a IA também usa a partir dos Ermos Vulcânicos.",
      },
      {
        en: "Overtime: tied castles at 3:00 play one more minute with triple mana, and the first castle hit loses. Still tied after that, it's a draw.",
        ptBR: "Prorrogação: castelos empatados em 3:00 jogam mais 1 minuto com mana tripla, e o primeiro castelo atingido perde. Se ainda empatar, é empate.",
      },
      {
        en: "Emotes: six reactions from the 💬 button. The AI answers back sometimes, and you can mute it.",
        ptBR: "Emotes: seis reações no botão 💬. A IA às vezes responde, e dá para silenciar ela.",
      },
    ],
  },
  {
    id: "v129",
    dateIso: "2026-11-13",
    category: "CASTLE",
    title: {
      en: "Castle skins are now whole new castles",
      ptBR: "Skins de castelo agora são castelos inteiros novos",
    },
    description: {
      en: "Every castle skin is now its own building instead of a recolour, with its own shapes, materials and details, and its own damage stages as the castle takes hits.",
      ptBR: "Cada skin de castelo agora é uma construção própria em vez de só mudar a cor, com formas, materiais e detalhes próprios, e com os próprios estágios de dano quando o castelo apanha.",
    },
    highlights: [
      {
        en: "Frost Citadel is an ice palace with crystal towers; Infernal Keep a volcanic fortress with horned towers and a lava moat; Solar Sanctum a marble temple with golden domes; Verdant Hold a castle of giant trees.",
        ptBR: "A Cidadela de Gelo é um palácio de gelo com torres de cristal; a Fortaleza Infernal, uma fortaleza vulcânica com torres de chifres e fosso de lava; o Santuário Solar, um templo de mármore com cúpulas douradas; o Bastião Verdejante, um castelo de árvores gigantes.",
      },
      {
        en: "Void Spire has tall dark needles, floating crystals and a portal; Recruit's Keep is a wooden fort with a palisade; the Obsidian and Eternal Bastions got their own buildings too.",
        ptBR: "A Torre do Vazio tem agulhas escuras, cristais flutuando e um portal; o Fortim do Recruta é um forte de madeira com paliçada; os Bastiões de Obsidiana e Eterno também ganharam construções próprias.",
      },
    ],
  },
  {
    id: "v128",
    dateIso: "2026-11-13",
    category: "SYSTEMS",
    title: {
      en: "Rewards: 7-day login, First Steps and Collections",
      ptBR: "Recompensas: login de 7 dias, Primeiros Passos e Coleções",
    },
    description: {
      en: "Three new ways to be rewarded for playing: a daily login track, a beginner checklist and albums of everything you collect.",
      ptBR: "Três jeitos novos de ganhar por jogar: uma trilha de login diário, uma lista de passos para quem está começando e álbuns de tudo que você junta.",
    },
    highlights: [
      {
        en: "7-day login: one reward per day you open the game (Shards, Gold, Splinters, Essences, and 2 Free Gems on day 7). Missing a day resets nothing. It pops up on Home and lives on the Account page.",
        ptBR: "Login de 7 dias: uma recompensa por dia que você abre o jogo (Fragmentos, Ouro, Estilhaços, Essências e 2 Gemas grátis no dia 7). Perder um dia não zera nada. Aparece na página inicial e fica na página da Conta.",
      },
      {
        en: "First Steps: 10 steps on the Season page that walk you through the game, from clearing wave 5 to facing the Global Boss. Each pays a prize, and finishing all of them gives the Recruit's Keep castle and 2 Free Gems.",
        ptBR: "Primeiros Passos: 10 passos na página da Season que apresentam o jogo, de vencer a onda 5 até enfrentar o Chefe Global. Cada um dá um prêmio, e terminar todos dá o castelo Fortim do Recruta e 2 Gemas grátis.",
      },
      {
        en: "Collections on the Account page: albums for items of every rarity, each tower's skins, castles and the Bestiary, with a prize at each milestone. The full Bestiary gives the Void Spire castle.",
        ptBR: "Coleções na página da Conta: álbuns de itens de cada raridade, das skins de cada torre, dos castelos e do Bestiário, com prêmio a cada marco. O Bestiário completo dá o castelo Torre do Vazio.",
      },
    ],
  },
  {
    id: "v127",
    dateIso: "2026-11-13",
    category: "CASTLE",
    title: {
      en: "Castle skins",
      ptBR: "Skins de castelo",
    },
    description: {
      en: "Your castle can now wear a skin: new stone colour, window light and a living effect around it. Purely visual, in both the Season and the Eternal castle.",
      ptBR: "Seu castelo agora pode usar uma skin: cor nova na pedra, luz nas janelas e um efeito vivo em volta. Puramente visual, na Season e no Eterno.",
    },
    highlights: [
      {
        en: "In the Store: Frost Citadel (falling snow), Infernal Keep (rising sparks), Solar Sanctum (sun rays) and Verdant Hold (fireflies), bought with Free or Purchased Gems.",
        ptBR: "Na Loja: Cidadela de Gelo (neve caindo), Fortaleza Infernal (fagulhas subindo), Santuário Solar (raios de sol) e Bastião Verdejante (vaga-lumes), com Gemas grátis ou compradas.",
      },
      {
        en: "Earned only: Void Spire (full Bestiary album) and Recruit's Keep (First Steps). The Obsidian Bastion and the Eternal Bastion now show on the realistic castle too.",
        ptBR: "Só conquistando: Torre do Vazio (álbum do Bestiário completo) e Fortim do Recruta (Primeiros Passos). O Bastião de Obsidiana e o Bastião Eterno agora também aparecem no castelo realista.",
      },
    ],
  },
  {
    id: "v126",
    dateIso: "2026-11-13",
    category: "CONTENT",
    title: {
      en: "Kills hit harder",
      ptBR: "Mortes com mais impacto",
    },
    description: {
      en: "Every kill now feels like a blow landing: the body flashes, is thrown back and falls, a soul wisp rises and a scorch mark stays on the ground for a few seconds.",
      ptBR: "Cada morte agora parece um golpe acertando: o corpo pisca, é jogado para trás e cai, uma alma sobe e uma marca queimada fica no chão por alguns segundos.",
    },
    highlights: [
      {
        en: "Elites shake the screen a little when they die, mini-bosses more.",
        ptBR: "Elites tremem um pouco a tela quando morrem, mini-chefes tremem mais.",
      },
      {
        en: "Killing 3 or more at once shows a COMBO callout (×5 and up also shakes the screen).",
        ptBR: "Matar 3 ou mais de uma vez mostra um COMBO na tela (×5 ou mais também treme a tela).",
      },
    ],
  },
  {
    id: "v125",
    dateIso: "2026-11-13",
    category: "BALANCE",
    title: {
      en: "Forge: Epic and up is now much harder to get",
      ptBR: "Forja: do Épico para cima ficou bem mais difícil",
    },
    description: {
      en: "Epic, Legendary and Mythic Essences are now rare on expeditions, and the top Forge items cost more. Hard, but always possible: about a week of deep trips for the Epic item, about a month for the Legendary and about two months for the Mythic.",
      ptBR: "As Essências Épica, Lendária e Mítica agora são raras nas expedições, e os itens de cima da Forja custam mais. Difícil, mas sempre possível: cerca de uma semana de viagens fundas pelo item Épico, um mês pelo Lendário e dois meses pelo Mítico.",
    },
    highlights: [
      {
        en: "Epic Essence: only from 24h trips from the 2nd depth on (up to 3 per trip) or 8h trips in the deepest regions (1).",
        ptBR: "Essência Épica: só em viagens de 24h a partir da 2ª profundidade (até 3 por viagem) ou de 8h nas regiões mais fundas (1).",
      },
      {
        en: "Legendary and Mythic Essence are never guaranteed anymore: a 24h trip to the deepest regions has a 12–25% chance of a Legendary and a 5% chance of a Mythic, shown before you send it and rolled when you collect.",
        ptBR: "Essência Lendária e Mítica não vêm mais garantidas: uma viagem de 24h às regiões mais fundas tem 12% a 25% de chance de uma Lendária e 5% de uma Mítica, mostradas antes de enviar e sorteadas na hora de coletar.",
      },
      {
        en: "New Forge costs: Hollow Sigil 150 Splinters, 20 Rare, 30 Epic. Warden's Eye 400 Splinters, 40 Epic, 12 Legendary. Crown of the Hollow King 1000 Splinters, 30 Legendary, 6 Mythic.",
        ptBR: "Novos custos da Forja: Sigilo Oco 150 Estilhaços, 20 Raras, 30 Épicas. Olho do Guardião 400 Estilhaços, 40 Épicas, 12 Lendárias. Coroa do Rei Oco 1000 Estilhaços, 30 Lendárias, 6 Míticas.",
      },
    ],
  },
  {
    id: "v124",
    dateIso: "2026-11-12",
    category: "ITEMS",
    title: {
      en: "Season Pass: items equip again, and the Supreme Pass",
      ptBR: "Passe da Season: itens voltam a equipar, e chega o Passe Supremo",
    },
    description: {
      en: "Pass items can be equipped again. They still can't be sold or traded, but a successful Fusion with them gives a normal item that can. The regular Pass now only gives Common and Uncommon items; Rare, Epic and Legendary items come only in the new Supreme Pass.",
      ptBR: "Os itens do Passe voltam a poder ser equipados. Eles continuam sem poder ser vendidos ou trocados, mas uma Fusão que dá certo com eles gera um item normal, que pode. O Passe normal agora só dá itens Comuns e Incomuns; Raros, Épicos e Lendários vêm só no novo Passe Supremo.",
    },
    highlights: [
      {
        en: "Free track: an Uncommon item on levels 5, 15, 25 and 30. Premium track: two Uncommon items on levels 10 and 20, so you can gather three for a Fusion.",
        ptBR: "Trilha Grátis: um item Incomum nos níveis 5, 15, 25 e 30. Trilha Premium: dois itens Incomuns nos níveis 10 e 20, para juntar três numa Fusão.",
      },
      {
        en: "Supreme Pass (R$ 49,90): everything in Premium plus its own track with Rare items (5, 15, 25), Epic items (10, 20) and a Legendary item with 15 Gems at level 30. On sale only in the first week of each Season. Like Premium, it unlocks once Pix and card payments arrive.",
        ptBR: "Passe Supremo (R$ 49,90): tudo do Premium e mais uma trilha própria com itens Raros (5, 15, 25), Épicos (10, 20) e um Lendário com 15 Gemas no nível 30. À venda só na primeira semana de cada Season. Como o Premium, libera quando chegar o pagamento por Pix e cartão.",
      },
    ],
  },
  {
    id: "v123",
    dateIso: "2026-11-12",
    category: "ITEMS",
    title: {
      en: "Season Pass items are now Fusion material",
      ptBR: "Itens do Passe agora são material de Fusão",
    },
    description: {
      en: "Items from the Season Pass can't be equipped, sold or traded anymore: they exist to be fused. When a Fusion with them works, the item that comes out is a normal item, free to equip, sell on the Marketplace and trade.",
      ptBR: "Os itens do Passe da Season não podem mais ser equipados, vendidos ou trocados: eles existem para a Fusão. Quando a fusão com eles dá certo, o item que sai é um item normal, livre para equipar, vender no Mercado e trocar.",
    },
    highlights: [
      {
        en: "Pass items show \"Pass item: Fusion only\" in their details, and the tower's equip list tells you to use them in Fusion.",
        ptBR: "Os itens do Passe mostram \"Item do Passe: só serve para Fusão\" nos detalhes, e a lista de equipar da torre avisa para usá-los na Fusão.",
      },
      {
        en: "Store items are unchanged: they stay on your account, can be equipped and fused, and don't go to the Marketplace.",
        ptBR: "Os itens da Loja continuam iguais: ficam na sua conta, podem ser equipados e fundidos, e não vão para o Mercado.",
      },
    ],
  },
  {
    id: "v122",
    dateIso: "2026-11-12",
    category: "BOSSES",
    title: {
      en: "The Global Boss now shows up on Home",
      ptBR: "O Chefe Global agora aparece na página inicial",
    },
    description: {
      en: "The Serpent of the Eclipse is hard to miss now: a glowing live card on Home and a pop-up when something happens that week.",
      ptBR: "A Serpente do Eclipse agora é difícil de passar batido: um card brilhante ao vivo na página inicial e um aviso quando algo acontece na semana.",
    },
    highlights: [
      {
        en: "Home has a \"Global Boss live\" card with the Serpent moving, its life left, when it leaves, your attempts today and a button straight into the raid.",
        ptBR: "A página inicial tem um card \"Chefe Global ao vivo\" com a Serpente se mexendo, a vida que resta, quando ela vai embora, suas tentativas de hoje e um botão direto para o raide.",
      },
      {
        en: "A pop-up on Home and the Season page announces it once per moment of the week: when a new Serpent arrives, in its last 24 hours (if you still have attempts), and when the community brings it down and you have Gems to claim.",
        ptBR: "Um aviso na página inicial e na Season anuncia uma vez por momento da semana: quando uma nova Serpente chega, nas últimas 24 horas (se você ainda tiver tentativas) e quando a comunidade derruba e você tem Gemas para pegar.",
      },
    ],
  },
  {
    id: "v121",
    dateIso: "2026-11-12",
    category: "BALANCE",
    title: {
      en: "Global Boss: same range, same damage for everyone",
      ptBR: "Chefe Global: mesmo alcance e mesmo dano para todos",
    },
    description: {
      en: "In the Serpent of the Eclipse raid no tower and no slot starts ahead anymore. What sets players apart is dodging the stars and landing the Star Strike.",
      ptBR: "No raide da Serpente do Eclipse nenhuma torre e nenhuma vaga sai mais na frente. O que separa os jogadores é desviar das estrelas e acertar o Golpe Estelar.",
    },
    highlights: [
      {
        en: "Every tower has the same range, whatever its type or level.",
        ptBR: "Toda torre tem o mesmo alcance, qualquer que seja o tipo ou o nível.",
      },
      {
        en: "The four tower types now deal the same damage on average: Ironwood still crits, but its normal hit is lower to match, and Inferno and Stormcaller lost their extra bonus.",
        ptBR: "Os quatro tipos de torre agora causam o mesmo dano em média: o Ironwood continua dando crítico, mas o golpe normal ficou menor para compensar, e Inferno e Stormcaller perderam o bônus extra.",
      },
      {
        en: "Slots that see the Serpent for less time now hit harder, so every slot is worth the same total damage over an attempt.",
        ptBR: "Vagas que veem a Serpente por menos tempo agora batem mais forte, então toda vaga rende o mesmo dano total na tentativa.",
      },
    ],
  },
  {
    id: "v120",
    dateIso: "2026-11-12",
    category: "BOSSES",
    title: {
      en: "Global Boss: tower magic like the main game",
      ptBR: "Chefe Global: magias das torres iguais ao jogo principal",
    },
    description: {
      en: "In the Serpent of the Eclipse raid, the towers' shots now use the same magic as the main game instead of simple streaks: arrows, fireballs, ice bolts and chain lightning with their real impacts and trails.",
      ptBR: "No raide da Serpente do Eclipse, os tiros das torres agora usam as mesmas magias do jogo principal em vez de riscos simples: flechas, bolas de fogo, rajadas de gelo e raios em cadeia, com os impactos e rastros de verdade.",
    },
    highlights: [
      {
        en: "The Star Strike now plays each tower's own special: Inferno's meteor firestorm, Frostborn's frost strike, Stormcaller's lightning and Ironwood's golden piercing lance, under a column of starlight.",
        ptBR: "O Golpe Estelar agora toca o especial de cada torre: a tempestade de meteoro do Inferno, o golpe de gelo do Frostborn, o raio do Stormcaller e a lança dourada perfurante do Ironwood, sob uma coluna de luz estelar.",
      },
    ],
  },
  {
    id: "v119",
    dateIso: "2026-11-12",
    category: "BOSSES",
    title: {
      en: "Global Boss: the Serpent of the Eclipse (preview)",
      ptBR: "Chefe Global: a Serpente do Eclipse (prévia)",
    },
    description: {
      en: "A new weekly raid. A colossal winged serpent crawls a spiral across a floating island in the void, and its life is shared by everyone: rooms of 12 players, one tower each (your strongest), all chipping at the same bar. Until the game has an online server, the other players and rooms are simulated, and the game says so.",
      ptBR: "Um novo raide semanal. Uma serpente alada colossal percorre uma espiral numa ilha flutuante no vazio, e a vida dela é uma só para todo mundo: salas de 12 jogadores, uma torre cada (a sua mais forte), todos batendo na mesma barra. Enquanto o jogo não tem servidor online, os outros jogadores e salas são simulados, e o jogo avisa isso.",
    },
    highlights: [
      {
        en: "Three phases in 2.5 minutes: Awakening, Starfall (move your tower off a marked slot or it gets stunned) and Eclipse (more damage, but scale shields: time your Star Strike).",
        ptBR: "Três fases em 2,5 minutos: Despertar, Chuva de Estrelas (tire sua torre da vaga marcada ou ela fica atordoada) e Eclipse (mais dano, mas com escudos de escamas: acerte o tempo do Golpe Estelar).",
      },
      {
        en: "3 attempts a day. Prizes by your place in the room: Splinters, Essences and Eclipse Marks. Free Gems stay small: 1 for the first attempt of the day and 3 if the community brings the Serpent down that week.",
        ptBR: "3 tentativas por dia. Prêmios pela sua colocação na sala: Estilhaços, Essências e Marcas do Eclipse. As Gemas grátis são poucas: 1 na primeira tentativa do dia e 3 se a comunidade derrubar a Serpente na semana.",
      },
      {
        en: "Weekly Marks unlock two permanent tower looks that show in the Season and the Eternal castle: the Eclipse Sigil (15 Marks) and the Eclipse Crown (40 Marks). 25 Marks also give 100 Splinters and a Legendary Essence every week.",
        ptBR: "As Marcas da semana liberam dois visuais permanentes de torre que aparecem na Season e no Eterno: o Selo do Eclipse (15 Marcas) e a Coroa do Eclipse (40 Marcas). 25 Marcas também dão 100 Estilhaços e uma Essência Lendária toda semana.",
      },
      {
        en: "Fair by design: tower power counts with diminishing returns, so slot choice, dodging and Strike timing matter as much as the account. Open it from the Season page.",
        ptBR: "Justo por natureza: o poder da torre conta com retorno decrescente, então a vaga, os desvios e o tempo do Golpe pesam tanto quanto a conta. Abra pela página da Season.",
      },
    ],
  },
  {
    id: "v118",
    dateIso: "2026-11-12",
    category: "BALANCE",
    title: {
      en: "Mastery you can feel and see",
      ptBR: "Maestria que dá para sentir e ver",
    },
    description: {
      en: "Leveling Mastery used to give bonuses so small nobody noticed. Every level now adds real damage, speed and range to every tower of that type, the panel shows exactly what you have and what the next level adds, and each milestone changes how the tower looks.",
      ptBR: "Subir a Maestria dava bônus tão pequenos que ninguém percebia. Agora cada nível soma dano, velocidade e alcance de verdade para todas as torres daquele tipo, o painel mostra exatamente o que você tem e o que o próximo nível acrescenta, e cada marco muda o visual da torre.",
    },
    highlights: [
      {
        en: "Stronger per-level bonus: at Mastery 10 a tower type gets about +5% damage, +7% speed and +7% range (it was +1.3% damage). Milestones at levels 5, 15, 30, 60 and 120 each add another +2% damage, speed and range.",
        ptBR: "Bônus por nível mais forte: na Maestria 10 um tipo de torre ganha cerca de +5% de dano, +7% de velocidade e +7% de alcance (antes era +1,3% de dano). Os marcos nos níveis 5, 15, 30, 60 e 120 somam mais +2% de dano, velocidade e alcance cada.",
      },
      {
        en: "The tower panel lists your current Mastery bonus and what the next level adds, before you spend the Gold.",
        ptBR: "O painel da torre mostra o bônus atual da Maestria e o que o próximo nível acrescenta, antes de você gastar o Ouro.",
      },
      {
        en: "Mastery now shows on the map: a golden ring from level 1, then Ember Ring (5), Veteran Aura (15), Runic Sigils (30), Ascendant Halo (60) and Mythic Crown (120). Each level bought also flashes a golden burst over the towers.",
        ptBR: "A Maestria agora aparece no mapa: um anel dourado desde o nível 1, depois Anel de Brasas (5), Aura Veterana (15), Runas Sagradas (30), Halo Ascendente (60) e Coroa Mítica (120). Cada nível comprado também solta um brilho dourado sobre as torres.",
      },
    ],
  },
  {
    id: "v117",
    dateIso: "2026-11-12",
    category: "BALANCE",
    title: {
      en: "Duel: exclusive looks instead of Gems",
      ptBR: "Duelo: visuais exclusivos no lugar de Gemas",
    },
    description: {
      en: "Gems are a paid currency, so the Duel now pays almost none. In their place, every league gives an exclusive look that can't be bought, up to four Legendary tower skins for those who reach Legend.",
      ptBR: "Gemas são uma moeda paga, então o Duelo quase não dá mais. No lugar delas, cada liga dá um visual exclusivo que não se compra, até quatro skins de torre Lendárias para quem chega à Lenda.",
    },
    highlights: [
      {
        en: "Exclusive league looks: Silver Frame (Silver), Gold Banner (Gold), Lightning kill effect (Platinum), Diamond Frame (Diamond), Master's Banner (Master), and at Legend the Legendary Frame plus Legendary skins for all four towers.",
        ptBR: "Visuais exclusivos por liga: Moldura de Prata (Prata), Estandarte de Ouro (Ouro), efeito de abate Raios (Platina), Moldura de Diamante (Diamante), Estandarte do Mestre (Mestre) e, na Lenda, a Moldura Lendária e skins Lendárias para as quatro torres.",
      },
      {
        en: "50 wins in one week gives the exclusive Blood Moon kill effect, the first time. The Weekend Tournament keeps its Champion Banner.",
        ptBR: "50 vitórias numa semana dão o efeito de abate exclusivo Lua de Sangue, na primeira vez. O Torneio de Fim de Semana continua com o Estandarte do Campeão.",
      },
      {
        en: "Free Gems left in the Duel: 2 for the Weekly Challenge, 3 for winning the Weekend Tournament and 10 once at Legend. Everything else now pays Duel Coins (all three daily missions: +30 coins).",
        ptBR: "Gemas grátis que ficaram no Duelo: 2 no Desafio da Semana, 3 por vencer o Torneio de Fim de Semana e 10 uma vez na Lenda. Todo o resto agora paga Moedas de Duelo (as três missões do dia: +30 moedas).",
      },
    ],
  },
  {
    id: "v116",
    dateIso: "2026-11-12",
    category: "BALANCE",
    title: {
      en: "Duel: smaller Free Gem prizes",
      ptBR: "Duelo: prêmios menores de Gemas grátis",
    },
    description: {
      en: "The Free Gems the Duel pays were too high and came down, so Gems keep their value. Duel Coins stay the same.",
      ptBR: "As Gemas grátis que o Duelo paga estavam altas demais e foram reduzidas, para as Gemas manterem o valor. As Moedas de Duelo continuam iguais.",
    },
    highlights: [
      {
        en: "Weekly Challenge: 20 Free Gems (was 100). Weekend Tournament: 5 in round 2 and 20 in round 3 (was 25 and 100).",
        ptBR: "Desafio da Semana: 20 Gemas grátis (eram 100). Torneio de Fim de Semana: 5 na rodada 2 e 20 na rodada 3 (eram 25 e 100).",
      },
      {
        en: "Wins this week: 5, 10 and 20 Gems for 10, 25 and 50 wins (was 20, 40 and 80).",
        ptBR: "Vitórias da semana: 5, 10 e 20 Gemas por 10, 25 e 50 vitórias (eram 20, 40 e 80).",
      },
      {
        en: "League prizes: Silver 5, Gold 10, Platinum 20, Diamond 30, Master 50 and Legend 100 Gems. First win of the day: 2 Gems. All three daily missions: 3 Gems.",
        ptBR: "Prêmios de liga: Prata 5, Ouro 10, Platina 20, Diamante 30, Mestre 50 e Lenda 100 Gemas. Primeira vitória do dia: 2 Gemas. As três missões do dia: 3 Gemas.",
      },
    ],
  },
  {
    id: "v115",
    dateIso: "2026-11-12",
    category: "CONTENT",
    title: {
      en: "Duel: Free Gems, Weekend Tournament and weekly wins",
      ptBR: "Duelo: Gemas grátis, Torneio de Fim de Semana e vitórias da semana",
    },
    description: {
      en: "The Duel now also pays Free Gems, which work in the whole game: in the Store, on skins and on speed-ups. There's a new Weekend Tournament and a weekly wins track.",
      ptBR: "O Duelo agora também paga Gemas grátis, que valem no jogo todo: na Loja, nas skins e nas acelerações. Chegaram o Torneio de Fim de Semana e uma trilha de vitórias da semana.",
    },
    highlights: [
      {
        en: "Weekly Challenge: 100 Free Gems plus 150 Duel Coins, once a week.",
        ptBR: "Desafio da Semana: 100 Gemas grátis mais 150 Moedas de Duelo, uma vez por semana.",
      },
      {
        en: "Weekend Tournament (Saturday and Sunday): three matches in a row against an ever stronger AI. Losing one ends your run until next weekend. Win all three for 125 Free Gems, 430 coins and the Champion Banner, which can't be bought.",
        ptBR: "Torneio de Fim de Semana (sábado e domingo): três partidas seguidas contra uma IA cada vez mais forte. Perdeu uma, acabou até o próximo fim de semana. Vencendo as três, são 125 Gemas grátis, 430 moedas e o Estandarte do Campeão, que não se compra.",
      },
      {
        en: "Wins this week: 10, 25 and 50 ranked wins pay 20, 40 and 80 Free Gems (plus coins), once each per week.",
        ptBR: "Vitórias da semana: 10, 25 e 50 vitórias ranqueadas pagam 20, 40 e 80 Gemas grátis (mais moedas), uma vez cada por semana.",
      },
      {
        en: "League prizes now add Free Gems too: Silver 25, Gold 50, Platinum 100, Diamond 150, Master 250 and Legend 500. First win of the day: +5 Gems; all three daily missions: +10 Gems.",
        ptBR: "Os prêmios de liga agora somam Gemas grátis também: Prata 25, Ouro 50, Platina 100, Diamante 150, Mestre 250 e Lenda 500. Primeira vitória do dia: +5 Gemas; as três missões do dia: +10 Gemas.",
      },
    ],
  },
  {
    id: "v114",
    dateIso: "2026-11-12",
    category: "BALANCE",
    title: {
      en: "The Duel now only gives Duel Coins",
      ptBR: "O Duelo agora só dá Moedas de Duelo",
    },
    description: {
      en: "So the Season stays with only its own skins and items, nothing from the Duel reaches it anymore. The Duel Shop no longer sells Splinters or Essences, and every Duel prize is now paid in Duel Coins, which buy the Duel's own looks.",
      ptBR: "Para a Season ficar só com as skins e itens dela, nada do Duelo chega mais nela. A Loja do Duelo não vende mais Estilhaços nem Essências, e todo prêmio do Duelo agora é pago em Moedas de Duelo, que compram os visuais do próprio Duelo.",
    },
    highlights: [
      {
        en: "League prizes: Silver 250, Gold 400, Platinum 600, Diamond 900, Master 1,500 and Legend 3,000 Duel Coins; every new division II and III gives 80.",
        ptBR: "Prêmios de liga: Prata 250, Ouro 400, Platina 600, Diamante 900, Mestre 1.500 e Lenda 3.000 Moedas de Duelo; cada divisão nova II e III dá 80.",
      },
      {
        en: "First win of the day: 40 coins. Win streaks of 3, 5 and 10: 30, 60 and 150 coins. Weekly Challenge: 150 coins.",
        ptBR: "Primeira vitória do dia: 40 moedas. Sequências de 3, 5 e 10 vitórias: 30, 60 e 150 moedas. Desafio da Semana: 150 moedas.",
      },
      {
        en: "Epic, Legendary and Mythic Essences now come only from expeditions, so the top items stay rare.",
        ptBR: "Essências Épicas, Lendárias e Míticas agora só vêm das expedições, então os itens de topo continuam raros.",
      },
    ],
  },
  {
    id: "v113",
    dateIso: "2026-11-12",
    category: "INTERFACE",
    title: {
      en: "New Account page",
      ptBR: "Nova página Conta",
    },
    description: {
      en: "A new Account page, opened from the person icon in the top bar, shows everything your account holds in one place.",
      ptBR: "Uma página nova, Conta, que abre pelo ícone de pessoa na barra de cima e mostra tudo o que a sua conta tem num lugar só.",
    },
    highlights: [
      {
        en: "Every currency and material with its picture, amount, where it comes from and what it's for: Free and Purchased Gems, Gem Shards, the gold of each castle, Eternal Marks, Duel Coins, Splinters and the four Essences.",
        ptBR: "Cada moeda e material com imagem, quantidade, de onde vem e para que serve: Gemas grátis e compradas, fragmentos de gema, o ouro de cada castelo, Marcas Eternas, Moedas de Duelo, Estilhaços e as quatro Essências.",
      },
      {
        en: "Your Season and Eternal castles, your Duel rank and record, your items by rarity, skins, achievements and Bestiary, VIP and age status.",
        ptBR: "Seus castelos da Season e Eterno, patente e histórico do Duelo, itens por raridade, skins, conquistas e Bestiário, além da situação de VIP e de idade.",
      },
      {
        en: "The last 12 movements of Gems and Gem Shards, with where each one came from.",
        ptBR: "As 12 últimas movimentações de Gemas e fragmentos de gema, com a origem de cada uma.",
      },
    ],
  },
  {
    id: "v112",
    dateIso: "2026-11-12",
    category: "INTERFACE",
    title: {
      en: "Duel: realistic ground and road",
      ptBR: "Duelo: chão e estrada realistas",
    },
    description: {
      en: "The four Duel arenas now have their own pre-rendered ground, made the same way as the main game's maps: a worn dirt road that bends at the corners, real lighting and shadows, a wood around the lanes and the arena's own stones, cracks and crystals.",
      ptBR: "As quatro arenas do Duelo agora têm chão pré-renderizado próprio, feito do mesmo jeito que os mapas do jogo principal: estrada de terra batida que faz curva nos cantos, luz e sombra de verdade, mata em volta das estradas e as pedras, rachaduras e cristais de cada arena.",
    },
    highlights: [
      {
        en: "Creatures follow the new curved road exactly.",
        ptBR: "As criaturas seguem exatamente a nova estrada com curvas.",
      },
    ],
  },
  {
    id: "v111",
    dateIso: "2026-11-12",
    category: "INTERFACE",
    title: {
      en: "Duel: the board now looks like the main game",
      ptBR: "Duelo: o tabuleiro agora tem a cara do jogo principal",
    },
    description: {
      en: "The Duel board is now drawn with the main game's own map pieces, and creatures walk with their real animation instead of sliding.",
      ptBR: "O tabuleiro do Duelo agora é desenhado com as mesmas peças do mapa do jogo principal, e as criaturas andam com a animação de verdade em vez de deslizar.",
    },
    highlights: [
      {
        en: "Creatures walk, turn smoothly at corners and climb out of the same rift portal as in the main game.",
        ptBR: "As criaturas andam, viram suavemente nas curvas e saem do mesmo portal de fenda do jogo principal.",
      },
      {
        en: "The arena's own ground, winding road, tower platforms and scenery: trees, rocks, grass and flowers in the Forest; rocks and lava cracks in the Volcano; crystals in the Tundra and the Abyss.",
        ptBR: "Chão, estrada sinuosa, plataformas de torre e cenário da própria arena: árvores, pedras, grama e flores na Floresta; pedras e rachaduras de lava no Vulcão; cristais na Tundra e no Abismo.",
      },
    ],
  },
  {
    id: "v110",
    dateIso: "2026-11-12",
    category: "CONTENT",
    title: {
      en: "Duel Skins and Kill Effects",
      ptBR: "Skins e Efeitos de Abate do Duelo",
    },
    description: {
      en: "The Duel Shop now sells tower skins and kill effects for Duel Coins. They show in the Duel and in the Eternal castle; the Season castle keeps its own skins, so nothing from the Duel changes the Season.",
      ptBR: "A Loja do Duelo agora vende skins de torre e efeitos de abate por Moedas de Duelo. Eles aparecem no Duelo e no castelo Eterno; o castelo da Season continua com as skins dela, então nada do Duelo muda a Season.",
    },
    highlights: [
      {
        en: "8 Duel tower skins, two per tower: Gladiator (hammered bronze and crimson, 900 coins) and Champion (white marble, gold and black, 1,800 coins).",
        ptBR: "8 skins de torre do Duelo, duas por torre: Gladiador (bronze batido e carmesim, 900 moedas) e Campeão (mármore branco, ouro e preto, 1.800 moedas).",
      },
      {
        en: "4 kill effects, what a creature leaves when it falls: Embers, Frost Shatter, Freed Souls and Gold Rain.",
        ptBR: "4 efeitos de abate, o que a criatura deixa quando cai: Brasas, Estilhaço de Gelo, Almas Libertas e Chuva de Ouro.",
      },
      {
        en: "Purely visual: a Duel skin swaps the tower's look only and never changes its own skin's effects or bonuses. Wear and take them off any time in the Duel Shop.",
        ptBR: "Só visual: a skin do Duelo troca apenas a aparência da torre e nunca muda os efeitos nem os bônus da skin dela. Dá para usar e tirar a qualquer hora na Loja do Duelo.",
      },
    ],
  },
  {
    id: "v109",
    dateIso: "2026-11-12",
    category: "INTERFACE",
    title: {
      en: "Pictures for the new materials",
      ptBR: "Imagens para os materiais novos",
    },
    description: {
      en: "Splinters, the four Essences, Duel Coins, Gem Shards and Eternal Marks now have their own pictures, shown wherever they appear instead of plain text.",
      ptBR: "Estilhaços, as quatro Essências, Moedas de Duelo, fragmentos de gema e Marcas Eternas agora têm imagem própria, mostrada em todo lugar onde aparecem, no lugar de só texto.",
    },
    highlights: [
      {
        en: "Expeditions and the Forge show every prize, cost and material with its picture and amount.",
        ptBR: "Expedições e Forja mostram cada prêmio, custo e material com a imagem e a quantidade.",
      },
      {
        en: "Also in the Duel (prizes, missions and Duel Shop), the Store's daily offers and the Eternal panel.",
        ptBR: "Também no Duelo (prêmios, missões e Loja do Duelo), nas ofertas de hoje da Loja e no painel do Eterno.",
      },
    ],
  },
  {
    id: "v108",
    dateIso: "2026-11-12",
    category: "CONTENT",
    title: {
      en: "Ranked Duel: Bronze to Legend",
      ptBR: "Duelo Ranqueado: de Bronze a Lenda",
    },
    description: {
      en: "The Duel is now a ranked mode that never resets, like the ranks in competitive shooters: five leagues with three divisions each, then Master and Legend. The AI gets stronger as you climb, and the Duel has its own coins, daily missions, league prizes, win streaks and shop.",
      ptBR: "O Duelo agora é um ranqueado que nunca zera, como as patentes dos jogos de tiro competitivos: cinco ligas com três divisões cada, depois Mestre e Lenda. A IA fica mais forte conforme você sobe, e o Duelo ganhou moedas próprias, missões diárias, prêmios de liga, sequência de vitórias e uma loja.",
    },
    highlights: [
      {
        en: "Leagues: Bronze, Silver, Gold, Platinum and Diamond (I, II and III), then Master (1,500 trophies) and Legend (2,000). You can drop a division, but never below the start of your league.",
        ptBR: "Ligas: Bronze, Prata, Ouro, Platina e Diamante (I, II e III), depois Mestre (1.500 troféus) e Lenda (2.000). Dá para cair de divisão, mas nunca abaixo do começo da sua liga.",
      },
      {
        en: "Each new rank pays once, the first time you reach it. Epic Essences come only from new leagues (from Gold up), a 10-win streak and one a week in the Duel Shop; a Legendary Essence only at Legend.",
        ptBR: "Cada patente nova paga uma vez, na primeira vez que você chega nela. Essências Épicas só vêm de liga nova (a partir de Ouro), de 10 vitórias seguidas e de uma por semana na Loja do Duelo; Essência Lendária, só na Lenda.",
      },
      {
        en: "Every match gives Duel Coins (12 for a win, 6 for a draw, 4 for a loss). The first win of the day adds Gem Shards and Splinters, and 3, 5 and 10 wins in a row pay a bonus.",
        ptBR: "Toda partida dá Moedas de Duelo (12 na vitória, 6 no empate, 4 na derrota). A primeira vitória do dia soma fragmentos de gema e Estilhaços, e 3, 5 e 10 vitórias seguidas pagam bônus.",
      },
      {
        en: "Three daily missions, the same for everyone. The Duel Shop sells Forge materials and looks that only exist there: banners over your castle and card frames.",
        ptBR: "Três missões por dia, iguais para todos. A Loja do Duelo vende materiais da Forja e visuais que só existem lá: estandartes no seu castelo e molduras de carta.",
      },
      {
        en: "Your rank shows on the Duel card on the Season page.",
        ptBR: "A sua patente aparece no cartão do Duelo na página da Season.",
      },
    ],
  },
  {
    id: "v107",
    dateIso: "2026-11-12",
    category: "FIXES",
    title: {
      en: "Duel: no more freeze after a match, and a new look",
      ptBR: "Duelo: não trava mais depois da partida e ganhou visual novo",
    },
    description: {
      en: "Starting a second Duel after one ended could leave the match stuck at the end with no result screen. That's fixed. The Duel board and its cards were also redrawn, and the Forge now has its own button in the game.",
      ptBR: "Começar um segundo Duelo depois de um que terminou podia deixar a partida travada no fim, sem a tela de resultado. Isso foi corrigido. O tabuleiro e as cartas do Duelo foram redesenhados, e a Forja agora tem o próprio botão no jogo.",
    },
    highlights: [
      {
        en: "Every match now ends with its result screen, however many you play in a row. A slow frame no longer makes the match run in slow motion.",
        ptBR: "Toda partida agora termina com a tela de resultado, não importa quantas você jogue seguidas. Um quadro lento não deixa mais a partida em câmera lenta.",
      },
      {
        en: "New board: a paved road with stones, stone platforms for towers, a portal where creatures come in, a stone wall with torches between the lanes, flying shots, death puffs and castle hits that shake the castle.",
        ptBR: "Tabuleiro novo: estrada calçada com pedras, plataformas de pedra para as torres, um portal de onde as criaturas saem, uma muralha com tochas entre as estradas, tiros que voam, fumaça quando uma criatura morre e o castelo tremendo quando é atingido.",
      },
      {
        en: "New top bar with castle life in 20 segments and a ring clock; new card frames, blue for towers and red for creatures; bigger creatures.",
        ptBR: "Barra de cima nova, com a vida do castelo em 20 partes e um relógio em anel; molduras de carta novas, azuis para torres e vermelhas para criaturas; criaturas maiores.",
      },
      {
        en: "The Forge has its own FORGE button next to EXPEDITIONS, with a marker when the item is ready.",
        ptBR: "A Forja tem o próprio botão FORJA ao lado de EXPEDIÇÕES, com um aviso quando o item fica pronto.",
      },
    ],
  },
  {
    id: "v106",
    dateIso: "2026-11-11",
    category: "SYSTEMS",
    title: {
      en: "A Rule for Every Season, and the Weekly Duel Challenge",
      ptBR: "Uma Regra por Season e o Desafio Semanal do Duelo",
    },
    description: {
      en: "Every Season now has its own rule, the same for everyone, so each Season plays a little differently. The Duel also has a Weekly Challenge: one fixed match a week, the same for all players.",
      ptBR: "Cada Season agora tem a sua própria regra, igual para todos, para cada Season jogar um pouco diferente. O Duelo também ganhou o Desafio da Semana: uma partida fixa por semana, igual para todos os jogadores.",
    },
    highlights: [
      {
        en: "Six rules take turns, each with an upside and a downside: Swift Horde, Stone Walls, Gold Rush, Sharp Eyes, Long Reach and Brutal Horde. This Season's rule is Long Reach: towers reach 6% farther but attack 4% slower.",
        ptBR: "Seis regras se revezam, cada uma com um lado bom e um ruim: Horda Veloz, Muralhas de Pedra, Febre do Ouro, Olhos Afiados, Longo Alcance e Horda Brutal. A regra desta Season é Longo Alcance: as torres alcançam 6% mais longe, mas atacam 4% mais devagar.",
      },
      {
        en: "The rule shows at the top of the Season page and applies to the Season castle only, never to the Eternal castle or the Duel.",
        ptBR: "A regra aparece no topo da página da Season e vale só para o castelo da Season, nunca para o Eterno nem para o Duelo.",
      },
      {
        en: "Weekly Challenge: the same start and the same decks for everyone, against the AI at full skill. Win it once in the week for 3 Gem Shards; trophies don't move.",
        ptBR: "Desafio da Semana: o mesmo começo e os mesmos decks para todos, contra a IA no nível máximo. Vença uma vez na semana e ganhe 3 fragmentos de gema; os troféus não mudam.",
      },
    ],
  },
  {
    id: "v105",
    dateIso: "2026-11-11",
    category: "CONTENT",
    title: {
      en: "New Mode — Duel (1 vs 1)",
      ptBR: "Novo Modo: Duelo (1 contra 1)",
    },
    description: {
      en: "A new 3-minute mode, opened from the Season page. You and the opponent each have a road and a castle. Tower cards build on your road and creature cards send a group down theirs. Break their castle, or have more castle left when time runs out. For now the opponent is the AI.",
      ptBR: "Um modo novo, de partidas de 3 minutos, que abre pela página da Season. Você e o oponente têm cada um uma estrada e um castelo. Cartas de torre constroem na sua estrada e cartas de criatura mandam um grupo para a estrada dele. Derrube o castelo dele, ou tenha mais castelo quando o tempo acabar. Por enquanto o oponente é a IA.",
    },
    highlights: [
      {
        en: "10 cards: the 4 towers and 6 creature groups. Build a deck of 8 with at least 2 towers and 2 creatures; you hold 4 cards, and each one you play goes to the back of the deck.",
        ptBR: "10 cartas: as 4 torres e 6 grupos de criaturas. Monte um deck de 8 com pelo menos 2 torres e 2 criaturas; você fica com 4 na mão, e cada carta jogada volta para o fim do deck.",
      },
      {
        en: "Mana starts at 5, fills 1 every 2 seconds, and twice as fast in the last minute. Playing the same tower card on the same tower raises its level, up to 3. Creatures sent later come stronger, so matches don't stall.",
        ptBR: "A mana começa em 5, enche 1 a cada 2 segundos, e o dobro no último minuto. Jogar a mesma carta de torre em cima da mesma torre sobe o nível dela, até 3. Criaturas mandadas mais tarde chegam mais fortes, então a partida não trava.",
      },
      {
        en: "Trophies: +30 for a win, −20 for a loss, never below your arena's floor. 4 arenas (Ancient Forest, Volcanic Wastes, Frozen Tundra and Abyss), each with a smarter AI.",
        ptBR: "Troféus: +30 por vitória e −20 por derrota, sem nunca cair abaixo do piso da sua arena. São 4 arenas (Floresta Antiga, Ermos Vulcânicos, Tundra Congelada e Abismo), cada uma com uma IA mais esperta.",
      },
      {
        en: "Fair by design: the same cards and numbers for everyone. Your tower skins show up in the Duel, but nothing bought changes it. A win gives 1 Gem Shard, up to 5 a day.",
        ptBR: "Justo por regra: as mesmas cartas e números para todos. Suas skins de torre aparecem no Duelo, mas nada comprado muda o jogo. Uma vitória dá 1 fragmento de gema, até 5 por dia.",
      },
    ],
  },
  {
    id: "v104",
    dateIso: "2026-11-11",
    category: "TOWERS",
    title: {
      en: "16 New Tower Skins and Skin Evolutions",
      ptBR: "16 Novas Skins de Torre e Evolução de Skin",
    },
    description: {
      en: "Every tower gets 4 new, cheaper skins: 2 Entry skins that only change the look, and 2 Intermediate ones with a small trade-off. Premium skins you own can now be evolved into a living version.",
      ptBR: "Cada torre ganha 4 skins novas e mais baratas: 2 de Entrada, que só mudam a aparência, e 2 Intermediárias, com uma pequena troca de atributos. As skins Premium que você tem agora podem evoluir para uma versão viva.",
    },
    highlights: [
      {
        en: "Ironwood: Autumn, Birch, Bloodwood and Frostpine. Inferno: Copper Furnace, Soot, Blue Flame and Emerald Fire. Frostborn: Sandstone, Moonstone, Aurora and Frozen Obsidian. Stormcaller: Copper Coil, Slate, Ruby Bolt and Sunstorm.",
        ptBR: "Ironwood: Outono, Bétula, Lenho Sangrento e Pinheiro Gélido. Inferno: Fornalha de Cobre, Fuligem, Chama Azul e Fogo Esmeralda. Frostborn: Arenito, Pedra-da-Lua, Aurora e Obsidiana Gelada. Stormcaller: Bobina de Cobre, Ardósia, Raio Rubi e Tempestade Solar.",
      },
      {
        en: "Entry skins cost 120 Gems and Intermediate 350; like every paid skin they add +5% gold and Gem Shards and +10% mana while equipped.",
        ptBR: "Skins de Entrada custam 120 Gemas e Intermediárias 350; como toda skin paga, dão +5% de ouro e fragmentos e +10% de mana enquanto equipadas.",
      },
      {
        en: "Evolution (400 Gems): the same Premium skin with a turning rune ring, a breathing glow and sparks in its own colours. Purely visual and permanent.",
        ptBR: "Evolução (400 Gemas): a mesma skin Premium com um anel de runas girando, um brilho que pulsa e faíscas nas cores dela. Só visual e permanente.",
      },
      {
        en: "The Store now lists each tower's skins from the cheapest up and shows each skin's tier.",
        ptBR: "A Loja agora lista as skins de cada torre da mais barata para a mais cara e mostra o nível de cada uma.",
      },
    ],
  },
  {
    id: "v103",
    dateIso: "2026-11-11",
    category: "SYSTEMS",
    title: {
      en: "Today's Offers, Moment Offers and VIP",
      ptBR: "Ofertas de Hoje, Ofertas de Momento e VIP",
    },
    description: {
      en: "The Store now has four offers that change every day, the same for everyone: a tower skin 25% off and Forge materials, each bought once a day with Gems. Moment offers and the VIP subscription are also in the Store, and open together with real-money purchases.",
      ptBR: "A Loja agora tem quatro ofertas que trocam todo dia, iguais para todos: uma skin de torre 25% mais barata e materiais da Forja, cada uma comprada uma vez por dia com Gemas. As ofertas de momento e a assinatura VIP também já estão na Loja e abrem junto com as compras com dinheiro.",
    },
    highlights: [
      {
        en: "Today's offers change at 00:00 UTC (21:00 in Brasília). Legendary and Mythic Essences are never sold: they only come from playing.",
        ptBR: "As ofertas de hoje trocam às 21h (horário de Brasília). Essências Lendárias e Míticas nunca são vendidas: só vêm jogando.",
      },
      {
        en: "Moment offers show up for a few hours when the castle falls, when a boss holds the wall twice, or when you reach a new Eternal Depth, at most once a day each.",
        ptBR: "As ofertas de momento aparecem por algumas horas quando o castelo cai, quando um chefe segura a muralha duas vezes ou quando você chega a uma nova Profundidade do Eterno, no máximo uma vez por dia cada.",
      },
      {
        en: "VIP (R$ 14.90 a month): 20 Gems a day when you enter the game and one more scout group. No damage or ranking bonus. Like every real-money purchase, adults 18+ only.",
        ptBR: "VIP (R$ 14,90 por mês): 20 Gemas por dia ao entrar no jogo e mais um grupo de batedores. Sem bônus de dano nem de ranking. Como toda compra com dinheiro, só para maiores de 18.",
      },
    ],
  },
  {
    id: "v102",
    dateIso: "2026-11-11",
    category: "ITEMS",
    title: {
      en: "Expeditions and the Forge",
      ptBR: "Expedições e Forja",
    },
    description: {
      en: "A new EXPEDITIONS button in the game. Send scout groups to regions you've already beaten and they come back with a prize you see before they leave. Bosses, Rifts and expeditions now give Forge materials, and in the Forge you choose which item to make. No chests and no luck you pay for.",
      ptBR: "Novo botão EXPEDIÇÕES no jogo. Mande grupos de batedores a regiões que você já venceu: eles voltam com um prêmio que você vê antes de sair. Chefes, Fendas e expedições agora dão materiais da Forja, e na Forja você escolhe qual item quer fazer. Sem baú e sem pagar por sorte.",
    },
    highlights: [
      {
        en: "Trips of 1h, 4h, 8h or 24h; deeper regions and longer trips pay more gold, Gem Shards, Splinters and Essences.",
        ptBR: "Expedições de 1h, 4h, 8h ou 24h; regiões mais fundas e viagens mais longas pagam mais ouro, fragmentos, Estilhaços e Essências.",
      },
      {
        en: "Everyone starts with 2 scout groups; a 3rd and 4th can be bought with Gems, and any trip or forge can be finished early for 5 to 60 Gems.",
        ptBR: "Todo mundo começa com 2 grupos de batedores; o 3º e o 4º podem ser comprados com Gemas, e qualquer expedição ou forja pode terminar na hora por 5 a 60 Gemas.",
      },
      {
        en: "The Forge makes all five items, from the Mosswood Charm to the Crown of the Hollow King, one at a time. Legendary and Mythic Essences only come from the deepest 24-hour trips, so the top items stay rare.",
        ptBR: "A Forja faz os cinco itens, do Amuleto de Musgolenho à Coroa do Rei Oco, um por vez. Essências Lendárias e Míticas só vêm das expedições de 24h nas regiões mais fundas, então os itens de topo continuam raros.",
      },
      {
        en: "Region bosses leave 5 Splinters, mini-bosses 1, and a cleared Rift 4 Splinters plus one Rare Essence per curse.",
        ptBR: "Chefes de região deixam 5 Estilhaços, mini-chefes 1, e uma Fenda vencida 4 Estilhaços mais uma Essência Rara por maldição.",
      },
    ],
  },
  {
    id: "v101",
    dateIso: "2026-11-11",
    category: "CONTENT",
    title: {
      en: "New Mode — The Eternal Castle",
      ptBR: "Novo Modo: o Castelo Eterno",
    },
    description: {
      en: "Besides the Season, every account now has an Eternal castle that never resets. Play it whenever you like from the Season page: it goes on forever, with goals along the way. At the end of each Season, your Season castle joins it, so nothing you built is lost.",
      ptBR: "Além da Season, toda conta agora tem um castelo Eterno que nunca zera. Jogue quando quiser pela página da Season: ele não tem fim e tem objetivos pelo caminho. No fim de cada Season, o castelo da Season se junta a ele, então nada do que você construiu se perde.",
    },
    highlights: [
      {
        en: "Season end: each tower keeps the higher level between the two castles, Mastery and Mana keep the higher level, and the gold of both is added up.",
        ptBR: "Fim de Season: cada torre fica com o nível mais alto entre os dois castelos, Maestria e Mana também, e o ouro dos dois é somado.",
      },
      {
        en: "Depths every 100 waves: the map grows more corrupted and the first time you reach each depth you earn Eternal Marks.",
        ptBR: "Profundidades a cada 100 ondas: o mapa fica mais corrompido e a primeira vez que você chega em cada uma rende Marcas Eternas.",
      },
      {
        en: "A reward every 50 waves of your Eternal record: Eternal Marks and Gem Shards.",
        ptBR: "Um prêmio a cada 50 ondas do seu recorde Eterno: Marcas Eternas e Fragmentos de Gema.",
      },
      {
        en: "Three weekly contracts, the same for everyone, renewed every Monday.",
        ptBR: "Três contratos por semana, iguais para todos, renovados toda segunda-feira.",
      },
      {
        en: "The Eternal Merchant trades Marks for Gem Shards, Rift charges and item rolls on the Rift table.",
        ptBR: "O Mercador Eterno troca Marcas por Fragmentos de Gema, cargas de Fenda e sorteios de item na tabela das Fendas.",
      },
    ],
  },
  {
    id: "v100",
    dateIso: "2026-11-11",
    category: "SYSTEMS",
    title: {
      en: "Real-Money Purchases Are for Adults Only",
      ptBR: "Compras com Dinheiro Só para Maiores de 18",
    },
    description: {
      en: "The game stays open to everyone, but buying with real money — Gems, the starter pack and the Premium pass — will be for people aged 18 or over. When purchases open, your age is confirmed once, at the first purchase, by the payment itself.",
      ptBR: "O jogo continua aberto para todos, mas comprar com dinheiro (Gemas, pacote inicial e passe Premium) vai ser só para maiores de 18 anos. Quando as compras abrirem, a idade é confirmada uma vez, na primeira compra, pelo próprio pagamento.",
    },
    highlights: [
      {
        en: "The Store and the Season pass now show the 18+ rule next to every real-money purchase.",
        ptBR: "A Loja e o passe da Season agora mostram a regra 18+ junto de toda compra com dinheiro.",
      },
      {
        en: "Your age is never taken from a typed birth date: it is confirmed through the card or account holder's ID when you pay.",
        ptBR: "A idade nunca é aceita só por uma data digitada: ela é confirmada pelo CPF do titular do cartão ou da conta na hora de pagar.",
      },
      {
        en: "Playing, earning Gems by playing and spending the Gems you have are not affected.",
        ptBR: "Jogar, ganhar Gemas jogando e gastar as Gemas que você já tem continuam iguais.",
      },
    ],
  },
  {
    id: "v99",
    dateIso: "2026-11-11",
    category: "INTERFACE",
    title: {
      en: "Paid Tower Skins Available From Level 1",
      ptBR: "Skins Pagas de Torre Liberadas Desde o Nível 1",
    },
    description: {
      en: "You no longer need a tower at level 15 to buy its paid skins. Every paid skin can be bought from the start — even before you build that tower — and the tower wears it as soon as it's placed.",
      ptBR: "Não é mais preciso ter a torre no nível 15 para comprar as skins pagas dela. Toda skin paga pode ser comprada desde o começo, até antes de construir a torre, e ela já aparece com a skin assim que for colocada.",
    },
    highlights: [
      {
        en: "All 20 paid tower skins are buyable at level 1, in the Store and in the tower's panel.",
        ptBR: "As 20 skins pagas de torre podem ser compradas no nível 1, na Loja e no painel da torre.",
      },
      {
        en: "Prestige skins still come only from Prestige, as before.",
        ptBR: "As skins de Prestígio continuam vindo só do Prestígio, como antes.",
      },
    ],
  },
  {
    id: "v98",
    dateIso: "2026-11-11",
    category: "SYSTEMS",
    title: {
      en: "Bestiary and Achievements with Titles",
      ptBR: "Bestiário e Conquistas com Títulos",
    },
    description: {
      en: "A new Bestiary keeps count of every creature you defeat, and Achievements mark the big milestones of your account. Each achievement unlocks a title you can wear next to your name on the Ranking.",
      ptBR: "Um Bestiário novo conta cada criatura que você derrota, e as Conquistas marcam os grandes marcos da sua conta. Cada conquista libera um título que você pode usar ao lado do seu nome no Ranking.",
    },
    highlights: [
      {
        en: "Every creature has a card with its family and how many you have defeated, earning bronze, silver and gold stars at 10, 100 and 1,000 defeats.",
        ptBR: "Cada criatura tem uma ficha com a família dela e quantas você já derrotou, ganhando estrela de bronze, prata e ouro com 10, 100 e 1.000 derrotas.",
      },
      {
        en: "13 achievements: creatures defeated, waves reached, bosses and mini-bosses defeated, Rifts cleared, rare items found and the bestiary itself.",
        ptBR: "13 conquistas: criaturas derrotadas, ondas alcançadas, chefes e mini-chefes vencidos, Fendas vencidas, itens raros encontrados e o próprio bestiário.",
      },
      {
        en: "Wear any title you have unlocked; it shows next to your name on the Ranking.",
        ptBR: "Use qualquer título que você liberou; ele aparece ao lado do seu nome no Ranking.",
      },
      {
        en: "Prestige only, and never reset by the Season. Open it from the new BESTIARY button in the battle's top bar.",
        ptBR: "É só prestígio e nunca zera com a temporada. Abra pelo novo botão BESTIÁRIO na barra de cima da partida.",
      },
    ],
  },
  {
    id: "v97",
    dateIso: "2026-11-11",
    category: "SYSTEMS",
    title: {
      en: "Castle Talent Tree",
      ptBR: "Árvore de Talentos do Castelo",
    },
    description: {
      en: "Every 10 waves of your Season record give you a talent point to spend in three paths: War, Gold and Wall. Every talent is a trade — an upside with a smaller price — so each Season you choose what kind of castle to build.",
      ptBR: "A cada 10 ondas do seu recorde na temporada você ganha um ponto de talento para gastar em três caminhos: Guerra, Ouro e Muralha. Cada talento é uma troca, uma vantagem com um preço menor, então a cada temporada você escolhe que tipo de castelo montar.",
    },
    highlights: [
      {
        en: "15 talents in three paths; each opens once the one before it has a point. There are more talents than points in a Season.",
        ptBR: "15 talentos em três caminhos; cada um abre quando o anterior tem um ponto. Há mais talentos do que pontos numa temporada.",
      },
      {
        en: "War: more damage, attack speed, boss damage and critical hits, paid with gold, castle resistance or range.",
        ptBR: "Guerra: mais dano, velocidade de ataque, dano em chefes e críticos, pagos com ouro, resistência do castelo ou alcance.",
      },
      {
        en: "Gold: more gold per enemy, city income, elite shards and Rift rewards, paid with damage, speed or castle resistance.",
        ptBR: "Ouro: mais ouro por inimigo, renda da cidade, fragmentos de elites e prêmio das Fendas, pagos com dano, velocidade ou resistência do castelo.",
      },
      {
        en: "Wall: a tougher castle that repairs itself each wave, slower enemies, more range and a last stand below 30% life.",
        ptBR: "Muralha: um castelo mais resistente que se repara a cada onda, inimigos mais lentos, mais alcance e um último bastião abaixo de 30% de vida.",
      },
      {
        en: "Reset your points any time for free. The tree goes back to zero with each new Season. Tested so the Season's pace stays the same.",
        ptBR: "Refaça os pontos quando quiser, de graça. A árvore volta a zero a cada temporada nova. Testado para o ritmo da temporada continuar o mesmo.",
      },
    ],
  },
  {
    id: "v96",
    dateIso: "2026-11-11",
    category: "CONTENT",
    title: {
      en: "Rifts: Harder Waves You Choose, for Better Loot",
      ptBR: "Fendas: Ondas Mais Difíceis, Escolhidas por Você, por Loot Melhor",
    },
    description: {
      en: "Rifts are optional cursed waves. You earn a Rift charge every 10 waves cleared; open one and pick its curses, and your next regular wave becomes a Rift. Clear it and it pays Gem Shards, bonus gold and item rolls, dropped in front of the castle.",
      ptBR: "As Fendas são ondas amaldiçoadas opcionais. Você ganha uma carga de Fenda a cada 10 ondas vencidas; abra uma, escolha as maldições, e a sua próxima onda comum vira uma Fenda. Vencendo, ela paga Fragmentos de Gema, ouro extra e sorteios de item, que caem na frente do castelo.",
    },
    highlights: [
      {
        en: "Four curses to combine: Haste (+25% enemy speed), Carapace (+50% life), Horde (+50% enemies) and Cracked Wall (double castle damage).",
        ptBR: "Quatro maldições para combinar: Pressa (+25% de velocidade dos inimigos), Couraça (+50% de vida), Horda (+50% de inimigos) e Muralha Rachada (o dobro de dano no castelo).",
      },
      {
        en: "Each curse adds to the reward: more shards, more bonus gold and, with enough curses, a second item roll. Rifts have their own item table, shown in the panel with its real chances: Epic 0.8%, Legendary 0.18%, Mythic 0.02% per roll.",
        ptBR: "Cada maldição aumenta o prêmio: mais fragmentos, mais ouro extra e, com maldições suficientes, um segundo sorteio de item. As Fendas têm tabela de itens própria, mostrada no painel com as chances reais: Épico 0,8%, Lendário 0,18%, Mítico 0,02% por sorteio.",
      },
      {
        en: "A Rift never lands on a boss or mini-boss wave, and you can back out before it starts. If the castle falls during it, the Rift is lost.",
        ptBR: "A Fenda nunca cai em onda de chefe ou mini-chefe, e você pode desistir antes de ela começar. Se o castelo cair durante a Fenda, ela é perdida.",
      },
      {
        en: "Up to 3 charges stored. Open the panel from the new RIFT button in the top bar.",
        ptBR: "Até 3 cargas guardadas. Abra o painel pelo novo botão FENDA na barra de cima.",
      },
    ],
  },
  {
    id: "v95",
    dateIso: "2026-11-11",
    category: "ITEMS",
    title: {
      en: "Loot Falls on the Map",
      ptBR: "Os Itens Agora Caem no Mapa",
    },
    description: {
      en: "When a boss or mini-boss drops loot, you now see it fall: a beam of light in the rarity's colour, the item's name over it, and its own sound, before it flies to your bag. Elites can now drop Gem Shards too.",
      ptBR: "Quando um chefe ou mini-chefe deixa loot, agora você vê cair: um feixe de luz na cor da raridade, o nome do item por cima e um som próprio, antes de ele voar para a sua mochila. Elites agora também podem deixar Fragmentos de Gema.",
    },
    highlights: [
      {
        en: "The rarer the item, the taller and brighter its beam; it glows at night too.",
        ptBR: "Quanto mais raro o item, mais alto e forte o feixe; ele brilha também à noite.",
      },
      {
        en: "Three drop sounds: a clink for common finds, a chime for rare ones and a deep bell for Epic and above.",
        ptBR: "Três sons de drop: um tilintar para achados comuns, um sino agudo para os raros e um sino grave para Épico ou melhor.",
      },
      {
        en: "Elites have a flat 5% chance to drop 1 Gem Shard when they die.",
        ptBR: "Elites têm 5% de chance fixa de deixar 1 Fragmento de Gema ao morrer.",
      },
    ],
  },
  {
    id: "v94",
    dateIso: "2026-11-11",
    category: "ITEMS",
    title: {
      en: "Items Now Work, Roll Their Own Values, and Top Items Hit Hard",
      ptBR: "Itens Agora Funcionam, Têm Valores Próprios, e os de Topo Pesam",
    },
    description: {
      en: "Items equipped in a tower now really give their bonus in combat. Every new copy rolls its own values inside a range the item shows, so two copies of the same item can differ — and you can re-roll a copy's values with Gem Shards.",
      ptBR: "Os itens equipados numa torre agora dão o bônus de verdade em combate. Cada cópia nova sorteia seus próprios valores dentro de uma faixa que o item mostra, então duas cópias do mesmo item podem ser diferentes, e você pode refazer os valores de uma cópia com Fragmentos de Gema.",
    },
    highlights: [
      {
        en: "Tower damage, attack speed, boss damage and critical chance from items now apply to the tower they are equipped in.",
        ptBR: "Dano de torre, velocidade de ataque, dano em chefes e chance de crítico dos itens agora valem na torre onde estão equipados.",
      },
      {
        en: "Top items hit hard: the Epic Hollow Sigil gives +20% boss damage and +5% damage, the Legendary Warden's Eye +15% critical chance and +10% attack speed, and the Mythic Crown of the Hollow King +30% damage, +15% boss damage and +10% attack speed.",
        ptBR: "Os itens de topo pesam: o Sigilo Oco (Épico) dá +20% de dano em chefes e +5% de dano, o Olho do Guardião (Lendário) +15% de chance de crítico e +10% de velocidade de ataque, e a Coroa do Rei Oco (Mítica) +30% de dano, +15% de dano em chefes e +10% de velocidade de ataque.",
      },
      {
        en: "Each item shows its range (60% to 140% of its listed value) and a quality bar for this exact copy.",
        ptBR: "Cada item mostra a faixa possível (de 60% a 140% do valor listado) e uma barra de qualidade desta cópia.",
      },
      {
        en: "Re-roll values in the item's details: from 4 shards (Uncommon) to 60 (Mythic). It can come out better or worse.",
        ptBR: "Refaça os valores nos detalhes do item: de 4 fragmentos (Incomum) a 60 (Mítico). Pode sair melhor ou pior.",
      },
      {
        en: "Epic and better are now much rarer, so finding one is worth something: from the Hollow Warden, Epic 1.2% (was 6.5%), Legendary 0.28% (was 1.4%) and Mythic 0.02% (was 0.1%).",
        ptBR: "Épico ou melhor ficou bem mais raro, para encontrar um ter valor: do Guardião Oco, Épico 1,2% (era 6,5%), Lendário 0,28% (era 1,4%) e Mítico 0,02% (era 0,1%).",
      },
      {
        en: "Items you already had get the new listed values.",
        ptBR: "Os itens que você já tinha passam a ter os valores novos.",
      },
    ],
  },
  {
    id: "v93",
    dateIso: "2026-11-11",
    category: "INTERFACE",
    title: {
      en: "A Clearer, Better-Looking Top Bar in Battle",
      ptBR: "Barra de Cima da Partida Mais Bonita e Mais Clara",
    },
    description: {
      en: "The bar at the top of the battle was redone. The main information is bigger and tidier, and a new strip below it says in plain words what is happening and what is coming next.",
      ptBR: "A barra no topo da partida foi refeita. As informações principais ficaram maiores e mais organizadas, e uma faixa nova logo abaixo diz em palavras simples o que está acontecendo e o que vem a seguir.",
    },
    highlights: [
      {
        en: "Phase and wave read as \"Phase 2 · Wave 4 of 10\", with a progress bar and the region's name.",
        ptBR: "Fase e onda aparecem como \"Fase 2 · Onda 4 de 10\", com barra de progresso e o nome da região.",
      },
      {
        en: "The castle's life is now a bar that changes colour as it drops.",
        ptBR: "A vida do castelo virou uma barra que muda de cor conforme cai.",
      },
      {
        en: "New status line: how many enemies are left, the countdown to the next wave, when the mini-boss and the region's boss arrive, and your season record.",
        ptBR: "Nova linha de situação: quantos inimigos faltam, a contagem para a próxima onda, quando chegam o mini-chefe e o chefe da região, e o seu recorde na temporada.",
      },
      {
        en: "Hover any part of the bar for a short explanation of what it is.",
        ptBR: "Passe o mouse em qualquer parte da barra para ver uma explicação curta do que ela é.",
      },
      {
        en: "Speed, missions, city, inventory, map brightness and sound are grouped on the right; on phones the buttons scroll sideways instead of stacking.",
        ptBR: "Velocidade, missões, cidade, inventário, brilho do mapa e som ficam juntos à direita; no celular os botões deslizam para o lado em vez de empilhar.",
      },
    ],
  },
  {
    id: "v92",
    dateIso: "2026-11-11",
    category: "CONTENT",
    title: {
      en: "A Darker Soundscape: Creature Voices, Living Maps and Heavier Hits",
      ptBR: "Som Mais Sombrio: Voz dos Bichos, Mapas Vivos e Golpes Mais Pesados",
    },
    description: {
      en: "The battlefield now sounds like a dark fantasy world. Every creature dies with a voice that fits its kind, each map has its own ambient sound under the fight, rain follows the rain you see, and thunder rolls in after each lightning flash. Tower shots and hits have more weight.",
      ptBR: "O campo de batalha agora soa como um mundo de fantasia sombria. Cada criatura morre com uma voz própria do seu tipo, cada mapa tem o seu som de ambiente por baixo da luta, a chuva que você ouve acompanha a chuva da tela e um trovão chega logo depois de cada relâmpago. Os tiros e golpes das torres ganharam mais peso.",
    },
    highlights: [
      {
        en: "Five creature voices: beasts snarl and fall, crawlers chitter and crunch, armoured brutes groan and clatter down, the undead wail and crumble to dust, flyers screech and drop. Two versions each, so kills don't repeat.",
        ptBR: "Cinco vozes de criaturas: feras rosnam e tombam, rastejantes chiam e estalam, brutamontes de armadura gemem e caem com a armadura batendo, mortos-vivos uivam e viram pó, voadores guincham e despencam. Duas versões de cada, para as mortes não se repetirem.",
      },
      {
        en: "Ambient sound per map: night forest with crickets and an owl, howling wind over ruins, desert and tundra, lava and rumbling earth, a cave's drone and dripping water, waves breaking on the coast.",
        ptBR: "Som de ambiente por mapa: floresta à noite com grilos e coruja, vento uivando em ruínas, deserto e tundra, lava e terra roncando, o eco e as gotas de uma caverna, ondas quebrando na costa.",
      },
      {
        en: "Rain you can hear, rising and fading with the rain on screen, and thunder a moment after each lightning flash.",
        ptBR: "Chuva que você ouve, aumentando e sumindo junto com a chuva da tela, e trovão um instante depois de cada relâmpago.",
      },
      {
        en: "Tower shots and impacts have a deeper, heavier body, at the same volume as before.",
        ptBR: "Tiros e impactos das torres com um som mais grave e pesado, no mesmo volume de antes.",
      },
      {
        en: "Ambient sound follows the effects volume and mute, and goes quiet when the game's tab is in the background.",
        ptBR: "O ambiente segue o volume e o mudo dos efeitos e fica em silêncio quando a aba do jogo está em segundo plano.",
      },
    ],
  },
  {
    id: "v91",
    dateIso: "2026-11-10",
    category: "INTERFACE",
    title: {
      en: "New Option: Map Brightness",
      ptBR: "Nova Opção: Brilho do Mapa",
    },
    description: {
      en: "Prefer a lighter battlefield? A new button in the game's top bar switches the map between Dark, Normal and Bright. Your choice is remembered on this device.",
      ptBR: "Prefere o campo de batalha mais claro? Um novo botão na barra de cima do jogo alterna o mapa entre Sombrio, Normal e Claro. A escolha fica salva neste aparelho.",
    },
    highlights: [
      {
        en: "Dark: the full grim look, with cold colours, deep nights and thick mist.",
        ptBR: "Sombrio: o visual sombrio completo, com cores frias, noites fundas e névoa densa.",
      },
      {
        en: "Normal (the new default): a softer, lighter version, with clearer nights and less mist.",
        ptBR: "Normal (o novo padrão): uma versão mais suave e clara, com noites mais claras e menos névoa.",
      },
      {
        en: "Bright: the map's original colours and much lighter nights; rain, snow and ash still pass through.",
        ptBR: "Claro: as cores originais do mapa e noites bem mais claras; chuva, neve e cinzas continuam aparecendo.",
      },
      {
        en: "Visual only: it changes nothing in combat.",
        ptBR: "É só visual: não muda nada no combate.",
      },
    ],
  },
  {
    id: "v90",
    dateIso: "2026-11-10",
    category: "CONTENT",
    title: {
      en: "A Darker, Heavier World: New Colour, Mist and Weather",
      ptBR: "Um Mundo Mais Sombrio: Nova Cor, Névoa e Clima",
    },
    description: {
      en: "Every map now has a grimmer, more realistic look: colder, less saturated colours and deeper shadows, so fire, lava and torches stand out as the warm points of the scene. Mist creeps over the ground and weather comes and goes.",
      ptBR: "Todos os mapas ganharam um visual mais sombrio e realista: cores mais frias e menos saturadas e sombras mais fundas, para que fogo, lava e tochas se destaquem como os pontos quentes da cena. Uma névoa rasteira cobre o chão e o clima vai e volta.",
    },
    highlights: [
      {
        en: "New colour grade on every map, with darker edges framing the battlefield.",
        ptBR: "Nova coloração em todos os mapas, com bordas mais escuras emoldurando o campo de batalha.",
      },
      {
        en: "Low mist drifts slowly across the ground, thicker at night.",
        ptBR: "Névoa baixa passando devagar pelo chão, mais densa à noite.",
      },
      {
        en: "Weather that builds and passes: rain with splashes and distant lightning in the forests, coasts and ruins; falling ash in the volcanic and burnt lands; snow in the tundra.",
        ptBR: "Clima que chega e passa: chuva com respingos e relâmpagos distantes nas florestas, costas e ruínas; cinzas caindo nas terras vulcânicas e queimadas; neve na tundra.",
      },
    ],
  },
  {
    id: "v89",
    dateIso: "2026-11-10",
    category: "INTERFACE",
    title: {
      en: "A More Polished Top Bar and Play Buttons",
      ptBR: "Barra do Topo e Botões de Jogar com Mais Acabamento",
    },
    description: {
      en: "The site keeps its black and gold look, with a finer finish: a more elegant top bar and action buttons that stand out.",
      ptBR: "O site mantém o visual preto e dourado, com mais acabamento: uma barra do topo mais elegante e botões de ação que se destacam.",
    },
    highlights: [
      {
        en: "Top bar: a larger logo, a gold line with a diamond at its center, and the current page marked by a small gold diamond.",
        ptBR: "Barra do topo: logo maior, uma linha dourada com um losango no centro e a página atual marcada por um pequeno losango dourado.",
      },
      {
        en: "Play is now a crimson button with a gold frame, always at the right of the bar; the main buttons on Home and Season follow the same style.",
        ptBR: "O Jogar agora é um botão carmesim com moldura dourada, sempre à direita da barra; os botões principais da Home e da Season seguem o mesmo estilo.",
      },
    ],
  },
  {
    id: "v88",
    dateIso: "2026-11-10",
    category: "TOWERS",
    title: {
      en: "Absolute Zero Becomes a Focused Ice Strike",
      ptBR: "Zero Absoluto Vira um Golpe de Gelo Concentrado",
    },
    description: {
      en: "The Frostborn special no longer covers the screen. Like the Inferno's meteor, it is now a focused strike on the target: a lance of ice falls from the sky and shatters on impact.",
      ptBR: "O especial do Frostborn não cobre mais a tela. Como o meteoro do Inferno, agora é um golpe concentrado no alvo: uma lança de gelo cai do céu e se estilhaça no impacto.",
    },
    highlights: [
      {
        en: "The lance streaks down with a trail of freezing vapour and glittering frost.",
        ptBR: "A lança desce com um rastro de vapor gelado e brilhos de geada.",
      },
      {
        en: "On impact: a cold flash, a light camera shake, real 3D ice crystals bursting up at the point of impact, ice fragments flying and a column of cold vapour rising.",
        ptBR: "No impacto: clarão frio, tremor leve na tela, cristais de gelo 3D brotando no ponto atingido, pedaços de gelo voando e uma coluna de vapor frio subindo.",
      },
      {
        en: "A small patch of frost is left on the ground.",
        ptBR: "Fica uma pequena marca de geada no chão.",
      },
    ],
  },
  {
    id: "v87",
    dateIso: "2026-11-10",
    category: "TOWERS",
    title: {
      en: "Absolute Zero Gets Real Ice",
      ptBR: "Zero Absoluto com Gelo de Verdade",
    },
    description: {
      en: "The Frostborn special now raises real ice: crystal clusters modeled in 3D, faceted and translucent, with reflections and a cold inner glow. They burst out of the ground as the frost wave passes and shatter into real ice fragments.",
      ptBR: "O especial do Frostborn agora levanta gelo de verdade: aglomerados de cristais modelados em 3D, facetados e translúcidos, com reflexos e brilho frio por dentro. Eles brotam do chão quando a onda de frio passa e se quebram em pedaços de gelo de verdade.",
    },
    highlights: [
      {
        en: "Six different crystal clusters, each splaying outward like an ice eruption, rising with a burst of cold light.",
        ptBR: "Seis aglomerados de cristais diferentes, cada um se abrindo para fora como uma erupção de gelo, nascendo com um clarão de luz fria.",
      },
      {
        en: "The frost now creeps across the ground with the wave and fades with a soft edge, under a thin cold mist and light snow.",
        ptBR: "A geada agora se espalha pelo chão junto com a onda e some com a borda suave, sob uma névoa fria leve e neve fina.",
      },
      {
        en: "Ice shards from normal Frostborn hits use the same real ice.",
        ptBR: "Os estilhaços dos tiros normais do Frostborn usam o mesmo gelo de verdade.",
      },
    ],
  },
  {
    id: "v86",
    dateIso: "2026-11-10",
    category: "TOWERS",
    title: {
      en: "Firestorm and Absolute Zero, Remade",
      ptBR: "Tempestade de Fogo e Zero Absoluto Refeitos",
    },
    description: {
      en: "The Inferno and Frostborn specials were rebuilt from scratch with real physics. The old glowing circles are gone: now a meteor falls and explodes, and a wave of frost rolls across the ground and covers it in ice.",
      ptBR: "Os especiais do Inferno e do Frostborn foram refeitos do zero, com física de verdade. Saem os círculos brilhantes: agora um meteoro cai e explode, e uma onda de frio rola pelo chão e cobre tudo de gelo.",
    },
    highlights: [
      {
        en: "Firestorm: a burning meteor streaks down from the sky and hits with a blinding flash, a camera shake, a dust shockwave, a huge fireball and a mushroom of black smoke.",
        ptBR: "Tempestade de Fogo: um meteoro em chamas risca o céu e acerta com um clarão, a tela treme, sobe uma onda de poeira, uma bola de fogo enorme e um cogumelo de fumaça preta.",
      },
      {
        en: "Glowing rocks fly out, the ground keeps burning with real flames, and a crater with live embers is left behind.",
        ptBR: "Pedras incandescentes voam, o chão continua pegando fogo com chamas de verdade e fica uma cratera com brasas acesas.",
      },
      {
        en: "Absolute Zero: a cold wave rolls out from the tower to its whole range, with mist hugging the ground.",
        ptBR: "Zero Absoluto: uma onda de frio sai da torre e rola até todo o alcance, com névoa rente ao chão.",
      },
      {
        en: "Faceted, translucent ice crystals, each one different, burst up where the wave passes and then shatter. Snow falls and the ground is left covered in frost.",
        ptBR: "Cristais de gelo facetados e translúcidos, cada um diferente, brotam onde a onda passa e depois se estilhaçam. Cai neve e o chão fica coberto de geada.",
      },
      {
        en: "Both effects also light up the map at night.",
        ptBR: "Os dois efeitos também iluminam o mapa à noite.",
      },
    ],
  },
  {
    id: "v85",
    dateIso: "2026-11-10",
    category: "TOWERS",
    title: {
      en: "Realistic Impacts for Every Tower",
      ptBR: "Impactos Realistas para Cada Torre",
    },
    description: {
      en: "Every shot that lands now has its own physical impact, with sparks, debris, fire, smoke, ice and lightning that move with gravity and fade naturally. Explosions and lightning also light up the map at night.",
      ptBR: "Cada tiro que acerta agora tem um impacto físico próprio, com faíscas, lascas, fogo, fumaça, gelo e raios que caem com a gravidade e somem de forma natural. Explosões e raios também iluminam o mapa à noite.",
    },
    highlights: [
      {
        en: "Ironwood: metal sparks, wood splinters and earth that bounce on the ground, plus a puff of dust.",
        ptBR: "Ironwood: faíscas de metal, lascas de madeira e terra que quicam no chão, mais uma nuvem de poeira.",
      },
      {
        en: "Inferno: a white-hot flash, a billowing fireball that cools to red and turns into rising smoke, falling embers and a scorch mark on the ground.",
        ptBR: "Inferno: um clarão branco, uma bola de fogo que cresce, esfria para vermelho e vira fumaça subindo, brasas caindo e marca de queimado no chão.",
      },
      {
        en: "Frostborn: ice shards that spin and tumble, a cold mist, glints and a patch of frost left behind.",
        ptBR: "Frostborn: estilhaços de gelo que giram e caem, névoa gelada, brilhos e uma marca de geada no chão.",
      },
      {
        en: "Stormcaller: a jagged, branching lightning bolt that flickers as it fades, jumping between chained targets, with electric sparks.",
        ptBR: "Stormcaller: um raio irregular e ramificado que pisca ao sumir, saltando entre os alvos da corrente, com faíscas elétricas.",
      },
      {
        en: "Specials hit with bigger versions of the same effects. A particle limit keeps the game smooth even in heavy 4x fights.",
        ptBR: "Os especiais usam versões maiores dos mesmos efeitos. Um limite de partículas mantém o jogo leve mesmo em lutas pesadas no 4x.",
      },
    ],
  },
  {
    id: "v84",
    dateIso: "2026-11-10",
    category: "CONTENT",
    title: {
      en: "Day, Night and Living Light on Every Map",
      ptBR: "Dia, Noite e Luz Viva em Todos os Mapas",
    },
    description: {
      en: "The maps now go through a slow day and night cycle, shared by every player, and everything that glows lights up the ground around it. The night is gentle, so creatures always stay easy to see.",
      ptBR: "Os mapas agora passam por um ciclo lento de dia e noite, igual para todos os jogadores, e tudo que brilha ilumina o chão em volta. A noite é suave, então os bichos continuam fáceis de ver.",
    },
    highlights: [
      {
        en: "A full day lasts 20 minutes: daylight, a golden dusk, a moonlit night tinted for each biome, then dawn.",
        ptBR: "Um dia completo dura 20 minutos: dia claro, um entardecer dourado, uma noite de luar com o tom de cada bioma e o amanhecer.",
      },
      {
        en: "Torches, the castle, the city's windows, tower cores, the rift, shots in flight, bosses, burning buildings and lava all cast light.",
        ptBR: "Tochas, o castelo, as janelas da cidade, o núcleo das torres, o portal, os tiros, os chefes, os prédios em chamas e a lava iluminam o chão.",
      },
      {
        en: "Sunbeams drift across sunny maps by day; flocks of birds (gulls by the sea, crows over graveyards) cross the sky with their shadows, bats come out at night, and fireflies light up the forests.",
        ptBR: "Raios de sol passam pelos mapas ensolarados durante o dia; bandos de pássaros (gaivotas no mar, corvos nos cemitérios) cruzam o céu com a sombra no chão, morcegos saem à noite e vaga-lumes acendem as florestas.",
      },
    ],
  },
  {
    id: "v83",
    dateIso: "2026-11-10",
    category: "CONTENT",
    title: {
      en: "The Horde Learns, Your City Grows, Your Victories Get Clips",
      ptBR: "A Horda Aprende, sua Cidade Cresce e suas Vitórias Viram Clipe",
    },
    description: {
      en: "Three new systems. The horde now adapts to the towers that hurt it most, a city rises behind your castle and pays part of every wave's gold, and every main boss you defeat becomes a short video you can share.",
      ptBR: "Três sistemas novos. A horda agora se adapta às torres que mais a ferem, uma cidade surge atrás do seu castelo e rende parte do ouro de cada onda, e cada chefe principal que você derrota vira um vídeo curto para compartilhar.",
    },
    highlights: [
      {
        en: "The horde that learns: from wave 20, an element doing more than its share of your damage is resisted (up to 25% less), and the horde grows weak to the one you use least. A card on the map shows what it adapted to.",
        ptBR: "A horda que aprende: a partir da onda 20, o tipo de torre que faz dano demais passa a ser resistido (até 25% menos), e a horda fica fraca contra o que você menos usa. Um cartão no mapa mostra a que ela se adaptou.",
      },
      {
        en: "The city: 8 buildings rise around the castle as your Season best grows, from Houses at wave 10 to the Royal Treasury at wave 160, paying up to +12% of each wave's kill gold. Open it from the new CITY button.",
        ptBR: "A cidade: 8 prédios surgem em volta do castelo conforme sua melhor onda da Temporada sobe, das Casas na onda 10 ao Tesouro Real na onda 160, rendendo até +12% do ouro de cada onda. Veja tudo no novo botão CIDADE.",
      },
      {
        en: "When a creature reaches the castle, a building catches fire and stops paying until 3 waves pass with no creature getting through.",
        ptBR: "Quando um bicho chega ao castelo, um prédio pega fogo e para de render até passarem 3 ondas sem nenhum bicho passar.",
      },
      {
        en: "Victory clip: the end of every main boss fight is recorded in your browser, with a closing card, ready to share or download.",
        ptBR: "Clipe da vitória: o final de cada luta contra chefe principal é gravado no seu navegador, com um cartão final, pronto para compartilhar ou baixar.",
      },
      {
        en: "Overall pace is unchanged: the horde's resistance and the city's income balance each other out.",
        ptBR: "O ritmo geral do jogo continua o mesmo: a resistência da horda e a renda da cidade se equilibram.",
      },
    ],
  },
  {
    id: "v82",
    dateIso: "2026-11-06",
    category: "FIXES",
    title: {
      en: "Tower Panel Text Fits Again",
      ptBR: "Texto do Painel da Torre Cabe na Tela",
    },
    description: {
      en: "In the tower panel you open during a match, the skin section squeezed its name and description into a thin column, and some buttons ran past the panel's edge. It's all laid out properly now.",
      ptBR: "No painel da torre que abre durante a partida, a seção de skins espremia o nome e a descrição numa coluna fininha, e alguns botões passavam da borda do painel. Agora está tudo organizado.",
    },
    highlights: [
      {
        en: "Skins: the preview sits on top and the name, description and cosmetic effect read across the full width below it.",
        ptBR: "Skins: a prévia fica em cima, e o nome, a descrição e o efeito cosmético aparecem embaixo, com a largura toda.",
      },
      {
        en: "Upgrade, Mastery, Mana, Specialization and Reposition buttons show the action on the left and the price on the right, without spilling out.",
        ptBR: "Os botões de Melhorar, Maestria, Mana, Especialização e Reposicionar mostram a ação à esquerda e o preço à direita, sem sair da borda.",
      },
    ],
  },
  {
    id: "v81",
    dateIso: "2026-11-06",
    category: "FIXES",
    title: {
      en: "Bosses Always Take Damage",
      ptBR: "Chefes Sempre Levam Dano",
    },
    description: {
      en: "Bosses and Mini-Bosses could sometimes walk through a tower's range without getting hit, because the tower kept shooting at other creatures. Now every tower that can reach a boss shoots it first.",
      ptBR: "Chefes e Mini-Chefes às vezes passavam pelo alcance de uma torre sem levar dano, porque a torre continuava atirando em outros bichos. Agora toda torre que alcança um chefe atira nele primeiro.",
    },
    highlights: [
      {
        en: "Priority order: the main Boss, then the Mini-Boss, then the creature furthest along the road.",
        ptBR: "Ordem de prioridade: o Chefe principal, depois o Mini-Chefe, depois o bicho mais adiantado na estrada.",
      },
      {
        en: "Regular creatures are targeted exactly as before, and the game's overall pace stays the same.",
        ptBR: "Os bichos comuns continuam sendo mirados do mesmo jeito, e o ritmo geral do jogo continua igual.",
      },
    ],
  },
  {
    id: "v80",
    dateIso: "2026-11-06",
    category: "INTERFACE",
    title: {
      en: "Season Pass in the Top Bar",
      ptBR: "Passe da Season na Barra do Topo",
    },
    description: {
      en: "The Season Pass now has its own page, one click away from anywhere on the site: PASS in the top bar.",
      ptBR: "O Passe da Season agora tem página própria, a um clique de qualquer lugar do site: PASSE na barra do topo.",
    },
    highlights: [
      {
        en: "A small dot on PASS shows when there are rewards waiting to be claimed, and it goes away once you claim them.",
        ptBR: "Um pontinho em PASSE avisa quando tem recompensa esperando para resgatar, e some quando você resgata.",
      },
      {
        en: "The Pass is still on the Season page too.",
        ptBR: "O Passe continua também na página Season.",
      },
    ],
  },
  {
    id: "v79",
    dateIso: "2026-11-06",
    category: "INTERFACE",
    title: {
      en: "The Wiki Now Covers Every System",
      ptBR: "A Wiki Agora Explica Todos os Sistemas",
    },
    description: {
      en: "Three new Wiki pages explain everything added recently, with the numbers read straight from the game, so they never go out of date.",
      ptBR: "Três páginas novas na Wiki explicam tudo o que entrou recentemente, com os números lidos direto do jogo, então nunca ficam desatualizados.",
    },
    highlights: [
      {
        en: "Battle: the map limits (12 towers, 4 of each type), phases and checkpoints, the Boss Siege, specials and mana, the Roulette odds and what happens while the game is closed.",
        ptBR: "Batalha: os limites do mapa (12 torres, 4 de cada tipo), fases e pontos de recomeço, o Cerco do Chefe, especial e mana, as chances da Roleta e o que acontece com o jogo fechado.",
      },
      {
        en: "Missions & Pass: every daily mission and its rewards, how Pass XP is earned, and all 30 levels of both tracks.",
        ptBR: "Missões e Passe: todas as missões do dia e suas recompensas, como se ganha XP do Passe e os 30 níveis das duas trilhas.",
      },
      {
        en: "Store: the two kinds of Gem, every Gem pack, the starter pack, the daily gift and what a paid skin gives.",
        ptBR: "Loja: os dois tipos de Gema, todos os pacotes, o pacote inicial, o presente do dia e o que uma skin paga dá.",
      },
      {
        en: "The Wiki search also finds these topics, like Boss Siege or Season Pass.",
        ptBR: "A busca da Wiki também encontra esses assuntos, como Cerco do Chefe ou Passe da Season.",
      },
    ],
  },
  {
    id: "v78",
    dateIso: "2026-11-06",
    category: "BOSSES",
    title: {
      en: "Every Boss Reborn, and Only the New Creatures Left",
      ptBR: "Todos os Chefes Refeitos, e Só as Criaturas Novas",
    },
    description: {
      en: "All 16 main bosses and 16 mini-bosses are now fully animated creatures with their own walk and attack, surrounded by live effects in their own color. The last of the old hand-drawn creatures are gone: every enemy, in every biome, is one of the new animated creatures.",
      ptBR: "Os 16 chefes principais e os 16 mini-chefes agora são criaturas totalmente animadas, com caminhada e ataque próprios, cercadas de efeitos ao vivo na cor de cada um. As últimas criaturas antigas desenhadas à mão saíram: todo inimigo, em todo bioma, é uma das criaturas novas animadas.",
    },
    highlights: [
      {
        en: "Each boss has a turning rune circle under its feet, its own particles (embers, frost, spores, souls, sand, crystal...), a glowing outline and a shockwave at every heavy step.",
        ptBR: "Cada chefe tem um círculo de runas girando sob os pés, partículas próprias (brasas, gelo, esporos, almas, areia, cristal...), um contorno brilhante e uma onda de choque a cada passo pesado.",
      },
      {
        en: "When a boss uses its ability it plays its attack animation with a blast of light; enraged, it burns with flames and its glow turns red; shielded, it sits inside an energy bubble.",
        ptBR: "Quando um chefe usa a habilidade, faz a animação de ataque com uma explosão de luz; enfurecido, pega fogo e o brilho fica vermelho; com escudo, fica dentro de uma bolha de energia.",
      },
      {
        en: "A biome's mini-boss is a smaller build of its main boss, so the pair reads as one family; the six original mini-bosses each have their own creature.",
        ptBR: "O mini-chefe de cada bioma é uma versão menor do chefe principal, então os dois parecem da mesma família; os seis mini-chefes originais têm cada um a sua criatura.",
      },
      {
        en: "The ten later biomes now also have their own colouring of the classic creatures that join them in the endless rotation.",
        ptBR: "Os dez biomas mais avançados agora também têm suas próprias cores das criaturas clássicas que aparecem neles na rotação infinita.",
      },
      {
        en: "The Wiki's Bestiary now shows every boss and mini-boss, walking on hover.",
        ptBR: "O Bestiário da Wiki agora mostra cada chefe e mini-chefe, andando quando você passa o mouse.",
      },
    ],
  },
  {
    id: "v77",
    dateIso: "2026-11-05",
    category: "BALANCE",
    title: {
      en: "Up to 4 Towers of Each Type",
      ptBR: "Até 4 Torres de Cada Tipo",
    },
    description: {
      en: "A map now holds at most 4 towers of the same type, the same rule for every player. A full map of 12 always mixes at least three tower types, so no defence is just one tower copied over and over.",
      ptBR: "Um mapa agora aceita no máximo 4 torres do mesmo tipo, a mesma regra para todos os jogadores. Um mapa cheio de 12 sempre mistura pelo menos três tipos de torre, então nenhuma defesa é só a mesma torre repetida.",
    },
    highlights: [
      {
        en: "Each tower card in the build bar shows how many of that type you have, like 2/4. At 4/4 the card is greyed out and can't be picked.",
        ptBR: "Cada carta de torre na barra de construção mostra quantas daquele tipo você tem, como 2/4. Em 4/4 a carta fica apagada e não pode ser escolhida.",
      },
      {
        en: "Towers already on the map before this change stay where they are; the limit only stops new builds.",
        ptBR: "Torres que já estavam no mapa antes desta mudança continuam onde estão; o limite só impede construir novas.",
      },
    ],
  },
  {
    id: "v76",
    dateIso: "2026-11-04",
    category: "SYSTEMS",
    title: {
      en: "Tower Mana, Held Specials and a New Boss Screen",
      ptBR: "Mana das Torres, Especiais Guardados e Nova Tela de Chefe",
    },
    description: {
      en: "Each tower's special attack is now charged by mana: every attack and every kill fills its bar, and a full bar fires the special on its own, so nothing is lost when you're away. When you're watching, you can hold every special and release them all together on the boss, stronger. The boss fight screen was rebuilt to match.",
      ptBR: "O ataque especial de cada torre agora é carregado por mana: cada ataque e cada abate enchem a barra, e com ela cheia o especial sai sozinho, então nada se perde quando você está longe. Quando você está olhando, dá para segurar todos os especiais e soltar todos juntos no chefe, mais fortes. A tela da luta contra o chefe foi refeita para combinar.",
    },
    highlights: [
      {
        en: "A slim mana bar sits under every tower. A tower that keeps attacking fills it in the same time its special used to take, so tower strength is unchanged.",
        ptBR: "Uma barrinha de mana fica embaixo de cada torre. Uma torre que ataca sem parar enche no mesmo tempo que o especial levava antes, então a força das torres continua a mesma.",
      },
      {
        en: "New SPECIALS panel in the bottom bar (or the E key): HOLD keeps every special charging up to +50% damage, RELEASE ALL fires them together with a golden blast. Holding ends by itself when the wave or boss fight ends.",
        ptBR: "Novo painel ESPECIAIS na barra de baixo (ou tecla E): SEGURAR deixa todos os especiais carregando até +50% de dano, SOLTAR TUDO dispara todos juntos com uma explosão dourada. Segurar termina sozinho quando a onda ou a luta contra o chefe acaba.",
      },
      {
        en: "Mana upgrade in each tower's panel, paid in Gold: +5% mana per level, up to +50% for that tower type. It resets each Season, like Mastery.",
        ptBR: "Melhoria de mana no painel de cada torre, paga em ouro: +5% de mana por nível, até +50% para aquele tipo de torre. Reinicia a cada Season, como a Maestria.",
      },
      {
        en: "Paid skins now also charge their tower's mana 10% faster, on top of their Gold and Gem Shard bonus.",
        ptBR: "As skins pagas agora também carregam a mana da torre 10% mais rápido, além do bônus de ouro e fragmentos.",
      },
      {
        en: "Boss screen rebuilt: one fixed panel with the boss's name, life, assault number and weakness. The clickable runes on the map are gone, and the top bar no longer changes size during the fight, so the map stays still.",
        ptBR: "Tela do chefe refeita: um painel fixo com nome, vida, número do ataque e fraqueza do chefe. As runas clicáveis do mapa saíram, e a barra do topo não muda mais de tamanho durante a luta, então o mapa fica parado.",
      },
      {
        en: "The Wiki's tower pages now explain each special, mana, and holding and releasing.",
        ptBR: "As páginas de torres da Wiki agora explicam cada especial, a mana e como segurar e soltar.",
      },
    ],
  },
  {
    id: "v75",
    dateIso: "2026-11-04",
    category: "BALANCE",
    title: {
      en: "A Slower, Endless Climb",
      ptBR: "Uma Subida Mais Lenta e Sem Fim",
    },
    description: {
      en: "The whole difficulty curve after the first map was rebuilt so the climb is long, steady and never ends. Every wave is now measured against the same threat and Gold budget for its number, so no map is suddenly much harder or much richer than the ones around it, and the deeper you go the more each wave asks of your towers.",
      ptBR: "Toda a curva de dificuldade depois do primeiro mapa foi refeita para a subida ser longa, constante e sem fim. Cada onda agora segue o mesmo orçamento de ameaça e de ouro para o seu número, então nenhum mapa fica de repente muito mais difícil ou muito mais rico que os vizinhos, e quanto mais fundo você vai, mais cada onda exige das suas torres.",
    },
    highlights: [
      {
        en: "Measured with a simulated player that never clicks runes: about wave 60 on the first day, wave 150 after about 22 hours of play and wave 300 after about 85 hours, slowing down gradually with no hard wall.",
        ptBR: "Medido com um jogador simulado que nunca clica nas runas: cerca da onda 60 no primeiro dia, onda 150 depois de umas 22 horas de jogo e onda 300 depois de umas 85 horas, desacelerando aos poucos, sem parede.",
      },
      {
        en: "The first map (waves 1-30) plays exactly as before.",
        ptBR: "O primeiro mapa (ondas 1-30) continua exatamente igual.",
      },
      {
        en: "Fast enemies, armour and regeneration now count toward a wave's difficulty, so waves full of fast or regenerating enemies no longer come out much tougher than the rest.",
        ptBR: "Inimigos rápidos, armadura e regeneração agora contam na dificuldade da onda, então ondas cheias de inimigos rápidos ou que se regeneram não ficam mais muito mais duras que as outras.",
      },
      {
        en: "Main boss life now follows the wave right before it, so a player keeping pace still brings each boss down in about 3-5 assaults at any depth. Mini-bosses have 20% less life so they stay easier than the main bosses.",
        ptBR: "A vida do chefe principal agora acompanha a onda logo antes dele, então quem acompanha o ritmo continua derrubando cada chefe em cerca de 3 a 5 ataques, em qualquer profundidade. Os mini-chefes têm 20% menos vida, para continuarem mais fáceis que os chefes principais.",
      },
      {
        en: "Unlocking a tower's Mastery is cheaper (about a quarter of the old Gold cost), so it joins the climb much earlier.",
        ptBR: "Desbloquear a Maestria de uma torre ficou mais barato (cerca de um quarto do ouro de antes), então ela entra na subida bem mais cedo.",
      },
    ],
  },
  {
    id: "v74",
    dateIso: "2026-11-03",
    category: "BOSSES",
    title: {
      en: "Boss Siege: No More Endless Boss Walls",
      ptBR: "Cerco do Chefe: Fim das Paredes de Chefe",
    },
    description: {
      en: "Main bosses still have to be beaten to leave their map, but the damage you deal now stays. If a boss survives, it retreats wounded, the last waves before it are played again (paying Gold, missions and Pass XP as usual) and it comes back to finish the job. No more defeat screens or going back to Wave 1 because of a boss.",
      ptBR: "Os chefes principais continuam precisando ser vencidos para sair do mapa, mas o dano que você causa agora fica. Se o chefe aguentar, ele recua ferido, as últimas ondas antes dele são jogadas de novo (pagando ouro, missões e XP do Passe normalmente) e ele volta para terminar a luta. Acabaram a tela de derrota e a volta para a Onda 1 por causa de chefe.",
    },
    highlights: [
      {
        en: "A retreating boss recovers only 10% of its life. One that comes back already below 30% is exhausted and no longer enrages.",
        ptBR: "O chefe que recua recupera só 10% da vida. Se ele voltar já abaixo de 30%, está exausto e não se enfurece mais.",
      },
      {
        en: "Every boss has a weakness shown when it arrives: that tower hits it 30% harder and goes through its shield.",
        ptBR: "Todo chefe tem uma fraqueza, mostrada quando ele chega: essa torre causa 30% a mais de dano nele e atravessa o escudo dele.",
      },
      {
        en: "During the fight, runes light up beside the road: click them to strike the boss. Playing with the game open brings bosses down about twice as fast.",
        ptBR: "Durante a luta, runas acendem perto da estrada: clique nelas para golpear o chefe. Jogando com o jogo aberto, os chefes caem cerca de duas vezes mais rápido.",
      },
      {
        en: "Boss life rebalanced so a player keeping pace brings each one down in about 3 assaults. Killing it on the first assault pays bonus Gold and Gem Shards, and the Season page shows how many assaults each boss took you.",
        ptBR: "A vida dos chefes foi rebalanceada para quem acompanha o ritmo derrubar cada um em cerca de 3 ataques. Derrubar no primeiro ataque paga ouro e fragmentos de bônus, e a página Season mostra quantos ataques cada chefe levou.",
      },
    ],
  },
  {
    id: "v73",
    dateIso: "2026-11-03",
    category: "SYSTEMS",
    title: {
      en: "A Better Welcome Back, and the Tab Keeps You Posted",
      ptBR: "Volta Melhor ao Jogo, e a Aba Te Avisa",
    },
    description: {
      en: "Coming back after time away now shows exactly what happened: where you left and where you are now, waves cleared, Gold, bosses, Gem Shards and Season Pass XP earned, and which daily missions moved. You can spend the Gold on upgrades right there before the fight resumes.",
      ptBR: "Voltar depois de um tempo fora agora mostra exatamente o que aconteceu: onde você parou e onde está agora, ondas vencidas, ouro, chefes, fragmentos e XP do Passe ganhos, e quais missões do dia andaram. Dá para gastar o ouro em melhorias ali mesmo, antes da luta continuar.",
    },
    highlights: [
      {
        en: "With the game closed, the defense now advances at 40% of the normal pace (it used to be faster) and each wave pays half its Gold, so playing with the browser open is clearly worth more. A background tab still counts at 100%.",
        ptBR: "Com o jogo fechado, a defesa agora avança a 40% do ritmo normal (antes era mais rápido) e cada onda paga metade do ouro, então jogar com o navegador aberto vale bem mais. Uma aba em segundo plano continua valendo 100%.",
      },
      {
        en: "Progress while away now also counts for the Season Pass, daily missions, milestone bonuses and boss Gem Shards, like live play does.",
        ptBR: "O progresso fora do jogo agora também conta para o Passe da Season, as missões do dia, os bônus de marco e os fragmentos de chefe, como na partida normal.",
      },
      {
        en: "With the game in a background tab, the tab title shows what's going on: the current wave, a boss arriving, a mission ready, a new map waiting for your towers, or the castle falling.",
        ptBR: "Com o jogo numa aba em segundo plano, o título da aba mostra o que está acontecendo: a onda atual, um chefe chegando, uma missão pronta, um mapa novo esperando suas torres ou o castelo caindo.",
      },
      {
        en: "Back to the tab after a while, a short note sums up the waves and Gold gained meanwhile. If the browser had paused the tab completely, that time is no longer lost: it counts like time away.",
        ptBR: "Ao voltar para a aba depois de um tempo, um aviso resume as ondas e o ouro ganhos nesse meio-tempo. Se o navegador tinha pausado a aba por completo, esse tempo não se perde mais: conta como tempo fora do jogo.",
      },
    ],
  },
  {
    id: "v72",
    dateIso: "2026-11-03",
    category: "INTERFACE",
    title: {
      en: "A New Logo: Horde Nova",
      ptBR: "Logo Novo: Horde Nova",
    },
    description: {
      en: "The game has its own logo. HORDE NOVA is written in gold, and the O of NOVA became the game's emblem: the violet rift the horde pours out of, inside a gold rune ring, with a nova bursting from it. It's on the Home page, the top menu and inside the game.",
      ptBR: "O jogo ganhou um logo próprio. HORDE NOVA aparece em dourado, e o O de NOVA virou o emblema do jogo: a fenda violeta de onde a horda sai, dentro de um anel dourado de runas, com uma nova explodindo dela. Ele aparece na página inicial, no menu de cima e dentro da partida.",
    },
    highlights: [
      {
        en: "The emblem is also the new site icon in the browser tab and when saving the game to a phone's home screen.",
        ptBR: "O emblema também é o novo ícone do site, na aba do navegador e ao salvar o jogo na tela inicial do celular.",
      },
    ],
  },
  {
    id: "v71",
    dateIso: "2026-11-02",
    category: "SYSTEMS",
    title: {
      en: "Daily Missions and the Season Pass",
      ptBR: "Missões do Dia e Passe da Season",
    },
    description: {
      en: "Every day brings three new missions, the same for every player, such as defeating 300 enemies or clearing 15 waves. Each one pays Gem Shards and Gold. Playing also fills the new Season Pass on the Season page: 30 levels with a reward on each, starting over every Season.",
      ptBR: "Todo dia chegam três missões novas, iguais para todos os jogadores, como derrotar 300 inimigos ou vencer 15 ondas. Cada uma paga fragmentos de gema e ouro. Jogar também enche o novo Passe da Season, na página Season: 30 níveis com uma recompensa em cada, recomeçando a cada Season.",
    },
    highlights: [
      {
        en: "Open the missions with the MISSIONS button during a run; a badge shows how many are ready to claim.",
        ptBR: "Abra as missões pelo botão MISSÕES durante a partida; um selo mostra quantas estão prontas para resgatar.",
      },
      {
        en: "Pass XP: 1 per wave cleared, 3 per mini-boss, 20 per boss and 10 per mission claimed.",
        ptBR: "XP do Passe: 1 por onda vencida, 3 por mini-chefe, 20 por chefe e 10 por missão resgatada.",
      },
      {
        en: "The free track mixes Gem Shards, Gold, equipment items (up to Epic at level 30) and Free Gems. The Premium track offers different rewards on every level, including two tower skins that change each Season, and the one-time Starter pack in the Store brings Gems, its own skin, a Rare item and inventory space. Both arrive with Pix and card payments.",
        ptBR: "A trilha Grátis mistura fragmentos, ouro, itens de equipamento (até Épico no nível 30) e Gemas Grátis. A trilha Premium tem recompensas diferentes em todo nível, incluindo duas skins de torre que mudam a cada Season, e o Pacote inicial da Loja, uma vez por conta, traz Gemas, uma skin própria, um item Raro e espaço no inventário. Os dois chegam junto com a compra por Pix e cartão.",
      },
      {
        en: "Items from the Pass and the Store stay on your account: they can be equipped and fused, but not sold on the Marketplace.",
        ptBR: "Os itens do Passe e da Loja ficam na sua conta: dá para equipar e fundir, mas não para vender no Mercado.",
      },
    ],
  },
  {
    id: "v70",
    dateIso: "2026-11-02",
    category: "BALANCE",
    title: {
      en: "The Same Waves for Everyone",
      ptBR: "As Mesmas Ondas para Todos",
    },
    description: {
      en: "Enemy life used to be nudged per player, from 18% lower to 22% higher depending on how strong your defense was. That's gone: at the same wave, every player now faces exactly the same enemies, so the ranking compares like with like.",
      ptBR: "A vida dos inimigos era ajustada por jogador, de 18% menor a 22% maior conforme a força da sua defesa. Isso acabou: na mesma onda, todo jogador agora enfrenta exatamente os mesmos inimigos, então o ranking compara todos nas mesmas condições.",
    },
    highlights: [
      {
        en: "Strong defenses no longer face tougher enemies, and new players no longer get easier ones.",
        ptBR: "Defesas fortes não enfrentam mais inimigos mais resistentes, e jogadores novos não recebem mais inimigos mais fracos.",
      },
    ],
  },
  {
    id: "v69",
    dateIso: "2026-11-02",
    category: "INTERFACE",
    title: {
      en: "Quicker Store Access, Clearer Portal",
      ptBR: "Loja Mais à Mão, Portal Mais Visível",
    },
    description: {
      en: "During a run, clicking your Gem balances at the top opens the Store. The New Enemy card moved to the bottom of the map, so it no longer hides the creatures coming out of the portal.",
      ptBR: "Durante a partida, clicar nos seus saldos de Gemas no topo abre a Loja. O aviso de Novo Inimigo foi para a parte de baixo do mapa, para não esconder mais as criaturas saindo do portal.",
    },
    highlights: [],
  },
  {
    id: "v68",
    dateIso: "2026-11-02",
    category: "SYSTEMS",
    title: {
      en: "The Store Opens",
      ptBR: "A Loja Abriu",
    },
    description: {
      en: "A new Store page, in the top menu, gathers every tower skin in one place: see each one with its real in-game effects, buy it with Free or Purchased Gems, and equip it right there. There's also a daily gift of Free Gems. Gem packs are already listed with their prices, and buying them with Pix and card is coming soon.",
      ptBR: "Uma nova página de Loja, no menu de cima, reúne todas as skins de torre num lugar só: veja cada uma com os efeitos reais em jogo, compre com Gemas Grátis ou Compradas e equipe ali mesmo. Também tem um presente diário de Gemas Grátis. Os pacotes de Gemas já aparecem com os preços, e a compra com Pix e cartão chega em breve.",
    },
    highlights: [
      {
        en: "Paid tower skins now also earn more: +5% Gold and Gem Shards for each tower type in play wearing one, up to +20%. Combat strength is unchanged, so the ranking stays fair.",
        ptBR: "As skins de torre pagas agora também rendem mais: +5% de ouro e de fragmentos de gema para cada tipo de torre em jogo usando uma, até +20%. A força em combate não muda, então o ranking continua justo.",
      },
      {
        en: "Daily gift: 1 Free Gem once a day, just for opening the Store.",
        ptBR: "Presente do dia: 1 Gema Grátis uma vez por dia, só por abrir a Loja.",
      },
      {
        en: "Skin descriptions no longer say \"purely cosmetic\" on skins that do change stats; the trade-off is always shown.",
        ptBR: "As descrições das skins não dizem mais \"puramente cosmético\" nas skins que mudam atributos; a troca de atributos sempre aparece.",
      },
      {
        en: "While playing, clicking the HORDENOVA logo at the top left takes you back to the Home page. Your towers and phase are kept; a wave in progress starts over when you return.",
        ptBR: "Durante a partida, clicar no logo HORDENOVA no canto de cima à esquerda volta para a página inicial. Suas torres e a fase ficam salvas; uma onda em andamento recomeça quando você voltar.",
      },
    ],
  },
  {
    id: "v67",
    dateIso: "2026-11-02",
    category: "FIXES",
    title: {
      en: "Enemies No Longer Get Stuck in the Portal",
      ptBR: "Inimigos Não Ficam Mais Presos no Portal",
    },
    description: {
      en: "Towers placed next to the portal could slow or freeze creatures while they were still climbing out of it, leaving them stuck half-way out for a few seconds. Now every creature leaves the portal at its normal pace, and the slow or freeze takes hold as soon as it's out.",
      ptBR: "Torres colocadas perto do portal conseguiam deixar lentas ou congelar as criaturas enquanto elas ainda estavam saindo dele, e elas ficavam presas no meio do caminho por alguns segundos. Agora toda criatura sai do portal no ritmo normal, e a lentidão ou o congelamento pega assim que ela sai.",
    },
    highlights: [
      {
        en: "Frostborn's slow and freeze aren't wasted: whatever time is left still applies once the creature is out.",
        ptBR: "A lentidão e o congelamento da Frostborn não se perdem: o tempo que sobrar continua valendo quando a criatura sai.",
      },
    ],
  },
  {
    id: "v66",
    dateIso: "2026-11-02",
    category: "FIXES",
    title: {
      en: "Upgrades During Boss Fights, and Sound That Turns Off",
      ptBR: "Melhorias Durante o Chefe, e Som que Desliga",
    },
    description: {
      en: "You can now upgrade your towers while a boss is on the map, just like during regular waves. The sound button also works right away now: muting stops what is already playing instead of only future sounds.",
      ptBR: "Agora dá para melhorar as torres enquanto o chefe está no mapa, igual nas ondas normais. O botão de som também passou a agir na hora: silenciar corta o que já está tocando, e não só os próximos sons.",
    },
    highlights: [
      {
        en: "Building, upgrading, mastery, specialization and moving towers all work during the boss announcement and the boss fight.",
        ptBR: "Construir, melhorar, maestria, especialização e mover torres funcionam no anúncio do chefe e durante a luta.",
      },
      {
        en: "When a boss slips past and comes back, its fanfare no longer replays on every lap.",
        ptBR: "Quando o chefe passa e volta para outra rodada, a fanfarra dele não toca de novo a cada volta.",
      },
      {
        en: "The sound volume button now also changes sounds that are already playing.",
        ptBR: "O botão de volume dos efeitos agora também ajusta os sons que já estão tocando.",
      },
      {
        en: "After choosing to upgrade towers on the defeat screen, a bar stays on the map with Try again and Show report, so you can always go back into the fight.",
        ptBR: "Depois de escolher melhorar as torres na tela de derrota, uma barra fica no mapa com Tentar novamente e Ver relatório, para você sempre conseguir voltar para a luta.",
      },
    ],
  },
  {
    id: "v65",
    dateIso: "2026-11-02",
    category: "BALANCE",
    title: {
      en: "Late Waves Keep Getting Bigger",
      ptBR: "Ondas Avançadas Continuam Crescendo",
    },
    description: {
      en: "The number of enemies used to stop growing at 26 per wave from wave 25 on. It now keeps rising slowly, one more enemy every 15 waves, up to 40, so long runs stay intense. This count follows the same curve for every player.",
      ptBR: "A quantidade de inimigos parava de crescer em 26 por onda a partir da onda 25. Agora ela continua subindo devagar, um inimigo a mais a cada 15 ondas, até 40, para as partidas longas continuarem intensas. Essa quantidade segue a mesma curva para todos os jogadores.",
    },
    highlights: [
      {
        en: "Swarm waves still bring their extra numbers on top, with a ceiling so phones keep running smoothly.",
        ptBR: "As ondas de enxame continuam trazendo inimigos a mais por cima, com um teto para o celular continuar rodando liso.",
      },
    ],
  },
  {
    id: "v64",
    dateIso: "2026-11-02",
    category: "SYSTEMS",
    title: {
      en: "Defeat Has Consequences, and Bosses Must Be Beaten",
      ptBR: "Derrota Tem Consequência, e Chefes Precisam Ser Vencidos",
    },
    description: {
      en: "When the castle runs out of life, the phase now starts over from Wave 1 instead of retrying only the wave you lost on. Main bosses can no longer be skipped: you have to defeat them to move on. Your towers, gold and record are always kept.",
      ptBR: "Quando a vida do castelo acaba, a fase agora recomeça da Onda 1, em vez de repetir só a onda em que você perdeu. Os chefes principais não podem mais ser pulados: é preciso derrotá-los para avançar. Suas torres, o ouro e o seu recorde continuam sempre.",
    },
    highlights: [
      {
        en: "A boss that gets past the castle comes back for another round; the castle keeps the damage it took.",
        ptBR: "Um chefe que passa pelo castelo volta para mais uma rodada; o castelo fica com o dano que levou.",
      },
      {
        en: "If the castle falls to a boss, you face the boss again right away. After 3 defeats in a row to the same boss, the phase starts over from Wave 1 so you can earn gold and come back stronger.",
        ptBR: "Se o castelo cair para um chefe, você enfrenta o chefe de novo na hora. Depois de 3 derrotas seguidas para o mesmo chefe, a fase recomeça da Onda 1 para você juntar ouro e voltar mais forte.",
      },
      {
        en: "Your best-wave record now counts cleared waves. Before, the wave the castle fell on was also counted, which could cost you its milestone reward when you finally beat it.",
        ptBR: "O seu recorde de onda agora conta as ondas vencidas. Antes, a onda em que o castelo caiu também contava, o que podia tirar a recompensa de marco dela quando você finalmente a vencia.",
      },
      {
        en: "The defeat screen shows which phase failed, where the castle fell and what happens next. Closing and reopening the game doesn't skip it.",
        ptBR: "A tela de derrota mostra qual fase falhou, onde o castelo caiu e o que acontece agora. Fechar e abrir o jogo não pula isso.",
      },
    ],
  },
  {
    id: "v63",
    dateIso: "2026-11-02",
    category: "FIXES",
    title: {
      en: "Language and Music Buttons Fixed",
      ptBR: "Botões de Idioma e Música Corrigidos",
    },
    description: {
      en: "The two controls at the top of the site work properly again.",
      ptBR: "Os dois controles no topo do site voltaram a funcionar direito.",
    },
    highlights: [
      {
        en: "The language menu was opening hidden behind the page, so the button seemed to do nothing. It now opens on top and switches between English and Portuguese.",
        ptBR: "O menu de idioma abria escondido atrás da página, então o botão parecia não fazer nada. Agora ele abre por cima e troca entre português e inglês.",
      },
      {
        en: "The music button is now a clear Pause / Play button. Pausing really stops the music and Play resumes it from the same point; your choice is remembered.",
        ptBR: "O botão de música agora é um botão claro de Pausar / Tocar. Pausar para a música de verdade e Tocar continua do mesmo ponto; sua escolha fica salva.",
      },
    ],
  },
  {
    id: "v62",
    dateIso: "2026-10-31",
    category: "INTERFACE",
    title: {
      en: "All-New Sound and Music",
      ptBR: "Som e Música Totalmente Novos",
    },
    description: {
      en: "Every sound in the game has been replaced, and the site has a new orchestral theme. Towers, enemies, bosses, waves and rewards now have fuller, clearer sounds, balanced so the constant combat sits in the background and the big moments stand out.",
      ptBR: "Todos os sons do jogo foram trocados, e o site ganhou um tema orquestral novo. Torres, inimigos, chefes, ondas e recompensas agora têm sons mais encorpados e claros, equilibrados para que o combate constante fique em segundo plano e os grandes momentos se destaquem.",
    },
    highlights: [
      {
        en: "A new two-minute orchestral theme for the site, with strings, horns, choir, harp and drums, that loops without a gap.",
        ptBR: "Um tema orquestral novo de dois minutos para o site, com cordas, trompas, coral, harpa e tambores, que se repete sem pausa.",
      },
      {
        en: "Each tower has its own shot and impact: Ironwood's bowstring, Inferno's breath of flame, Frostborn's ice cracking and shattering, and Stormcaller's lightning strike with its crackle and thunder. They are short and play less often, so a big fight never turns into noise.",
        ptBR: "Cada torre tem o seu próprio disparo e impacto: a corda da Ironwood, o sopro de fogo da Inferno, o gelo rachando e se estilhaçando da Frostborn e o estalo de raio da Stormcaller, com faíscas e trovão. São curtos e tocam com menos frequência, para que uma batalha grande nunca vire barulho.",
      },
      {
        en: "New sounds for boss arrival, boss rage and boss defeat, for the castle being hit, and a war horn when a wave begins.",
        ptBR: "Sons novos para a chegada, a fúria e a derrota dos chefes, para o castelo sendo atingido e uma trompa de guerra quando a onda começa.",
      },
      {
        en: "Victory, defeat and tower upgrades now have short orchestral fanfares in the same style as the theme.",
        ptBR: "Vitória, derrota e melhoria de torre agora têm fanfarras orquestrais curtas no mesmo estilo do tema.",
      },
      {
        en: "A boss hitting one of your towers now makes a sound; it used to be silent.",
        ptBR: "Um chefe atingindo uma das suas torres agora faz som; antes ficava em silêncio.",
      },
    ],
  },
  {
    id: "v61",
    dateIso: "2026-10-30",
    category: "SYSTEMS",
    title: {
      en: "You Place Every Tower on Each New Map",
      ptBR: "Você Posiciona Cada Torre em Cada Mapa Novo",
    },
    description: {
      en: "Towers are no longer arranged automatically when a new map begins. They wait off the map, and you choose the spot for each one. Each tower is placed only once per map, so choose carefully. After that, moving a tower works like it always has: one free move per day, then it costs Gems.",
      ptBR: "As torres não são mais organizadas automaticamente quando começa um mapa novo. Elas ficam esperando fora do mapa e você escolhe o lugar de cada uma. Cada torre é colocada uma única vez por mapa, então pense bem. Depois disso, mudar uma torre de lugar funciona como sempre: uma mudança grátis por dia, e as outras custam gemas.",
    },
    highlights: [
      {
        en: "The new-map panel lists the towers still waiting, strongest first. Pick one, then click a spot; hovering a spot shows that tower's range.",
        ptBR: "O painel do mapa novo mostra as torres que ainda faltam, a mais forte primeiro. Escolha uma e clique num lugar; passar o mouse sobre um lugar mostra o alcance daquela torre.",
      },
      {
        en: "To keep the competition fair, the game no longer shows how much of the road each spot covers, and the tutorial no longer suggests a spot. Choosing where to build is up to you.",
        ptBR: "Para manter a disputa justa, o jogo não mostra mais quanto da estrada cada lugar cobre, e o tutorial não sugere mais um lugar. Escolher onde construir é com você.",
      },
      {
        en: "The phase starts once every tower is on the map.",
        ptBR: "A fase começa depois que todas as torres estão no mapa.",
      },
      {
        en: "Closing the game halfway through keeps the towers you already placed and the ones still waiting.",
        ptBR: "Se você fechar o jogo no meio, as torres já colocadas e as que faltam continuam como estavam.",
      },
    ],
  },
  {
    id: "v60",
    dateIso: "2026-10-30",
    category: "INTERFACE",
    title: {
      en: "A Tutorial for New Players",
      ptBR: "Tutorial para Quem Está Começando",
    },
    description: {
      en: "Your first game now teaches you as you play. Short tips point at exactly what to do: where enemies come from, which tower to build, where to put it, how to upgrade it and how to speed the game up. It only appears on a brand-new game and can be skipped at any time.",
      ptBR: "A primeira partida agora ensina enquanto você joga. Dicas curtas apontam exatamente o que fazer: de onde vêm os inimigos, qual torre construir, onde colocar, como melhorar e como acelerar a partida. Só aparece num jogo novo e pode ser pulado a qualquer momento.",
    },
    highlights: [
      {
        en: "The first wave waits until you have placed your first tower, so you never lose castle life while learning.",
        ptBR: "A primeira onda espera você colocar a sua primeira torre, então ninguém perde vida do castelo enquanto aprende.",
      },
      {
        en: "Each tip highlights the button or the spot on the map it talks about, on computers and phones.",
        ptBR: "Cada dica destaca o botão ou o lugar do mapa de que está falando, no computador e no celular.",
      },
      {
        en: "A short extra tip appears at your first boss.",
        ptBR: "Uma dica extra aparece no seu primeiro chefe.",
      },
      {
        en: "Players who have already played don't see it.",
        ptBR: "Quem já jogava não vê o tutorial.",
      },
    ],
  },
  {
    id: "v59",
    dateIso: "2026-10-29",
    category: "CONTENT",
    title: {
      en: "Every Phase Has Its Own Map",
      ptBR: "Cada Fase Tem o Seu Próprio Mapa",
    },
    description: {
      en: "The sixteen phases no longer share one road. Each has its own battlefield: a caldera you circle into, frozen switchbacks, dune waves, a spiral into the void, mine galleries, a temple that spirals out from its altar and more, each with its own 14 build spots. Up to 12 towers fit on a map, so where you build is a real choice. When a new phase begins the run pauses so you can arrange your towers on the new map for free; they keep their level, Mastery, specialization, skin and items.",
      ptBR: "As dezesseis fases não dividem mais a mesma estrada. Cada uma tem o seu campo de batalha: uma caldeira que você contorna até o centro, curvas fechadas no gelo, ondas de dunas, uma espiral até o vazio, galerias de mina, um templo que se abre em espiral a partir do altar e muito mais, cada um com 14 lugares para construir. Cabem até 12 torres por mapa, então escolher onde construir faz diferença. Quando uma fase nova começa, a partida pausa para você organizar as torres no mapa novo de graça; elas mantêm nível, Maestria, especialização, skin e itens.",
    },
    highlights: [
      {
        en: "Special spots: high ground gives +15% range and rune altars give +10% damage to the tower standing on them. Both are marked on the map while you place towers.",
        ptBR: "Lugares especiais: o terreno alto dá +15% de alcance e o altar rúnico dá +10% de dano à torre que estiver em cima. Os dois aparecem marcados no mapa enquanto você posiciona as torres.",
      },
      {
        en: "Hover a spot while placing or moving a tower to see its range, the stretch of road it would cover and how much of the road that is.",
        ptBR: "Passe o mouse sobre um lugar enquanto coloca ou move uma torre para ver o alcance dela, o trecho da estrada que ela cobriria e quanto da estrada isso representa.",
      },
      {
        en: "Balanced: enemies take the same time to cross every map, and every map gives the same amount of road to defend as the original one.",
        ptBR: "Equilibrado: os inimigos levam o mesmo tempo para atravessar qualquer mapa, e todo mapa oferece a mesma quantidade de estrada para defender que o original.",
      },
      {
        en: "Ancient Forest keeps its familiar road and spots, plus two new ones.",
        ptBR: "A Floresta Antiga mantém a estrada e os lugares de sempre, com dois lugares novos.",
      },
      {
        en: "The rift the enemies come out of now blends into the ground on every map, without the square outline that showed around it.",
        ptBR: "A fenda de onde saem os inimigos agora se mistura ao chão em todos os mapas, sem o contorno quadrado que aparecia em volta dela.",
      },
    ],
  },
  {
    id: "v58",
    dateIso: "2026-10-29",
    category: "INTERFACE",
    title: {
      en: "New Season, Ranking and News Pages",
      ptBR: "Novas Páginas de Season, Ranking e Novidades",
    },
    description: {
      en: "The Season, Ranking and News pages have been redesigned in the same style as the new Home screen and Wiki, with clearer layouts and more useful information on each one.",
      ptBR: "As páginas de Season, Ranking e Novidades foram redesenhadas no mesmo estilo da nova tela inicial e da Wiki, com uma organização mais clara e mais informação útil em cada uma.",
    },
    highlights: [
      {
        en: "Season: the theme with art from its world, which day of the season it is, your season score, records and Prestige bonus, plus the full list of rewards the top five will earn this season.",
        ptBR: "Season: o tema com a arte do seu mundo, em que dia da season você está, a sua pontuação, os recordes e o bônus de Prestígio, além da lista completa de recompensas que os cinco melhores vão ganhar nesta season.",
      },
      {
        en: "The Season's Play button now says whether it starts a new run or continues the current one, and at which wave.",
        ptBR: "O botão de jogar da Season agora diz se começa uma partida nova ou continua a atual, e em qual onda.",
      },
      {
        en: "Ranking: a clean leaderboard table with each player's Prestige and best wave this season, and what each of the top five places earns.",
        ptBR: "Ranking: uma tabela limpa com o Prestígio e a melhor onda de cada jogador nesta season, e o que cada uma das cinco primeiras posições ganha.",
      },
      {
        en: "News: updates grouped by date, with a filter by category.",
        ptBR: "Novidades: atualizações agrupadas por data, com filtro por categoria.",
      },
    ],
  },
  {
    id: "v57",
    dateIso: "2026-10-29",
    category: "INTERFACE",
    title: {
      en: "A Rebuilt Wiki",
      ptBR: "Uma Wiki Reconstruída",
    },
    description: {
      en: "The Wiki has been rebuilt to match the new Home screen, and now shows the game's own art next to its numbers: towers drawn exactly as they look in battle, every creature from its real model, the castle at each stage of damage and the items' artwork. A search box finds any tower, specialization, skin, creature, boss, item or phase and jumps straight to it.",
      ptBR: "A Wiki foi reconstruída no mesmo estilo da nova tela inicial e agora mostra a arte do próprio jogo ao lado dos números: torres desenhadas exatamente como ficam na batalha, cada criatura com o seu modelo real, o castelo em cada estágio de dano e a arte dos itens. Uma busca encontra qualquer torre, especialização, skin, criatura, chefe, item ou fase e leva direto até ela.",
    },
    highlights: [
      {
        en: "Towers: drag the level slider from 1 to 60 to see the tower's look change and its damage, attack speed, range and special stats at that level, plus its milestones, specializations and every skin with its price.",
        ptBR: "Torres: arraste o nível de 1 a 60 para ver o visual da torre mudar e o dano, a velocidade de ataque, o alcance e os atributos especiais naquele nível, além dos marcos, das especializações e de todas as skins com o preço.",
      },
      {
        en: "Bestiary: creatures grouped by phase with a phase filter, each one walking when you hover it; the eight original creatures show their version in each of the first six phases.",
        ptBR: "Bestiário: criaturas agrupadas por fase, com filtro de fase, e cada uma anda quando você passa o mouse; as oito criaturas originais mostram a versão de cada uma das seis primeiras fases.",
      },
      {
        en: "Bosses and mini-bosses now say which phase they belong to, explain their ability in plain words and show their item drops with chances.",
        ptBR: "Chefes e mini-chefes agora dizem a que fase pertencem, explicam a habilidade em palavras simples e mostram os itens que derrubam, com as chances.",
      },
      {
        en: "Items list which bosses drop them; Mastery shows the Gold cost of every tower side by side.",
        ptBR: "Os itens mostram quais chefes os derrubam; a Maestria mostra o custo em Ouro de todas as torres lado a lado.",
      },
      {
        en: "Fixed the Tower Mastery entry under Economy, which was showing a placeholder instead of its name and description.",
        ptBR: "Corrigida a entrada de Maestria da Torre em Economia, que mostrava um texto provisório no lugar do nome e da descrição.",
      },
    ],
  },
  {
    id: "v56",
    dateIso: "2026-10-29",
    category: "INTERFACE",
    title: {
      en: "A New Home Screen",
      ptBR: "Uma Nova Tela Inicial",
    },
    description: {
      en: "The Home screen has been redesigned from top to bottom. Behind the title there is now a live battle on the real battlefield: high-level towers wearing different skins hold off each biome's own creatures, and the scene moves through eight of the phases on its own. Below it you'll find the four towers, all sixteen phases, the latest news and quick ways into the Season, the Ranking and the Wiki.",
      ptBR: "A tela inicial foi redesenhada de cima a baixo. Atrás do título agora roda uma batalha ao vivo no campo de batalha de verdade: torres de nível alto com skins diferentes seguram as criaturas de cada bioma, e a cena passa sozinha por oito das fases. Mais abaixo estão as quatro torres, as dezesseis fases, as últimas novidades e atalhos para a Season, o Ranking e a Wiki.",
    },
    highlights: [
      {
        en: "Pick a phase yourself with the bars in the bottom-right corner of the opening scene.",
        ptBR: "Escolha a fase você mesmo pelas barrinhas no canto inferior direito da cena de abertura.",
      },
      {
        en: "Hover over a tower to watch it climb through its look from level 1 to 60.",
        ptBR: "Passe o mouse sobre uma torre para ver o visual dela evoluir do nível 1 ao 60.",
      },
      {
        en: "Your best wave, season best, Prestige and skin collection are shown right under the Play button.",
        ptBR: "Sua melhor onda, a melhor da season, o Prestígio e a coleção de skins aparecem logo abaixo do botão de jogar.",
      },
      {
        en: "Clicking Play now pushes the camera into the castle gate before the game opens.",
        ptBR: "Ao clicar em jogar, a câmera agora avança até o portão do castelo antes do jogo abrir.",
      },
      {
        en: "On phones, the top menu scrolls sideways so no link is cut off.",
        ptBR: "No celular, o menu do topo rola para o lado e nenhum link fica cortado.",
      },
    ],
  },
  {
    id: "v55",
    dateIso: "2026-10-29",
    category: "SYSTEMS",
    title: {
      en: "Player Profiles in the Ranking",
      ptBR: "Perfis de Jogador no Ranking",
    },
    description: {
      en: "The Ranking now has a Season leaderboard, and every player in it has a profile you can open: their records and each of their four towers with a live preview, level, mastery, specialization, equipped items and the skins they own. For now only your own profile is listed — once HORDENOVA goes online, every player in the ranking will appear and you'll be able to open any of them.",
      ptBR: "O Ranking agora tem uma lista da Season, e cada jogador nela tem um perfil que você pode abrir: os recordes dele e cada uma das quatro torres com prévia animada, nível, maestria, especialização, itens equipados e as skins que ele tem. Por enquanto só o seu perfil aparece — quando o HORDENOVA estiver online, todos os jogadores do ranking vão aparecer e você vai poder abrir o perfil de qualquer um.",
    },
    highlights: [
      {
        en: "Each tower is shown exactly as it looks in battle, with its level's visual stage and the equipped skin.",
        ptBR: "Cada torre aparece exatamente como fica na batalha, com o estágio visual do nível e a skin equipada.",
      },
      {
        en: "Choose the name other players will see in the ranking with \"Edit name\" on your own profile.",
        ptBR: "Escolha o nome que os outros jogadores vão ver no ranking em \"Editar nome\", no seu próprio perfil.",
      },
    ],
  },
  {
    id: "v54",
    dateIso: "2026-10-29",
    category: "CONTENT",
    title: {
      en: "The 10 Expansion Biomes Get the Full Visual Overhaul",
      ptBR: "Os 10 Biomas da Expansão Ganham a Reforma Visual Completa",
    },
    description: {
      en: "Waves 131 to 330 now look as good as the first six biomes: realistic lit ground and roads, real tower platforms, the ground rift enemies climb out of, living weather — and every enemy in these biomes is now a fully animated creature instead of a flat drawing. Enemy stats and abilities are unchanged.",
      ptBR: "As ondas 131 a 330 agora têm o mesmo visual dos seis primeiros biomas: chão e estradas realistas com luz e sombra, bases de torre de verdade, a fenda no chão de onde os inimigos saem, clima vivo — e todos os inimigos desses biomas agora são criaturas com animação de verdade, no lugar dos desenhos chapados. Os atributos e habilidades dos inimigos não mudaram.",
    },
    highlights: [
      {
        en: "Each biome has its own ground and road: dwarven forge streets, a bone-strewn graveyard, grassy sky islands with ponds, a golden temple of paving slabs, crystal shores with glowing veins, a cold fortress, ash plains with smouldering cracks, moonlit gardens with glowing flowers, a cathedral's old cobblestones and a rocky sea coast.",
        ptBR: "Cada bioma tem seu chão e sua estrada: ruas de forja anã, um cemitério cheio de ossos, ilhas no céu com grama e lagos, um templo dourado de lajes, praias de cristal com veios brilhando, uma fortaleza fria, planícies de cinza com rachaduras em brasa, jardins ao luar com flores brilhantes, os paralelepípedos velhos de uma catedral e uma costa rochosa.",
      },
      {
        en: "Living weather per biome: rising forge steam and embers, settling bone dust, wind streaks and pollen high in the sky, temple dust, crystal glints, a heavy fortress mist, falling ash, drifting luminous spores, incense smoke and sea spray.",
        ptBR: "Clima vivo em cada bioma: vapor e brasas das forjas, poeira de ossos assentando, rajadas de vento e pólen lá no alto, poeira do templo, reflexos de cristal, uma névoa pesada na fortaleza, cinzas caindo, esporos luminosos flutuando, fumaça de incenso e respingos do mar.",
      },
      {
        en: "All 30 creatures of these biomes walk or fly with real full-body animation, coloured to match their home.",
        ptBR: "As 30 criaturas desses biomas andam ou voam com animação de verdade do corpo inteiro, com as cores do lugar de onde vêm.",
      },
    ],
  },
  {
    id: "v53",
    dateIso: "2026-10-28",
    category: "TOWERS",
    title: {
      en: "Ironwood's Ballista Now Tracks Its Target",
      ptBR: "A Balista da Ironwood Agora Acompanha o Alvo",
    },
    description: {
      en: "The Ironwood archer tower's ballista and its hooded operator now swivel on top of the trunk to follow the enemy the tower is actually shooting at, kick back with every shot, and slowly scan the road when nothing is in range. Works with every Ironwood skin. Targeting and damage are unchanged.",
      ptBR: "A balista da torre arqueira Ironwood e o operador encapuzado agora giram em cima do tronco para acompanhar o inimigo em que a torre está atirando de verdade, recuam a cada disparo e ficam vigiando a estrada devagar quando não há nada no alcance. Funciona com todas as skins da Ironwood. A mira e o dano não mudaram.",
    },
    highlights: [
      {
        en: "Smooth turning in every direction, with the bowstring and the loaded bolt following the ballista as it rotates.",
        ptBR: "Giro suave em todas as direções, com a corda e a flecha carregada acompanhando a balista enquanto ela gira.",
      },
    ],
  },
  {
    id: "v52",
    dateIso: "2026-10-28",
    category: "INTERFACE",
    title: {
      en: "Clearer Battlefield: Effects No Longer Hide Enemies",
      ptBR: "Campo de Batalha Mais Limpo: Efeitos Não Escondem Mais os Inimigos",
    },
    description: {
      en: "Combat feedback used to pile up on top of the creatures — big damage numbers, pale dust discs under every step and a health bar over every enemy. It's all been toned down so you can always see what's coming down the road. No gameplay changes.",
      ptBR: "Os efeitos de combate se empilhavam em cima dos bichos — números de dano grandes, discos claros de poeira a cada passo e uma barra de vida em cima de todo inimigo. Tudo foi suavizado para você sempre enxergar o que está vindo pela estrada. Nada mudou na jogabilidade.",
    },
    highlights: [
      {
        en: "Damage numbers are smaller, appear above the creature's head instead of on its body, fade faster, and fewer are shown at once (crits still stand out).",
        ptBR: "Os números de dano estão menores, aparecem acima da cabeça do bicho em vez de em cima do corpo, somem mais rápido e aparecem menos ao mesmo tempo (os críticos continuam se destacando).",
      },
      {
        en: "Health bars only appear once an enemy has taken damage; elites and bosses keep theirs. Footstep dust is now a small soft puff, and only for heavy creatures.",
        ptBR: "A barra de vida só aparece depois que o inimigo leva dano; elites e chefes continuam com a deles. A poeira dos passos agora é um sopro pequeno e suave, e só nos bichos pesados.",
      },
      {
        en: "Hit flashes are smaller, and the rings drawn around slowed or burning enemies are replaced by frost at their feet and small flames licking up from the ground.",
        ptBR: "Os clarões de impacto estão menores, e os anéis em volta de inimigos lentos ou pegando fogo viraram gelo nos pés e pequenas chamas subindo do chão.",
      },
    ],
  },
  {
    id: "v51",
    dateIso: "2026-10-28",
    category: "TOWERS",
    title: {
      en: "Every Tower Skin Rebuilt — Now Truly Unique",
      ptBR: "Todas as Skins de Torre Refeitas — Agora Únicas de Verdade",
    },
    description: {
      en: "All 24 tower skins have been rebuilt in 3D from the ground up. Each one is now its own structure with its own materials, signature pieces and glowing effects in its colour — not a recoloured tower — and each still evolves through the six visual stages as the tower levels up. Prices, gameplay effects and ownership are unchanged: if you already own a skin, it's yours in its new form.",
      ptBR: "As 24 skins de torre foram refeitas em 3D do zero. Cada uma agora é uma estrutura própria, com materiais próprios, peças exclusivas e efeitos brilhando na sua cor — não é mais uma torre só recolorida — e cada uma continua evoluindo pelos seis estágios visuais conforme a torre sobe de nível. Preços, efeitos de jogo e posse não mudaram: se você já tem uma skin, ela é sua na forma nova.",
    },
    highlights: [
      {
        en: "Ironwood: Warden of the Abyss coils void tendrils around a petrified trunk with a burning violet eye; Celestial Warden has feathered golden wings and a halo; Arcane Engine runs on gears, pistons and cyan conduits; Ancient Hunter mounts an antlered beast skull with trophies; Ironclad Juggernaut is armour-plated with a spiked ram.",
        ptBR: "Ironwood: Guardião do Abismo enrola tentáculos do vazio num tronco petrificado com um olho violeta ardendo; Guardião Celestial tem asas douradas de penas e auréola; Motor Arcano funciona com engrenagens, pistões e condutos ciano; Caçador Ancestral leva um crânio de fera com chifres e troféus; Colosso Blindado é coberto de placas com um aríete de espinhos.",
      },
      {
        en: "Inferno: a horned demon furnace with a fanged maw, a smouldering volcanic colossus, a steam forge with gauges and valves, a golden sun furnace ringed with corona rays, and a corroded plague furnace with bubbling toxic vats — each burning with its own colour of fire.",
        ptBR: "Inferno: uma fornalha demoníaca com chifres e boca cheia de presas, um colosso vulcânico fumegante, uma forja a vapor com manômetros e válvulas, uma fornalha solar dourada cercada de raios e uma fornalha da peste corroída com tonéis tóxicos borbulhando — cada uma queimando com fogo da sua cor.",
      },
      {
        en: "Frostborn: a moss-grown ancient guardian ringed by standing stones, black void-frost with hanging icicles, a floating arcane crystal array, celestial white marble under a waving aurora, and a glacial warlord in ice armour with a crest of blades. Stormcaller: void shards, thunder insulators, celestial halos and wings, hovering rune rods and spiralling wind blades.",
        ptBR: "Frostborn: um guardião ancestral coberto de musgo e cercado de pedras em pé, gelo do vazio negro com pingentes pendurados, um conjunto de cristais arcanos flutuando, mármore branco celestial sob uma aurora ondulando e um senhor da guerra glacial com armadura de gelo e crista de lâminas. Stormcaller: estilhaços do vazio, isoladores de trovão, auréolas e asas celestiais, hastes de runa flutuando e lâminas de vento em espiral.",
      },
      {
        en: "The four Prestige Ascendant skins are now black and gold royalty with gilded crowns. The skin preview in the tower panel is also bigger, so you can see every detail before buying.",
        ptBR: "As quatro skins Prestígio Ascendente agora são realeza em preto e dourado, com coroas douradas. A prévia de skin no painel da torre também ficou maior, para você ver cada detalhe antes de comprar.",
      },
    ],
  },
  {
    id: "v50",
    dateIso: "2026-10-28",
    category: "TOWERS",
    title: {
      en: "All Four Towers Rebuilt in 3D",
      ptBR: "As Quatro Torres Refeitas em 3D",
    },
    description: {
      en: "Ironwood, Inferno, Frostborn and Stormcaller have been rebuilt as detailed 3D structures with real light, shadow and materials, keeping their familiar shapes. Each tower now has six visual stages (one every 10 levels) that get visibly grander as it levels up — the tower never gets bigger on screen, it gets richer. Stats are unchanged; skinned towers keep their current look for now.",
      ptBR: "Ironwood, Inferno, Frostborn e Stormcaller foram refeitas como estruturas 3D detalhadas, com luz, sombra e materiais de verdade, mantendo os formatos que você já conhece. Cada torre agora tem seis estágios visuais (um a cada 10 níveis) que ficam visivelmente mais imponentes conforme ela sobe de nível — a torre nunca fica maior na tela, ela fica mais rica. Os atributos não mudaram; torres com skin continuam com o visual atual por enquanto.",
    },
    highlights: [
      {
        en: "Ironwood: a gnarled, iron-banded trunk with glowing sap veins and a ballista whose string visibly draws back before each shot; later stages add spikes, chains, bronze fittings, a war banner and an ancient crown of leaves.",
        ptBR: "Ironwood: tronco retorcido com cintas de ferro, veios de seiva brilhando e uma balista cuja corda puxa para trás antes de cada tiro; os estágios seguintes trazem espinhos, correntes, peças de bronze, estandarte de guerra e uma coroa antiga de folhas.",
      },
      {
        en: "Inferno: a riveted furnace with real fire roaring in its mouth, smoke and embers from the chimney, growing into a twin-chimney gilded furnace. Stormcaller: a banded stone pillar with copper lightning rods crackling to its storm orb, a satellite orb and tesla spikes at higher stages.",
        ptBR: "Inferno: uma fornalha rebitada com fogo de verdade rugindo na boca, fumaça e brasas saindo da chaminé, até virar uma fornalha dourada de chaminé dupla. Stormcaller: pilar de pedra com para-raios de cobre estalando até o orbe de tempestade, com orbe satélite e espinhos de tesla nos estágios altos.",
      },
      {
        en: "Frostborn: a slate obelisk holding an ice orb in iron claws, gaining ice crystals, glowing runes, orbiting runestones and finally a crown of ice.",
        ptBR: "Frostborn: um obelisco de pedra segurando um orbe de gelo em garras de ferro, ganhando cristais de gelo, runas brilhando, pedras de runa girando em volta e, por fim, uma coroa de gelo.",
      },
    ],
  },
  {
    id: "v49",
    dateIso: "2026-10-28",
    category: "CONTENT",
    title: {
      en: "Enemies Now Climb Out of a Rift",
      ptBR: "Os Inimigos Agora Saem de uma Fenda",
    },
    description: {
      en: "The floating portal has been replaced by a rift torn open in the ground right where the road begins. Enemies no longer walk in from off-screen past the portal: each one climbs out of the rift, growing to full size as it pulls itself out, with a burst of sparks and dust. Enemy timing, paths and stats are unchanged.",
      ptBR: "O portal flutuante foi trocado por uma fenda aberta no chão, bem onde a estrada começa. Os inimigos não entram mais pela borda da tela passando pelo portal: cada um sai de dentro da fenda, crescendo até o tamanho normal enquanto se arrasta para fora, com uma explosão de faíscas e poeira. O ritmo, o caminho e os atributos dos inimigos não mudaram.",
    },
    highlights: [
      {
        en: "A swirling void with light rising out of it, chunks of rock orbiting above and arcs of energy crackling to its rim — it flares up every time something comes through.",
        ptBR: "Um vórtice girando com luz subindo de dentro, pedaços de rocha flutuando em volta e raios de energia estalando até a borda — ele se acende toda vez que algo atravessa.",
      },
      {
        en: "In the six original biomes the rift sits in a scorched crater ringed by standing stones with glowing violet runes, and the road now starts at the rift.",
        ptBR: "Nos seis biomas originais a fenda fica numa cratera queimada cercada por pedras em pé com runas violeta brilhando, e a estrada agora começa na fenda.",
      },
    ],
  },
  {
    id: "v48",
    dateIso: "2026-10-28",
    category: "CONTENT",
    title: {
      en: "Living Weather in the Original Biomes",
      ptBR: "Clima Vivo nos Biomas Originais",
    },
    description: {
      en: "The six original biomes now have a light, living atmosphere: soft cloud shadows drift slowly across the battlefield, a thin mist hangs at the edges of the map, and each biome has its own weather. It's kept sparse so it never gets in the way of the fight.",
      ptBR: "Os seis biomas originais agora têm uma atmosfera leve e viva: sombras de nuvem passam devagar pelo campo de batalha, uma névoa fina fica nas bordas do mapa e cada bioma tem o seu próprio clima. Tudo é discreto, para nunca atrapalhar a luta.",
    },
    highlights: [
      {
        en: "Ancient Forest: leaves tumbling down on the breeze and floating pollen. Volcanic Wastes: falling ash and embers rising on the heat.",
        ptBR: "Floresta Antiga: folhas caindo e girando com a brisa e pólen flutuando. Terras Vulcânicas: cinzas caindo e brasas subindo com o calor.",
      },
      {
        en: "Frozen Tundra: snow falling at different depths. Cursed Desert: fine sand blown low across the ground in gusts.",
        ptBR: "Tundra Congelada: neve caindo em várias profundidades. Deserto Amaldiçoado: areia fina soprada rente ao chão em rajadas.",
      },
      {
        en: "Dark Ruins: dust motes catching the light. Abyss: glowing violet motes slowly rising, with a darker mist at the edges.",
        ptBR: "Ruínas Sombrias: partículas de poeira brilhando na luz. Abismo: pontos violeta brilhantes subindo devagar, com uma névoa mais escura nas bordas.",
      },
    ],
  },
  {
    id: "v47",
    dateIso: "2026-10-28",
    category: "FIXES",
    title: {
      en: "Towers Now Stand Right on Their Platforms",
      ptBR: "Torres Agora Ficam Certinhas em Cima das Bases",
    },
    description: {
      en: "Towers used to sit slightly off their build platforms, with the base of the tower and the platform not lining up. The platforms have been reshaped and moved to sit exactly under each tower's base, so every tower visibly stands on its platform. Where you can build is unchanged.",
      ptBR: "As torres ficavam um pouco deslocadas das bases, com o pé da torre e a base desalinhados. As bases foram redesenhadas e reposicionadas para ficar exatamente embaixo do pé de cada torre, então toda torre aparece em pé em cima da sua base. Os lugares onde dá para construir não mudaram.",
    },
    highlights: [
      {
        en: "Platforms are now slightly wider ovals that match the tower's base, leaving a visible rim of stone, wood or earth around it.",
        ptBR: "As bases agora são ovais um pouco mais largas, no formato do pé da torre, deixando aparecer uma borda de pedra, madeira ou terra em volta.",
      },
      {
        en: "The dashed highlight shown when choosing where to build follows the same new shape.",
        ptBR: "O contorno tracejado que aparece na hora de escolher onde construir segue o mesmo formato novo.",
      },
    ],
  },
  {
    id: "v46",
    dateIso: "2026-10-28",
    category: "CONTENT",
    title: {
      en: "Real Tower Platforms, Torches and Crystals",
      ptBR: "Bases de Torre, Tochas e Cristais de Verdade",
    },
    description: {
      en: "In the six original biomes, the spots where you build towers are now real platforms set into the ground instead of flat circles. Torches and crystals across every map have been redrawn too. Where you can build hasn't changed.",
      ptBR: "Nos seis biomas originais, os lugares onde você constrói torres agora são bases de verdade encaixadas no terreno, no lugar dos círculos chapados. As tochas e os cristais de todos os mapas também foram redesenhados. Os lugares onde dá para construir continuam os mesmos.",
    },
    highlights: [
      {
        en: "Six kinds of platform: cut stone with a carved rune ring, a broken old ruin, a timber deck with iron bands, a rune altar that glows in the biome's colour, a clearing ringed with stones, and a raised mound.",
        ptBR: "Seis tipos de base: pedra lavrada com um anel de runas entalhado, uma ruína antiga quebrada, um deck de madeira com cintas de ferro, um altar de runas que brilha na cor do bioma, uma clareira cercada de pedras e um monte elevado.",
      },
      {
        en: "Torches are now timber posts with iron braziers, burning with real flames, embers and a thin trail of smoke, and lighting the ground around them.",
        ptBR: "As tochas agora são postes de madeira com braseiros de ferro, com chamas de verdade, brasas e um fio de fumaça, iluminando o chão em volta.",
      },
      {
        en: "Crystals are now clusters of faceted prisms breaking out of the rock, glowing softly from inside with an occasional glint.",
        ptBR: "Os cristais agora são aglomerados de prismas facetados saindo da rocha, com um brilho suave por dentro e um reflexo de vez em quando.",
      },
    ],
  },
  {
    id: "v45",
    dateIso: "2026-10-28",
    category: "CONTENT",
    title: {
      en: "Realistic Ground in Every Original Biome",
      ptBR: "Chão Realista em Todos os Biomas Originais",
    },
    description: {
      en: "After the Volcanic Wastes, the other five original biomes have been repainted with realistic terrain, each with its own road and scenery and lit from the same side as the castle. The road layout and how enemies walk are unchanged.",
      ptBR: "Depois das Terras Vulcânicas, os outros cinco biomas originais também foram repintados com terreno realista, cada um com sua estrada e seu cenário, e com a luz vindo do mesmo lado do castelo. O traçado da estrada e o caminho dos inimigos não mudaram.",
    },
    highlights: [
      {
        en: "Ancient Forest: grass, moss and fallen leaves, a dirt trail, ponds, and a real wood of trees around the battlefield that casts shadows across the ground.",
        ptBR: "Floresta Antiga: grama, musgo e folhas caídas, trilha de terra, lagos e uma mata de verdade em volta do campo de batalha, com as árvores fazendo sombra no chão.",
      },
      {
        en: "Frozen Tundra: wind-carved snow, ice patches, a trampled, footprinted track and frost fractures glowing icy blue. Cursed Desert: dunes with ripple marks, dry scrub and an old road of half-buried paving slabs.",
        ptBR: "Tundra Congelada: neve moldada pelo vento, placas de gelo, uma trilha pisoteada cheia de pegadas e fendas de gelo com brilho azul. Deserto Amaldiçoado: dunas com marcas do vento, arbustos secos e uma estrada antiga de lajes meio enterradas.",
      },
      {
        en: "Dark Ruins: dark earth and dead grass with an old, broken cobblestone road. Abyss: dark stone split by violet veins that slowly pulse.",
        ptBR: "Ruínas Sombrias: terra escura e grama morta, com uma estrada antiga de paralelepípedos quebrados. Abismo: pedra escura rachada por veios violeta que pulsam devagar.",
      },
    ],
  },
  {
    id: "v44",
    dateIso: "2026-10-28",
    category: "CONTENT",
    title: {
      en: "Volcanic Wastes Gets Real Ground",
      ptBR: "Terras Vulcânicas Ganham Chão de Verdade",
    },
    description: {
      en: "The Volcanic Wastes map has been repainted with realistic terrain: dark volcanic rock, gravel and ash, with light and shadow coming from the same side as the castle. The enemy road is now a worn dirt trail sunk into the ground instead of a flat painted strip. The road itself and how enemies walk are unchanged.",
      ptBR: "O mapa das Terras Vulcânicas foi repintado com terreno realista: rocha vulcânica escura, cascalho e cinzas, com luz e sombra vindo do mesmo lado do castelo. A estrada dos inimigos agora é uma trilha de terra batida afundada no terreno, em vez de uma faixa chapada. O traçado da estrada e o caminho dos inimigos não mudaram.",
    },
    highlights: [
      {
        en: "Rocks and ruins are now real faceted stones and cut blocks that cast shadows on the ground.",
        ptBR: "Rochas e ruínas agora são pedras com faces e blocos de verdade, que fazem sombra no chão.",
      },
      {
        en: "Lava cracks glow from deep inside dark fissures, and lava pools have a dark cooling crust with glowing seams that slowly breathe, each at its own pace.",
        ptBR: "As fendas de lava brilham lá do fundo de rachaduras escuras, e as poças de lava têm uma crosta escura com rachaduras incandescentes que pulsam devagar, cada uma no seu ritmo.",
      },
      {
        en: "No extra loading weight: the new ground is a single image downloaded only when you reach this biome.",
        ptBR: "Sem peso extra no carregamento: o chão novo é uma única imagem, baixada só quando você chega neste bioma.",
      },
    ],
  },
  {
    id: "v43",
    dateIso: "2026-10-28",
    category: "CONTENT",
    title: {
      en: "A Real Castle That Crumbles As You Lose",
      ptBR: "Um Castelo de Verdade Que Desmorona Conforme Você Perde",
    },
    description: {
      en: "The castle you defend has been rebuilt as a detailed stone fortress — a keep, two round towers, a gatehouse with an iron portcullis and its magic crystal — dressed to match each biome. As it takes damage it visibly falls apart, with real fire, smoke and falling stone instead of a red flashing glow.",
      ptBR: "O castelo que você defende foi refeito como uma fortaleza de pedra detalhada — torre principal, duas torres redondas, portaria com grade de ferro e o seu cristal mágico — com o visual de cada bioma. Conforme leva dano ele vai se desfazendo à vista, com fogo de verdade, fumaça e pedras caindo no lugar do brilho vermelho piscando.",
    },
    highlights: [
      {
        en: "Each biome dresses the castle its own way: moss in the forest, snow in the tundra, sand dunes in the desert, glowing lava cracks in the volcano, ruin and void in the darker lands.",
        ptBR: "Cada bioma veste o castelo do seu jeito: musgo na floresta, neve na tundra, dunas no deserto, rachaduras de lava no vulcão, ruína e vazio nas terras mais sombrias.",
      },
      {
        en: "Four damage stages: cracks first, then the left tower breaks and starts smoking, and when it's critical the keep and gatehouse catch fire, embers rise and stones crumble off the walls.",
        ptBR: "Quatro estágios de dano: primeiro rachaduras, depois a torre esquerda quebra e começa a soltar fumaça, e no crítico a torre principal e a portaria pegam fogo, brasas sobem e pedras se soltam das muralhas.",
      },
      {
        en: "Living details: waving banners, flickering windows and gate torches, and the crystal glowing in the biome's color.",
        ptBR: "Detalhes vivos: bandeiras tremulando, janelas e tochas do portão piscando, e o cristal brilhando na cor do bioma.",
      },
    ],
  },
  {
    id: "v42",
    dateIso: "2026-10-28",
    category: "CONTENT",
    title: {
      en: "Every Biome Now Has Its Own Creatures",
      ptBR: "Cada Bioma Agora Tem Suas Próprias Criaturas",
    },
    description: {
      en: "The first six biomes used to send the same eight monsters at you. Now each one has its own creature for every enemy type, fitting the place you're fighting in — all with real walk and flight animations. Each enemy type keeps exactly the same abilities and stats; only the creature changes.",
      ptBR: "Os seis primeiros biomas mandavam os mesmos oito monstros. Agora cada um tem a sua própria criatura para cada tipo de inimigo, combinando com o lugar onde você está lutando — todas com animação real de caminhada e voo. Cada tipo de inimigo mantém exatamente as mesmas habilidades e atributos; só a criatura muda.",
    },
    highlights: [
      {
        en: "Ancient Forest: swamp toads, moss raptors, mushroom kings and leaf sprites. Volcanic Wastes: ember demons, fire drakes and magma crawlers.",
        ptBR: "Floresta Antiga: sapos do pântano, raptores de musgo, reis-cogumelo e espíritos de folha. Terras Vulcânicas: demônios em brasa, dragõezinhos de fogo e rastejantes de magma.",
      },
      {
        en: "Frozen Tundra: yetis, frost orcs, ice raptors and frozen wraiths. Cursed Desert: sand toads, cactus walkers, sand raptors and desert spirits. Dark Ruins: ghouls, skull orcs, shadow ninjas and bone ghosts. Abyss: void demons, deep-sea horrors and abyssal squids.",
        ptBR: "Tundra Congelada: yetis, orcs de gelo, raptores do gelo e espectros congelados. Deserto Amaldiçoado: sapos da areia, cactos andantes, raptores da areia e espíritos do deserto. Ruínas Sombrias: carniçais, orcs de caveira, ninjas das sombras e fantasmas de osso. Abismo: demônios do vazio, horrores das profundezas e lulas abissais.",
      },
      {
        en: "Each biome's creatures are only downloaded when you reach it, so the game doesn't get heavier to load.",
        ptBR: "As criaturas de cada bioma só são baixadas quando você chega nele, então o jogo não fica mais pesado para carregar.",
      },
    ],
  },
  {
    id: "v41",
    dateIso: "2026-10-28",
    category: "CONTENT",
    title: {
      en: "Brutes, Regenerators, Disablers and Swarmlings Now Truly Animated",
      ptBR: "Brutos, Regeneradores, Desativadores e Enxames Agora com Animação de Verdade",
    },
    description: {
      en: "Four enemy types now use real frame-by-frame animation instead of a single picture: every limb, the head and the body move with each step or wingbeat, and they turn to show their side, face or back depending on where they're heading. Stats are unchanged.",
      ptBR: "Quatro tipos de inimigo agora usam animação quadro a quadro de verdade em vez de uma imagem só: braços, pernas, cabeça e corpo se mexem a cada passo ou batida de asa, e eles viram de lado, de frente ou de costas conforme a direção em que andam. Os atributos não mudaram.",
    },
    highlights: [
      {
        en: "Brute: a red horned demon with a spiked club. Regenerator: a hunched green brute. Disabler: a floating shadow wraith. Swarmling: a buzzing armored bee.",
        ptBR: "Bruto: um demônio vermelho com chifres e clava cravejada. Regenerador: um brutamontes verde e corcunda. Desativador: um espectro sombrio flutuante. Enxame: uma abelha blindada zumbindo.",
      },
      {
        en: "Steps follow real movement speed, so feet don't slide; slowed enemies move in slow motion and frozen ones hold their pose.",
        ptBR: "Os passos acompanham a velocidade real, então os pés não deslizam; inimigos lentos se movem em câmera lenta e os congelados ficam parados na pose.",
      },
    ],
  },
  {
    id: "v40",
    dateIso: "2026-10-27",
    category: "CONTENT",
    title: {
      en: "New Hand-Painted Art for Crawlers, Runners, Brutes and Shieldbearers",
      ptBR: "Nova Arte Pintada para Rastejantes, Corredores, Brutos e Portadores de Escudo",
    },
    description: {
      en: "The four creatures you face most in the early game no longer look like placeholder shapes: each one now has its own hand-painted art, and they actually walk — legs stepping, bodies bobbing and leaning into their stride, turning to face where they're going. Their stats are unchanged.",
      ptBR: "As quatro criaturas que você mais enfrenta no começo do jogo não parecem mais formas provisórias: cada uma ganhou arte pintada própria, e elas andam de verdade — pernas dando passos, corpo balançando e inclinando na passada, virando para o lado para onde estão indo. Os atributos não mudaram.",
    },
    highlights: [
      {
        en: "The whole body moves, not just the feet: the head bobs a beat behind each step, shoulders and arms swing against the legs and the weight rolls from side to side.",
        ptBR: "O corpo inteiro se mexe, não só os pés: a cabeça acompanha cada passo com um leve atraso, ombros e braços balançam no contratempo das pernas e o peso passa de um lado para o outro.",
      },
      {
        en: "The walk follows each creature's real speed: slowed enemies visibly trudge, frozen ones stop dead.",
        ptBR: "A passada acompanha a velocidade real de cada criatura: inimigos lentos andam arrastados e os congelados param na hora.",
      },
      {
        en: "Freeze and burn now tint the creature itself (icy blue / flickering orange) instead of drawing a ring around it.",
        ptBR: "Congelamento e queimadura agora tingem a própria criatura (azul gelo / laranja tremulando) em vez de desenhar um anel em volta dela.",
      },
      {
        en: "Health bars sit just above each creature's head.",
        ptBR: "As barras de vida ficam logo acima da cabeça de cada criatura.",
      },
    ],
  },
  {
    id: "v39",
    dateIso: "2026-10-27",
    category: "TOWERS",
    title: {
      en: "Every Tower's Special Attack Now Has Its Own Spell Effect",
      ptBR: "A Magia de Cada Torre Agora Tem Seu Próprio Efeito Visual",
    },
    description: {
      en: "Each tower's Special Attack used to look like a slightly bigger version of its normal shot. Now every one is a distinct spell you can recognize at a glance, and the effects cover exactly the area the attack really hits. Damage and timing are unchanged.",
      ptBR: "A magia (Ataque Especial) de cada torre parecia só uma versão um pouco maior do tiro normal. Agora cada uma é um feitiço próprio, reconhecível de relance, e os efeitos cobrem exatamente a área que o ataque realmente atinge. Dano e tempo de recarga não mudaram.",
    },
    highlights: [
      {
        en: "Ironwood — Piercing Shot: a golden lance tears straight through the target and keeps going, with a shockwave and armor shards where it punches through.",
        ptBR: "Ironwood — Tiro Perfurante: uma lança dourada atravessa o alvo e segue em frente, com onda de choque e estilhaços de armadura no ponto do impacto.",
      },
      {
        en: "Inferno — Firestorm: a meteor drops from the sky and bursts into a billowing fireball that cools into smoke, while flames lick up from the ground across the real blast area.",
        ptBR: "Inferno — Tempestade de Fogo: um meteoro cai do céu e explode numa bola de fogo que vira fumaça, enquanto chamas sobem do chão por toda a área real da explosão.",
      },
      {
        en: "Frostborn — Absolute Zero: frost cracks spread through the ground from the tower, ice crystals burst up out of the ground as the cold reaches them, and a cold mist with swirling snow rolls out across its range.",
        ptBR: "Frostborn — Zero Absoluto: rachaduras de gelo se espalham pelo chão a partir da torre, cristais de gelo brotam do chão conforme o frio chega e uma névoa gelada com neve rodopiando cobre o alcance da torre.",
      },
      {
        en: "Stormcaller — Chain Overload: lightning slams down from the sky onto every enemy in the chain, one after another, with electric shockwaves on the ground.",
        ptBR: "Stormcaller — Sobrecarga em Cadeia: raios caem do céu sobre cada inimigo da corrente, um após o outro, com ondas elétricas no chão.",
      },
      {
        en: "Ironwood and Stormcaller light a rune circle in their color when casting; Inferno flares up in flames and Frostborn bursts with frost.",
        ptBR: "Ironwood e Stormcaller acendem um círculo de runas na sua cor ao lançar a magia; a Inferno solta uma labareda e a Frostborn uma explosão de gelo.",
      },
      {
        en: "Built not to clutter the battlefield: every spell is a short, strong moment (gone in about a second), and when several fire at once the extra ones play a lighter version so the map stays readable.",
        ptBR: "Feito para não poluir o campo de batalha: cada magia é um momento curto e forte (some em cerca de um segundo) e, quando várias disparam juntas, as extras aparecem numa versão mais leve para o mapa continuar legível.",
      },
    ],
  },
  {
    id: "v38",
    dateIso: "2026-10-27",
    category: "INTERFACE",
    title: {
      en: "Visual Polish — Sharper Attacks, Readable Damage, Living Volcanic Wastes",
      ptBR: "Polimento Visual — Ataques com Mais Impacto, Dano Legível e Terras Vulcânicas Vivas",
    },
    description: {
      en: "A visual pass on the battlefield. Tower attacks no longer look like thin lines crossing the map, damage numbers stop piling on top of each other, the map now fills the whole screen, and the Volcanic Wastes finally look volcanic. Gameplay, damage and balance are unchanged — this is purely how the battle looks.",
      ptBR: "Uma passada visual no campo de batalha. Os ataques das torres não parecem mais linhas finas cruzando o mapa, os números de dano param de se empilhar uns sobre os outros, o mapa agora preenche a tela inteira e as Terras Vulcânicas finalmente parecem vulcânicas. Jogabilidade, dano e balanceamento não mudaram — é só a aparência da batalha.",
    },
    highlights: [
      {
        en: "Every tower's attack has real body and glow: Ironwood fires bolts with a short glowing tail, Inferno's fireballs are bigger with an ember trail, Frostborn's ice shards leave a frost streak, and Stormcaller's lightning is thick, branching and bright. Every hit lands with a flash.",
        ptBR: "O ataque de cada torre agora tem corpo e brilho: a Ironwood dispara virotes com um rastro curto e brilhante, as bolas de fogo da Inferno estão maiores e soltam brasas, os estilhaços da Frostborn deixam um rastro de gelo e o raio da Stormcaller é grosso, ramificado e intenso. Todo acerto termina com um clarão.",
      },
      {
        en: "Damage numbers have a thick outline, stack neatly instead of overlapping when a whole group gets hit, show big numbers short (12.8K), and when the screen gets crowded the biggest hits and crits are the ones kept.",
        ptBR: "Os números de dano têm contorno grosso, se empilham organizados em vez de se sobrepor quando um grupo inteiro é atingido, mostram números grandes de forma curta (12.8K) e, quando a tela fica cheia, os maiores acertos e críticos são os que permanecem.",
      },
      {
        en: "Volcanic Wastes: glowing lava fissures, self-lit lava pools, torches standing upright along the trail (they used to lie sideways and look like flying arrows), and scenery grouped into outcrops instead of scattered like confetti.",
        ptBR: "Terras Vulcânicas: fendas de lava brilhando, poças de lava com luz própria, tochas em pé ao longo da trilha (antes ficavam deitadas e pareciam flechas voando) e cenário agrupado em formações em vez de espalhado como confete.",
      },
      {
        en: "Frozen Tundra: deeper, colder ice tones instead of a washed-out pastel lilac, plus glowing frost fractures in the ice.",
        ptBR: "Tundra Congelada: tons de gelo mais profundos e frios no lugar do lilás pastel desbotado, além de rachaduras de gelo brilhantes.",
      },
      {
        en: "The trail lost its dashed 'road marking' line and now has a darkened edge with a faint glow, so it stands out from the ground in every biome.",
        ptBR: "A trilha perdeu a linha tracejada de 'faixa de estrada' e agora tem bordas escurecidas com um brilho sutil, destacando-se do chão em todos os biomas.",
      },
      {
        en: "No more empty bars beside the map: the terrain continues to the edges of the screen.",
        ptBR: "Sem mais faixas vazias ao lado do mapa: o terreno continua até as bordas da tela.",
      },
      {
        en: "Enemies are drawn about 25% larger, Brutes no longer appear as a black blob, and tower level badges are smaller and dimmer until you select the tower.",
        ptBR: "Os inimigos aparecem cerca de 25% maiores, os Brutos não aparecem mais como uma mancha preta e os indicadores de nível das torres ficaram menores e mais discretos até você selecionar a torre.",
      },
    ],
  },
  {
    id: "v37",
    dateIso: "2026-09-21",
    category: "SYSTEMS",
    title: {
      en: "Direct Inventory Trading — One Unlock for the Whole Player Economy",
      ptBR: "Troca Direta pelo Inventário — Um Único Desbloqueio para Toda a Economia entre Jogadores",
    },
    description: {
      en: "A new Trade tab (inside the Inventory panel) lets you build a real offer of items and 💎 Purchased Gems to trade directly with another player — item for item, item for Purchased Gems, or Purchased Gems for Purchased Gems. It shares the exact same single unlock as the Marketplace: there is no separate 'Trade Unlock' purchase, ever. As always, 🔒 Free Gems can never appear in a trade at all — the trade offer itself has no field for them. HORDENOVA has no live matchmaking server yet, so the Trade tab is fully built, fully tested, and honestly says so instead of faking an opponent — the moment matchmaking exists, this exact screen connects to it.",
      ptBR: "Uma nova aba de Troca (dentro do painel de Inventário) permite montar uma oferta real de itens e 💎 Gemas Compradas para negociar diretamente com outro jogador — item por item, item por Gemas Compradas, ou Gemas Compradas por Gemas Compradas. Ela compartilha exatamente o mesmo desbloqueio único do Mercado: nunca existe uma compra separada de 'Desbloqueio de Troca'. Como sempre, 🔒 Gemas Grátis nunca podem aparecer em uma troca — a própria oferta de troca não tem campo para elas. O HORDENOVA ainda não tem um servidor de matchmaking ativo, então a aba de Troca está totalmente implementada e testada, e diz isso honestamente em vez de fingir um adversário — no momento em que o matchmaking existir, esta mesma tela se conectará a ele.",
    },
    highlights: [
      {
        en: "One single unlock (1,500 🔒 Free OR 500 💎 Purchased Gems, unchanged) now grants Marketplace AND Direct Trade together — the game never charges twice for the two halves of the player economy.",
        ptBR: "Um único desbloqueio (1.500 🔒 Gemas Grátis OU 500 💎 Gemas Compradas, sem alteração) agora concede Mercado E Troca Direta juntos — o jogo nunca cobra duas vezes pelas duas metades da economia entre jogadores.",
      },
      {
        en: "Real double-confirmation: changing either side's items or Purchased Gems after confirming — even by the other player — un-confirms both sides, so nobody can be locked into a deal that quietly changed underneath them.",
        ptBR: "Confirmação dupla de verdade: mudar os itens ou as Gemas Compradas de qualquer um dos lados depois de confirmado — mesmo pelo outro jogador — invalida a confirmação dos dois lados, então ninguém fica preso a um acordo que mudou silenciosamente.",
      },
      {
        en: "Fixed a real gap shared by the Marketplace and Trade: an item currently equipped on a tower could previously be listed or offered away while still equipped. Both systems now correctly block an equipped item until you unequip it first.",
        ptBR: "Corrigida uma falha real compartilhada pelo Mercado e pela Troca: um item atualmente equipado em uma torre antes podia ser anunciado ou oferecido enquanto ainda estava equipado. Os dois sistemas agora bloqueiam corretamente um item equipado até que você o desequipe primeiro.",
      },
      {
        en: "Every trade re-checks real ownership, tradability, and your actual Purchased Gems balance at the exact moment it executes — never trusting a stale offer — so a trade can never partially complete or duplicate an item.",
        ptBR: "Toda troca reconfere a posse real, a possibilidade de negociação e o saldo real de Gemas Compradas no exato momento da execução — nunca confiando em uma oferta desatualizada — então uma troca nunca pode ser concluída parcialmente ou duplicar um item.",
      },
    ],
  },
  {
    id: "v36",
    dateIso: "2026-09-21",
    category: "SYSTEMS",
    title: {
      en: "Gems Split Into Two Real Currencies — Free and Purchased",
      ptBR: "Gemas Divididas em Duas Moedas Reais — Grátis e Compradas",
    },
    description: {
      en: "Gems are no longer a single pool. Every Gem you earn by playing (fragments, waves, bosses, quests, Season rewards, roulette milestones) is now 🔒 Free Gems, and every Gem you buy from the store is 💎 Purchased Gems — tracked completely separately, forever. Almost everything Gems can buy (Tower Upgrades, Mastery, Prestige, Specialization, Skins, equipment-slot unlocks, Reposition, and the new Trade Unlock) now shows two separate prices — a Free price and a Purchased price — and always lets you pick which one to pay with; nothing is ever auto-selected or split across both. Selling an item on the Marketplace works the same way, with either currency — but buying another player's item always requires 💎 Purchased Gems specifically, so what you earn by playing can never quietly become spending power in the player-to-player economy.",
      ptBR: "As Gemas não são mais um único saldo. Toda Gema que você ganha jogando (fragmentos, ondas, chefes, missões, recompensas de Season, marcos da roleta) agora é 🔒 Gema Grátis, e toda Gema que você compra na loja é 💎 Gema Comprada — rastreadas de forma totalmente separada, para sempre. Quase tudo que Gemas podem comprar (Melhorias de Torre, Maestria, Prestígio, Especialização, Skins, desbloqueios de slot de equipamento, Reposicionamento e o novo Desbloqueio de Comércio) agora mostra dois preços separados — um preço em Gemas Grátis e um em Gemas Compradas — e sempre deixa você escolher com qual pagar; nada é selecionado automaticamente ou dividido entre as duas. Vender um item no Mercado funciona da mesma forma, com qualquer uma das moedas — mas comprar o item de outro jogador sempre exige 💎 Gemas Compradas especificamente, então o que você ganha jogando nunca vira silenciosamente poder de compra na economia entre jogadores.",
    },
    highlights: [
      {
        en: "New Trade Unlock gate: the Marketplace is locked until you spend 1,500 🔒 Free OR 500 💎 Purchased Gems to unlock it once, permanently — a real 3x premium for the Free path, deliberately steeper than every other Gems purchase in the game. Trade Unlock opens the whole player-to-player economy (selling and buying rare, Boss, Legendary and Mythic items), so it's meant to be a real mid-term goal for free players, not something a couple of bosses' worth of Free Gems clears on day one. Purchased Gems buy the same access, just faster — never more powerful. Once unlocked, listing (selling) an item accepts EITHER currency, so a pure free-to-play player can sell their rare drops without ever having bought a single Gem; only buying another player's item is Purchased-Gems-only.",
        ptBR: "Novo portão de Desbloqueio de Comércio: o Mercado fica bloqueado até você gastar 1.500 🔒 Gemas Grátis OU 500 💎 Gemas Compradas para desbloqueá-lo uma vez, permanentemente — um prêmio real de 3x para o caminho gratuito, deliberadamente mais alto que qualquer outra compra de Gemas do jogo. O Desbloqueio de Comércio abre toda a economia entre jogadores (vender e comprar itens raros, de Chefe, Lendários e Míticos), então ele deve ser um objetivo real de médio prazo para jogadores gratuitos, não algo que algumas poucas lutas contra chefes já resolvem no primeiro dia. Gemas Compradas dão acesso ao mesmo lugar, só que mais rápido — nunca mais poderoso. Depois de desbloqueado, anunciar (vender) um item aceita QUALQUER uma das moedas, então um jogador totalmente gratuito pode vender seus itens raros sem nunca ter comprado uma única Gema; só comprar o item de outro jogador exige Gemas Compradas.",
      },
      {
        en: "The Wallet (top HUD bar) now shows 🔒 Free Gems and 💎 Purchased Gems as two separate stats, each with its own explanation on hover — never one ambiguous \"Gems\" number again.",
        ptBR: "A carteira (barra superior do HUD) agora mostra 🔒 Gemas Grátis e 💎 Gemas Compradas como dois indicadores separados, cada um com sua própria explicação ao passar o mouse — nunca mais um número ambíguo de \"Gemas\".",
      },
      {
        en: "Every price you can't afford now says exactly which currency and exactly how many more you need — never a generic \"not enough Gems\".",
        ptBR: "Todo preço que você não pode pagar agora diz exatamente qual moeda e exatamente quantas a mais você precisa — nunca mais um genérico \"Gemas insuficientes\".",
      },
      {
        en: "Existing Gem balances migrate honestly: since HORDENOVA has never had a real purchase flow, every Gem already on your save becomes Free Gems — nothing is lost, and Purchased Gems simply start at 0 until a store exists.",
        ptBR: "Os saldos de Gemas existentes migram de forma honesta: como o HORDENOVA nunca teve um fluxo de compra real, toda Gema que já estava no seu save vira Gema Grátis — nada é perdido, e as Gemas Compradas simplesmente começam em 0 até que uma loja exista.",
      },
      {
        en: "Skin prices (1,200 Free / 800 Purchased for every commercial skin) are unchanged — this is a currency split, not a price increase.",
        ptBR: "Os preços das skins (1.200 Grátis / 800 Compradas para toda skin comercial) permanecem iguais — isto é uma divisão de moeda, não um aumento de preço.",
      },
    ],
  },
  {
    id: "v35",
    dateIso: "2026-09-21",
    category: "FIXES",
    title: {
      en: "Floating Isles — Fixed Overlapping/Duplicated Water Ponds",
      ptBR: "Ilhas Flutuantes — Corrigidas Lagoas de Água Sobrepostas/Duplicadas",
    },
    description: {
      en: "Floating Isles (and, to a lesser degree, every other biome with water ponds) could place two ponds close enough to visually overlap into what looked like a single duplicated, broken lake, and could place a pond so close to the enemy path or a tower slot that its edge spilled onto them — because the placement check only ever compared a decoration's center point to the path/slots, never its actual drawn size. Every decoration kind now carries its own real visual footprint, and placement requires that footprint to clear both the play area and every other already-placed decoration, not just avoid a bare point. Floating Isles specifically had the most water ponds of any biome after Leviathan Coast, so it showed the bug most often.",
      ptBR: "Ilhas Flutuantes (e, em menor grau, qualquer outro bioma com lagoas de água) podia posicionar duas lagoas próximas o suficiente para se sobreporem visualmente, parecendo um único lago duplicado e quebrado, e podia posicionar uma lagoa perto o bastante do caminho dos inimigos ou de um slot de torre para que sua borda invadisse essas áreas — porque a verificação de posicionamento só comparava o ponto central de uma decoração com o caminho/slots, nunca seu tamanho real desenhado. Cada tipo de decoração agora carrega seu próprio espaço visual real, e o posicionamento exige que esse espaço fique livre tanto da área de jogo quanto de qualquer outra decoração já posicionada, não apenas evitando um ponto isolado. As Ilhas Flutuantes especificamente tinham a maior quantidade de lagoas de água entre os biomas depois da Costa dos Leviatãs, por isso mostravam o bug com mais frequência.",
    },
    highlights: [
      {
        en: "Root cause: decoration placement only checked a bare center point against the path/tower-slots and against nothing else already placed — large decorations like water ponds (up to ~54px of visual radius) could legally sit with their center just outside the clearance zone while their drawn shape still spilled across it.",
        ptBR: "Causa raiz: o posicionamento de decorações só verificava um ponto central isolado contra o caminho/slots de torre e contra nada mais já posicionado — decorações grandes como lagoas de água (até ~54px de raio visual) podiam ter seu centro logo fora da zona de segurança enquanto sua forma desenhada ainda invadia essa área.",
      },
      {
        en: "Fix: every decoration kind now has an approximate real footprint radius; placement requires that footprint (not just the point) to clear the enemy path, every tower slot, AND every other already-placed decoration — verified with new automated tests across all 10 biomes that ship water.",
        ptBR: "Correção: cada tipo de decoração agora tem um raio de espaço visual aproximado real; o posicionamento exige que esse espaço (não apenas o ponto) fique livre do caminho dos inimigos, de todo slot de torre E de toda outra decoração já posicionada — verificado com novos testes automatizados em todos os 10 biomas que têm água.",
      },
      {
        en: "Purely a placement/visual fix — no gameplay values, path geometry, or tower-slot positions changed.",
        ptBR: "Uma correção puramente de posicionamento/visual — nenhum valor de jogabilidade, geometria do caminho ou posição de slot de torre foi alterado.",
      },
    ],
  },
  {
    id: "v34",
    dateIso: "2026-09-21",
    category: "TOWERS",
    title: {
      en: "Tower Skins Now Have Real (Small, Balanced) Gameplay Effects, Plus a Proper Shop Preview",
      ptBR: "Skins de Torre Agora Têm Efeitos Reais de Jogabilidade (Pequenos e Balanceados), Além de uma Prévia de Loja de Verdade",
    },
    description: {
      en: "Every one of the 20 commercial tower skins now carries a small, explicit gameplay effect on top of its visual identity — always one clear upside paired with one clear downside (e.g. Ironwood's Warden of the Abyss: +5% Crit Chance, -4% Attack Speed), never a flat power boost, so a skin is a genuine sidegrade/specialization rather than a straight upgrade. The effect only ever activates while the skin is actually equipped on a tower — merely browsing or previewing a skin in the shop never applies it. The skin shop itself (inside each tower's info panel) now shows every skin at all times, including ones you don't own yet: a locked skin shows its real price, its exact gameplay-effect numbers, and a live preview of the real tower rendered with it equipped — nothing is hidden behind a purchase. The preview also has an L1/L20/L40/L60 level scrubber, so you can see exactly how a skin's look evolves across the tower's full level range before ever spending a Gem.",
      ptBR: "Cada uma das 20 skins comerciais de torre agora carrega um efeito de jogabilidade pequeno e explícito além da sua identidade visual — sempre um benefício claro combinado com uma desvantagem clara (por exemplo, o Guardião do Abismo do Ironwood: +5% de Chance de Crítico, -4% de Velocidade de Ataque), nunca um aumento de poder puro, então uma skin é uma verdadeira especialização/variante, não um upgrade direto. O efeito só é ativado enquanto a skin está de fato equipada em uma torre — apenas navegar ou pré-visualizar uma skin na loja nunca o aplica. A própria loja de skins (dentro do painel de informações de cada torre) agora mostra todas as skins o tempo todo, incluindo as que você ainda não possui: uma skin bloqueada mostra seu preço real, seus números exatos de efeito de jogabilidade, e uma prévia ao vivo da torre real renderizada com ela equipada — nada fica escondido atrás de uma compra. A prévia também tem um seletor de nível L1/L20/L40/L60, para você ver exatamente como a aparência de uma skin evolui em toda a faixa de nível da torre antes de gastar um único Gem.",
    },
    highlights: [
      {
        en: "All 20 commercial skins now have a real, bounded gameplay effect (±3-8% on stats like Damage/Range/Attack Speed/Crit Chance/Boss Damage, or the equivalent archetype-specific stat for Inferno's burn, Frostborn's slow/freeze, and Stormcaller's armor penetration/chain damage) — always paired as one upside plus one downside, so no skin is ever strictly better than the tower's default look.",
        ptBR: "Todas as 20 skins comerciais agora têm um efeito de jogabilidade real e limitado (±3-8% em estatísticas como Dano/Alcance/Velocidade de Ataque/Chance de Crítico/Dano a Chefes, ou a estatística equivalente específica do arquétipo para a queimadura do Inferno, a lentidão/congelamento do Frostborn e a penetração de armadura/dano em cadeia do Stormcaller) — sempre combinado como um benefício mais uma desvantagem, então nenhuma skin é estritamente melhor que a aparência padrão da torre.",
      },
      {
        en: "The effect is applied ONLY through actually equipping a skin on a real tower — previewing, hovering, or browsing a skin (owned or not) never changes a tower's real damage/range/attack-speed/special numbers, verified by automated tests.",
        ptBR: "O efeito só é aplicado ao equipar de fato uma skin em uma torre real — pré-visualizar, passar o mouse ou navegar por uma skin (adquirida ou não) nunca muda os números reais de dano/alcance/velocidade de ataque/especial de uma torre, verificado por testes automatizados.",
      },
      {
        en: "Locked skins are now always visible in the shop (never hidden), each showing its price, its exact Gameplay Effects numbers, and a real live preview of the tower rendered with it — clicking a locked skin previews it instantly, with no purchase required to look.",
        ptBR: "Skins bloqueadas agora ficam sempre visíveis na loja (nunca escondidas), cada uma mostrando seu preço, seus números exatos de Efeitos de Jogabilidade, e uma prévia ao vivo real da torre renderizada com ela — clicar em uma skin bloqueada a pré-visualiza instantaneamente, sem necessidade de comprar para ver.",
      },
      {
        en: "New L1/L20/L40/L60 level scrubber in the skin preview lets you see a skin's evolution across the tower's entire level range without touching the tower's real (Season-scoped) level — the footprint never changes at any of these levels.",
        ptBR: "Novo seletor de nível L1/L20/L40/L60 na prévia da skin permite ver a evolução de uma skin em toda a faixa de nível da torre sem alterar o nível real (da Temporada) da torre — o espaço ocupado nunca muda em nenhum desses níveis.",
      },
      {
        en: "Every Prestige-exclusive skin (the free Prestige-50 reward) stays purely cosmetic with zero gameplay effect, by design — a free reward was never meant to also be a free permanent combat-stat upgrade.",
        ptBR: "Toda skin exclusiva de Prestígio (a recompensa gratuita de Prestígio 50) continua puramente cosmética, com efeito de jogabilidade zero, por design — uma recompensa gratuita nunca deveria também ser um upgrade permanente e gratuito de estatística de combate.",
      },
    ],
  },
  {
    id: "v33",
    dateIso: "2026-09-18",
    category: "TOWERS",
    title: {
      en: "16 New Premium Tower Skins, Plus a Full Rework of the Old Ones",
      ptBR: "16 Novas Skins Premium de Torre, Além de um Retrabalho Completo das Antigas",
    },
    description: {
      en: "The one skin each tower had before was only ever a 4-color palette swap — the same body, the same core, the same shot, just recolored, with an ornament setting that turned out to never actually be drawn. Every skin, old and new, is now rebuilt on a real visual-identity system: a skin can change the tower's material finish, replace its focal core/power-source shape, add one distinct silhouette detail near the weapon, retint and reshape its idle particles, and give its projectile and impact their own color and signature — never the damage, range, or attack speed underneath. Each tower type now has 5 commercial skins instead of 1 (the original reformulated, plus 4 brand-new concepts), and the shop shows a live preview of the actual tower with the skin equipped, with clear Owned/Equipped/Price labels and a named Cosmetic Attribute for every skin, explicitly marked as visual-only.",
      ptBR: "A única skin que cada torre tinha antes era apenas uma troca de 4 cores — o mesmo corpo, o mesmo núcleo, o mesmo disparo, só recolorido, com uma configuração de ornamento que, na prática, nunca chegava a ser desenhada. Toda skin, antiga e nova, agora é construída sobre um sistema de identidade visual de verdade: uma skin pode mudar o acabamento do material da torre, substituir a forma do seu núcleo/fonte de poder, adicionar um detalhe de silhueta distinto perto da arma, retingir e remodelar suas partículas de espera, e dar ao seu projétil e impacto cor e assinatura próprias — nunca o dano, alcance ou velocidade de ataque por baixo. Cada tipo de torre agora tem 5 skins comerciais em vez de 1 (a original reformulada, mais 4 conceitos totalmente novos), e a loja mostra uma prévia ao vivo da torre real com a skin equipada, com rótulos claros de Adquirida/Equipada/Preço e um Atributo Cosmético nomeado para cada skin, explicitamente marcado como somente visual.",
    },
    highlights: [
      {
        en: "Every tower type now has 5 skins: Ironwood (Warden of the Abyss — reworked, Celestial Warden, Arcane Engine, Ancient Hunter, Ironclad Juggernaut), Inferno (Ashen Tyrant — reworked, Volcanic Colossus, Industrial Forge, Solar Ascendant, Plague Furnace), Frostborn (Ancient Guardian — reworked, Void Frost, Arcane Crystal, Celestial Ice, Glacial Warlord), and Stormcaller (Void Storm — reworked, Thunder, Celestial, Arcane, Tempest).",
        ptBR: "Cada tipo de torre agora tem 5 skins: Ironwood (Guardião do Abismo — reformulada, Guardião Celestial, Motor Arcano, Caçador Ancestral, Fortaleza Blindada), Inferno (Tirano Cinzento — reformulada, Colosso Vulcânico, Forja Industrial, Ascendente Solar, Fornalha da Peste), Frostborn (Guardião Ancestral — reformulada, Geada do Vazio, Cristal Arcano, Gelo Celestial, Senhor da Guerra Glacial), e Stormcaller (Tempestade do Vazio — reformulada, Trovão, Celestial, Arcano, Tempestade).",
      },
      {
        en: "A skin now genuinely changes the tower's identity: its material finish, its core shape (e.g. Ironwood's wood-knot becomes a void-eye, a halo, a spinning gear-core, a spirit-skull, or a forge-core), one extra structural detail at the weapon, its idle particle behavior, and its own projectile/impact color — no longer just a recolor.",
        ptBR: "Uma skin agora muda de verdade a identidade da torre: seu acabamento de material, a forma do seu núcleo (por exemplo, o nó-de-madeira do Ironwood vira um olho-do-vazio, um halo, um núcleo de engrenagens giratórias, um crânio espiritual ou um núcleo de forja), um detalhe estrutural extra na arma, o comportamento das suas partículas de espera, e a cor do seu próprio projétil/impacto — não é mais só um recolorido.",
      },
      {
        en: "Every skin has its own named Cosmetic Attribute (Void Shot, Solar Impact, Divine Lightning, Black Frost...), shown in the shop and explicitly labeled as visual-only — it never touches damage, range, attack speed, or any other combat number.",
        ptBR: "Cada skin tem seu próprio Atributo Cosmético nomeado (Disparo do Vazio, Impacto Solar, Raio Divino, Geada Negra...), mostrado na loja e explicitamente rotulado como somente visual — nunca afeta dano, alcance, velocidade de ataque ou qualquer outro número de combate.",
      },
      {
        en: "The Tower Info panel's skin shop now shows a live preview of the actual tower rendered with the hovered/equipped skin, plus clear Owned/Equipped/Price badges, before you spend a single Gem.",
        ptBR: "A loja de skins do painel de informações da torre agora mostra uma prévia ao vivo da torre real renderizada com a skin em destaque/equipada, além de selos claros de Adquirida/Equipada/Preço, antes de você gastar um único Gem.",
      },
      {
        en: "Skins keep their identity across the tower's entire level range without ever changing its fixed footprint, and still cost Gems at the same 800-Gem Premium price the original skin always had.",
        ptBR: "As skins mantêm sua identidade em toda a faixa de nível da torre sem nunca mudar seu espaço fixo, e continuam custando Gems no mesmo preço Premium de 800 Gems que a skin original sempre teve.",
      },
    ],
  },
  {
    id: "v32",
    dateIso: "2026-09-18",
    category: "TOWERS",
    title: {
      en: "Tower Sizing Fixed for Good — Readable, and Never Grows With Level",
      ptBR: "Tamanho das Torres Corrigido de Vez — Legível e Nunca Cresce Com o Nível",
    },
    description: {
      en: "Fixing towers reading as small dark shapes at the real gameplay camera zoom took two tries. The first pass made every tower's body bigger so its detail (ballista arms, furnace mouth, crystal core, rune orb) would actually read at a glance — but it overshot: towers ended up visibly too large, crowding the map and the path next to them. This corrects it for good: every tower (Ironwood, Inferno, Frostborn, Stormcaller) now renders at one fixed, modest size that stays comfortably inside the space the map's own tower slots were designed around, and — this is the important part — that size is now completely independent of level. A level 60 tower occupies the exact same footprint as a level 1 tower of the same type; a few effects that used to keep growing without limit as a tower leveled up (a core's glow, a ballista's arm span, a spire's height, a furnace mouth's flare, a rune orb's rise) are now either fixed outright or capped to a small, bounded amount. Getting stronger with level still reads clearly — new physical parts still appear at each level milestone, energy and runes still glow brighter, attacks are still more elaborate — it just never comes from the tower itself getting bigger. Projectiles still launch from each tower's real weapon position, unaffected by this change; selection, range, and combat remain untouched throughout.",
      ptBR: "Corrigir as torres que liam como formas pequenas e escuras no zoom de câmera real do jogo levou duas tentativas. A primeira deixou o corpo de cada torre maior para que seu detalhe (braços da balista, boca da fornalha, núcleo de cristal, orbe rúnico) realmente fosse legível num olhar rápido — mas passou do ponto: as torres ficaram visivelmente grandes demais, invadindo o mapa e o caminho ao lado delas. Isso corrige de vez: toda torre (Ironwood, Inferno, Frostborn, Stormcaller) agora renderiza em um tamanho fixo e moderado, que fica confortavelmente dentro do espaço para o qual os próprios slots de torre do mapa foram desenhados — e, o mais importante, esse tamanho agora é completamente independente do nível. Uma torre nível 60 ocupa exatamente o mesmo espaço que uma torre nível 1 do mesmo tipo; alguns efeitos que antes cresciam sem limite conforme a torre subia de nível (o brilho de um núcleo, a largura dos braços de uma balista, a altura de uma torre de gelo, o clarão da boca de uma fornalha, a altura de um orbe rúnico) agora são fixos ou limitados a um valor pequeno e controlado. Ficar mais forte com o nível continua claramente visível — novas peças físicas continuam aparecendo a cada marco de nível, energia e runas continuam brilhando mais forte, os ataques continuam mais elaborados — só que isso nunca mais vem do corpo da própria torre crescendo. Os projéteis continuam saindo da posição real da arma de cada torre, sem qualquer mudança nisso; seleção, alcance e combate permanecem intocados durante todo o processo.",
    },
    highlights: [
      {
        en: "All 4 tower types render at one fixed, level-independent size — a level 60 tower takes up the exact same space as a level 1 tower of the same type, matching the space the map's tower slots and enemy path were designed around.",
        ptBR: "Os 4 tipos de torre renderizam em um tamanho fixo e independente do nível — uma torre nível 60 ocupa exatamente o mesmo espaço que uma torre nível 1 do mesmo tipo, respeitando o espaço para o qual os slots de torre e o caminho dos inimigos do mapa foram desenhados.",
      },
      {
        en: "Several effects that used to keep growing without limit as a tower leveled up (Ironwood's core glow and ballista arm span, Inferno's furnace-mouth glow, Frostborn's spire height, Stormcaller's rune orb height) are now capped or fixed outright, so no tower can visually crowd the enemy path or a neighboring tower slot at high level.",
        ptBR: "Vários efeitos que antes cresciam sem limite conforme a torre subia de nível (o brilho do núcleo e a largura dos braços da balista do Ironwood, o brilho da boca da fornalha do Inferno, a altura da torre do Frostborn, a altura do orbe rúnico do Stormcaller) agora são limitados ou fixos, para que nenhuma torre possa invadir visualmente o caminho dos inimigos ou um slot de torre vizinho em nível alto.",
      },
      {
        en: "Level milestones (every 10 levels) are unaffected and still add real new physical parts to each tower — this only changes how big the body itself gets, never how much detail or how many components it has.",
        ptBR: "Os marcos de nível (a cada 10 níveis) não foram afetados e continuam adicionando peças físicas novas de verdade a cada torre — isso só muda o quão grande o corpo em si fica, nunca a quantidade de detalhe ou de componentes que ele tem.",
      },
    ],
  },
  {
    id: "v31",
    dateIso: "2026-09-18",
    category: "BOSSES",
    title: {
      en: "The First Six Bosses Finally Look Like Themselves",
      ptBR: "Os Primeiros Seis Chefes Finalmente Têm Cara Própria",
    },
    description: {
      en: "Hollow Warden, Molten Colossus, Glacial Sovereign, Sand Devourer, Grave Tyrant, and Abyssal Maw — the six main bosses that guard waves 30 through 130 — were, until now, all sharing one identical generic body underneath a different name and color. So were their six mini-bosses (Ashfen Warlord, Briar Summoner, Mossback Regenerator, Gloom Jammer, Stonebound Sentinel, Ferocious Berserker). Every one of the twelve now has its own hand-built silhouette, body plan, and material: Hollow Warden is a hollow-chested stone guardian with its core floating in an empty cavity between its armor plates; Molten Colossus is a squat mass of cracked rock with magma glowing through the seams; Glacial Sovereign has no legs at all, gliding on a skirt of ice shards; Sand Devourer is a segmented, legless burrower that's mouth-first, not humanoid; Grave Tyrant is a broad, cloaked tyrant with a torn breastplate; Abyssal Maw is a limbless, asymmetric mass dominated by one huge jagged mouth. You should now be able to tell which boss you're facing from its shape alone, without reading its name or health bar.",
      ptBR: "O Guardião Oco, O Colosso em Fusão, O Soberano Glacial, O Devorador de Areia, O Tirano da Sepultura e As Fauces Abissais — os seis chefes principais das ondas 30 a 130 — até agora compartilhavam todos o mesmo corpo genérico, só com nome e cor diferentes. O mesmo valia para os seis mini-chefes (Senhor da Guerra de Ashfen, Invocador de Espinhos, Dorso-de-Musgo Regenerador, Interferente Sombrio, Sentinela de Pedra, Berserker Feroz). Agora, cada um dos doze tem sua própria silhueta, estrutura corporal e material desenhados à mão: O Guardião Oco é um sentinela de pedra com o peito literalmente vazio, o núcleo flutuando numa cavidade entre as placas de armadura; O Colosso em Fusão é uma massa atarracada de rocha rachada com magma brilhando pelas fendas; O Soberano Glacial não tem pernas, deslizando sobre uma saia de fragmentos de gelo; O Devorador de Areia é um ser segmentado e sem pernas, guiado pela boca, não humanoide; O Tirano da Sepultura é um tirano largo e encapuzado com a armadura do peito rasgada; As Fauces Abissais são uma massa assimétrica sem membros, dominada por uma única boca enorme e dentada. Agora deve ser possível reconhecer qual chefe você está enfrentando só pela forma, sem precisar ler o nome ou a barra de vida.",
    },
    highlights: [
      {
        en: "All 6 original main bosses (waves 30/50/70/90/110/130) and all 6 original mini-bosses now have their own bespoke body and silhouette — none of them share the old generic 'Void Colossus' shape anymore.",
        ptBR: "Os 6 chefes principais originais (ondas 30/50/70/90/110/130) e os 6 mini-chefes originais agora têm corpo e silhueta próprios — nenhum deles ainda usa a antiga forma genérica de 'Colosso do Vazio'.",
      },
      {
        en: "Each boss's body language is unrelated to the others': hollow-chested guardian, legless magma mass, legless ice glider, legless burrowing mouth, cloaked broad tyrant, and a limbless jaw-dominated horror.",
        ptBR: "A linguagem corporal de cada chefe é diferente da dos outros: guardião de peito vazio, massa de magma sem pernas, planador de gelo sem pernas, boca escavadora sem pernas, tirano largo e encapuzado, e um horror sem membros dominado por uma mandíbula.",
      },
      {
        en: "Each main boss's core/energy still recolors per biome as before (orange in Volcanic Wastes, icy blue in Frozen Tundra, and so on) — only the body underneath changed.",
        ptBR: "O núcleo/energia de cada chefe principal continua mudando de cor por bioma como antes (laranja no Deserto Vulcânico, azul gelado na Tundra Congelada, e assim por diante) — só o corpo por baixo mudou.",
      },
    ],
  },
  {
    id: "v30",
    dateIso: "2026-09-18",
    category: "CONTENT",
    title: {
      en: "Every Biome Now Scatters Its Own Scenery",
      ptBR: "Cada Bioma Agora Espalha Seu Próprio Cenário",
    },
    description: {
      en: "A visual audit comparing biomes side by side found the real reason every stage still felt like the same map with a new coat of paint: every single biome — Crystal Sea, Ashen Valley, Moon Gardens, all sixteen — was quietly rendering the exact same scenery layout (the same trees, rocks, ruins, crystals, in the same positions), each biome's own carefully authored mix of what should appear there was never actually being used. The bug is fixed: each biome now generates its own real scenery from its own mix. Ashen Valley is now a barren field of broken rock and ruined pillars with no trees, water, or crystals in sight. Crystal Sea is now dense with crystal formations and water pools and nothing else. Moon Gardens is now a quiet grove of trees, flowers, and undergrowth. Every other biome follows its own long-designed mix the same way. The road, tower slots, and everything about actual gameplay are untouched — only what grows and sits around them now genuinely differs from stage to stage.",
      ptBR: "Uma auditoria visual comparando biomas lado a lado encontrou o motivo real pelo qual cada fase ainda parecia o mesmo mapa com uma nova cor: todo bioma — Mar de Cristal, Vale das Cinzas, Jardins da Lua, os dezesseis — estava, sem ninguém perceber, desenhando exatamente o mesmo layout de cenário (as mesmas árvores, pedras, ruínas, cristais, nas mesmas posições); a mistura própria e cuidadosamente pensada de cada bioma nunca estava realmente sendo usada. O defeito foi corrigido: cada bioma agora gera seu próprio cenário real, a partir da sua própria mistura. O Vale das Cinzas agora é um campo árido de pedras quebradas e pilares em ruínas, sem árvore, água ou cristal à vista. O Mar de Cristal agora é denso em formações de cristal e poças d'água, e nada mais. Os Jardins da Lua agora são um bosque silencioso de árvores, flores e vegetação rasteira. Todo outro bioma segue sua própria mistura, já pensada há tempos, do mesmo jeito. A estrada, as posições de torre e tudo sobre a jogabilidade em si permanecem intactos — só o que cresce e fica ao redor deles agora realmente muda de fase para fase.",
    },
    highlights: [
      {
        en: "Fixed a bug where every biome scattered the exact same fixed scenery layout regardless of which stage you were on — each biome's own decoration mix is now actually applied.",
        ptBR: "Corrigido um defeito em que todo bioma espalhava exatamente o mesmo layout fixo de cenário, não importando a fase — a mistura própria de decoração de cada bioma agora é realmente aplicada.",
      },
      {
        en: "Ashen Valley is now visibly a rock-and-ruin wasteland, Crystal Sea a field of crystal formations and water, Moon Gardens a tree-and-flower grove — every other biome follows its own long-designed mix the same way.",
        ptBR: "O Vale das Cinzas agora é visivelmente um deserto de pedras e ruínas, o Mar de Cristal um campo de formações de cristal e água, os Jardins da Lua um bosque de árvores e flores — todo outro bioma segue sua própria mistura, já pensada há tempos, do mesmo jeito.",
      },
      {
        en: "Purely visual — the road, tower slots, combat, and every gameplay system are untouched.",
        ptBR: "Puramente visual — a estrada, as posições de torre, o combate e todos os sistemas de jogabilidade permanecem intactos.",
      },
    ],
  },
  {
    id: "v29",
    dateIso: "2026-09-18",
    category: "INTERFACE",
    title: {
      en: "Terrain Objects Rebuilt — Real Shapes Instead of Glow Blobs",
      ptBR: "Objetos do Terreno Reconstruídos — Formas Reais em vez de Manchas de Brilho",
    },
    description: {
      en: "A follow-up to the visual audit found the second-biggest problem with the scenery: torches, crystals, and ancient ruins were reading as soft glowing blobs rather than physical objects sitting on the ground. The torch's light pool was so large and bright it visually swallowed the torch itself — you could barely tell there was a pole and a flame in there. It's been rebuilt with a proper brazier the fire actually sits inside, and the light is now a small, controlled pool drawn behind the object instead of on top of it. Crystals used to float slightly above their own shadow, which — combined with an oversized glow — made them look like hovering lights instead of mineral formations; they now visibly emerge from a buried base directly above a real ground shadow, with a second darker facet so more than one crystal face reads at a glance. The deepest fix is Ruins: they used to be built from the exact same 3D rock shape as ordinary boulders, so every 'ancient ruin' on the map was, geometrically, an indistinguishable rock — no broken pillar, no fallen slab, nothing that said 'this used to be a structure.' Ruins now have their own two-piece silhouette: a broken column stump beside a tilted, fallen slab, so they finally read as rubble instead of scenery reused from elsewhere. Regular rocks, trees, water, and every other decoration are untouched.",
      ptBR: "Uma continuação da auditoria visual encontrou o segundo maior problema do cenário: tochas, cristais e ruínas antigas estavam lendo como manchas suaves de brilho em vez de objetos físicos apoiados no chão. O halo de luz da tocha era tão grande e brilhante que engolia visualmente a própria tocha — mal dava para perceber que havia um poste e uma chama ali dentro. Ela foi reconstruída com um braseiro de verdade onde o fogo realmente se apoia, e a luz agora é uma poça pequena e controlada, desenhada atrás do objeto em vez de por cima dele. Os cristais antes flutuavam ligeiramente acima da própria sombra, o que, somado a um brilho grande demais, os fazia parecer luzes suspensas em vez de formações minerais; agora eles visivelmente emergem de uma base enterrada bem acima de uma sombra real no chão, com uma segunda face mais escura para que mais de uma face do cristal seja perceptível num único olhar. O ajuste mais profundo foi nas Ruínas: elas eram construídas com a mesma forma 3D usada pelas pedras comuns, então toda 'ruína antiga' no mapa era, geometricamente, uma pedra indistinguível — nenhum pilar quebrado, nenhuma laje caída, nada que dissesse 'isso já foi uma estrutura'. As ruínas agora têm sua própria silhueta de duas peças: um toco de coluna quebrada ao lado de uma laje caída e inclinada, então finalmente lêem como escombros em vez de cenário reaproveitado de outro lugar. Pedras comuns, árvores, água e qualquer outra decoração permanecem inalteradas.",
    },
    highlights: [
      {
        en: "Torches now have a real brazier the fire sits inside, and their light is a small, restrained pool drawn behind the object instead of an oversized glow that used to sit on top and hide the pole/flame shape.",
        ptBR: "As tochas agora têm um braseiro de verdade onde o fogo se apoia, e a luz é uma poça pequena e contida desenhada atrás do objeto, em vez de um brilho grande demais que antes ficava por cima e escondia a forma do poste/chama.",
      },
      {
        en: "Crystals now visibly emerge from a buried base directly above a real ground shadow (previously floating slightly above it), with a second darker facet so more than one crystal face reads at a glance.",
        ptBR: "Os cristais agora visivelmente emergem de uma base enterrada bem acima de uma sombra real no chão (antes flutuavam ligeiramente acima dela), com uma segunda face mais escura para que mais de uma face seja perceptível num único olhar.",
      },
      {
        en: "Ancient Ruins are no longer built from the same 3D shape as ordinary rocks — they're now a distinct broken-pillar-plus-fallen-slab silhouette, so ruins finally read as rubble instead of an indistinguishable boulder.",
        ptBR: "Ruínas Antigas deixaram de ser construídas com a mesma forma 3D das pedras comuns — agora têm uma silhueta própria de pilar quebrado com uma laje caída ao lado, então as ruínas finalmente lêem como escombros em vez de uma pedra indistinguível.",
      },
      {
        en: "Purely visual — no change to gameplay, combat, economy, tower/castle mechanics, or the Boss redesign shipped in the previous update.",
        ptBR: "Puramente visual — nenhuma mudança em gameplay, combate, economia, mecânicas de torre/castelo ou no redesign do Chefe lançado na atualização anterior.",
      },
    ],
  },
  {
    id: "v28",
    dateIso: "2026-09-17",
    category: "BOSSES",
    title: {
      en: "The Ashen Colossus — All-New Body, Not a Bigger Brute",
      ptBR: "O Ashen Colossus — Corpo Totalmente Novo, Não um Brute Maior",
    },
    description: {
      en: "A full visual audit of the game found its single biggest problem: the Ashen Valley's boss, The Ashen Colossus, Forsaken, technically had its own name, aura, and entrance — but its actual body was still just a scaled-up, slightly recolored version of the same shape a regular enemy uses, so at a glance it barely read as a boss at all. It's been rebuilt from scratch with its own anatomy: a hunched, asymmetric frame with one massive dragging forelimb, a broken row of stone spine plates, a low fused head with one intact horn and one snapped off, and a torn-open chest cavity its molten core visibly escapes from instead of a dot painted on its chest. Every light-facing edge now catches a real highlight, so the silhouette reads clearly even against this biome's dark ash palette — the exact problem that made it blend into the background before. Its walk now visibly compresses under its own weight with each step, kicking up a small puff of ash where it lands. The mini-boss version of the same boss is no longer a smaller copy: it's a distinct, low prowling quadruped that shares the family's material and glowing core but has its own build entirely, so the two no longer look like the same monster at two sizes.",
      ptBR: "Uma auditoria visual completa do jogo encontrou seu maior problema isolado: o chefe do Vale das Cinzas, The Ashen Colossus, Forsaken, tecnicamente já tinha nome, aura e entrada próprios — mas seu corpo de verdade ainda era só uma versão aumentada e ligeiramente recolorida da mesma forma usada por um inimigo comum, então, num olhar rápido, quase não parecia um chefe. Ele foi reconstruído do zero com anatomia própria: um corpo curvado e assimétrico com um braço dianteiro enorme sendo arrastado, uma fileira quebrada de placas de pedra na espinha, uma cabeça baixa fundida ao corpo com um chifre intacto e outro quebrado, e uma cavidade no peito rasgada de onde seu núcleo em brasa escapa visivelmente, em vez de um pontinho pintado no peito. Toda borda voltada para a luz agora recebe um brilho de contorno real, então a silhueta se destaca com clareza mesmo contra a paleta escura desse bioma — exatamente o problema que antes o fazia se misturar com o fundo. Sua caminhada agora comprime visivelmente sob o próprio peso a cada passo, levantando um pequeno borrifo de cinzas onde pisa. A versão mini-chefe do mesmo chefe deixou de ser uma cópia menor: agora é um quadrúpede baixo e rondador, com identidade própria, que compartilha o material e o núcleo brilhante da família mas tem uma estrutura corporal totalmente distinta — os dois deixaram de parecer o mesmo monstro em dois tamanhos.",
    },
    highlights: [
      {
        en: "The Ashen Colossus (main boss, Ashen Valley) has an all-new bespoke silhouette — asymmetric hunched frame, one massive dragging forelimb, broken spine plates, a fused low head with an intact horn and a broken stub, and a torn chest cavity its core visibly sits inside and escapes from.",
        ptBR: "The Ashen Colossus (chefe principal, Vale das Cinzas) tem uma silhueta totalmente nova e própria — corpo assimétrico e curvado, um braço dianteiro enorme sendo arrastado, placas de espinha quebradas, cabeça baixa fundida com um chifre intacto e um quebrado, e uma cavidade no peito rasgada de onde o núcleo visivelmente escapa.",
      },
      {
        en: "Added real material contrast (warm rim highlights on every light-facing edge) so the boss's silhouette reads clearly against Ashen Valley's dark palette instead of blending into the background.",
        ptBR: "Adicionado contraste real de material (brilhos de contorno quentes em toda borda voltada para a luz) para a silhueta do chefe se destacar com clareza contra a paleta escura do Vale das Cinzas, em vez de se misturar com o fundo.",
      },
      {
        en: "Its walk now visibly compresses under its own weight each step and kicks up a small puff of ash where it lands, instead of a flat sideways sway.",
        ptBR: "Sua caminhada agora comprime visivelmente sob o próprio peso a cada passo e levanta um pequeno borrifo de cinzas onde pisa, em vez de um simples balanço lateral.",
      },
      {
        en: "The mini-boss (Ashen Colossus, Spawn) is now a distinct low prowling quadruped — its own build, not the main boss scaled down — while still sharing the family's charred material and glowing core.",
        ptBR: "O mini-chefe (Ashen Colossus, Spawn) agora é um quadrúpede baixo e rondador com identidade própria — estrutura própria, não o chefe principal em escala reduzida — mas ainda compartilhando o material carbonizado e o núcleo brilhante da família.",
      },
      {
        en: "Purely visual — same HP, damage, abilities, enrage, and rewards as before; the regular Brute enemy and every other boss/mini-boss are unchanged.",
        ptBR: "Puramente visual — mesmo HP, dano, habilidades, fúria e recompensas de antes; o inimigo Brute comum e todo outro chefe/mini-chefe permanecem inalterados.",
      },
    ],
  },
  {
    id: "v27",
    dateIso: "2026-09-17",
    category: "FIXES",
    title: {
      en: "Creature Presence Pass — Real Ground Contact and Weight Feedback",
      ptBR: "Passagem de Presença das Criaturas — Contato Real com o Chão e Peso",
    },
    description: {
      en: "A close look at the original creature roster (Crawler, Runner, Brute, Shieldbearer, Swarmling, Regenerator, Ironclad, Disabler — the ones players see most, from wave 1 onward) found that seven of those eight rendered with no ground shadow at all, including both heavy ones — the concrete reason they could still look like they were sliding across the map instead of standing on it despite already having footstep dust and hit reactions. Both heavy creatures now settle their torso into each footfall too, on top of their existing leg animation. Getting hit now also reacts to the creature's own weight instead of one generic flinch for everyone — light creatures snap back fast, heavy ones barely budge and settle slower, and a mini-boss's reaction is now visibly stronger (but shorter) than a full boss's controlled one, instead of both getting the exact same nudge. Finally, a real gap in the death sequence is fixed: a burst of many kills in the same moment could push a dying creature's body past its own pool of on-screen \"corpse\" slots, making it vanish instantly on the exact frame its death effect and floating damage number appeared — that pool is now large enough for the density this game actually reaches, and the lingering footstep dust/trail effects a dying creature was still carrying now fade together with its body instead of holding at full brightness and then cutting out. Purely visual — no change to HP, damage, drops, or any other gameplay value.",
      ptBR: "Uma análise de perto do elenco original de criaturas (Crawler, Runner, Brute, Shieldbearer, Swarmling, Regenerator, Ironclad, Disabler — as que os jogadores mais veem, desde a onda 1) encontrou que sete dessas oito criaturas eram renderizadas sem nenhuma sombra no chão, incluindo as duas pesadas — a razão concreta pela qual ainda podiam parecer deslizando pelo mapa em vez de apoiadas nele, mesmo já tendo poeira de pegada e reação a acertos. As duas criaturas pesadas agora também acomodam o tronco a cada passada, além da animação de pernas que já tinham. Tomar um acerto agora também reage ao peso da própria criatura em vez de um único flinch genérico para todo mundo — criaturas leves recuam rápido, as pesadas quase não se movem e se acomodam mais devagar, e a reação de um mini-chefe agora é visivelmente mais forte (porém mais curta) que a de um chefe completo, em vez de ambos receberem exatamente o mesmo empurrão. Por fim, uma lacuna real na sequência de morte foi corrigida: uma leva de várias mortes no mesmo instante podia empurrar o corpo de uma criatura morrendo para além do próprio limite de \"cadáveres\" na tela, fazendo-o desaparecer instantaneamente no exato frame em que seu efeito de morte e o número de dano apareciam — esse limite agora é grande o suficiente para a densidade que o jogo realmente atinge, e os efeitos de poeira/rastro de pegada que uma criatura morrendo ainda carregava agora desaparecem junto com o corpo dela em vez de continuar no brilho máximo e sumir de repente. Puramente visual — nenhuma mudança em HP, dano, drops ou qualquer outro valor de gameplay.",
    },
    highlights: [
      {
        en: "Fixed a real gap: 7 of the 8 original creature archetypes (everything except Crawler) rendered with no ground shadow at all — both heavy ones (Brute, Shieldbearer) now cast one too, weighted to their size.",
        ptBR: "Corrigida uma lacuna real: 7 dos 8 arquétipos originais de criatura (tudo menos o Crawler) eram renderizados sem nenhuma sombra no chão — as duas pesadas (Brute, Shieldbearer) agora também projetam uma, com peso proporcional ao tamanho.",
      },
      {
        en: "Brute and Shieldbearer now settle their torso into each footfall instead of only animating their legs while the body glided at a fixed height.",
        ptBR: "Brute e Shieldbearer agora acomodam o tronco a cada passada, em vez de só animar as pernas enquanto o corpo deslizava numa altura fixa.",
      },
      {
        en: "Hit reactions are now weight-aware: light creatures flinch fast and far, heavy ones barely move and take longer to settle, mini-bosses hit hard but recover quickly, and bosses stay visibly composed — instead of every non-boss sharing one identical reaction.",
        ptBR: "As reações a acerto agora consideram o peso: criaturas leves recuam rápido e longe, as pesadas quase não se mexem e demoram mais para se acomodar, mini-chefes reagem forte mas se recuperam rápido, e chefes permanecem visivelmente compostos — em vez de todo não-chefe compartilhar a mesma reação idêntica.",
      },
      {
        en: "Fixed a death-sequence desync where a large burst of simultaneous kills could make a creature's body vanish instantly instead of collapsing, and where its lingering dust/trail effects didn't fade with it.",
        ptBR: "Corrigida uma dessincronização na sequência de morte em que uma leva grande de mortes simultâneas podia fazer o corpo de uma criatura sumir instantaneamente em vez de desabar, e em que os efeitos de poeira/rastro que ainda carregava não desapareciam junto com ela.",
      },
      {
        en: "Purely visual polish — no change to HP, damage, drops, Gold, Gems, waves, or any other gameplay value.",
        ptBR: "Polimento puramente visual — nenhuma mudança em HP, dano, drops, Gold, Gemas, ondas ou qualquer outro valor de gameplay.",
      },
    ],
  },
  {
    id: "v26",
    dateIso: "2026-09-17",
    category: "FIXES",
    title: {
      en: "Impact Effects Polish — Hits, Deaths, and Footsteps Now Actually Visible",
      ptBR: "Polimento dos Efeitos de Impacto — Acertos, Mortes e Pegadas Agora Realmente Visíveis",
    },
    description: {
      en: "A follow-up pass on the material-based hit/death/footstep effects: at the game's real zoomed-out scale, the particles and footstep dust were too thin and too small to actually read next to a creature's own body and the map's detail, and one footstep dust puff was being drawn in the wrong draw order and getting painted over by the creature itself. Both are fixed — particles are thicker and a bit faster, footstep dust is bigger, lighter-toned, and correctly placed behind the creature's own silhouette, and critical hits push the same effect noticeably further (more particles, longer reach) rather than just slightly bigger. Boss entrances also get a brief ground-dust ring alongside their existing impact burst, so the arrival reads as a real landing. Everything is still the same restrained, no-gore, no-neon effects from the previous pass — this is purely about making them actually visible during real gameplay, with zero change to HP, damage, drops, or any other gameplay value.",
      ptBR: "Um polimento sobre os efeitos de acerto/morte/pegada baseados em material: na escala real e mais afastada do jogo, as partículas e a poeira das pegadas eram finas e pequenas demais para realmente aparecer perto do corpo da própria criatura e dos detalhes do mapa, e uma das pegadas estava sendo desenhada na ordem errada e ficava escondida atrás da própria criatura. Os dois problemas foram corrigidos — as partículas ficaram mais grossas e um pouco mais rápidas, a poeira das pegadas ficou maior, com um tom mais claro e posicionada corretamente atrás da silhueta da criatura, e acertos críticos agora empurram o mesmo efeito visivelmente mais longe (mais partículas, mais alcance) em vez de só um pouco maior. A entrada dos chefes também ganhou um breve anel de poeira no chão junto com o impacto que já existia, para a chegada parecer um pouso de verdade. Tudo continua com a mesma identidade contida, sem sangue e sem neon do polimento anterior — isso é puramente sobre deixar os efeitos realmente visíveis durante o jogo real, sem nenhuma mudança em HP, dano, drops ou qualquer outro valor de gameplay.",
    },
    highlights: [
      {
        en: "Material hit/death particle bursts are noticeably thicker and a bit faster across all 6 creature families — the previous pass's effects were structurally correct but too thin to read at real gameplay zoom.",
        ptBR: "Os efeitos de partículas de acerto/morte por material ficaram visivelmente mais grossos e um pouco mais rápidos nas 6 famílias de criaturas — os efeitos do polimento anterior estavam corretos na estrutura, mas finos demais para aparecer na escala real do jogo.",
      },
      {
        en: "Fixed a footstep dust puff that was being drawn behind the creature in the wrong order and getting hidden by its own (opaque) body — dust now correctly appears behind/beside the creature as it walks.",
        ptBR: "Corrigida uma pegada de poeira que era desenhada na ordem errada atrás da criatura e ficava escondida pelo próprio corpo (opaco) dela — a poeira agora aparece corretamente atrás/ao lado da criatura enquanto ela caminha.",
      },
      {
        en: "Footstep dust is bigger and lighter-toned per material, so it reads clearly against dark ground in every biome instead of blending in.",
        ptBR: "A poeira das pegadas ficou maior e com um tom mais claro por material, para aparecer claramente contra o chão escuro em todos os biomas em vez de se misturar com ele.",
      },
      {
        en: "Critical hits now visibly amplify reach and particle count on the same effect, not just a small size bump.",
        ptBR: "Acertos críticos agora amplificam visivelmente o alcance e a quantidade de partículas do mesmo efeito, não apenas um pequeno aumento de tamanho.",
      },
      {
        en: "Boss entrances add a brief ground-dust ring alongside the existing impact burst, so the arrival reads as a real landing without becoming a bigger, louder effect.",
        ptBR: "A entrada dos chefes ganhou um breve anel de poeira no chão junto ao impacto já existente, para a chegada parecer um pouso de verdade sem se tornar um efeito maior ou mais chamativo.",
      },
      {
        en: "Purely visual polish — no change to HP, damage, drops, Gold, Gems, waves, or any other gameplay value.",
        ptBR: "Polimento puramente visual — nenhuma mudança em HP, dano, drops, Gold, Gemas, ondas ou qualquer outro valor de gameplay.",
      },
    ],
  },
  {
    id: "v25",
    dateIso: "2026-09-17",
    category: "CONTENT",
    title: {
      en: "Creature Impact Overhaul — Every Hit and Death Now Reacts to What It's Made Of",
      ptBR: "Reformulação do Impacto das Criaturas — Todo Acerto e Morte Agora Reage ao Material da Criatura",
    },
    description: {
      en: "Getting hit, dying, and just walking now looks different depending on what a creature actually is. Crystal creatures spark and shatter into sharp shards; armored/stone creatures kick up dust and heavier debris; plant creatures disperse into drifting petals; charred creatures crumble into embers and ash; aquatic creatures burst into droplets with a ring of displaced water; everything else reacts with a softer, organic burst. Heavier creatures now leave a real footstep behind them as they walk — nothing for the lightest creatures, a noticeable ground impact for the heaviest and for mini-bosses and bosses — synced to their real walking speed the same way their animation already is. Bosses also get a small, controlled ground impact the instant they enter the map. None of this touches HP, damage, drops, or any other real game value — it's purely about making a hit and a kill feel like they actually happened to that specific creature.",
      ptBR: "Tomar um golpe, morrer e simplesmente andar agora parecem diferentes dependendo do que a criatura realmente é. Criaturas de cristal faíscam e se estilhaçam em fragmentos afiados; criaturas blindadas/de pedra levantam poeira e detritos mais pesados; criaturas vegetais se dispersam em pétalas flutuantes; criaturas carbonizadas desmoronam em brasas e cinzas; criaturas aquáticas explodem em gotas com um anel de água deslocada; todo o resto reage com um impacto orgânico mais suave. Criaturas mais pesadas agora deixam uma pegada real ao caminhar — quase nada para as criaturas mais leves, um impacto perceptível no chão para as mais pesadas e para mini-chefes e chefes, sincronizado com a velocidade real de caminhada do mesmo jeito que a animação já é. Chefes também ganham um pequeno impacto controlado no chão no instante em que entram no mapa. Nada disso toca em HP, dano, drops ou qualquer outro valor real do jogo — é puramente sobre fazer um acerto e uma morte parecerem que realmente aconteceram com aquela criatura específica.",
    },
    highlights: [
      {
        en: "Every creature and boss/mini-boss now has its own material identity (crystal, armored, plant, charred, organic, or aquatic) driving a distinct hit-impact and death particle effect — no more one shared burst recolored for everyone.",
        ptBR: "Toda criatura e mini-chefe/chefe agora tem sua própria identidade de material (cristal, blindado, vegetal, carbonizado, orgânico ou aquático) guiando um efeito distinto de impacto e morte — não é mais um único efeito compartilhado apenas recolorido para todos.",
      },
      {
        en: "New weight-based footstep system: light creatures leave almost no trace, heavier creatures kick up real dust (or a water ripple for aquatic ones), scaling up clearly for mini-bosses and bosses.",
        ptBR: "Novo sistema de pegadas baseado em peso: criaturas leves quase não deixam rastro, criaturas mais pesadas levantam poeira de verdade (ou uma ondulação na água para as aquáticas), aumentando claramente para mini-chefes e chefes.",
      },
      {
        en: "Critical hits now amplify the same material effect (more particles, a brief bright flash) instead of a separate, unrelated crit effect.",
        ptBR: "Acertos críticos agora amplificam o mesmo efeito do material (mais partículas, um breve clarão) em vez de um efeito de crítico separado e sem relação.",
      },
      {
        en: "Bosses get a small, controlled ground-impact burst at the instant they enter the map, alongside the existing entrance shake.",
        ptBR: "Chefes ganham um pequeno impacto controlado no chão no instante em que entram no mapa, junto com o tremor de entrada já existente.",
      },
      {
        en: "Purely visual work — no change to HP, damage, drops, Gold, Gems, waves, or any other gameplay value.",
        ptBR: "Trabalho puramente visual — nenhuma mudança em HP, dano, drops, Gold, Gemas, ondas ou qualquer outro valor de gameplay.",
      },
    ],
  },
  {
    id: "v24",
    dateIso: "2026-09-17",
    category: "CONTENT",
    title: {
      en: "Creatures Now Really Walk, Fly, and Fight — Full Movement Overhaul",
      ptBR: "As Criaturas Agora Realmente Andam, Voam e Lutam — Reformulação Completa do Movimento",
    },
    description: {
      en: "Every creature, mini-boss, and boss across all 10 biomes has been rebuilt to move like a living thing traveling the circuit instead of a picture sliding along a line. Legs alternate and push off the ground, wings actually beat and bank into turns, tails and heads follow a step behind the body on curves, and everything speeds up or slows down its own animation to match its real, current speed — a creature slowed to a crawl now looks like it's crawling instead of running in place. Bosses got their own unique way of moving (an Iron Burrower Sovereign digs forward with a body tremor, a Crystal Behemoth Prime stomps with its crystals swaying, a Leviathan Elder hauls itself with real amphibious weight), and taking damage now causes a brief, real recoil instead of just a screen flash. Deaths are no longer instant disappearances — creatures collapse, dissolve, or topple over depending on their kind, with bigger, more dramatic reactions for mini-bosses and bosses.",
      ptBR: "Toda criatura, mini-chefe e chefe dos 10 biomas foi reconstruída para se mover como algo vivo percorrendo o circuito, em vez de uma imagem deslizando por uma linha. As pernas se alternam e empurram o chão de verdade, as asas batem e inclinam o corpo nas curvas, a cauda e a cabeça acompanham o corpo com um leve atraso nas curvas, e a animação inteira acelera ou desacelera para bater com a velocidade real e atual da criatura — uma criatura lentificada até quase parar agora parece mesmo arrastando-se, em vez de continuar correndo no lugar. Os chefes ganharam seu próprio jeito único de se mover (o Perfurador de Ferro Soberano cava para frente com o corpo tremendo, o Behemoth de Cristal Primordial pisa pesado com os cristais balançando, o Leviatã Ancião se arrasta com peso anfíbio de verdade), e tomar dano agora causa um recuo breve e real em vez de só um clarão na tela. As mortes deixaram de ser um desaparecimento instantâneo — as criaturas caem, se dissolvem ou tombam dependendo do seu tipo, com reações maiores e mais dramáticas para mini-chefes e chefes.",
    },
    highlights: [
      {
        en: "All 30 regular creatures and every mini-boss/boss now use a real walking or flying cycle driven by their actual on-screen speed, not a fixed animation clock — curves are followed with a gradual, weighty turn instead of an instant snap.",
        ptBR: "As 30 criaturas comuns e todos os mini-chefes/chefes agora usam um ciclo real de caminhada ou voo guiado pela sua velocidade real na tela, não por um relógio de animação fixo — curvas são acompanhadas com uma virada gradual e com peso, em vez de um giro instantâneo.",
      },
      {
        en: "Flying creatures (Cloudfang, Sky Manta, Storm Talon, Void Bat, Cinderwing, Lunamoth, and the flying bosses) now bank into turns and beat their wings at a pace that matches how fast they're actually moving.",
        ptBR: "Criaturas voadoras (Garra-de-Nuvem, Arraia-do-Céu, Garra-da-Tempestade, Morcego do Vazio, Asa-de-Cinzas, Traça-Lunar e os chefes voadores) agora inclinam o corpo nas curvas e batem as asas num ritmo que bate com sua velocidade real.",
      },
      {
        en: "Every one of the 10 main bosses now has its own distinct way of moving (digging, dragging, prowling, stomping, slithering, and more) instead of reusing one generic walk animation.",
        ptBR: "Cada um dos 10 chefes principais agora tem seu próprio jeito distinto de se mover (cavando, arrastando, rondando, pisando pesado, deslizando e mais) em vez de reaproveitar uma única animação genérica de caminhada.",
      },
      {
        en: "New universal hit-reaction (recoil, compression, brief flash) plays on every creature type when it takes damage, and a proper death animation (collapse, dissolve, or topple) replaces the old instant vanish.",
        ptBR: "Uma nova reação de impacto universal (recuo, compressão, clarão breve) acontece em todo tipo de criatura ao tomar dano, e uma animação de morte de verdade (queda, dissolução ou tombo) substitui o antigo desaparecimento instantâneo.",
      },
      {
        en: "Purely visual work — no change to HP, damage, real movement speed, economy, drops, waves, or any other gameplay value.",
        ptBR: "Trabalho puramente visual — nenhuma mudança em HP, dano, velocidade real de movimento, economia, drops, ondas ou qualquer outro valor de gameplay.",
      },
    ],
  },
  {
    id: "v23",
    dateIso: "2026-09-16",
    category: "CONTENT",
    title: {
      en: "Premium Creature Art Pass — All 10 New Biomes Redrawn",
      ptBR: "Nova Arte Premium das Criaturas — Os 10 Novos Biomas Redesenhados",
    },
    description: {
      en: "The 30 creatures and 20 mini-boss/boss bodies added with the last 10 biomes have all been redrawn from scratch with real anatomy instead of simple shapes: layered materials (bone, stone, metal, crystal, hide, chitin, charred flesh, plant matter) that actually look different from each other, volumetric jointed limbs with visible knees and feet instead of straight lines, subtle idle breathing and swaying so nothing stands frozen, and a proper ground/flight presence (contact shadows for walkers, altitude bob and cast shadows for fliers). Every boss now clearly outgrows its own mini-boss with extra armor, horns, or growths — not just a bigger copy of the same drawing — and every creature was checked to still read correctly as a silhouette alone, so you can tell species apart by shape, not just color.",
      ptBR: "As 30 criaturas e os 20 corpos de mini-chefe/chefe adicionados com os últimos 10 biomas foram totalmente redesenhados com anatomia de verdade em vez de formas simples: materiais em camadas (osso, pedra, metal, cristal, pele, quitina, carne carbonizada, matéria vegetal) que realmente parecem diferentes entre si, membros articulados e volumétricos com joelhos e pés visíveis em vez de linhas retas, respiração e balanço sutis no estado parado para nada ficar congelado, e presença correta no chão ou no ar (sombra de contato para quem anda, oscilação de altitude e sombra projetada para quem voa). Todo chefe agora claramente supera seu próprio mini-chefe com armadura, chifres ou crescimentos extras — não é só uma cópia maior do mesmo desenho — e cada criatura foi conferida para continuar reconhecível só pela silhueta, então dá pra diferenciar as espécies pela forma, não só pela cor.",
    },
    highlights: [
      {
        en: "All 30 regular creatures across the 10 new biomes redrawn with real body parts (head, jaw, limbs, joints, tail, wings, plates, claws) matched to their biome's materials.",
        ptBR: "As 30 criaturas comuns dos 10 novos biomas foram redesenhadas com partes do corpo de verdade (cabeça, mandíbula, membros, articulações, cauda, asas, placas, garras) combinando com os materiais do seu bioma.",
      },
      {
        en: "All 10 mini-bosses and their matching main bosses got a second pass of extra anatomy, armor, or growths on the main boss so it visibly outranks its mini-boss instead of just being scaled up.",
        ptBR: "Os 10 mini-chefes e seus chefes principais correspondentes ganharam uma segunda camada de anatomia, armadura ou crescimentos extras no chefe principal, para que ele claramente supere seu mini-chefe em vez de ser apenas uma versão ampliada.",
      },
      {
        en: "Flying creatures (Gravewing, Storm Talon, Void Bat, Cinderwing, Lunamoth, Bell Wraith, and the flying bosses) now bob with altitude and cast a proper flight shadow.",
        ptBR: "Criaturas voadoras (Asa-Sepulcral, Garra-da-Tempestade, Morcego do Vazio, Asa-de-Cinzas, Traça-Lunar, Espectro do Sino e os chefes voadores) agora oscilam com a altitude e projetam uma sombra de voo de verdade.",
      },
      {
        en: "Fixed a bug where the 'New Enemy' discovery banner never actually auto-dismissed after its intended few seconds, so it could sit indefinitely over the enemy spawn point.",
        ptBR: "Corrigido um bug em que o banner de descoberta de 'Novo Inimigo' nunca fechava sozinho após os segundos previstos, podendo ficar indefinidamente sobre o ponto de surgimento dos inimigos.",
      },
      {
        en: "Purely visual work — no change to HP, damage, speed, drops, waves, Gold, Gems, Prestige, Mastery, or Specialization.",
        ptBR: "Trabalho puramente visual — nenhuma mudança em HP, dano, velocidade, drops, ondas, Gold, Gemas, Prestígio, Maestria ou Especialização.",
      },
    ],
  },
  {
    id: "v22",
    dateIso: "2026-09-16",
    category: "CONTENT",
    title: {
      en: "10 New Worlds — Dwarven Undercity, Floating Isles, Leviathan Coast, and More",
      ptBR: "10 Novos Mundos — Cidade Subterrânea dos Anões, Ilhas Flutuantes, Península dos Leviatãs e Mais",
    },
    description: {
      en: "The journey now keeps going well past the Abyss: 10 brand-new biomes (waves 131-330), each with its own scenery, lighting, and atmosphere, and each home to its own exclusive cast of creatures that never show up anywhere else — an abandoned dwarven mining city, a graveyard of ancient colossi, floating sky islands, a buried sun temple, a sea of giant crystal, a fortress built inside a bottomless chasm, an ash-covered wasteland, a nocturnal moonlit garden, a shattered gothic cathedral, and a rocky coast littered with leviathan bones. Every one of the 30 new creatures and 10 new mini-boss/boss pairs is a genuinely original design (new anatomy, new silhouette, new materials) — nothing here is a recolored or resized version of an existing enemy.",
      ptBR: "A jornada agora continua bem além do Abismo: 10 biomas totalmente novos (ondas 131-330), cada um com cenário, iluminação e atmosfera próprios, e cada um com seu próprio elenco exclusivo de criaturas que não aparecem em nenhum outro lugar — uma cidade mineradora anã abandonada, um cemitério de colossos antigos, ilhas celestes flutuantes, um templo solar soterrado, um mar de cristal gigante, uma fortaleza erguida dentro de um abismo sem fundo, um deserto de cinzas, um jardim noturno sob a lua, uma catedral gótica em ruínas e uma costa rochosa coberta de ossos de leviatãs. Cada uma das 30 novas criaturas e dos 10 novos pares de mini-chefe/chefe é um design genuinamente original (nova anatomia, nova silhueta, novos materiais) — nada aqui é uma versão recolorida ou redimensionada de um inimigo já existente.",
    },
    highlights: [
      {
        en: "10 new biomes with their own palette, lighting, and ambient particle effects (steam, ash, sea spray, luminous spores, and more), each with a distinct decoration set.",
        ptBR: "10 novos biomas com paleta, iluminação e efeitos de partículas ambientais próprios (vapor, cinzas, respingos do mar, esporos luminosos e mais), cada um com um conjunto de decorações distinto.",
      },
      {
        en: "30 new exclusive creatures (3 per biome) with hand-built anatomy and movement — including several true fliers with their own altitude bob and ground shadow.",
        ptBR: "30 novas criaturas exclusivas (3 por bioma) com anatomia e movimento próprios — incluindo diversos voadores de verdade, com seu próprio balanço de altitude e sombra no chão.",
      },
      {
        en: "10 new mini-bosses (Iron Burrower, Colossus Spawn, Aether Drake, Raithar, Crystal Behemoth, Abyssal Warden, Ashen Colossus, Moonroot Matriarch, Cathedral Abomination, Leviathan Spawn) and 10 matching main bosses — each biome's mini-boss and boss now share their own bespoke body instead of the generic Colossus look.",
        ptBR: "10 novos mini-chefes (Perfurador de Ferro, Cria do Colosso, Dragão do Éter, Raithar, Behemoth de Cristal, Guardião Abissal, Colosso Cinzento, Matriarca Raiz-da-Lua, Abominação da Catedral, Cria do Leviatã) e 10 chefes principais correspondentes — o mini-chefe e o chefe de cada bioma agora compartilham um corpo próprio, em vez do visual genérico do Colosso.",
      },
      {
        en: "Every new biome's mini-boss now always belongs to its own biome instead of the old global mini-boss rotation.",
        ptBR: "O mini-chefe de cada novo bioma agora sempre pertence ao seu próprio bioma, em vez da antiga rotação global de mini-chefes.",
      },
      {
        en: "No change to Gold, Gems, Prestige, Mastery, Specialization, or tower balance — this is new scenery and new enemies only.",
        ptBR: "Nenhuma mudança em Gold, Gemas, Prestígio, Maestria, Especialização ou balanceamento de torres — isto é apenas cenário e inimigos novos.",
      },
    ],
  },
  {
    id: "v21",
    dateIso: "2026-09-16",
    category: "SYSTEMS",
    title: {
      en: "Mastery Is Now Bought With Gold, Not Gems — Plus a Reworked Prestige",
      ptBR: "Maestria Agora é Comprada com Gold, Não Gemas — Além de um Prestígio Reformulado",
    },
    description: {
      en: "A clearer split for what each currency is for: Gold now buys and grows every bit of a tower's power, while Gems are reserved for access decisions and permanent Prestige. Tower Mastery — unlock included — is entirely Gold-funded now, and each tower's Mastery investment flavors its own signature strength a little (Ironwood leans harder into crit, Inferno into AoE and burn, Frostborn into slow and freeze, Stormcaller into chain lightning and armor penetration) instead of only ever adding flat damage. Prestige got a full pass too: its Gems cost curve is friendlier early on, Gem Shard income from boss and mini-boss kills is up, wave milestones now extend all the way to wave 500, and a handful of real milestone rewards (profile frames, a title, an exclusive tower skin, an exclusive castle skin) are now waiting at Prestige 10/20/30/50/75/100.",
      ptBR: "Uma divisão mais clara do papel de cada moeda: Gold agora compra e evolui todo o poder de uma torre, enquanto Gemas ficam reservadas para decisões de acesso e o Prestígio permanente. A Maestria de Torre — incluindo o desbloqueio — agora é totalmente financiada com Gold, e o investimento em Maestria de cada torre passa a reforçar um pouco a força de identidade dela (Ironwood aposta mais em crítico, Inferno em área e queimadura, Frostborn em lentidão e congelamento, Stormcaller em corrente elétrica e penetração de armadura) em vez de só somar dano puro. O Prestígio também recebeu uma revisão completa: a curva de custo em Gemas ficou mais amigável no início, o ganho de Gem Shards por chefes e mini-chefes aumentou, os marcos de onda agora vão até a onda 500, e um punhado de recompensas reais de marco (molduras de perfil, um título, uma skin de torre exclusiva, uma skin de castelo exclusiva) esperam agora no Prestígio 10/20/30/50/75/100.",
    },
    highlights: [
      {
        en: "Tower Mastery's one-time unlock is now Gold (no Gems spent anywhere in Mastery, ever); every level after that stays Gold too, exactly as before.",
        ptBR: "O desbloqueio único da Maestria de Torre agora é em Gold (nenhuma Gema é gasta em Maestria, em nenhum momento); todo nível seguinte continua em Gold, como antes.",
      },
      {
        en: "Specialization is untouched: path unlock still costs 500 Gems, switching paths still costs 200 Gems, and every level within a path stays Gold-funded.",
        ptBR: "Especialização não mudou: desbloquear um caminho ainda custa 500 Gemas, trocar de caminho ainda custa 200 Gemas, e todo nível dentro de um caminho continua sendo pago em Gold.",
      },
      {
        en: "Gem Shards from boss and mini-boss kills are up from 1 to 2 each, and the one-time wave-milestone bonus now extends out to wave 500 instead of stopping at 130.",
        ptBR: "Gem Shards de chefes e mini-chefes subiram de 1 para 2 cada, e o bônus único de marco de onda agora se estende até a onda 500 em vez de parar na 130.",
      },
      {
        en: "Prestige's next-level cost curve is gentler at low levels (Prestige 10 now costs 20 Gems instead of ~400) while staying a genuine long-term goal at high levels.",
        ptBR: "A curva de custo do próximo nível de Prestígio ficou mais suave nos níveis baixos (Prestígio 10 agora custa 20 Gemas em vez de ~400), mantendo-se uma meta real de longo prazo nos níveis altos.",
      },
      {
        en: "New permanent Prestige rewards: bronze/silver profile frames at 10/20, a title at 30, an exclusive Tower Skin at 50, a special effect at 75, and an exclusive Castle Skin plus the top title at 100.",
        ptBR: "Novas recompensas permanentes de Prestígio: molduras de perfil bronze/prata em 10/20, um título em 30, uma Skin de Torre exclusiva em 50, um efeito especial em 75, e uma Skin de Castelo exclusiva mais o título máximo em 100.",
      },
      {
        en: "The Prestige panel now also shows your current Gems, a progress bar toward the next level, and every milestone reward you've earned or are working toward.",
        ptBR: "O painel de Prestígio agora também mostra suas Gemas atuais, uma barra de progresso até o próximo nível, e cada recompensa de marco já conquistada ou em andamento.",
      },
    ],
  },
  {
    id: "v20",
    dateIso: "2026-09-16",
    category: "ITEMS",
    title: {
      en: "Crown of the Hollow King Gets Its Own Real Artwork",
      ptBR: "Coroa do Rei Oco Ganha Arte Própria Real",
    },
    description: {
      en: "The game's single Mythic item, Crown of the Hollow King, now shows its own real picture instead of the generic Amulet icon: a corrupted royal crown of dark, gothic spikes and ornamental filigree, cracked open at its front — the most elaborate item in the game, fitting the rarest drop in the game (0.10% drop weight). With this, every one of Hordenova's 4 fully-identified items (Mosswood Charm, Hollow Sigil, Warden's Eye, and now Crown of the Hollow King) has its own distinct visual identity everywhere it can appear: Inventory, tooltip, item details, and the Marketplace.",
      ptBR: "O único item Mítico do jogo, a Coroa do Rei Oco, agora mostra sua própria imagem real em vez do ícone genérico de Amuleto: uma coroa real corrompida, com espinhos góticos escuros e filigrana ornamental, rachada na frente — o item mais elaborado do jogo, à altura do drop mais raro do jogo (peso de 0.10% na drop table). Com isso, todos os 4 itens de HORDENOVA com identidade totalmente definida (Amuleto do Bosque Musgoso, Sigilo Oco, Olho do Guardião e agora a Coroa do Rei Oco) têm identidade visual própria em todo lugar onde podem aparecer: Inventário, tooltip, detalhes do item e Marketplace.",
    },
    highlights: [
      {
        en: "Fourth and final item, for now, to use the per-item art pipeline — no new code was needed, just the artwork itself.",
        ptBR: "Quarto e último item, por enquanto, a usar o pipeline de arte por item — não foi preciso nenhum código novo, só a arte em si.",
      },
      {
        en: "Rarity presentation (the colored border and glow) is still applied by the interface around the artwork, never baked into the picture itself.",
        ptBR: "A apresentação de raridade (borda e brilho coloridos) continua sendo aplicada pela interface ao redor da arte, nunca embutida na própria imagem.",
      },
      {
        en: "Nothing about the item's rarity, effect, drop chance, or tradability changed — purely a visual upgrade.",
        ptBR: "Nada sobre a raridade, efeito, chance de drop ou negociabilidade do item mudou — puramente uma melhoria visual.",
      },
    ],
  },
  {
    id: "v19",
    dateIso: "2026-09-16",
    category: "ITEMS",
    title: {
      en: "Warden's Eye Gets Its Own Real Artwork — All 3 Amulets Now Complete",
      ptBR: "Olho do Guardião Ganha Arte Própria Real — Os 3 Amuletos Agora Estão Completos",
    },
    description: {
      en: "Warden's Eye now shows its own real picture instead of the generic Amulet icon: an ornate relic built around a supernatural eye, set in dark engraved metal with an elaborate chain — the most striking of the three amulets, fitting its Legendary rarity. With this, all 3 confirmed amulets (Mosswood Charm, Hollow Sigil, Warden's Eye) now have a fully distinct visual identity everywhere they appear: Inventory, tooltip, item details, and the Marketplace.",
      ptBR: "O Olho do Guardião agora mostra sua própria imagem real em vez do ícone genérico de Amuleto: um relicário ornamentado construído em torno de um olho sobrenatural, cravado em metal escuro gravado com uma corrente elaborada — o mais impressionante dos três amuletos, à altura de sua raridade Lendária. Com isso, os 3 amuletos confirmados (Amuleto do Bosque Musgoso, Sigilo Oco, Olho do Guardião) agora têm identidade visual totalmente própria em todo lugar onde aparecem: Inventário, tooltip, detalhes do item e Marketplace.",
    },
    highlights: [
      {
        en: "Third and final confirmed amulet to use the per-item art pipeline — no new code was needed, just the artwork itself.",
        ptBR: "Terceiro e último amuleto confirmado a usar o pipeline de arte por item — não foi preciso nenhum código novo, só a arte em si.",
      },
      {
        en: "Rarity presentation (the colored border and glow) is still applied by the interface around the artwork, never baked into the picture itself.",
        ptBR: "A apresentação de raridade (borda e brilho coloridos) continua sendo aplicada pela interface ao redor da arte, nunca embutida na própria imagem.",
      },
      {
        en: "The game's single Mythic item, Crown of the Hollow King, is the next one still using a generic icon while its own artwork is prepared — nothing about its rarity, effects, or how it works has changed.",
        ptBR: "O único item Mítico do jogo, a Coroa do Rei Oco, é o próximo ainda usando um ícone genérico enquanto sua própria arte é preparada — nada sobre sua raridade, efeitos ou funcionamento mudou.",
      },
    ],
  },
  {
    id: "v18",
    dateIso: "2026-09-16",
    category: "ITEMS",
    title: {
      en: "Hollow Sigil Gets Its Own Real Artwork",
      ptBR: "Sigilo Oco Ganha Arte Própria Real",
    },
    description: {
      en: "Hollow Sigil now shows its own real picture instead of the generic Amulet icon: an aged black metal ring with a hollowed-out, vacant center and engraved ancient markings — visually distinct from Mosswood Charm's pendant, exactly as its sinister, hollow theme describes. The same picture now appears everywhere the item shows up: Inventory, its tooltip, the item details view, and the Marketplace.",
      ptBR: "O Sigilo Oco agora mostra sua própria imagem real em vez do ícone genérico de Amuleto: um anel de metal negro envelhecido com um centro vazio e oco, e marcações antigas gravadas — visualmente bem diferente do pingente do Amuleto do Bosque Musgoso, exatamente como seu tema sombrio e vazio sempre sugeriu. A mesma imagem agora aparece em todo lugar onde o item aparece: Inventário, tooltip, tela de detalhes do item e Marketplace.",
    },
    highlights: [
      {
        en: "Second item to use the per-item art pipeline introduced for Mosswood Charm — no new code was needed, just the artwork itself.",
        ptBR: "Segundo item a usar o pipeline de arte por item introduzido com o Amuleto do Bosque Musgoso — não foi preciso nenhum código novo, só a arte em si.",
      },
      {
        en: "Rarity presentation (the colored border and glow) is still applied by the interface around the artwork, never baked into the picture itself.",
        ptBR: "A apresentação de raridade (borda e brilho coloridos) continua sendo aplicada pela interface ao redor da arte, nunca embutida na própria imagem.",
      },
      {
        en: "Warden's Eye still uses the generic Amulet icon for now, until its own artwork is ready — nothing about its rarity, effects, or how it works has changed.",
        ptBR: "Olho do Guardião ainda usa o ícone genérico de Amuleto por enquanto, até que sua própria arte fique pronta — nada sobre sua raridade, efeitos ou funcionamento mudou.",
      },
    ],
  },
  {
    id: "v17",
    dateIso: "2026-09-16",
    category: "ITEMS",
    title: {
      en: "Mosswood Charm Gets Its Own Real Artwork",
      ptBR: "Amuleto do Bosque Musgoso Ganha Arte Própria Real",
    },
    description: {
      en: "Mosswood Charm is the first item in Hordenova to show a real, hand-crafted picture of itself instead of a generic category icon — an aged bronze pendant wrapped in moss around a glowing green core, exactly as its lore describes. The same picture now appears everywhere the item shows up: Inventory, its tooltip, the item details view, and the Marketplace.",
      ptBR: "O Amuleto do Bosque Musgoso é o primeiro item de HORDENOVA a mostrar uma imagem real e única de si mesmo, em vez de um ícone genérico de categoria — um pingente de bronze envelhecido, envolto em musgo, com um núcleo verde brilhante no centro, exatamente como sua descrição sempre disse. A mesma imagem agora aparece em todo lugar onde o item aparece: Inventário, tooltip, tela de detalhes do item e Marketplace.",
    },
    highlights: [
      {
        en: "New per-item art pipeline: each item can now carry its own unique picture, resolved through a single registry so it shows up correctly everywhere at once — no more separate wiring per screen.",
        ptBR: "Novo pipeline de arte por item: cada item agora pode ter sua própria imagem única, resolvida por um único registro, de forma que ela apareça corretamente em todo lugar de uma vez — sem precisar conectar tela por tela.",
      },
      {
        en: "Rarity presentation (the colored border and glow) is still applied by the interface around the artwork, never baked into the picture itself — so the same image reads correctly at every rarity treatment.",
        ptBR: "A apresentação de raridade (borda e brilho coloridos) continua sendo aplicada pela interface ao redor da arte, nunca embutida na própria imagem — então a mesma imagem funciona corretamente em qualquer tratamento de raridade.",
      },
      {
        en: "Hollow Sigil and Warden's Eye still use the generic Amulet icon for now, until their own artwork is ready — nothing about their rarity, effects, or how they work has changed.",
        ptBR: "Sigilo Oco e Olho do Guardião ainda usam o ícone genérico de Amuleto por enquanto, até que suas próprias artes fiquem prontas — nada sobre a raridade, efeitos ou funcionamento deles mudou.",
      },
    ],
  },
  {
    id: "v16",
    dateIso: "2026-09-15",
    category: "ITEMS",
    title: {
      en: "Amulets Are Now Real Items",
      ptBR: "Amuletos Agora São Itens Reais",
    },
    description: {
      en: "Mosswood Charm, Hollow Sigil, and Warden's Eye now have their own dedicated Amulet identity throughout the game instead of being lumped in with generic relics and artifacts: a proper icon, a rarity-colored border and glow, and a real hover tooltip everywhere an item can appear.",
      ptBR: "Amuleto do Bosque Musgoso, Sigilo Oco e Olho do Guardião agora têm identidade própria de Amuleto em todo o jogo, em vez de ficarem misturados com relíquias e artefatos genéricos: um ícone dedicado, borda e brilho na cor da raridade, e uma tooltip real ao passar o mouse em qualquer lugar onde um item apareça.",
    },
    highlights: [
      {
        en: "New hand-drawn Amulet icon (a cord loop over a faceted pendant) distinguishes amulets from every other item category at a glance — in the Inventory grid, the item details view, the boss-drop reward popup, tower equipment slots, and the Marketplace.",
        ptBR: "Novo ícone desenhado à mão para Amuleto (um laço de cordão sobre um pingente facetado) distingue amuletos de qualquer outra categoria à primeira vista — na grade do Inventário, na tela de detalhes do item, no popup de recompensa de drop de Boss, nos slots de equipamento das torres e no Marketplace.",
      },
      {
        en: "The Inventory now has a category filter row (All / Amulet / Material / etc.) that appears automatically once you own items from more than one category, so amulets are easy to find at a glance.",
        ptBR: "O Inventário agora tem uma linha de filtro por categoria (Todos / Amuleto / Material / etc.) que aparece automaticamente assim que você possui itens de mais de uma categoria, deixando os amuletos fáceis de encontrar.",
      },
      {
        en: "Hovering any item tile now shows an instant tooltip with its icon, name, rarity, type, description, real effects, and which Boss it drops from — no click required.",
        ptBR: "Passar o mouse sobre qualquer item agora mostra uma tooltip instantânea com ícone, nome, raridade, tipo, descrição, efeitos reais e de qual Boss ele cai — sem precisar clicar.",
      },
      {
        en: "Purely a presentation and categorization upgrade: no amulet's rarity, effect, drop rate, or tradability changed, and equipping/trading them works exactly as before.",
        ptBR: "Uma melhoria puramente de apresentação e categorização: nenhuma raridade, efeito, chance de drop ou negociabilidade de amuleto mudou, e equipar/negociar continua funcionando exatamente como antes.",
      },
    ],
  },
  {
    id: "v15",
    dateIso: "2026-09-15",
    category: "SYSTEMS",
    title: {
      en: "New: Marketplace — Player Auction House",
      ptBR: "Novo: Marketplace — Casa de Leilões",
    },
    description: {
      en: "A new Marketplace page joins Home/Season/Ranking/Wiki/Novidades in the top navigation: list a tradable item for auction, set your own minimum bid, choose a duration, and let bidding decide the real price. Anti-sniping protects a close finish, and every listed item is locked (unequippable, excluded from Fusion) until its auction ends.",
      ptBR: "Uma nova página de Marketplace se junta a Home/Season/Ranking/Wiki/Novidades na navegação superior: liste um item negociável em leilão, defina seu próprio lance mínimo, escolha uma duração, e deixe os lances decidirem o preço real. Anti-sniping protege um final disputado, e todo item listado fica bloqueado (não pode ser equipado nem entrar em Fusão) até o leilão encerrar.",
    },
    highlights: [
      {
        en: "Create Auction: pick a tradable item, set a minimum bid (never below a real, rarity-based floor), choose 12h/24h/48h/72h, and pay a small Gems listing fee — never refunded, even if nobody bids.",
        ptBR: "Criar Leilão: escolha um item negociável, defina um lance mínimo (nunca abaixo de um piso real baseado em raridade), escolha 12h/24h/48h/72h, e pague uma pequena taxa de listagem em Gemas — nunca devolvida, mesmo se ninguém der lance.",
      },
      {
        en: "Featured Auctions, filters (rarity/category), search, and sort (ending soon / highest / lowest / most contested / most recent) on the Browse tab; My Market tracks every listing you've ever created, permanently.",
        ptBR: "Leilões em Destaque, filtros (raridade/categoria), busca e ordenação (encerrando em breve / maior / menor / mais disputado / mais recente) na aba Explorar; Meu Mercado guarda permanentemente todos os leilões que você já criou.",
      },
      {
        en: "Item detail shows origin Boss, drop chance, bid history, and real Price History (average/median/lowest/highest) sourced only from sales that actually happened in your save — nothing invented.",
        ptBR: "O detalhe do item mostra o Boss de origem, chance de drop, histórico de lances e um Histórico de Preços real (média/mediana/menor/maior) baseado apenas em vendas que realmente aconteceram no seu save — nada inventado.",
      },
      {
        en: "Honest about today's limits: HORDENOVA has no live multiplayer server yet, so bidding uses a clearly labeled local demonstration identity — never a fabricated other player — while the underlying auction engine (bids, outbid handling, anti-sniping, atomic settlement) is fully real and server-ready.",
        ptBR: "Honesto sobre os limites de hoje: HORDENOVA ainda não tem um servidor multiplayer real, então os lances usam uma identidade de demonstração local claramente rotulada — nunca um jogador falso inventado — enquanto o motor de leilão por trás (lances, superação, anti-sniping, liquidação atômica) é totalmente real e pronto para um servidor.",
      },
    ],
  },
  {
    id: "v14",
    dateIso: "2026-09-15",
    category: "SYSTEMS",
    title: {
      en: "Automatic Changelog System",
      ptBR: "Sistema de Changelog Automático",
    },
    description: {
      en: "Rebuilt how Novidades works end to end: every update now reads like a real changelog entry (title, category, plain description, bullet highlights), and it is now standard practice for every validated change going forward to add its own entry here as part of finishing the work — no separate reminder needed.",
      ptBR: "Reconstruído o funcionamento da tela de Novidades de ponta a ponta: cada atualização agora aparece como uma entrada de changelog de verdade (título, categoria, descrição clara, destaques em tópicos), e agora é prática padrão que toda alteração validada adicione sua própria entrada aqui como parte da conclusão do trabalho — sem precisar de lembrete separado.",
    },
    highlights: [
      {
        en: "Each entry now shows a short title, a category, a plain-language description and a bullet list of what actually changed for the player — closer to a commercial game's patch notes than a flat list of one-line items.",
        ptBR: "Cada entrada agora mostra um título curto, uma categoria, uma descrição em linguagem clara e uma lista de tópicos com o que realmente mudou para o jogador — mais parecido com o changelog de um jogo comercial do que uma lista simples de itens de uma linha.",
      },
      {
        en: "All entry text (English and Portuguese) now lives in exactly one file (src/config/patchNotes.ts) — adding a new entry no longer means touching three separate files.",
        ptBR: "Todo o texto das entradas (inglês e português) agora vive em exatamente um arquivo (src/config/patchNotes.ts) — adicionar uma nova entrada não exige mais mexer em três arquivos separados.",
      },
      {
        en: "Several related changes from the same piece of work are grouped into ONE entry instead of many small ones, and nothing publishes until the work behind it is implemented, tested and validated.",
        ptBR: "Várias mudanças relacionadas vindas do mesmo trabalho são agrupadas em UMA entrada em vez de várias pequenas, e nada é publicado até que o trabalho por trás dela esteja implementado, testado e validado.",
      },
    ],
  },
  {
    id: "v13",
    dateIso: "2026-09-09",
    category: "BALANCE",
    title: {
      en: "Difficulty Tuning & Testing Tools",
      ptBR: "Ajuste de Dificuldade e Ferramentas de Teste",
    },
    description: {
      en: "Enemy difficulty now factors in a small, bounded read of your own account's real strength, and testers got a manual way to reset Season progress for a clean start.",
      ptBR: "A dificuldade dos inimigos agora leva em conta uma leitura pequena e limitada da força real da sua própria conta, e testadores ganharam uma forma manual de resetar a progressão da Season para um início limpo.",
    },
    highlights: [
      {
        en: "Normal and Elite enemy HP now factors in your account's real strength (Tower Levels, Mastery, active Specializations) on top of the usual per-wave curve — never touches Boss/Mini-Boss HP, never becomes a combat bonus, never affects rewards.",
        ptBR: "O HP dos inimigos normais e Elite agora leva em conta a força real da sua conta (Níveis de Torre, Maestria, Especializações ativas) além da curva normal por onda — nunca afeta HP de Boss/Mini-Boss, nunca vira bônus de combate, nunca afeta recompensas.",
      },
      {
        en: "Added a manual \"Reset Season Progress\" option on the Season screen for testers — zeroes Best Wave, current wave, Tower/Mastery/Specialization Levels and Gold. Gems, permanent unlocks, skins, achievements and Prestige are never touched, and it always asks for confirmation first.",
        ptBR: "Adicionada a opção manual \"Resetar Progressão da Season\" na tela de Season para testadores — zera Best Wave, wave atual, Níveis de Torre/Maestria/Especialização e Gold. Gems, desbloqueios permanentes, skins, conquistas e Prestígio nunca são afetados, e sempre pede confirmação antes.",
      },
    ],
  },
  {
    id: "v12",
    dateIso: "2026-09-09",
    category: "ITEMS",
    title: {
      en: "Equipment Slot Costs, Item Fusion & Phase Display",
      ptBR: "Custo dos Slots de Equipamento, Fusão de Itens e Exibição de Fase",
    },
    description: {
      en: "Equipment Slots got a real Gem cost, Item Fusion arrived in the Inventory, and the HUD now shows your progress as Phase/Wave for easier reading.",
      ptBR: "Os Slots de Equipamento ganharam um custo real em Gemas, a Fusão de Itens chegou ao Inventário, e o HUD agora mostra seu progresso como Fase/Onda para facilitar a leitura.",
    },
    highlights: [
      {
        en: "The HUD now shows progress as \"PHASE X — WAVE Y\" (waves 1-10 per Phase) as the primary readout, with the real global wave kept as secondary info — no change to any difficulty or reward formula.",
        ptBR: "O HUD agora mostra o progresso como \"FASE X — ONDA Y\" (ondas 1-10 por Fase) como informação principal, com a onda global real mantida como informação secundária — sem mudança em fórmula de dificuldade ou recompensa.",
      },
      {
        en: "Tower Equipment Slots now have a real unlock cost: Slot 1 stays free, Slot 2 costs 250 Gems, Slot 3 costs 500 Gems — a one-time, permanent purchase per tower type that a Season Reset never undoes.",
        ptBR: "Os Slots de Equipamento das torres agora têm um custo real de desbloqueio: o Slot 1 continua gratuito, o Slot 2 custa 250 Gemas, o Slot 3 custa 500 Gemas — uma compra única e permanente por tipo de torre que um Reset de Season nunca desfaz.",
      },
      {
        en: "Added Item Fusion to the Inventory: combine 3 items of the same rarity for a chance at 1 item of the next tier (40% at Common, dropping to 0.25% at Legendary). Failure destroys the 3 items with no compensation.",
        ptBR: "Adicionada a Fusão de Itens no Inventário: combine 3 itens da mesma raridade por uma chance de obter 1 item da raridade seguinte (40% em Comum, caindo até 0,25% em Lendário). A falha destrói os 3 itens sem compensação.",
      },
    ],
  },
  {
    id: "v11",
    dateIso: "2026-09-09",
    category: "BOSSES",
    title: {
      en: "Fix — Mini-Boss Enrage",
      ptBR: "Correção — Enfurecimento de Mini-Chefes",
    },
    description: {
      en: "Only Berserker-type Mini-Bosses could ever become Enraged. Every Mini-Boss now enrages below 30% HP, same as a Boss.",
      ptBR: "Apenas Mini-Chefes do tipo Berserker conseguiam entrar em Enfurecido. Agora todo Mini-Chefe entra em Enfurecido abaixo de 30% de HP, igual aos Chefes.",
    },
    highlights: [
      {
        en: "Every Mini-Boss now correctly gains the Enraged Shield too (20% damage reduction) the moment it enrages.",
        ptBR: "Todo Mini-Chefe agora recebe corretamente o Escudo do Enfurecido (20% de redução de dano) no momento em que entra em Enfurecido.",
      },
    ],
  },
  {
    id: "v10",
    dateIso: "2026-09-09",
    category: "BOSSES",
    title: {
      en: "New — Enraged Shield",
      ptBR: "Novo — Escudo do Enfurecido",
    },
    description: {
      en: "Bosses and Mini-Bosses now gain a defensive Shield while Enraged, with a clear visual that disappears the instant Enraged ends.",
      ptBR: "Chefes e Mini-Chefes agora recebem um Escudo defensivo enquanto Enfurecidos, com um efeito visual claro que desaparece assim que o Enfurecido termina.",
    },
    highlights: [
      {
        en: "Bosses take 30% less damage and Mini-Bosses take 20% less damage while Enraged — shown as a ring around the enemy plus a shield-tinted HP bar border.",
        ptBR: "Chefes recebem 30% menos dano e Mini-Chefes 20% menos dano enquanto Enfurecidos — mostrado com um anel ao redor do inimigo e uma borda especial na barra de vida.",
      },
    ],
  },
  {
    id: "v9",
    dateIso: "2026-09-08",
    category: "INTERFACE",
    title: {
      en: "Prestige Detail in Inventory",
      ptBR: "Detalhes de Prestígio no Inventário",
    },
    description: {
      en: "The Inventory's Stats tab now shows Prestige in full detail — current benefits, the next level's cost and gain, and a complete progression list.",
      ptBR: "A aba de Estatísticas do Inventário agora mostra o Prestígio em detalhe completo — benefícios atuais, custo e ganho do próximo nível, e uma lista completa de progressão.",
    },
    highlights: [
      {
        en: "All figures are computed live from the real system — no new bonuses or price changes.",
        ptBR: "Todos os valores são calculados ao vivo pelo sistema real — sem novos bônus ou mudanças de preço.",
      },
    ],
  },
  {
    id: "v8",
    dateIso: "2026-09-08",
    category: "BALANCE",
    title: {
      en: "Balance — Gem Shard Rate",
      ptBR: "Balanceamento — Taxa de Fragmentos de Gema",
    },
    description: {
      en: "Adjusted how many Gem Shards a Boss or Mini-Boss kill grants to a healthier long-term rate for an infinite game.",
      ptBR: "Ajustada a quantidade de Fragmentos de Gema concedida ao derrotar Chefes e Mini-Chefes para uma taxa mais saudável no longo prazo de um jogo infinito.",
    },
    highlights: [
      {
        en: "The conversion itself stays unchanged: 10 Shards = 1 Gem.",
        ptBR: "A conversão em si continua a mesma: 10 Fragmentos = 1 Gema.",
      },
    ],
  },
  {
    id: "v7",
    dateIso: "2026-09-08",
    category: "TOWERS",
    title: {
      en: "Balance — Ironwood Executioner",
      ptBR: "Balanceamento — Ironwood Executioner",
    },
    description: {
      en: "Another fine-tuning pass on the Ironwood Executioner path: its edge against bosses is now more in line with the other Ironwood paths.",
      ptBR: "Novo ajuste fino no caminho Executioner do Ironwood: sua vantagem contra chefes agora fica mais alinhada com os outros caminhos do Ironwood.",
    },
    highlights: [
      {
        en: "Keeps the Executioner's boss-specialist identity without trivializing boss fights (Breaker/Vanguard paths untouched).",
        ptBR: "Mantém a identidade de especialista em chefes do Executioner sem tornar as lutas contra chefes triviais (caminhos Breaker/Vanguard não foram alterados).",
      },
    ],
  },
  {
    id: "v6",
    dateIso: "2026-09-08",
    category: "TOWERS",
    title: {
      en: "Tower Repositioning, Equipment Slots & Fixes",
      ptBR: "Reposicionamento de Torres, Slots de Equipamento e Correções",
    },
    description: {
      en: "You can now move a built tower to a different spot, towers gained 3 Equipment Slots, castle damage now scales with wave progress, and a couple of bugs were fixed.",
      ptBR: "Agora é possível mover uma torre já construída para outro espaço, as torres ganharam 3 Slots de Equipamento, o dano ao castelo agora escala com o progresso das waves, e alguns bugs foram corrigidos.",
    },
    highlights: [
      {
        en: "Fixed \"Switch Specialization\" not appearing in a tower's info panel once you owned 2+ specialization paths for that tower type — the action always worked, it just wasn't showing up.",
        ptBR: "Corrigido \"Trocar Especialização\" não aparecendo no painel da torre quando você já possuía 2 ou mais caminhos de especialização para aquele tipo — a ação sempre funcionou, apenas não estava sendo exibida.",
      },
      {
        en: "Rebalanced the Ironwood Executioner's boss-damage bonus so it stops compounding without limit at very high specialization levels.",
        ptBR: "Rebalanceado o bônus de dano contra chefes do Executioner do Ironwood para parar de crescer sem limite em níveis de especialização muito altos.",
      },
      {
        en: "Castle damage from an enemy reaching your base is now a percentage of the Castle's own max HP (10% Normal / 25% Mini-Boss / 50% Boss) that grows smoothly with wave progression, instead of a fixed number.",
        ptBR: "O dano ao Castelo quando um inimigo alcança sua base agora é uma porcentagem do HP máximo do próprio Castelo (10% Normal / 25% Mini-Chefe / 50% Chefe) que cresce suavemente com o progresso das waves, em vez de um número fixo.",
      },
      {
        en: "You can now move an already-built tower to a different building spot — 1 free move per day, 200 Gems for additional moves the same day. Moving onto another tower's spot swaps the two.",
        ptBR: "Agora você pode mover uma torre já construída para outro espaço de construção — 1 movimento grátis por dia, 200 Gems para movimentos adicionais no mesmo dia. Mover para o espaço de outra torre troca as duas de lugar.",
      },
      {
        en: "Towers now have 3 Equipment Slots where you can equip items you already own — the foundation for future rare Boss-dropped gear. Equipping doesn't change combat power yet.",
        ptBR: "Torres agora têm 3 Slots de Equipamento onde você pode equipar itens que já possui — a base para futuros equipamentos raros dropados por chefes. Equipar ainda não altera o poder de combate.",
      },
    ],
  },
  {
    id: "v5",
    dateIso: "2026-09-05",
    category: "INTERFACE",
    title: {
      en: "Home Redesign, Ranking & Season Overview",
      ptBR: "Redesenho da Home, Ranking e Visão Geral da Season",
    },
    description: {
      en: "Home got a real top navigation bar with live teasers, a new Ranking screen arrived, the Season screen got richer, and a few fixes landed.",
      ptBR: "A Home ganhou uma navegação superior real com resumos ao vivo, uma nova tela de Ranking chegou, a tela de Season ficou mais rica, e algumas correções foram feitas.",
    },
    highlights: [
      {
        en: "Home now has a real top navigation bar (Play/Season/Ranking/Wiki/News) and a portal section below the hero with live Season, Ranking, Wiki and News teasers.",
        ptBR: "A Home agora tem uma navegação superior real (Jogar/Season/Ranking/Wiki/Novidades) e uma seção de portal abaixo do hero com resumos ao vivo de Season, Ranking, Wiki e Novidades.",
      },
      {
        en: "Added a dedicated Ranking screen showing your own Season Score and Prestige — honestly marked as unavailable without a server, never a fabricated leaderboard.",
        ptBR: "Adicionada uma tela de Ranking dedicada mostrando seu próprio Season Score e Prestígio — marcada honestamente como indisponível sem servidor, nunca um ranking fabricado.",
      },
      {
        en: "The Season screen now shows Season Score, Bosses Defeated, Best Phase, a season-progress bar, and your Prestige tier.",
        ptBR: "A tela de Season agora mostra Season Score, Chefes Derrotados, Melhor Fase, uma barra de progresso da season e seu tier de Prestígio.",
      },
      {
        en: "Rebuilt the Home ambient music with richer harmonics and fixed an audible click/pop when it stopped or was muted.",
        ptBR: "Reconstruído o pad ambiente da Home com harmônicos mais ricos e corrigido um clique/estalo audível ao parar ou mutar a música.",
      },
      {
        en: "Runner, Brute and Shieldbearer were rebuilt with real anatomy (jointed legs, arms, a head) instead of a bare triangle/ellipse/shield-polygon shape.",
        ptBR: "Runner, Brute e Shieldbearer foram reconstruídos com anatomia real (pernas articuladas, braços, cabeça) em vez de um triângulo/elipse/polígono de escudo genérico.",
      },
      {
        en: "Fixed the phase name showing as a raw, untranslated key during the post-wave-130 boss rotation.",
        ptBR: "Corrigido o nome da fase aparecendo como uma chave crua e não traduzida durante a rotação de chefes pós-wave-130.",
      },
    ],
  },
  {
    id: "v4",
    dateIso: "2026-09-04",
    category: "SYSTEMS",
    title: {
      en: "Home, Wiki, Novidades & Several Fixes",
      ptBR: "Home, Wiki, Novidades e Várias Correções",
    },
    description: {
      en: "Added a proper Home screen with a real Wiki built from the game's own data and this Novidades screen, plus a batch of bug fixes and small interface improvements.",
      ptBR: "Adicionada uma Home de verdade com uma Wiki real construída a partir dos dados do próprio jogo e esta tela de Novidades, além de um lote de correções de bugs e pequenas melhorias de interface.",
    },
    highlights: [
      {
        en: "The wave-milestone Roulette no longer grants its reward automatically — it now waits, visibly, until you actually spin it. Fixed Castle HP silently increasing without an actual Roulette win behind it.",
        ptBR: "A Roleta de marco de onda não concede mais sua recompensa automaticamente — agora ela espera, de forma visível, até você realmente girar. Corrigido o HP do Castelo aumentando silenciosamente sem uma vitória real na Roleta.",
      },
      {
        en: "The Gem Shard conversion button now correctly disables when you don't have enough Shards to convert.",
        ptBR: "O botão de conversão de Fragmentos de Gema agora desativa corretamente quando você não tem Fragmentos suficientes para converter.",
      },
      {
        en: "Bosses and Mini-Bosses can no longer be frozen or slowed indefinitely — crowd control now has real, tiered resistance that recovers over time.",
        ptBR: "Chefes e Mini-Chefes não podem mais ser congelados ou desacelerados indefinidamente — o controle de grupo agora tem uma resistência real e escalonada que se recupera com o tempo.",
      },
      {
        en: "Every enemy, including Elites and Mini-Bosses, now shows a real HP bar, and shows a distinct movement effect per archetype (dust, speed trail, wisp, trailing shadow).",
        ptBR: "Todo inimigo, incluindo Elites e Mini-Chefes, agora mostra uma barra de HP real, e mostra um efeito de movimento distinto por arquétipo (poeira, rastro de velocidade, névoa, sombra arrastada).",
      },
      {
        en: "Tower build slots can no longer overlap — a structural minimum-spacing rule now guarantees it.",
        ptBR: "As posições de construção de torres não podem mais se sobrepor — uma regra estrutural de espaçamento mínimo agora garante isso.",
      },
      {
        en: "Fixed a Regenerator Mini-Boss's healing being able to fully cancel out weak sustained fire, making its HP look permanently stuck.",
        ptBR: "Corrigido um Mini-Chefe Regenerador cuja cura conseguia cancelar completamente um fogo sustentado fraco, fazendo seu HP parecer permanentemente travado.",
      },
      {
        en: "Gems and Gem Shards are now shown as two clearly separate stats — a Gem Shard reward can no longer be misread as a Gem reward.",
        ptBR: "Gemas e Fragmentos de Gema agora são exibidos como duas estatísticas claramente separadas — uma recompensa de Fragmento não pode mais ser confundida com uma recompensa de Gema.",
      },
    ],
  },
  {
    id: "v3",
    dateIso: null,
    category: "SYSTEMS",
    title: {
      en: "Sound Effects, Attack VFX & Castle Skins",
      ptBR: "Efeitos Sonoros, VFX de Ataque e Skins de Castelo",
    },
    description: {
      en: "Added a full sound-effects system, rebuilt every tower's attack visuals into a real sequence, added cosmetic Castle Skins, and fixed a couple of long-standing bugs.",
      ptBR: "Adicionado um sistema completo de efeitos sonoros, reconstruído o visual de ataque de cada torre em uma sequência real, adicionadas Skins de Castelo cosméticas, e corrigidos alguns bugs antigos.",
    },
    highlights: [
      {
        en: "Added a full sound-effects system, with volume and mute controls.",
        ptBR: "Adicionado um sistema completo de efeitos sonoros, com controles de volume e mudo.",
      },
      {
        en: "Rebuilt each tower's attack visuals into a distinct anticipation/charge/impact sequence instead of one generic effect.",
        ptBR: "Reconstruído o visual de ataque de cada torre em uma sequência distinta de antecipação/carga/impacto, em vez de um efeito genérico único.",
      },
      {
        en: "Added Castle Skins — purely cosmetic, never affecting HP or combat.",
        ptBR: "Adicionadas Skins de Castelo — puramente cosméticas, nunca afetando HP ou combate.",
      },
      {
        en: "Fixed Gold piling up with nothing left to spend it on once towers were fully upgraded.",
        ptBR: "Corrigido o Ouro se acumulando sem nada mais para gastar após as torres serem totalmente melhoradas.",
      },
      {
        en: "Fixed Frostborn's Freeze effect being able to lock an enemy in place indefinitely under certain conditions.",
        ptBR: "Corrigido o efeito de Congelamento do Frostborn podendo travar um inimigo no lugar indefinidamente em certas condições.",
      },
    ],
  },
  {
    id: "v2",
    dateIso: null,
    category: "SYSTEMS",
    title: {
      en: "Persistent Progression, Items, Ascension & More",
      ptBR: "Progressão Persistente, Itens, Ascensão e Mais",
    },
    description: {
      en: "A major batch of systems shipped together: progression now persists between sessions, and Items, Boss/Mini-Boss encounters, Ascension Seasons and Tower Mastery all launched.",
      ptBR: "Um grande lote de sistemas chegou junto: a progressão agora persiste entre sessões, e Itens, encontros de Chefe/Mini-Chefe, Temporadas de Ascensão e Maestria de Torre foram lançados.",
    },
    highlights: [
      {
        en: "Tower levels and gold now persist across sessions instead of resetting on defeat.",
        ptBR: "Níveis de torre e ouro agora persistem entre sessões em vez de reiniciar na derrota.",
      },
      {
        en: "Added multiple phases/biomes, each with its own enemy archetypes.",
        ptBR: "Adicionadas múltiplas fases/biomas, cada uma com seus próprios arquétipos de inimigos.",
      },
      {
        en: "Added recurring Boss and Mini-Boss encounters with real ability sets.",
        ptBR: "Adicionados encontros recorrentes de Chefe e Mini-Chefe com conjuntos de habilidades reais.",
      },
      {
        en: "Added a full Item System: rarity tiers, real drop-chance tables, and an inventory.",
        ptBR: "Adicionado um Sistema de Itens completo: níveis de raridade, tabelas reais de chance de drop e um inventário.",
      },
      {
        en: "Added Ascension — a competitive, time-boxed season mode with permanent cosmetic rewards.",
        ptBR: "Adicionada a Ascensão — um modo de temporada competitivo e cronometrado com recompensas cosméticas permanentes.",
      },
      {
        en: "Added the wave-milestone Roulette reward, and Tower Mastery — ongoing tower progression past the level cap.",
        ptBR: "Adicionada a recompensa da Roleta de marco de onda, e a Maestria da Torre — progressão contínua da torre além do limite de nível.",
      },
      {
        en: "Added structured Gold and Gem sinks (Profile Prestige among them) and a unique Special Attack per tower type.",
        ptBR: "Adicionados sinks estruturados de Ouro e Gemas (incluindo o Prestígio de Perfil) e um Ataque Especial único para cada tipo de torre.",
      },
      {
        en: "Towers can now be damaged and temporarily disabled by boss siege attacks.",
        ptBR: "As torres agora podem ser danificadas e temporariamente desativadas por ataques de cerco de chefes.",
      },
    ],
  },
  {
    id: "v1",
    dateIso: null,
    category: "CONTENT",
    title: {
      en: "HORDENOVA Launch",
      ptBR: "Lançamento de HORDENOVA",
    },
    description: {
      en: "The first playable version of HORDENOVA shipped.",
      ptBR: "A primeira versão jogável de HORDENOVA foi lançada.",
    },
    highlights: [
      {
        en: "Launched with four towers: Ironwood, Inferno, Frostborn, and Stormcaller.",
        ptBR: "Lançado com quatro torres: Ironwood, Inferno, Frostborn e Stormcaller.",
      },
      {
        en: "Launched the core automatic wave-defense loop.",
        ptBR: "Lançado o loop principal de defesa automática por ondas.",
      },
      {
        en: "Added English / Português (Brasil) language selection.",
        ptBR: "Adicionada a seleção de idioma Inglês / Português (Brasil).",
      },
      {
        en: "Added the cinematic main menu.",
        ptBR: "Adicionado o menu principal cinematográfico.",
      },
    ],
  },
];
