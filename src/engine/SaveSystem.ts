import { sanitizeGarrisonLevel } from "@/config/garrison";
import { planHunt, sanitizeHuntMeta, type HuntMeta } from "@/config/hunt";
import { sanitizeInventoryExpansions } from "@/config/inventoryExpansion";
import { sanitizeBossKills, type BossKills } from "@/config/bossBestiary";
import { sanitizeBountyState, type BountyState } from "@/config/bestiaryRewards";
import { createDuelProfile, sanitizeDuelProfile, type DuelProfile } from "@/config/duel";
import { createColossusProfile, sanitizeColossusProfile, type ColossusProfile } from "@/config/colossus";
import { createDailyLogin, sanitizeDailyLogin, type DailyLoginState } from "@/config/dailyLogin";
import { createBeginnerState, sanitizeBeginnerState, type BeginnerState } from "@/config/beginnerMissions";
import { sanitizeCollectionsState, type CollectionsState } from "@/config/collections";
import { createDailyShopState, createMomentOfferState, createVipState, sanitizeDailyShopState, sanitizeMomentOfferState, sanitizeVipState, type DailyShopState, type MomentOfferState, type VipState } from "@/config/shopOffers";
import { createExpeditionState, sanitizeExpeditionState, type ExpeditionState } from "@/config/expeditions";
import { createEternalState, sanitizeEternalState, type EternalState } from "@/config/eternal";
import { createAgeVerification, sanitizeAgeVerification, type AgeVerification } from "@/config/ageGate";
import { isAchievementId, sanitizeBestiaryKills, type AchievementId, type BestiaryKills } from "@/config/achievements";
import { sanitizeTalentRanks, type TalentRanks } from "@/config/talents";
import { createRiftState, sanitizeRiftState, type RiftState } from "@/config/rifts";
import { getItemDefinition } from "@/config/itemDefinitions";
import { effectRange } from "@/config/itemRolls";
import { createHordeAdaptation, sanitizeHordeAdaptation, type HordeAdaptation } from "@/config/hordeAdaptation";
import { createHordeDirector, sanitizeHordeDirector, type HordeDirector } from "@/config/hordeDirector";
import { createCityState, sanitizeCityState, type CityState } from "@/config/city";
import { RUN_START, SAVE_STORAGE_KEY } from "@/config/gameBalance";
import { parseDailyMissionsState, type DailyMissionsState } from "@/config/dailyMissions";
import { parseSeasonPassState, type SeasonPassState } from "@/config/seasonPass";
import { parseBossRecords, parseBossSiegeState, type BossRecords, type BossSiegeState } from "@/config/bossAssault";
import { MAX_TOWER_LEVEL, TOWER_TYPES, type TowerType } from "@/config/towerStats";
import { ENEMY_TYPES, type EnemyType } from "@/config/enemyStats";
import { SPECIALIZATIONS_BY_TOWER, type SpecializationId } from "@/config/specializations";
import { getTowerSkinDefinition } from "@/config/towerSkins";
import { TOWER_ITEM_SLOT_COUNT } from "@/config/towerItemSlots";
import { DEFAULT_INVENTORY_CAPACITY } from "./InventoryManager";
import type { TowerLoadoutEntry } from "@/entities/Tower";
import type { ItemInstance } from "@/entities/Item";
import type { LocalFirstDiscoveries } from "./WorldFirst";
import type { AscensionHistoryEntry, SeasonRewardRecord } from "@/config/ascension";
import { generateId } from "@/utils/id";
import { seasonClock } from "./SeasonClock";
import type { AuctionListing } from "@/entities/Auction";
import type { TradeSession } from "./TradeManager";

/**
 * Master Implementation spec section 2/36 — the ASCENSION season's own
 * playthrough state (its temporary wave/gold/towerLoadout) is stored as a
 * COMPLETELY SEPARATE SaveData blob, under this key, rather than a new
 * field bag bolted onto the Infinite save above — that's what makes "dois
 * modos completamente separados" true architecturally, not just by
 * convention: GameEngine doesn't need a single line of mode-branching
 * logic, it just gets pointed at a different storageKey (see
 * GameEngine.ts's constructor and engine/AscensionManager.ts, which owns
 * resetting this namespace at each season boundary). Anything that must
 * survive that reset (history, trophies, rank counters, owned cosmetic
 * rewards) lives on the PERMANENT (Infinite) SaveData below instead.
 */
export const ASCENSION_STORAGE_KEY = "hordenova.ascension.save.v1";

/**
 * Isolated persistence layer. Nothing outside this file touches
 * localStorage directly. This is intentionally still a flat localStorage
 * wrapper rather than a client/server split — Core Gameplay spec section
 * 16 asks for the CODE to be organized so a future Client -> API -> Server
 * -> Database boundary is clean, not for that boundary to be built now.
 * The seam is exactly this file: every other module reads/writes progress
 * through loadSave/updateSave, never localStorage directly, so swapping
 * this file's internals for API calls later touches nothing else.
 *
 * `essence`, `inventory` and `cosmetics` are carried but not yet
 * spent/used anywhere (see config/essenceConfig.ts, config/blessingConfig.ts)
 * — they exist so a future phase can add the Eternal Tree, Relics/Runes/
 * Artifacts and cosmetic unlocks without another save-format migration.
 * `xp` and `materials` follow the same pattern for Content Progression spec
 * section 11's future per-phase reward types — carried, unused, gold-only
 * rewards stay the real system for now.
 */
/** One ranking placement the player won (config/rankedRewards.ts). */
export interface RankedTrophy {
  board: "SEASON" | "DUEL" | "ETERNAL";
  /** The period's id ("2026", "2026-11", "season-23"). */
  period: string;
  place: number;
  atMs: number;
}

export interface SaveData {
  version: number;
  bestWave: number;
  essence: number;
  lastPlayedAt: number | null;
  /** Persistent Active Idle progression counter — the wave/phase the player is on. 0 = never started. */
  currentWave: number;
  /** Persistent resource spent on tower upgrades — survives across attempts, unlike a single "run's" gold in the old model. */
  gold: number;
  towerLoadout: TowerLoadoutEntry[];
  /** MAP LAYOUTS — which map (data/mapLayouts.ts) `towerLoadout`'s slot ids refer to. null on saves written before per-map layouts existed, which were all on the original Ancient Forest map. */
  mapLayoutId: string | null;
  /** Every item this save owns — real individually-identified copies, see entities/Item.ts. Item System spec section 8. */
  inventory: ItemInstance[];
  /** Reserved for future skins/attack-effects/death-effects/castle cosmetics — always [] in this phase. */
  cosmetics: unknown[];
  /** Reserved for a future XP/leveling system — always 0 in this phase. */
  xp: number;
  /** Reserved for future crafting/upgrade materials — always [] in this phase. */
  materials: unknown[];
  /** Enemy archetypes the player has ever encountered — drives the one-time "NEW ENEMY" discovery banner, see GameEngine.maybeDiscover. */
  discoveredEnemyTypes: EnemyType[];
  /** Stable local identity used as ItemInstance.ownerId / TradeSession player ids / WorldFirst.playerId — generated once, then persisted. Item System spec section 14/31: this is exactly the id a future account system would replace. */
  playerId: string;
  /** Lifetime counters (never reset by retryPhase) — Item System spec section 18's one real local number: "how many bosses has THIS save defeated". */
  bossesDefeatedTotal: number;
  miniBossesDefeatedTotal: number;
  /** itemDefinitionId -> the record for the first copy THIS save ever obtained — see engine/WorldFirst.ts for why this is a LOCAL, not global, "first". */
  localFirstDiscoveries: LocalFirstDiscoveries;
  /** Audio spec section 13 — 0..1, but only ever set to one of the 5 discrete UI steps (0/0.25/0.5/0.75/1). */
  sfxVolume: number;
  sfxMuted: boolean;
  /**
   * GEMS ECONOMY v2 (save v19 -> v20) — the convenience/cosmetics currency,
   * split into two real, separately-tracked balances by ORIGIN (never a
   * combat-power lever either way, see engine/GameEngine.ts's GemManager-
   * pattern methods). Replaces the single pre-v20 `gems` field entirely —
   * see loadSave's own migration comment for exactly how a legacy balance
   * is carried forward.
   *
   * 🔒 freeGems — earned exclusively through gameplay (Gem Shard/Fragment
   * conversion, Roulette, Prestige/Ascension/Season rewards). Valid for
   * every Gems-priced system in the game.
   *
   * 💎 purchasedGems — bought from a real-money store. Valid for every
   * Gems-priced system PLUS the Marketplace (config/marketplace.ts), which
   * is Purchased-Gems-ONLY (see MarketplaceService.ts). Nothing anywhere is
   * allowed to move value between these two fields, or from `gemShards`
   * into `purchasedGems` — see config/gemsEconomy.ts's own header.
   */
  freeGems: number;
  purchasedGems: number;
  /** Progression 2.0 spec section 34 — earned from bosses/milestones, manually convertible to Gems at a fixed rate (see GameEngine.convertGemShards). GEMS ECONOMY v2: this conversion lands ONLY in `freeGems`, never `purchasedGems` — Fragments are a gameplay-earned resource, so their converted value is gameplay-earned too. */
  gemShards: number;
  /** Progression 2.0 spec section 36/39 — usable inventory slots. Starts at DEFAULT_INVENTORY_CAPACITY; a future Gem-purchased expansion raises this. */
  inventoryCapacity: number;
  /** Progression 2.0 spec section 39 — items that arrived while the inventory was full. Never deleted; the player reclaims them by freeing a slot. */
  overflowInventory: ItemInstance[];
  /** INVENTORY EXPANSION — how many +slots expansions were bought with Gems (config/inventoryExpansion.ts); sets the next price. */
  inventoryExpansions: number;

