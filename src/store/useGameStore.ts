import { create } from 'zustand';
import { GROWTH_STAGE_MS } from './useEconomyStore';

export type PlotStatus = 'empty' | 'seeded' | 'sprouting' | 'mature';

export interface PlotData {
  id: string;
  position: [number, number, number];
  status: PlotStatus;
  plantedAt: number | null;
}

export const SEED_COST = 10;
export const PUMPKIN_PRICE = 25;

interface GameState {
  coins: number;
  pumpkinsOwned: number;
  plots: PlotData[];
  isShopOpen: boolean;
  isPaused: boolean;
  highlightedId: string | null;
  addCoins: (amount: number) => void;
  plantSeed: (plotId: string, seedCost: number) => boolean;
  growPlot: (plotId: string, status: PlotStatus) => void;
  harvestPlot: (plotId: string) => void;
  removePumpkins: (amount: number) => void;
  sellPumpkins: (amount: number) => void;
  openShop: () => void;
  closeShop: () => void;
  setHighlight: (id: string | null) => void;
  setPaused: (paused: boolean) => void;
  resetGame: () => void;
  reconcilePlots: () => void;
}

const initialPlots: PlotData[] = [
  { id: 'plot-1', position: [-3, 0.05, -3], status: 'empty', plantedAt: null },
  { id: 'plot-2', position: [0, 0.05, -3],  status: 'empty', plantedAt: null },
  { id: 'plot-3', position: [3, 0.05, -3],  status: 'empty', plantedAt: null },
  { id: 'plot-4', position: [-3, 0.05, 0],  status: 'empty', plantedAt: null },
  { id: 'plot-5', position: [0, 0.05, 0],   status: 'empty', plantedAt: null },
  { id: 'plot-6', position: [3, 0.05, 0],   status: 'empty', plantedAt: null },
  { id: 'plot-7', position: [-3, 0.05, 3],  status: 'empty', plantedAt: null },
  { id: 'plot-8', position: [0, 0.05, 3],   status: 'empty', plantedAt: null },
  { id: 'plot-9', position: [3, 0.05, 3],   status: 'empty', plantedAt: null },
];

export const useGameStore = create<GameState>()((set, get) => ({
  coins: 100,
  pumpkinsOwned: 0,
  plots: initialPlots,
  isShopOpen: false,
  isPaused: false,
  highlightedId: null,

  addCoins: (amount) => set((state) => ({ coins: state.coins + amount })),

  plantSeed: (plotId, seedCost) => {
    const state = get();
    const plot = state.plots.find(p => p.id === plotId);
    if (!plot || plot.status !== 'empty') return false;
    if (state.coins < seedCost) return false;
    set((s) => ({
      coins: s.coins - seedCost,
      plots: s.plots.map(p =>
        p.id === plotId
          ? { ...p, status: 'seeded', plantedAt: Date.now() }
          : p
      ),
    }));
    return true;
  },

  growPlot: (plotId, status) => set((state) => ({
    plots: state.plots.map(p => p.id === plotId ? { ...p, status } : p),
  })),

  harvestPlot: (plotId) => set((state) => {
    const plot = state.plots.find(p => p.id === plotId);
    if (!plot || plot.status !== 'mature') return {};
    return {
      plots: state.plots.map(p =>
        p.id === plotId ? { ...p, status: 'empty', plantedAt: null } : p
      ),
      pumpkinsOwned: state.pumpkinsOwned + 1,
    };
  }),

  removePumpkins: (amount) => set((state) => {
    const toRemove = Math.min(amount, state.pumpkinsOwned);
    if (toRemove <= 0) return {};
    return { pumpkinsOwned: state.pumpkinsOwned - toRemove };
  }),

  sellPumpkins: (amount) => set((state) => {
    const toSell = Math.min(amount, state.pumpkinsOwned);
    if (toSell <= 0) return {};
    return {
      pumpkinsOwned: state.pumpkinsOwned - toSell,
      coins: state.coins + toSell * PUMPKIN_PRICE,
    };
  }),

  reconcilePlots: () => {
    const now = Date.now();
    set((state) => ({
      plots: state.plots.map((plot) => {
        if (!plot.plantedAt || plot.status === 'empty' || plot.status === 'mature') return plot;
        const elapsed = now - plot.plantedAt;
        if (elapsed >= GROWTH_STAGE_MS * 2) return { ...plot, status: 'mature' };
        if (elapsed >= GROWTH_STAGE_MS && plot.status === 'seeded') return { ...plot, status: 'sprouting' };
        return plot;
      }),
    }));
  },

  openShop: () => set({ isShopOpen: true }),
  closeShop: () => set({ isShopOpen: false }),
  setHighlight: (id) => set({ highlightedId: id }),
  setPaused: (paused) => set({ isPaused: paused }),

  resetGame: () => set({ coins: 100, pumpkinsOwned: 0, plots: initialPlots, isShopOpen: false, isPaused: false }),
}));
