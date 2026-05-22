import { create } from "zustand";

export interface VirtualInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
}

export type BridgeCommand =
  | { type: "plant"; payload: { plotId: string } }
  | { type: "harvest"; payload: { plotId: string } }
  | { type: "sell"; payload: { amount: number } };

export interface MoveToTarget {
  x: number;
  z: number;
  label: string;
}

interface BridgeState {
  wsEnabled: boolean;
  wsConnected: boolean;
  virtualInput: VirtualInput;
  pendingCommand: BridgeCommand | null;
  playerPosition: { x: number; y: number; z: number };
  thoughtText: string | null;
  moveToTarget: MoveToTarget | null;
  arrivedLabel: string | null;

  setWsEnabled: (v: boolean) => void;
  setWsConnected: (v: boolean) => void;
  setVirtualInput: (input: Partial<VirtualInput>) => void;
  clearVirtualInput: () => void;
  setPendingCommand: (cmd: BridgeCommand | null) => void;
  setPlayerPosition: (pos: { x: number; y: number; z: number }) => void;
  setThought: (text: string, duration?: number) => void;
  clearThought: () => void;
  setMoveToTarget: (target: MoveToTarget | null) => void;
  setArrivedLabel: (label: string | null) => void;
}

const DEFAULT_INPUT: VirtualInput = {
  forward: false,
  backward: false,
  left: false,
  right: false,
};

let thoughtTimer: ReturnType<typeof setTimeout> | null = null;

export const useBridgeStore = create<BridgeState>()((set) => ({
  wsEnabled: false,
  wsConnected: false,
  virtualInput: DEFAULT_INPUT,
  pendingCommand: null,
  playerPosition: { x: 0, y: 1, z: 0 },
  thoughtText: null,
  moveToTarget: null,
  arrivedLabel: null,

  setWsEnabled: (v) => set({ wsEnabled: v }),
  setWsConnected: (v) => set({ wsConnected: v }),
  setVirtualInput: (input) =>
    set((s) => ({ virtualInput: { ...s.virtualInput, ...input } })),
  clearVirtualInput: () => set({ virtualInput: DEFAULT_INPUT }),
  setPendingCommand: (cmd) => set({ pendingCommand: cmd }),
  setPlayerPosition: (pos) => set({ playerPosition: pos }),
  clearThought: () => set({ thoughtText: null }),
  setMoveToTarget: (target) => set({ moveToTarget: target }),
  setArrivedLabel: (label) => set({ arrivedLabel: label }),

  setThought: (text, duration = 5000) => {
    if (thoughtTimer) clearTimeout(thoughtTimer);
    console.log(`%c🤖 IA: ${text}`, "color: #a855f7; font-weight: bold;");
    set({ thoughtText: text });
    thoughtTimer = setTimeout(() => set({ thoughtText: null }), duration);
  },
}));