  // -----------------------------------------------------------------------
  // Master Implementation spec sections 1-24 — ASCENSION. Every field below
  // is PERMANENT (survives every season reset) even though it's all
  // derived from playing the temporary Ascension namespace (see
  // ASCENSION_STORAGE_KEY above and engine/AscensionManager.ts). None of
  // these ever grant gameplay power — history/counters are read-only
  // records, and gems/ownedCosmetics follow the exact same "never buys
  // stats" rule as the rest of the Gem economy.
  // -----------------------------------------------------------------------
  /** The last season number this save has fully processed (finalized + reset the Ascension namespace for). Defaults to the CURRENT season on a fresh/legacy save — never retroactively "owes" finalization for seasons that existed before this save ever touched Ascension. */
  ascensionLastSyncedSeason: number;
  /** One entry per season this save has ever finalized — permanent, append-only, never trimmed. The authoritative idempotency guard for season-reward granting (see AscensionManager.finalizeSeason). */
  ascensionHistory: AscensionHistoryEntry[];
  ascensionSeasonsWon: number;
  ascensionTop3: number;
  ascensionTop5: number;
  /** CosmeticRewardDefinition ids this save has ever been granted, from any season — permanent, never removed. */
  ownedCosmetics: string[];
  /** Full provenance record (spec section 24: SeasonId/PlayerId/RewardId/RewardType/Rank/GrantedAt) for every individual reward ever granted, Gems included — permanent, append-only, never trimmed. See config/ascension.ts's SeasonRewardRecord doc comment for why this exists alongside (not instead of) ownedCosmetics. */
  seasonRewardRecords: SeasonRewardRecord[];

  // -----------------------------------------------------------------------
  // Master Implementation spec sections 46-48 — the every-10-wave Roulette
  // (config/roulette.ts). Both fields are PERMANENT: a Castle HP bump or a
  // won Castle Skin is a real, lasting reward, never wiped by a retry after
  // PROGRESSION_STOPPED (see GameEngine.ts's resetAttemptState, which resets
  // baseHp to maxBaseHp — itself now RUN_START.baseHp + castleHpBonus, not a
  // fixed constant).
  // -----------------------------------------------------------------------
  /** Cumulative permanent bonus to max Castle HP, from every CASTLE_HP_* roulette win ever landed — never decreases. */
  castleHpBonus: number;
  /** GUARNIÇÃO — this castle's garrison level (config/garrison.ts). Season castle: resets with the Season; Eternal: kept for good. */
  garrisonLevel: number;
  /** config/castleSkins.ts CastleSkinDefinition ids this save has unlocked via the Roulette's CASTLE_SKIN outcome — permanent, non-consumable, never removed (spec section 48: "deve ser permanente... nunca desaparecer"). */
  unlockedCastleSkinIds: string[];

  /** Master Implementation Pass spec section 7-8 — PROFILE PRESTIGE: the recurring, uncapped, purely-cosmetic Gem sink (config/prestige.ts). Account-wide, never per-tower. 0 = never invested. */
  prestigeLevel: number;

  /**
   * AUDITORIA E CORREÇÃO GERAL spec sections 1-3, 9-13 — wave milestones
   * (config/roulette.ts's ROULETTE_MILESTONE_INTERVAL) whose Roulette has
   * been unlocked but NOT yet spun by the player. MUST be persisted (unlike
   * the purely-transient post-spin result banner) — losing this to a
   * reload would mean losing a reward the player never got the chance to
   * claim, not just losing a toast. Never auto-resolved by anything that
   * reads this array; only GameEngine.spinPendingRoulette() ever removes an
   * entry, and only in response to a real player click.
   */
  pendingRouletteSpinWaves: number[];

  /**
   * Season high-water mark of `currentWave` — tracked identically to
   * `bestWave` (see GameEngine.advanceBestWave/recordRunResult, which
   * update both), except it resets to 0 only when a season boundary is
   * crossed (see AscensionManager.syncSeasonIfNeeded) — never on a retry,
   * never for any other reason. `bestWave` (the account's all-time record)
   * and `seasonBestWave` (this season's record) can and will diverge the
   * moment a season rolls over, by design.
   */
  seasonBestWave: number;

  // -----------------------------------------------------------------------
  // HORDENOVA Season/Progression v1.0 — "Season resets progression, not
  // ownership." A player's build (Tower Level, Mastery Level, Specialization
  // Level, Gold) is SEASONAL — it resets to a fresh start at every Season
  // boundary (see AscensionManager.syncSeasonIfNeeded), exactly like
  // `towerLoadout`/`gold`/`currentWave` above. OWNERSHIP of Mastery and
  // Specialization tracks, and Tower Skins, is the opposite: permanent,
  // account-wide, and untouched by that reset.
  //
  // `towerMasteryLevels` (per-tower-TYPE, SEASON-scoped, resets to {} at
  // every Season boundary) is now purely the numeric progression half;
  // `masteryUnlocked` below is the permanent ownership half — the two are
  // never conflated. A tower type's level always starts at 0 on a new
  // Season regardless of whether it's ever been unlocked; ownership only
  // gates whether Gold can raise that level at all (see
  // config/towerMastery.ts's canUpgradeMastery).
  // -----------------------------------------------------------------------
  /** SEASON-scoped per-tower-TYPE Mastery level — resets to {} at every Season boundary. Applied to a freshly-placed tower of that type via GameEngine.instantiateTowerFromLoadout/placeTower. */
  towerMasteryLevels: Partial<Record<TowerType, number>>;
  /** TOWER MANA — SEASON-scoped per-tower-TYPE Gold mana upgrade level (config/towerMana.ts); resets to {} at every Season boundary, like towerMasteryLevels. Optional on old saves (self-heals to {}). */
  towerManaLevels: Partial<Record<TowerType, number>>;
  /** PERMANENT per-tower-TYPE Mastery ownership (the one-time Gold ever-purchase, FASE 6 — see config/towerMastery.ts's getMasteryUnlockGoldCost) — never reset by a Season boundary, never charged again once true for a given type. */
  masteryUnlocked: Partial<Record<TowerType, boolean>>;
  /** Permanent record of every Tower Skin id this account has ever unlocked (by reaching its unlockLevel on some tower, in any Season) — mirrors unlockedCastleSkinIds. Never removed once granted, regardless of the tower's current (seasonal) level. */
  ownedTowerSkinIds: string[];
  /** Permanent per-tower-TYPE equipped-skin preference, auto-reapplied whenever a tower of that type is placed in a future Season — so an owned skin doesn't visually vanish just because the season reset the tower itself. Absent/undefined = default look. */
  equippedTowerSkinByType: Partial<Record<TowerType, string>>;

  /**
   * PERMANENT per-tower-TYPE record of every Specialization path this
   * account has ever purchased (the one-time 500 Gems unlock) — never reset
   * by a Season boundary, never charged again for a path already in this
   * list. The tower instance's own `specializationId`/`specializationLevel`
   * (in `towerLoadout`) remain SEASON-scoped — this is only the permanent
   * ownership record that lets a new Season's `chooseTowerSpecialization`
   * re-activate an already-owned path for free instead of charging again.
   */
  unlockedSpecializationIds: Partial<Record<TowerType, SpecializationId[]>>;

  /**
   * SISTEMA DE SLOTS DE EQUIPAMENTO — PERMANENT per-tower-TYPE record of
   * which equipment slots (fixed-length TOWER_ITEM_SLOT_COUNT) this account
   * has ever unlocked with Gems. Mirrors `masteryUnlocked` exactly (an
   * array instead of a single boolean): never reset by a Season boundary,
   * never charged again for a slot already true. Index 0 is always true
   * once a tower of that type has ever been placed (see
   * DEFAULT_UNLOCKED_ITEM_SLOTS) — this map only needs to record slots 1/2
   * being purchased, but stores the full per-slot array for simplicity.
   */
  unlockedItemSlots: Partial<Record<TowerType, boolean[]>>;

  /**
   * BALANCEAMENTO DEFINITIVO spec section 6/13 — Tower Repositioning. The
   * day index (engine/DailyClock.ts's getCurrentDayIndex, a pure function
   * of wall-clock time) this account last used its FREE reposition — null
   * if never used. Comparing this against the CURRENT day index (never
   * storing a boolean "used today" flag directly) is what makes the daily
   * reset survive reload/close-reopen for free, exactly like every other
   * time-gated system in this save (Season boundaries, Roulette milestones).
   * Paid repositions (200 Gems, see config/repositioning.ts) never touch
   * this field at all — only the one free use per day does.
   */
  lastFreeRepositionDayIndex: number | null;

