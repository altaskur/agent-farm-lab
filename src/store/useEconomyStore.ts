import { create } from 'zustand';

export const BASE_PUMPKIN_PRICE = 25;
export const MIN_PUMPKIN_PRICE  = 8;
export const MAX_PUMPKIN_PRICE  = 45;

export const BASE_SEED_COST     = 10;
export const MIN_SEED_COST      = 10;
export const MAX_SEED_COST      = 28;

export const SUPPLY_WINDOW_MS   = 10 * 60 * 1000;
export const RECOVERY_TICK_MS   =  3 * 60 * 1000;
export const MARKET_EVENT_MS    =  6 * 60 * 60 * 1000;
export const GROWTH_STAGE_MS    =  2 * 60 * 1000;

interface PressureTier {
  threshold:  number;
  priceDrop:  number;
  seedRise:   number;
}

export const PRESSURE_TIERS: PressureTier[] = [
  { threshold: 0, priceDrop: 2, seedRise: 0.5 },
  { threshold: 3, priceDrop: 3, seedRise: 1.0 },
  { threshold: 8, priceDrop: 4, seedRise: 1.5 },
];

export interface MarketEvent {
  id:          string;
  name:        string;
  delta:       number;
  probability: number;
}

export const MARKET_EVENTS: MarketEvent[] = [
  { id: 'calm',     name: 'Mercado tranquilo',       delta:   0, probability: 0.40 },
  { id: 'demand',   name: 'Buena demanda 📈',         delta:  +5, probability: 0.25 },
  { id: 'surplus',  name: 'Exceso de oferta 📉',      delta:  -4, probability: 0.20 },
  { id: 'festival', name: 'Festival de temporada 🎉', delta: +12, probability: 0.10 },
  { id: 'crisis',   name: 'Crisis de mercado 💥',     delta: -10, probability: 0.05 },
];

export interface EconomySaveData {
  marketPrice:      number;
  seedCost:         number;
  salesInWindow:    number;
  windowStart:      number;
  lastRecoveryTick: number;
  lastMarketEvent:  number;
  currentEventId:   string;
}

interface EconomyState extends EconomySaveData {
  registerSale:      (units: number) => number;
  recoveryTick:      () => void;
  checkMarketEvent:  () => void;
  loadFromSave:      (saved: Partial<EconomySaveData>) => void;
  getEconomySnapshot: () => EconomySaveData;
}

function pickRandomEvent(): MarketEvent {
  const rand = Math.random();
  let accum  = 0;
  for (const event of MARKET_EVENTS) {
    accum += event.probability;
    if (rand <= accum) return event;
  }
  return MARKET_EVENTS[0];
}

function getActiveTier(salesInWindow: number): PressureTier {
  return [...PRESSURE_TIERS]
    .reverse()
    .find(t => salesInWindow > t.threshold) ?? PRESSURE_TIERS[0];
}

export const useEconomyStore = create<EconomyState>()((set, get) => ({
  marketPrice:      BASE_PUMPKIN_PRICE,
  seedCost:         BASE_SEED_COST,
  salesInWindow:    0,
  windowStart:      Date.now(),
  lastRecoveryTick: Date.now(),
  lastMarketEvent:  Date.now(),
  currentEventId:   'calm',

  registerSale: (units) => {
    const state = get();
    const now   = Date.now();

    const inWindow       = now - state.windowStart < SUPPLY_WINDOW_MS;
    const newSalesInWindow = inWindow ? state.salesInWindow + units : units;
    const newWindowStart   = inWindow ? state.windowStart           : now;

    const tier = getActiveTier(newSalesInWindow);

    const earnings = Math.round(units * state.marketPrice);

    const newPrice = Math.max(
      MIN_PUMPKIN_PRICE,
      state.marketPrice - units * tier.priceDrop,
    );

    const newSeedCost = Math.min(
      MAX_SEED_COST,
      state.seedCost + tier.seedRise,
    );

    set({
      marketPrice:   newPrice,
      seedCost:      newSeedCost,
      salesInWindow: newSalesInWindow,
      windowStart:   newWindowStart,
    });

    return earnings;
  },

  recoveryTick: () => {
    const state      = get();
    const now        = Date.now();
    const eventDelta = MARKET_EVENTS.find(e => e.id === state.currentEventId)?.delta ?? 0;
    const targetPrice = Math.min(MAX_PUMPKIN_PRICE, BASE_PUMPKIN_PRICE + eventDelta);

    set({
      marketPrice:      Math.min(targetPrice,  state.marketPrice + 1),
      seedCost:         Math.max(MIN_SEED_COST, parseFloat((state.seedCost - 0.5).toFixed(1))),
      lastRecoveryTick: now,
    });
  },

  checkMarketEvent: () => {
    const state = get();
    const now   = Date.now();
    if (now - state.lastMarketEvent < MARKET_EVENT_MS) return;

    const chosen     = pickRandomEvent();
    const eventDelta = chosen.delta;
    const newPrice   = Math.min(
      MAX_PUMPKIN_PRICE,
      Math.max(MIN_PUMPKIN_PRICE, BASE_PUMPKIN_PRICE + eventDelta),
    );

    set({
      currentEventId:  chosen.id,
      marketPrice:     newPrice,
      lastMarketEvent: now,
    });
  },

  loadFromSave: (saved) => {
    set({
      marketPrice:      saved.marketPrice      ?? BASE_PUMPKIN_PRICE,
      seedCost:         saved.seedCost         ?? BASE_SEED_COST,
      salesInWindow:    saved.salesInWindow    ?? 0,
      windowStart:      saved.windowStart      ?? Date.now(),
      lastRecoveryTick: saved.lastRecoveryTick ?? Date.now(),
      lastMarketEvent:  saved.lastMarketEvent  ?? Date.now(),
      currentEventId:   saved.currentEventId   ?? 'calm',
    });
  },

  getEconomySnapshot: (): EconomySaveData => {
    const s = get();
    return {
      marketPrice:      s.marketPrice,
      seedCost:         s.seedCost,
      salesInWindow:    s.salesInWindow,
      windowStart:      s.windowStart,
      lastRecoveryTick: s.lastRecoveryTick,
      lastMarketEvent:  s.lastMarketEvent,
      currentEventId:   s.currentEventId,
    };
  },
}));
