import { generateId } from "@/utils/id";

/**
 * HORDENOVA LEDGER — Item System spec section 20. NOT a blockchain: a
 * plain, local, append-only event log recording every state change the
 * economy cares about, shaped so a future backend can accept the exact
 * same event records over an API (spec section 31) instead of this file's
 * localStorage write.
 *
 * Kept in its OWN storage key, separate from SaveSystem's save blob — it's
 * an audit trail, not player-resumable state, and grows differently (it
 * only ever appends). Capped locally at LEDGER_MAX_EVENTS because a
 * client-side log has to fit in localStorage; a server-side ledger would
 * not need this cap; the cap is a local-storage limitation, not a design
 * intent, so it's called out here rather than silently dropped.
 */
export type LedgerEventType =
  | "ITEM_CREATED"
  | "ITEM_DROPPED"
  | "ITEM_ACQUIRED"
  | "ITEM_TRADED"
  | "ITEM_CONSUMED"
  | "ITEM_DESTROYED"
  | "ITEM_BOUND"
  // Gem Economy (Progression 2.0 spec section 38) — reuses this SAME
  // ledger rather than a parallel log, per "Integrar ao Economy Ledger
  // existente". These events carry `amount` instead of item fields.
  | "GEMS_EARNED"
  | "GEMS_SPENT"
  | "GEM_SHARDS_EARNED"
  | "INVENTORY_EXPANSION_PURCHASED"
  | "COSMETIC_PURCHASED"
  // MARKETPLACE / LEILÃO (spec section 20/22) — reuses this SAME ledger,
  // same as the Gem Economy events above, so auction activity feeds the
  // exact same "trade volume / average price / auction count" analysis
  // this file was already built to support, rather than a parallel log.
  | "AUCTION_LISTED"
  | "AUCTION_BID_PLACED"
  | "AUCTION_SETTLED_SOLD"
  | "AUCTION_SETTLED_UNSOLD"
  | "AUCTION_CANCELLED"
  // PLAYER ECONOMY UNIFICATION — Direct Trade's Purchased-Gems leg, mirroring
  // ITEM_TRADED's own "trade:<sessionId>" source exactly. Never GEMS_EARNED/
  // GEMS_SPENT: those mean "this save's balance moved against the game's own
  // sinks/faucets", not a peer-to-peer transfer between two players' Gems.
  | "GEMS_TRADED"
  // PROGRAMA DE CRIADORES — a real-money purchase made with a creator code: `source` = "creator:<CODE>:<packId>",
  // `amount` = the price in BRL cents. A record for the payout; the payout itself is settled from the payment provider.
  | "CREATOR_SALE";

export interface LedgerEvent {
  eventId: string;
  timestamp: number;
  eventType: LedgerEventType;
  /** Present for ITEM_* events and the AUCTION_* events (which are always about one real item instance), absent for the Gem Economy event types (GEMS_EARNED, GEMS_SPENT, GEM_SHARDS_EARNED, INVENTORY_EXPANSION_PURCHASED, COSMETIC_PURCHASED). */
  itemInstanceId?: string;
  itemDefinitionId?: string;
  fromOwner: string | null;
  toOwner: string | null;
  /** Free-form provenance string — a boss id, "trade:<sessionId>", "auction:<listingId>", a milestone wave number, "specialization:<id>", etc. */
  source: string;
  /** Present for GEMS_EARNED/GEMS_SPENT/GEM_SHARDS_EARNED/GEMS_TRADED — the gold-equivalent quantity, and for COSMETIC_PURCHASED/INVENTORY_EXPANSION_PURCHASED the gem cost paid. Absent for ITEM_* events. */
  amount?: number;
  /** GEMS ECONOMY v2 — present ONLY for GEMS_EARNED/GEMS_SPENT/GEMS_TRADED: which of the two real, separately-tracked balances this event moved (see engine/SaveSystem.ts's SaveData.freeGems/purchasedGems). Never absent for a real dual-currency event — an old pre-migration ledger entry simply has no `currency` at all, which callers must treat as historical, not as either bucket. GEMS_TRADED is always "PURCHASED" — Free Gems structurally cannot enter a TradeOffer (see engine/TradeManager.ts). */
  currency?: "FREE" | "PURCHASED";
}

const LEDGER_STORAGE_KEY = "hordenova.ledger.v1";
const LEDGER_MAX_EVENTS = 500;

function isStorageAvailable(): boolean {
  try {
    return typeof window !== "undefined" && !!window.localStorage;
  } catch {
    return false;
  }
}

function isValidEvent(raw: unknown): raw is LedgerEvent {
  if (!raw || typeof raw !== "object") return false;
  const e = raw as Partial<LedgerEvent>;
  return (
    typeof e.eventId === "string" &&
    typeof e.timestamp === "number" &&
    typeof e.eventType === "string" &&
    typeof e.source === "string" &&
    (e.itemInstanceId === undefined || typeof e.itemInstanceId === "string") &&
    (e.itemDefinitionId === undefined || typeof e.itemDefinitionId === "string") &&
    (e.amount === undefined || typeof e.amount === "number") &&
    (e.currency === undefined || e.currency === "FREE" || e.currency === "PURCHASED")
  );
}

export function getLedgerEvents(): LedgerEvent[] {
  if (!isStorageAvailable()) return [];
  try {
    const raw = window.localStorage.getItem(LEDGER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidEvent);
  } catch {
    return [];
  }
}

/** Appends one event and returns it (with its assigned eventId/timestamp). Trims the oldest events past LEDGER_MAX_EVENTS — see file header. */
type LedgerListener = (event: LedgerEvent) => void;
const ledgerListeners = new Set<LedgerListener>();

/** Called with every event as it's appended (the admin telemetry mirrors the economy through this). */
export function onLedgerAppend(listener: LedgerListener): () => void {
  ledgerListeners.add(listener);
  return () => ledgerListeners.delete(listener);
}

export function appendLedgerEvent(event: Omit<LedgerEvent, "eventId" | "timestamp">, now = Date.now()): LedgerEvent {
  const full: LedgerEvent = { ...event, eventId: generateId("ledger"), timestamp: now };
  for (const l of ledgerListeners) {
    try {
      l(full);
    } catch {
      /* a listener must never break the economy */
    }
  }
  if (!isStorageAvailable()) return full;
  try {
    const events = getLedgerEvents();
    events.push(full);
    const trimmed = events.length > LEDGER_MAX_EVENTS ? events.slice(events.length - LEDGER_MAX_EVENTS) : events;
    window.localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Storage unavailable/full — the event still happened in-memory (the
    // caller has `full`), it just won't be queryable after reload.
  }
  return full;
}

/** Item History (spec section 22) — every ledger event for one item instance, oldest first. */
export function getItemHistory(instanceId: string): LedgerEvent[] {
  return getLedgerEvents()
    .filter((e) => e.itemInstanceId === instanceId)
    .sort((a, b) => a.timestamp - b.timestamp);
}