  /** STORE — day index (engine/DailyClock.ts) of the last claimed daily Free Gems gift, or null if never claimed. Same day-index comparison as lastFreeRepositionDayIndex. */
  lastStoreGiftDayIndex: number | null;

  /** DAILY MISSIONS (config/dailyMissions.ts) — today's progress and claims, or null before the first mission event. Reset when the day index changes. */
  dailyMissions: DailyMissionsState | null;

  /** SEASON PASS (config/seasonPass.ts) — this Season's pass XP and claimed free levels, or null before any XP. */
  seasonPass: SeasonPassState | null;

  /** BOSS SIEGE (config/bossAssault.ts) — the main boss currently besieging the map, with the wounds it carries; null when none. */
  bossSiege: BossSiegeState | null;
  /** BOSS SIEGE — assaults each main boss took to fall this Season. */
  bossRecords: BossRecords | null;
  /** A HORDA QUE APRENDE — the horde's memory of this run's damage split (config/hordeAdaptation.ts). Season-scoped; optional on old saves. */
  hordeAdaptation: HordeAdaptation;
  /** DIRETOR DA HORDA — the Investida's pressure level (config/hordeDirector.ts). Season-scoped; optional on old saves. */
  hordeDirector: HordeDirector;
  /** O CASTELO VIRA CIDADE — which buildings are burning (config/city.ts); the buildings themselves derive from seasonBestWave. Season-scoped. */
  city: CityState;
  /** FENDAS — Rift charges and the Rift opened/being fought (config/rifts.ts). Season-scoped. */
  rift: RiftState;
  /** ÁRVORE DE TALENTOS — ranks per talent (config/talents.ts). Season-scoped. */
  talents: TalentRanks;
  /** MODO ETERNO — marks, depth/milestone rewards paid, this week's contracts (config/eternal.ts). Account-level, permanent. */
  eternal: EternalState;
  /** EXPEDIÇÕES E FORJA — scout groups, trips under way, Forge materials and the item being forged (config/expeditions.ts). Account-level. */
  expeditions: ExpeditionState;
  /** LOJA DIÁRIA — today's purchases (config/shopOffers.ts). Account-level. */
  dailyShop: DailyShopState;
  /** OFERTAS DE MOMENTO — the offer on screen now and when each last showed. Account-level. */
  momentOffers: MomentOfferState;
  /** VIP — paid period and the last daily VIP gift. Account-level; only a real payment ever sets `until`. */
  vip: VipState;
  /** When this account received Purchased Gems in a direct trade — counted against its weekly sales (config/marketplace.ts). */
  gemTradeLog: number[];
  /** Ranking prizes already granted, as `${board}:${periodKey}` (engine/RankedRewardsService.ts) — each period pays once. */
  rankedPrizesGranted: string[];
  /** Every ranking placement this player has won (shown as trophies on the profile, kept forever). */
  rankedTrophies: RankedTrophy[];
  /** EVOLUÇÃO DE SKIN — Premium skins this account has evolved (animated). Account-level, permanent. */
  evolvedSkinIds: string[];
  /** DUELO — trophies, record, deck and today's rewarded wins (config/duel.ts). Account-level. */
  duel: DuelProfile;
  /** CHEFE GLOBAL — attempts, weekly Eclipse Marks and the Eclipse cosmetics (config/colossus.ts). Account-level. */
  colossus: ColossusProfile;
  /** LOGIN DE 7 DIAS (config/dailyLogin.ts). */
  dailyLogin: DailyLoginState;
  /** PRIMEIROS PASSOS (config/beginnerMissions.ts). */
  beginner: BeginnerState;
  /** COLEÇÕES — album milestones already paid (config/collections.ts). */
  collections: CollectionsState;
  /** Every item kind this account has ever held — feeds the Arsenal album. */
  discoveredItemIds: string[];
  /** SKINS DE CASTELO — the castle skin shown on the fortress (one of unlockedCastleSkinIds), or null for the biome's own. */
  equippedCastleSkinId: string | null;
  /** COMPRAS SÓ PARA MAIORES — set only by a payment provider / age service through the server (config/ageGate.ts). Permanent. */
  ageVerification: AgeVerification;
  /** BESTIÁRIO — defeats per creature, forever (config/achievements.ts). Permanent. */
  bestiaryKills: BestiaryKills;
  /** BESTIÁRIO DOS CHEFES — defeats per boss id (main and mini), account-wide (config/bossBestiary.ts). */
  bossKills: BossKills;
  /** CAÇADAS DA SEMANA — the week's Bestiary bounties: progress and what was claimed (config/bestiaryRewards.ts). */
  bestiaryBounties: BountyState;
  /** CONQUISTAS — achievements unlocked, the title worn, and the counters they need. Permanent. */
  achievements: AchievementId[];
  equippedTitle: AchievementId | null;
  /** PROGRAMA DE CRIADORES (config/creators.ts): the creator code this account supports, upper-case, or null. */
  creatorCode: string | null;
  /** When it was set (ms), or null. */
  creatorCodeSetAt: number | null;
  riftsCleared: number;
  /** Highest item rarity ever found (0-5), -1 for none. */
  bestRarityFound: number;

  /**
   * MARKETPLACE / LEILÃO — every auction this account has ever created, as
   * seller, PERMANENT and append-only, exactly like ascensionHistory above:
   * a closed/cancelled auction is never deleted, only its `status` changes,
   * so "My Market > Closed Auctions" (spec section 18) always has real
   * history to show. Settlement itself is lazy (see engine/AuctionManager's
   * own header) — an expired ACTIVE auction here just hasn't been read
   * since it expired yet; GameEngine.settleExpiredAuctions() closes it the
   * next time this save is loaded or the Marketplace is opened, the exact
   * same lazy-boundary pattern SeasonClock already uses for Season resets.
   */
  auctionListings: AuctionListing[];

  /**
   * LEGACY — the old one-time Gem unlock for Trading. No longer used as a
   * gate: the Marketplace and direct trades now need an active VIP
   * (config/marketplace.ts hasMarketAccess). Kept so old saves still parse.
   */
  tradeUnlocked: boolean;

  /**
   * PLAYER ECONOMY UNIFICATION — Direct Inventory Trade's one live session,
   * if any. null whenever nothing is being negotiated (the overwhelmingly
   * common case today, since no matchmaking layer exists yet to ever create
   * one — see engine/TradeManager.ts's own header). Kept on the permanent
   * SaveData, not a separate namespace, so a session genuinely survives a
   * page reload exactly like every other in-progress economic action here
   * (an active Marketplace listing, a pending Roulette spin).
   */
  activeTradeSession: TradeSession | null;
}

export const SAVE_DATA_VERSION = 21;

export const DEFAULT_SAVE_DATA: SaveData = {
  version: SAVE_DATA_VERSION,
  bestWave: 0,
  essence: 0,
  lastPlayedAt: null,
  currentWave: 0,
  gold: RUN_START.startingGold,
  towerLoadout: [],
  mapLayoutId: null,
  inventory: [],
  cosmetics: [],
  xp: 0,
  materials: [],
  discoveredEnemyTypes: [],
  // Left blank here on purpose — a real id is assigned (and persisted) the
  // first time loadSave() sees an empty one, so every actual save gets its
  // own unique identity instead of every "never saved yet" session sharing
  // this literal constant.
  playerId: "",
  bossesDefeatedTotal: 0,
  miniBossesDefeatedTotal: 0,
  localFirstDiscoveries: {},
  sfxVolume: 1,
  sfxMuted: false,
  freeGems: 0,
  purchasedGems: 0,
  gemShards: 0,
  inventoryCapacity: DEFAULT_INVENTORY_CAPACITY,
  overflowInventory: [],
  inventoryExpansions: 0,
  ascensionLastSyncedSeason: seasonClock.getCurrentSeasonWindow().seasonNumber,
  ascensionHistory: [],
  ascensionSeasonsWon: 0,
  ascensionTop3: 0,
  ascensionTop5: 0,
  ownedCosmetics: [],
  seasonRewardRecords: [],
  castleHpBonus: 0,
  garrisonLevel: 0,
  unlockedCastleSkinIds: [],
  prestigeLevel: 0,
  pendingRouletteSpinWaves: [],
  seasonBestWave: 0,
  towerMasteryLevels: {},
  towerManaLevels: {},
  masteryUnlocked: {},
  ownedTowerSkinIds: [],
  equippedTowerSkinByType: {},
  unlockedSpecializationIds: {},
  unlockedItemSlots: {},
  lastFreeRepositionDayIndex: null,
  lastStoreGiftDayIndex: null,
  dailyMissions: null,
  seasonPass: null,
  bossSiege: null,
  bossRecords: null,
  hordeAdaptation: createHordeAdaptation(),
  hordeDirector: createHordeDirector(),
  city: createCityState(),
  rift: createRiftState(),
  talents: {},
  ageVerification: createAgeVerification(),
  eternal: createEternalState(0),
  expeditions: createExpeditionState(),
  dailyShop: createDailyShopState(),
  momentOffers: createMomentOfferState(),
  vip: createVipState(),
  gemTradeLog: [],
  rankedPrizesGranted: [],
  rankedTrophies: [],
  evolvedSkinIds: [],
  duel: createDuelProfile(),
  colossus: createColossusProfile(),
  dailyLogin: createDailyLogin(),
  beginner: createBeginnerState(),
  collections: { claimed: [] },
  discoveredItemIds: [],
  equippedCastleSkinId: null,
  bestiaryKills: {},
  bossKills: {},
  bestiaryBounties: { week: 0, progress: {}, claimed: [], bonusClaimed: false },
  achievements: [],
  equippedTitle: null,
  creatorCode: null,
  creatorCodeSetAt: null,
  riftsCleared: 0,
  bestRarityFound: -1,
  auctionListings: [],
  tradeUnlocked: false,
  activeTradeSession: null,
};

const VALID_SFX_VOLUME_STEPS = new Set([0, 0.25, 0.5, 0.75, 1]);

function isStorageAvailable(): boolean {
  try {
    return typeof window !== "undefined" && !!window.localStorage;
  } catch {
    return false;
  }
}

/**
 * `validItemInstanceIds` (BALANCEAMENTO DEFINITIVO spec section 7/12) is
 * the set of instanceIds this save's own `inventory` actually owns — an
 * `equippedItemInstanceIds` entry pointing anywhere else (a corrupted save,
 * an item that was traded away while equipped, or a save written before
 * Item Slots existed) self-heals back to an empty slot rather than being
 * trusted. Duplicates across the WHOLE loadout (the same instanceId
 * claimed by two towers, or twice on the same tower) are resolved
 * first-claim-wins, in loadout order — spec section 14's "item equipado em
 * duas torres simultaneamente" must never survive a reload.
 */
function parseTowerLoadout(raw: unknown, validItemInstanceIds: ReadonlySet<string>): TowerLoadoutEntry[] {
  if (!Array.isArray(raw)) return [];
  const validTypes = new Set<TowerType>(TOWER_TYPES);
  const claimedItemInstanceIds = new Set<string>();
  const entries: TowerLoadoutEntry[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as TowerLoadoutEntry).slotId === "string" &&
      validTypes.has((item as TowerLoadoutEntry).type) &&
      typeof (item as TowerLoadoutEntry).level === "number"
    ) {
      const entry = item as Partial<TowerLoadoutEntry> & { type: TowerType };
      // Self-healing: a specializationId that doesn't belong to this
      // tower's own type (corrupted save, or a save from before this
      // field existed) is dropped back to null rather than trusted as-is.
      const validSpecIds = new Set<SpecializationId>(SPECIALIZATIONS_BY_TOWER[entry.type].map((s) => s.id));
      const specializationId =
        typeof entry.specializationId === "string" && validSpecIds.has(entry.specializationId as SpecializationId)
          ? (entry.specializationId as SpecializationId)
          : null;
      const skinDef = typeof entry.equippedSkinId === "string" ? getTowerSkinDefinition(entry.equippedSkinId) : null;
      const rawItemSlots = Array.isArray(entry.equippedItemInstanceIds) ? entry.equippedItemInstanceIds : [];
      const equippedItemInstanceIds: (string | null)[] = Array.from({ length: TOWER_ITEM_SLOT_COUNT }, (_, i) => {
        const candidate = rawItemSlots[i];
        if (
          typeof candidate === "string" &&
          validItemInstanceIds.has(candidate) &&
          !claimedItemInstanceIds.has(candidate)
        ) {
          claimedItemInstanceIds.add(candidate);
          return candidate;
        }
        return null;
      });
      entries.push({
        slotId: entry.slotId as string,
        type: entry.type,
        level: entry.level as number,
        specializationId,
        specializationLevel: specializationId && typeof entry.specializationLevel === "number" ? entry.specializationLevel : 0,
        equippedSkinId: skinDef && skinDef.towerType === entry.type ? skinDef.id : null,
        masteryLevel: typeof entry.masteryLevel === "number" && entry.masteryLevel >= 0 ? entry.masteryLevel : 0,
        equippedItemInstanceIds,
        fusedWith: parseFusedPart(entry.fusedWith, entry.type),
      });
    }
  }
  return entries;
}

/** TORRES DE FUSÃO — the tower riding inside a fused one: another element, one level deep, no items. Anything malformed self-heals to "not fused". */
function parseFusedPart(raw: unknown, hostType: TowerType): TowerLoadoutEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as Partial<TowerLoadoutEntry>;
  if (!e.type || !TOWER_TYPES.includes(e.type) || e.type === hostType || typeof e.level !== "number" || e.level < 1) return null;
  const validSpecIds = new Set<SpecializationId>(SPECIALIZATIONS_BY_TOWER[e.type].map((sp) => sp.id));
  const specializationId = typeof e.specializationId === "string" && validSpecIds.has(e.specializationId) ? e.specializationId : null;
  return {
    slotId: "",
    type: e.type,
    level: Math.min(Math.floor(e.level), MAX_TOWER_LEVEL),
    specializationId,
    specializationLevel: specializationId && typeof e.specializationLevel === "number" ? e.specializationLevel : 0,
    equippedSkinId: null,
    masteryLevel: 0,
    equippedItemInstanceIds: Array(TOWER_ITEM_SLOT_COUNT).fill(null),
    fusedWith: null,
  };
}

function parseDiscoveredEnemyTypes(raw: unknown): EnemyType[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<EnemyType>(ENEMY_TYPES);
  return raw.filter((entry): entry is EnemyType => valid.has(entry));
}

function isValidItemInstance(raw: unknown): raw is ItemInstance {
  if (!raw || typeof raw !== "object") return false;
  const item = raw as Partial<ItemInstance>;
  return (
    typeof item.instanceId === "string" &&
    typeof item.itemDefinitionId === "string" &&
    typeof item.ownerId === "string" &&
    typeof item.acquiredAt === "number" &&
    typeof item.tradable === "boolean" &&
    Array.isArray(item.history)
  );
}

/** MARKETPLACE / LEILÃO (save v18 -> v19) — `pendingAuction` is a brand new field; a save written before it existed never had an item locked in an auction, so `false` is the only correct default (self-healing, same pattern as every other additive field in this file). */
function parseInventory(raw: unknown): ItemInstance[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isValidItemInstance).map((item) => sanitizeItemRolls({ ...item, pendingAuction: item.pendingAuction === true }));
}

function parseLocalFirstDiscoveries(raw: unknown): LocalFirstDiscoveries {
  if (!raw || typeof raw !== "object") return {};
  const result: LocalFirstDiscoveries = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (
      value &&
      typeof value === "object" &&
      typeof (value as { itemDefinitionId?: unknown }).itemDefinitionId === "string" &&
      typeof (value as { instanceId?: unknown }).instanceId === "string" &&
      typeof (value as { playerId?: unknown }).playerId === "string" &&
      typeof (value as { obtainedAt?: unknown }).obtainedAt === "number"
    ) {
      result[key] = value as LocalFirstDiscoveries[string];
    }
  }
  return result;
}

function emptySaveData(): SaveData {
  return {
    ...DEFAULT_SAVE_DATA,
    towerLoadout: [],
    inventory: [],
    cosmetics: [],
    materials: [],
    discoveredEnemyTypes: [],
    localFirstDiscoveries: {},
    overflowInventory: [],
    ascensionHistory: [],
    ownedCosmetics: [],
    seasonRewardRecords: [],
    unlockedCastleSkinIds: [],
    pendingRouletteSpinWaves: [],
    auctionListings: [],
  };
}

function isValidAscensionHistoryEntry(raw: unknown): raw is AscensionHistoryEntry {
  if (!raw || typeof raw !== "object") return false;
  const e = raw as Partial<AscensionHistoryEntry>;
  return (
    typeof e.seasonNumber === "number" &&
    typeof e.bestWave === "number" &&
    (e.rank === null || (typeof e.rank === "number" && e.rank >= 1 && e.rank <= 5)) &&
    typeof e.achievedAtMs === "number" &&
    typeof e.seasonThemeNameKey === "string"
  );
}

function parseAscensionHistory(raw: unknown): AscensionHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isValidAscensionHistoryEntry);
}

function parseOwnedCosmetics(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((entry): entry is string => typeof entry === "string");
}

function isValidSeasonRewardRecord(raw: unknown): raw is SeasonRewardRecord {
  if (!raw || typeof raw !== "object") return false;
  const r = raw as Partial<SeasonRewardRecord>;
  return (
    typeof r.seasonId === "string" &&
    typeof r.seasonNumber === "number" &&
    typeof r.playerId === "string" &&
    typeof r.rewardId === "string" &&
    typeof r.rewardType === "string" &&
    typeof r.rank === "number" &&
    r.rank >= 1 &&
    r.rank <= 5 &&
    typeof r.grantedAt === "number"
  );
}

function parseSeasonRewardRecords(raw: unknown): SeasonRewardRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isValidSeasonRewardRecord);
}

function parseUnlockedCastleSkinIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((entry): entry is string => typeof entry === "string");
}

/** Self-healing parse for `ownedTowerSkinIds` — same shape as parseUnlockedCastleSkinIds (an id list), kept as its own named function since it's a conceptually distinct permanent field. */
function parseOwnedTowerSkinIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((entry): entry is string => typeof entry === "string");
}

/** Self-healing parse for `pendingRouletteSpinWaves` — drops anything that isn't a positive integer wave number instead of trusting a corrupted/tampered save. */
function parseWaveNumberArray(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((entry): entry is number => typeof entry === "number" && Number.isInteger(entry) && entry > 0);
}

const VALID_TOWER_TYPES = new Set<TowerType>(TOWER_TYPES);

/** Self-healing parse for `towerMasteryLevels` — drops any key that isn't a real TowerType or any value that isn't a non-negative integer. */
function parseTowerMasteryLevels(raw: unknown): Partial<Record<TowerType, number>> {
  if (!raw || typeof raw !== "object") return {};
  const result: Partial<Record<TowerType, number>> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (VALID_TOWER_TYPES.has(key as TowerType) && typeof value === "number" && value >= 0) {
      result[key as TowerType] = value;
    }
  }
  return result;
}

/** Self-healing parse for `masteryUnlocked` (save v16+) — drops any key that isn't a real TowerType or any value that isn't literally `true` (a key present-but-false, or any other truthy junk, is treated as not-owned rather than trusted). */
function parseMasteryUnlocked(raw: unknown): Partial<Record<TowerType, boolean>> {
  if (!raw || typeof raw !== "object") return {};
  const result: Partial<Record<TowerType, boolean>> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (VALID_TOWER_TYPES.has(key as TowerType) && value === true) result[key as TowerType] = true;
  }
  return result;
}

/** Self-healing parse for `unlockedItemSlots` (save v18+) — drops any key that isn't a real TowerType, any value that isn't an array, and coerces each entry to a strict boolean (a non-boolean/non-true entry is treated as not-unlocked). Never trusts a length longer than TOWER_ITEM_SLOT_COUNT. */
function parseUnlockedItemSlots(raw: unknown): Partial<Record<TowerType, boolean[]>> {
  if (!raw || typeof raw !== "object") return {};
  const result: Partial<Record<TowerType, boolean[]>> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_TOWER_TYPES.has(key as TowerType) || !Array.isArray(value)) continue;
    result[key as TowerType] = Array.from({ length: TOWER_ITEM_SLOT_COUNT }, (_, i) => value[i] === true);
  }
  return result;
}

/**
 * MIGRATION (save v15 -> v16): a pre-v16 save never had a separate
 * `masteryUnlocked` field — Mastery ownership and level were the same
 * number (`towerMasteryLevels[type] > 0` meant both "ever unlocked" AND
 * "currently at this level", and that field was PERMANENT). Splitting them
 * must not cost an existing player their ownership: any type already at a
 * level > 0 already paid the one-time Gems unlock, so it becomes
 * permanently owned here. The numeric level itself is deliberately left
 * untouched by this migration (not zeroed) — it will obey the new
 * Season-scoped reset model starting at the next real Season boundary
 * (see AscensionManager.syncSeasonIfNeeded), not retroactively.
 */
function deriveMasteryUnlockedFromLegacyLevels(levels: Partial<Record<TowerType, number>>): Partial<Record<TowerType, boolean>> {
  const result: Partial<Record<TowerType, boolean>> = {};
  for (const [type, level] of Object.entries(levels)) {
    if (VALID_TOWER_TYPES.has(type as TowerType) && typeof level === "number" && level > 0) {
      result[type as TowerType] = true;
    }
  }
  return result;
}

/** Self-healing parse for `unlockedSpecializationIds` (save v16+) — drops any key that isn't a real TowerType, or any array entry that isn't a real SpecializationId belonging to that tower type. */
function parseUnlockedSpecializationIds(raw: unknown): Partial<Record<TowerType, SpecializationId[]>> {
  if (!raw || typeof raw !== "object") return {};
  const result: Partial<Record<TowerType, SpecializationId[]>> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_TOWER_TYPES.has(key as TowerType) || !Array.isArray(value)) continue;
    const validIds = new Set<SpecializationId>(SPECIALIZATIONS_BY_TOWER[key as TowerType].map((s) => s.id));
    const ids = value.filter((id): id is SpecializationId => typeof id === "string" && validIds.has(id as SpecializationId));
    if (ids.length > 0) result[key as TowerType] = ids;
  }
  return result;
}

/**
 * MIGRATION (save v15 -> v16): a pre-v16 save never tracked Specialization
 * ownership separately from the tower instance's own (Season-scoped)
 * `specializationId` — every path a placed tower currently has chosen was
 * already paid for once, so it becomes permanently owned here rather than
 * requiring the player to pay again the next time `specializationId` resets
 * to null at a Season boundary.
 */
function deriveUnlockedSpecializationIdsFromLegacyLoadout(loadout: readonly TowerLoadoutEntry[]): Partial<Record<TowerType, SpecializationId[]>> {
  const result: Partial<Record<TowerType, SpecializationId[]>> = {};
  for (const entry of loadout) {
    if (!entry.specializationId) continue;
    const owned = result[entry.type] ?? [];
    if (!owned.includes(entry.specializationId)) owned.push(entry.specializationId);
    result[entry.type] = owned;
  }
  return result;
}

/**
 * Self-healing parse for `auctionListings` (save v18 -> v19) — a brand new
 * field, so a pre-existing save gets an empty history rather than an
 * invented one (nobody has ever listed anything before this field
 * existed). A malformed entry (missing/wrong-typed core fields) is dropped
 * rather than trusted; `bids` defaults to [] rather than failing the whole
 * listing, since a listing with a corrupted bid array is still a real
 * listing worth keeping.
 */
function isValidBid(raw: unknown): raw is AuctionListing["bids"][number] {
  if (!raw || typeof raw !== "object") return false;
  const b = raw as Partial<AuctionListing["bids"][number]>;
  return typeof b.id === "string" && typeof b.bidderId === "string" && typeof b.amount === "number" && typeof b.placedAt === "number";
}

function isValidAuctionListing(raw: unknown): raw is AuctionListing {
  if (!raw || typeof raw !== "object") return false;
  const l = raw as Partial<AuctionListing>;
  return (
    typeof l.id === "string" &&
    typeof l.sellerId === "string" &&
    typeof l.itemInstanceId === "string" &&
    typeof l.itemDefinitionId === "string" &&
    typeof l.minBid === "number" &&
    typeof l.listingFeePaid === "number" &&
    typeof l.createdAt === "number" &&
    typeof l.endsAt === "number" &&
    (l.status === "ACTIVE" || l.status === "SOLD" || l.status === "UNSOLD" || l.status === "CANCELLED")
  );
}

function parseAuctionListings(raw: unknown): AuctionListing[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isValidAuctionListing).map((listing) => ({
    ...listing,
    bids: Array.isArray(listing.bids) ? listing.bids.filter(isValidBid) : [],
    settledAt: typeof listing.settledAt === "number" ? listing.settledAt : null,
  }));
}

/**
 * Self-healing parse for `activeTradeSession` (save v20 -> v21) — a brand
 * new field, same "sensible fresh-account default for a pre-existing save"
 * pattern as auctionListings/tradeUnlocked above: any malformed/partial
 * session (or the near-universal `null`, since no matchmaking layer exists
 * to ever create a real one yet) simply resolves to null rather than
 * resurrecting a corrupted negotiation.
 */
function isValidTradeOffer(raw: unknown): raw is TradeSession["offerA"] {
  if (!raw || typeof raw !== "object") return false;
  const o = raw as Partial<TradeSession["offerA"]>;
  return (
    typeof o.playerId === "string" &&
    Array.isArray(o.itemInstanceIds) &&
    o.itemInstanceIds.every((id) => typeof id === "string") &&
    typeof o.purchasedGems === "number" &&
    typeof o.confirmed === "boolean"
  );
}

function isValidTradeSession(raw: unknown): raw is TradeSession {
  if (!raw || typeof raw !== "object") return false;
  const s = raw as Partial<TradeSession>;
  return (
    typeof s.id === "string" &&
    typeof s.createdAt === "number" &&
    typeof s.playerAId === "string" &&
    typeof s.playerBId === "string" &&
    isValidTradeOffer(s.offerA) &&
    isValidTradeOffer(s.offerB) &&
    (s.status === "PENDING" || s.status === "COMPLETED" || s.status === "CANCELLED") &&
    (s.completedAt === null || typeof s.completedAt === "number")
  );
}

function parseActiveTradeSession(raw: unknown): TradeSession | null {
  return isValidTradeSession(raw) ? raw : null;
}

/** Self-healing parse for `equippedTowerSkinByType` — drops any key that isn't a real TowerType, or a skin id that doesn't actually belong to that tower type. */
function parseEquippedTowerSkinByType(raw: unknown): Partial<Record<TowerType, string>> {
  if (!raw || typeof raw !== "object") return {};
  const result: Partial<Record<TowerType, string>> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_TOWER_TYPES.has(key as TowerType) || typeof value !== "string") continue;
    const skin = getTowerSkinDefinition(value);
    if (skin && skin.towerType === key) result[key as TowerType] = value;
  }
  return result;
}


/** Builds a valid SaveData from a parsed (possibly old or broken) save object — every field sanitized. Shared by the main save and the Eternal castle view. */
function parseSaveObject(parsed: Partial<SaveData>): SaveData {
  {
    // HORDENOVA Season/Progression v1.0 (save v15 -> v16) — a save written
    // before this migration never had masteryUnlocked/unlockedSpecializationIds
    // at all, so its existing (permanent, pre-split) progress must be
    // carried forward as ownership rather than silently discarded — see
    // deriveMasteryUnlockedFromLegacyLevels/deriveUnlockedSpecializationIdsFromLegacyLoadout.
    const legacySave = !(typeof parsed.version === "number" && parsed.version >= 16);
    // GEMS ECONOMY v2 (save v19 -> v20) — see the `freeGems` field's own
    // migration comment below for the full rationale; `parsed` is read as
    // `unknown` here specifically because pre-v20 SaveData had a `gems`
    // field that no longer exists on the type at all.
    const legacySaveGems = !(typeof parsed.version === "number" && parsed.version >= 20);
    const legacyGemsValue = typeof (parsed as unknown as { gems?: unknown }).gems === "number" ? (parsed as unknown as { gems: number }).gems : 0;
    // Item Slots (spec section 7/12) need to validate equippedItemInstanceIds
    // against real ownership, so inventory is parsed BEFORE the loadout.
    const parsedInventory = parseInventory(parsed.inventory);
    const validItemInstanceIds = new Set(parsedInventory.map((i) => i.instanceId));
    const parsedTowerLoadout = parseTowerLoadout(parsed.towerLoadout, validItemInstanceIds);
    const parsedTowerMasteryLevels = parseTowerMasteryLevels(parsed.towerMasteryLevels);
    const result: SaveData = {
      version: SAVE_DATA_VERSION,
      bestWave: typeof parsed.bestWave === "number" ? parsed.bestWave : 0,
      essence: typeof parsed.essence === "number" ? parsed.essence : 0,
      lastPlayedAt: typeof parsed.lastPlayedAt === "number" ? parsed.lastPlayedAt : null,
      currentWave: typeof parsed.currentWave === "number" ? parsed.currentWave : 0,
      gold: typeof parsed.gold === "number" ? parsed.gold : RUN_START.startingGold,
      towerLoadout: parsedTowerLoadout,
      mapLayoutId: typeof parsed.mapLayoutId === "string" ? parsed.mapLayoutId : null,
      inventory: parsedInventory,
      cosmetics: Array.isArray(parsed.cosmetics) ? parsed.cosmetics : [],
      xp: typeof parsed.xp === "number" ? parsed.xp : 0,
      materials: Array.isArray(parsed.materials) ? parsed.materials : [],
      discoveredEnemyTypes: parseDiscoveredEnemyTypes(parsed.discoveredEnemyTypes),
      // Self-healing: a save written before this field existed (or with it
      // somehow blank) gets a real id assigned and persisted right here,
      // once — every ItemInstance/TradeSession/WorldFirst record needs a
      // stable owner id to mean anything.
      playerId: typeof parsed.playerId === "string" && parsed.playerId.length > 0 ? parsed.playerId : generateId("player"),
      bossesDefeatedTotal: typeof parsed.bossesDefeatedTotal === "number" ? parsed.bossesDefeatedTotal : 0,
      miniBossesDefeatedTotal: typeof parsed.miniBossesDefeatedTotal === "number" ? parsed.miniBossesDefeatedTotal : 0,
      localFirstDiscoveries: parseLocalFirstDiscoveries(parsed.localFirstDiscoveries),
      sfxVolume: typeof parsed.sfxVolume === "number" && VALID_SFX_VOLUME_STEPS.has(parsed.sfxVolume) ? parsed.sfxVolume : 1,
      sfxMuted: typeof parsed.sfxMuted === "boolean" ? parsed.sfxMuted : false,
      // Progression 2.0 (save v5 -> v6) — every field below is brand new,
      // so any save written before this migration simply gets the
      // DEFAULT_SAVE_DATA value here rather than needing a special
      // migration branch: "gems: 0 / gemShards: 0 / a full-size fresh
      // inventoryCapacity / an empty overflow" is exactly what a save that
      // never had a Gem economy SHOULD start at.
      //
      // GEMS ECONOMY v2 (save v19 -> v20) — the single `gems` balance
      // splits into freeGems/purchasedGems. This client has never had a
      // real-money purchase flow (no IAP integration exists anywhere in
      // this codebase — every Gems grant traced in the pre-migration audit
      // is a gameplay reward: Gem Shard conversion, Roulette, Prestige/
      // Ascension/Season milestones), so 100% of any legacy `gems` balance
      // was earned through play, never bought. The only honest migration
      // is therefore: legacy `gems` -> `freeGems` in full, `purchasedGems`
      // starts at 0 — never invented, never split by guess (see this
      // file's own "self-healing, never fabricate" discipline elsewhere).
      // A save already at v20+ reads its own real freeGems/purchasedGems
      // fields directly instead.
      freeGems: legacySaveGems
        ? Math.max(0, legacyGemsValue)
        : typeof parsed.freeGems === "number" && parsed.freeGems >= 0
          ? parsed.freeGems
          : 0,
      purchasedGems: typeof parsed.purchasedGems === "number" && parsed.purchasedGems >= 0 ? parsed.purchasedGems : 0,
      gemShards: typeof parsed.gemShards === "number" && parsed.gemShards >= 0 ? parsed.gemShards : 0,
      inventoryCapacity:
        typeof parsed.inventoryCapacity === "number" && parsed.inventoryCapacity > 0
          ? parsed.inventoryCapacity
          : DEFAULT_INVENTORY_CAPACITY,
      overflowInventory: parseInventory(parsed.overflowInventory),
      inventoryExpansions: sanitizeInventoryExpansions(parsed.inventoryExpansions),
      // Master Implementation (save v6 -> v7) — same "brand new field, so a
      // pre-existing save just gets the sensible fresh-account default"
      // pattern as the v5->v6 Gem Economy fields above. ascensionLastSyncedSeason
      // defaults to the CURRENT season (not 0/1) specifically so a save
      // that's never touched Ascension doesn't retroactively "owe"
      // finalizing every season since SEASON_EPOCH_MS the instant it does.
      ascensionLastSyncedSeason:
        typeof parsed.ascensionLastSyncedSeason === "number" && parsed.ascensionLastSyncedSeason > 0
          ? parsed.ascensionLastSyncedSeason
          : seasonClock.getCurrentSeasonWindow().seasonNumber,
      ascensionHistory: parseAscensionHistory(parsed.ascensionHistory),
      ascensionSeasonsWon: typeof parsed.ascensionSeasonsWon === "number" && parsed.ascensionSeasonsWon >= 0 ? parsed.ascensionSeasonsWon : 0,
      ascensionTop3: typeof parsed.ascensionTop3 === "number" && parsed.ascensionTop3 >= 0 ? parsed.ascensionTop3 : 0,
      ascensionTop5: typeof parsed.ascensionTop5 === "number" && parsed.ascensionTop5 >= 0 ? parsed.ascensionTop5 : 0,
      ownedCosmetics: parseOwnedCosmetics(parsed.ownedCosmetics),
      // Master Implementation (save v7 -> v8) — same "brand new field,
      // sensible empty default for a pre-existing save" pattern as
      // ascensionLastSyncedSeason above.
      seasonRewardRecords: parseSeasonRewardRecords(parsed.seasonRewardRecords),
      // Master Implementation (save v8 -> v9) — same pattern once more.
      castleHpBonus: typeof parsed.castleHpBonus === "number" && parsed.castleHpBonus >= 0 ? parsed.castleHpBonus : 0,
      garrisonLevel: sanitizeGarrisonLevel(parsed.garrisonLevel),
      unlockedCastleSkinIds: parseUnlockedCastleSkinIds(parsed.unlockedCastleSkinIds),
      // Master Implementation Pass (save v10 -> v11) — same pattern once more.
      prestigeLevel: typeof parsed.prestigeLevel === "number" && parsed.prestigeLevel >= 0 ? parsed.prestigeLevel : 0,
      // AUDITORIA E CORREÇÃO GERAL (save v11 -> v12) — a pre-existing save
      // never had pending Roulette spins tracked at all (every Roulette
      // used to auto-resolve instantly), so an empty queue is the only
      // correct default; nothing was ever "missed" for it to represent.
      pendingRouletteSpinWaves: parseWaveNumberArray(parsed.pendingRouletteSpinWaves),
      // PRÓXIMA GRANDE FASE (save v12 -> v13) — a pre-existing save never
      // tracked a season-scoped high-water mark separately from its
      // all-time bestWave; 0 is the only correct default (nothing was
      // "achieved this season" before this field existed to record it).
      seasonBestWave: typeof parsed.seasonBestWave === "number" && parsed.seasonBestWave >= 0 ? parsed.seasonBestWave : 0,
      // Owned skins and equipped skins are permanent account-wide state
      // (unlike tower level/loadout, which are Season-scoped and live only
      // in towerLoadout). A pre-existing save never tracked these
      // separately, so empty is the only correct default.
      towerMasteryLevels: parsedTowerMasteryLevels,
      towerManaLevels: parseTowerMasteryLevels(parsed.towerManaLevels),
      ownedTowerSkinIds: parseOwnedTowerSkinIds(parsed.ownedTowerSkinIds),
      equippedTowerSkinByType: parseEquippedTowerSkinByType(parsed.equippedTowerSkinByType),
      // HORDENOVA Season/Progression v1.0 (save v15 -> v16) — Mastery/
      // Specialization OWNERSHIP is a brand-new permanent field, split out
      // of what used to be a single conflated number/loadout entry. See
      // deriveMasteryUnlockedFromLegacyLevels/deriveUnlockedSpecializationIdsFromLegacyLoadout's
      // own doc comments for exactly why a pre-v16 save's existing progress
      // is carried forward as ownership rather than lost.
      masteryUnlocked: legacySave
        ? deriveMasteryUnlockedFromLegacyLevels(parsedTowerMasteryLevels)
        : parseMasteryUnlocked(parsed.masteryUnlocked),
      unlockedSpecializationIds: legacySave
        ? deriveUnlockedSpecializationIdsFromLegacyLoadout(parsedTowerLoadout)
        : parseUnlockedSpecializationIds(parsed.unlockedSpecializationIds),
      // SISTEMA DE SLOTS DE EQUIPAMENTO (save v17 -> v18) — brand new field
      // with no legacy analog to derive from (slot unlocking never existed
      // before), so the correct migration is simply "sensible fresh-account
      // default for a pre-existing save": {} — nobody has ever paid to
      // unlock a slot 2/3 before this field existed.
      unlockedItemSlots: parseUnlockedItemSlots(parsed.unlockedItemSlots),
      // BALANCEAMENTO DEFINITIVO (save v16 -> v17) — brand new field, same
      // "sensible fresh-account default for a pre-existing save" pattern as
      // every other additive migration in this function. null is exactly
      // correct here: a save that never had Tower Repositioning has
      // genuinely never used its free reposition, so the very next attempt
      // must be free — never treated as already-spent.
      lastFreeRepositionDayIndex:
        typeof parsed.lastFreeRepositionDayIndex === "number" ? parsed.lastFreeRepositionDayIndex : null,
      lastStoreGiftDayIndex: typeof parsed.lastStoreGiftDayIndex === "number" ? parsed.lastStoreGiftDayIndex : null,
      dailyMissions: parseDailyMissionsState(parsed.dailyMissions),
      seasonPass: parseSeasonPassState(parsed.seasonPass),
      bossSiege: parseBossSiegeState(parsed.bossSiege),
      bossRecords: parseBossRecords(parsed.bossRecords),
      hordeAdaptation: sanitizeHordeAdaptation(parsed.hordeAdaptation),
      hordeDirector: sanitizeHordeDirector(parsed.hordeDirector),
      city: sanitizeCityState(parsed.city),
      rift: sanitizeRiftState(parsed.rift),
      bestiaryKills: sanitizeBestiaryKills(parsed.bestiaryKills),
      bossKills: sanitizeBossKills(parsed.bossKills),
      bestiaryBounties: sanitizeBountyState(parsed.bestiaryBounties),
      achievements: Array.isArray(parsed.achievements) ? [...new Set(parsed.achievements.filter(isAchievementId))] : [],
      equippedTitle: isAchievementId(parsed.equippedTitle) && Array.isArray(parsed.achievements) && parsed.achievements.includes(parsed.equippedTitle) ? parsed.equippedTitle : null,
      creatorCode: typeof parsed.creatorCode === "string" && /^[A-Z0-9_]{3,16}$/.test(parsed.creatorCode) ? parsed.creatorCode : null,
      creatorCodeSetAt: typeof parsed.creatorCode === "string" && typeof parsed.creatorCodeSetAt === "number" && Number.isFinite(parsed.creatorCodeSetAt) ? parsed.creatorCodeSetAt : null,
      riftsCleared: typeof parsed.riftsCleared === "number" && Number.isFinite(parsed.riftsCleared) ? Math.max(0, Math.floor(parsed.riftsCleared)) : 0,
      bestRarityFound: typeof parsed.bestRarityFound === "number" && Number.isFinite(parsed.bestRarityFound) ? Math.max(-1, Math.min(5, Math.floor(parsed.bestRarityFound))) : -1,
      ageVerification: sanitizeAgeVerification(parsed.ageVerification),
      eternal: sanitizeEternalState(parsed.eternal),
      expeditions: sanitizeExpeditionState(parsed.expeditions),
      dailyShop: sanitizeDailyShopState(parsed.dailyShop),
      momentOffers: sanitizeMomentOfferState(parsed.momentOffers),
      vip: sanitizeVipState(parsed.vip),
      rankedPrizesGranted: Array.isArray(parsed.rankedPrizesGranted) ? parsed.rankedPrizesGranted.filter((x: unknown): x is string => typeof x === "string").slice(-200) : [],
      rankedTrophies: Array.isArray(parsed.rankedTrophies)
        ? parsed.rankedTrophies
            .filter((x: unknown): x is RankedTrophy => {
              const o = x as RankedTrophy;
              return !!o && (o.board === "SEASON" || o.board === "DUEL" || o.board === "ETERNAL") && typeof o.period === "string" && Number.isInteger(o.place) && o.place >= 1 && typeof o.atMs === "number";
            })
            .slice(-200)
        : [],
      gemTradeLog: Array.isArray(parsed.gemTradeLog) ? parsed.gemTradeLog.filter((x: unknown): x is number => typeof x === "number" && Number.isFinite(x)).slice(-50) : [],
      duel: sanitizeDuelProfile(parsed.duel),
      colossus: sanitizeColossusProfile(parsed.colossus),
      dailyLogin: sanitizeDailyLogin(parsed.dailyLogin),
      beginner: sanitizeBeginnerState(parsed.beginner),
      collections: sanitizeCollectionsState(parsed.collections),
      discoveredItemIds: Array.isArray(parsed.discoveredItemIds) ? [...new Set((parsed.discoveredItemIds as unknown[]).filter((x): x is string => typeof x === "string"))] : [],
      equippedCastleSkinId: typeof parsed.equippedCastleSkinId === "string" ? parsed.equippedCastleSkinId : null,
      evolvedSkinIds: Array.isArray(parsed.evolvedSkinIds) ? [...new Set((parsed.evolvedSkinIds as unknown[]).filter((x): x is string => typeof x === "string"))] : [],
      talents: sanitizeTalentRanks(parsed.talents, typeof parsed.seasonBestWave === "number" ? parsed.seasonBestWave : 0),
      // MARKETPLACE / LEILÃO (save v18 -> v19) — brand new field, same
      // "sensible fresh-account default for a pre-existing save" pattern as
      // every other additive migration in this function: no auction has
      // ever existed for a save older than this field.
      auctionListings: parseAuctionListings(parsed.auctionListings),
      // GEMS ECONOMY v2 (save v19 -> v20) — brand new field, same
      // "sensible fresh-account default for a pre-existing save" pattern as
      // every other additive migration in this function: no save older
      // than this field has ever unlocked Trading.
      tradeUnlocked: typeof parsed.tradeUnlocked === "boolean" ? parsed.tradeUnlocked : false,
      // PLAYER ECONOMY UNIFICATION (save v20 -> v21) — brand new field, same
      // "sensible fresh-account default for a pre-existing save" pattern as
      // every other additive migration in this function.
      activeTradeSession: parseActiveTradeSession(parsed.activeTradeSession),
    };
    return result;
  }
}

/** `storageKey` defaults to the Infinite (permanent) save — pass ASCENSION_STORAGE_KEY to read/write the separate, temporary Ascension namespace instead (see the const's own doc comment above). Both use the exact same SaveData shape and this exact same function — Ascension gameplay is architecturally just "GameEngine pointed at a different key", not a second parser. */
export function loadSave(storageKey: string = SAVE_STORAGE_KEY): SaveData {
  if (storageKey === ETERNAL_STORAGE_KEY) return loadEternalView();
  if (storageKey === HUNT_STORAGE_KEY) return loadHuntView();
  if (!isStorageAvailable()) return { ...emptySaveData(), playerId: generateId("player") };

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      const fresh = { ...emptySaveData(), playerId: generateId("player") };
      writeSave(fresh, storageKey);
      return fresh;
    }

    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const result = parseSaveObject(parsed);
    if (result.playerId !== parsed.playerId) writeSave(result, storageKey);
    return result;
  } catch {
    return { ...emptySaveData(), playerId: generateId("player") };
  }
}

type SaveWrittenListener = (storageKey: string) => void;
const saveWrittenListeners = new Set<SaveWrittenListener>();

/** Called after any save key is written to this device (the cloud sync uses it to schedule an upload). Returns an unsubscribe. */
export function onSaveWritten(listener: SaveWrittenListener): () => void {
  saveWrittenListeners.add(listener);
  return () => saveWrittenListeners.delete(listener);
}

function notifySaveWritten(storageKey: string): void {
  for (const l of saveWrittenListeners) {
    try {
      l(storageKey);
    } catch {
      // a listener failing never breaks saving
    }
  }
}

export function writeSave(data: SaveData, storageKey: string = SAVE_STORAGE_KEY): void {
  if (!isStorageAvailable()) return;
  if (storageKey === ETERNAL_STORAGE_KEY) {
    writeEternalView(data);
    return;
  }
  if (storageKey === HUNT_STORAGE_KEY) {
    writeHuntView(data);
    return;
  }
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(data));
    notifySaveWritten(storageKey);
  } catch {
    // Storage unavailable/full — progress simply won't persist this session.
  }
}

/** Loads, applies `updates`, writes back, and returns the merged result. Pass ASCENSION_STORAGE_KEY as `storageKey` to update the separate Ascension namespace instead of the Infinite save. */
export function updateSave(updates: Partial<SaveData>, storageKey: string = SAVE_STORAGE_KEY): SaveData {
  const current = loadSave(storageKey);
  const next: SaveData = { ...current, ...updates, lastPlayedAt: Date.now() };
  writeSave(next, storageKey);
  return next;
}

export function recordRunResult(waveReached: number, storageKey: string = SAVE_STORAGE_KEY): SaveData {
  const current = loadSave(storageKey);
  return updateSave(
    {
      bestWave: Math.max(current.bestWave, waveReached),
      seasonBestWave: Math.max(current.seasonBestWave, waveReached),
    },
    storageKey,
  );
}

/** Rolled item values (config/itemRolls.ts) are kept only when they fit the item's shown range; anything else falls back to the listed value. */
function sanitizeItemRolls<T extends { itemDefinitionId: string; rolls?: unknown }>(item: T): T {
  const def = getItemDefinition(item.itemDefinitionId);
  const raw = item.rolls;
  if (!def || !Array.isArray(raw)) {
    const { rolls: _drop, ...rest } = item;
    void _drop;
    return rest as T;
  }
  const rolls = def.effects.map((effect, i) => {
    const v = raw[i];
    const { min, max } = effectRange(effect, def.rarity);
    return typeof v === "number" && Number.isFinite(v) && v >= min - 1e-9 && v <= max + 1e-9 ? v : effect.value;
  });
  return { ...item, rolls };
}


// ---------------------------------------------------------------------------
// MODO ETERNO — a second castle on the same account. The account (gems,
// items, skins, bestiary, achievements, pass, prestige…) is ONE save under
// SAVE_STORAGE_KEY; the Eternal castle only keeps its own castle progress
// (CASTLE_FIELDS) under ETERNAL_STORAGE_KEY. A GameEngine pointed at
// ETERNAL_STORAGE_KEY reads the account with the Eternal castle laid over it
// and, on every write, puts the account part back into the main save and the
// castle part into the Eternal one — so nothing account-wide can drift
// between the two castles. In the Eternal view `seasonBestWave` is the
// Eternal record (it never resets).
// ---------------------------------------------------------------------------
export const ETERNAL_STORAGE_KEY = "hordenova.eternal.save.v1";

export const CASTLE_FIELDS = [
  "currentWave",
  "gold",
  "towerLoadout",
  "mapLayoutId",
  "seasonBestWave",
  "towerMasteryLevels",
  "towerManaLevels",
  "castleHpBonus",
  "garrisonLevel",
  "hordeAdaptation",
  "city",
  "rift",
  "talents",
  "bossSiege",
] as const satisfies readonly (keyof SaveData)[];

export type CastleFields = Pick<SaveData, (typeof CASTLE_FIELDS)[number]>;

export function pickCastle(data: SaveData): CastleFields {
  return Object.fromEntries(CASTLE_FIELDS.map((k) => [k, data[k]])) as CastleFields;
}

/** A brand-new Eternal castle: wave 1, starting gold, no towers. */
export function freshCastle(): CastleFields {
  return pickCastle({ ...emptySaveData(), playerId: "" });
}

function readEternalRaw(): Record<string, unknown> | null {
  if (!isStorageAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(ETERNAL_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Does this account already have an Eternal castle? */
export function hasEternalCastle(): boolean {
  return readEternalRaw() !== null;
}

function loadEternalView(): SaveData {
  const main = loadSave(SAVE_STORAGE_KEY);
  const raw = readEternalRaw();
  const castle: Record<string, unknown> = raw ? Object.fromEntries(CASTLE_FIELDS.filter((k) => k in raw).map((k) => [k, raw[k]])) : { ...freshCastle() };
  return parseSaveObject({ ...(JSON.parse(JSON.stringify(main)) as Partial<SaveData>), ...(castle as Partial<SaveData>) });
}

function writeEternalView(data: SaveData): void {
  const main = loadSave(SAVE_STORAGE_KEY);
  const account: SaveData = { ...data };
  for (const k of CASTLE_FIELDS) (account as unknown as Record<string, unknown>)[k] = main[k];
  writeSave(account, SAVE_STORAGE_KEY);
  writeEternalCastle(pickCastle(data));
}

export function writeEternalCastle(castle: CastleFields): void {
  if (!isStorageAvailable()) return;
  try {
    window.localStorage.setItem(ETERNAL_STORAGE_KEY, JSON.stringify(castle));
    notifySaveWritten(ETERNAL_STORAGE_KEY);
  } catch {
    /* storage full — the castle simply won't persist this session */
  }
}

/** The Eternal castle as it stands (sanitized), or null when the account has none yet. */
export function loadEternalCastle(): CastleFields | null {
  if (!hasEternalCastle()) return null;
  return pickCastle(loadEternalView());
}


// ---------------------------------------------------------------------------
// CAÇADA (config/hunt.ts) — a temporary third castle on the same account,
// laid over it exactly like the Eternal one: the account part of every write
// goes back to the main save (so the Bestiary, items, gems… are shared) and
// the castle part stays here. It is rebuilt from the Season castle every time
// a hunt starts, so nothing done inside a hunt reaches the Season castle.
// ---------------------------------------------------------------------------
export const HUNT_STORAGE_KEY = "hordenova.hunt.save.v1";
export const HUNT_META_KEY = "hordenova.hunt.meta.v1";

function readJson(key: string): unknown {
  if (!isStorageAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  if (!isStorageAvailable()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    notifySaveWritten(key);
  } catch {
    /* storage full — the hunt simply won't persist this session */
  }
}

export function loadHuntMeta(): HuntMeta {
  return sanitizeHuntMeta(readJson(HUNT_META_KEY));
}

export function writeHuntMeta(meta: HuntMeta): void {
  writeJson(HUNT_META_KEY, meta);
}

function loadHuntView(): SaveData {
  const main = loadSave(SAVE_STORAGE_KEY);
  const raw = readJson(HUNT_STORAGE_KEY) as Record<string, unknown> | null;
  const castle: Record<string, unknown> = raw ? Object.fromEntries(CASTLE_FIELDS.filter((k) => k in raw).map((k) => [k, raw[k]])) : { ...freshCastle() };
  return parseSaveObject({ ...(JSON.parse(JSON.stringify(main)) as Partial<SaveData>), ...(castle as Partial<SaveData>) });
}

function writeHuntView(data: SaveData): void {
  const main = loadSave(SAVE_STORAGE_KEY);
  const account: SaveData = { ...data };
  for (const k of CASTLE_FIELDS) (account as unknown as Record<string, unknown>)[k] = main[k];
  writeSave(account, SAVE_STORAGE_KEY);
  writeJson(HUNT_STORAGE_KEY, pickCastle(data));
}

/**
 * Starts a hunt of PHASES[phaseIndex]: copies the Season castle (towers,
 * talents, mastery, city, gold…) into a fresh hunt castle placed at the
 * phase's first wave. Returns false when the phase can't be hunted yet.
 */
export function beginHunt(phaseIndex: number): boolean {
  const season = loadSave(SAVE_STORAGE_KEY);
  const run = planHunt(phaseIndex, season.seasonBestWave, season.currentWave);
  if (!run) return false;
  const castle: CastleFields = {
    ...pickCastle(season),
    currentWave: run.startWave,
    rift: freshCastle().rift,
    bossSiege: null,
    hordeAdaptation: freshCastle().hordeAdaptation,
  };
  writeJson(HUNT_STORAGE_KEY, castle);
  writeHuntMeta({ ...loadHuntMeta(), active: run });
  return true;
}

/** Ends the active hunt (won or abandoned); the hunt castle is thrown away. */
export function endHunt(): void {
  writeHuntMeta({ ...loadHuntMeta(), active: null });
  if (!isStorageAvailable()) return;
  try {
    window.localStorage.removeItem(HUNT_STORAGE_KEY);
  } catch {
    /* nothing to clean */
  }
}
