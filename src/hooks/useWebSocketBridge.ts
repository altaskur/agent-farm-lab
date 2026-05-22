import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useEconomyStore } from '../store/useEconomyStore';
import { useBridgeStore } from '../store/useBridgeStore';
import type { BridgeCommand } from '../store/useBridgeStore';
import { useNotificationStore } from '../store/useNotificationStore';

const WS_URL = 'ws://localhost:3001';
const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS  = 16000;

const MERCHANT_POS = { x: -8, z: -8 };

export function useWebSocketBridge() {
  const wsRef        = useRef<WebSocket | null>(null);
  const retryDelay   = useRef(RECONNECT_BASE_MS);
  const retryTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopped      = useRef(false);

  const { setWsConnected, setVirtualInput, clearVirtualInput, setPendingCommand } = useBridgeStore.getState();
  const { setShowNotification } = useNotificationStore.getState();

  function buildStateSnapshot() {
    const { coins, pumpkinsOwned, plots } = useGameStore.getState();
    const { marketPrice, seedCost, currentEventId } = useEconomyStore.getState();
    const { playerPosition } = useBridgeStore.getState();

    const plotsForMcp = plots.map(({ id, position, status }) => ({ id, position, status }));

    return {
      type: 'state',
      payload: { coins, pumpkinsOwned, plots: plotsForMcp, playerPosition, marketPrice, seedCost, marketEvent: currentEventId },
    };
  }

  function sendState(ws: WebSocket) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(buildStateSnapshot()));
  }

  function send(ws: WebSocket, msg: object) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  }

  function handleMessage(ws: WebSocket, raw: string) {
    let msg: { type: string; payload?: unknown };
    try { msg = JSON.parse(raw); } catch { return; }

    switch (msg.type) {

      case 'move': {
        const p = msg.payload as Partial<{ forward: boolean; backward: boolean; left: boolean; right: boolean }>;
        setVirtualInput({ forward: !!p.forward, backward: !!p.backward, left: !!p.left, right: !!p.right });
        break;
      }

      case 'move_stop':
        clearVirtualInput();
        useBridgeStore.getState().setMoveToTarget(null);
        break;

      case 'move_to': {
        const p = msg.payload as { plotId?: string; merchant?: boolean; x?: number; z?: number };
        let x: number | undefined;
        let z: number | undefined;
        let label = 'unknown';

        if (p.plotId) {
          const plot = useGameStore.getState().plots.find(pl => pl.id === p.plotId);
          if (plot) { x = plot.position[0]; z = plot.position[2]; label = p.plotId; }
        } else if (p.merchant) {
          x = MERCHANT_POS.x; z = MERCHANT_POS.z; label = 'merchant';
        } else if (p.x !== undefined && p.z !== undefined) {
          x = p.x; z = p.z; label = `${p.x},${p.z}`;
        }

        if (x !== undefined && z !== undefined) {
          useBridgeStore.getState().setMoveToTarget({ x, z, label });
        }
        break;
      }

      case 'plant':
      case 'harvest':
      case 'sell':
        setPendingCommand({ type: msg.type, payload: msg.payload } as BridgeCommand);
        break;

      case 'thought': {
        const p = msg.payload as { text?: string; duration?: number };
        if (p.text) useBridgeStore.getState().setThought(p.text, p.duration);
        break;
      }

      case 'get_state':
        sendState(ws);
        break;
    }
  }

  function disconnect() {
    if (retryTimeout.current) { clearTimeout(retryTimeout.current); retryTimeout.current = null; }
    wsRef.current?.close();
    wsRef.current = null;
    clearVirtualInput();
    useBridgeStore.getState().setMoveToTarget(null);
    setWsConnected(false);
  }

  function connect() {
    if (stopped.current) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      retryDelay.current = RECONNECT_BASE_MS;
      setWsConnected(true);
      setShowNotification('🔌 Bridge WS conectado', 'success');
      sendState(ws);
    };

    ws.onmessage = (e) => handleMessage(ws, e.data as string);

    ws.onclose = () => {
      setWsConnected(false);
      clearVirtualInput();
      useBridgeStore.getState().setMoveToTarget(null);
      if (!stopped.current && useBridgeStore.getState().wsEnabled) {
        retryTimeout.current = setTimeout(() => {
          retryDelay.current = Math.min(retryDelay.current * 2, RECONNECT_MAX_MS);
          connect();
        }, retryDelay.current);
      }
    };

    ws.onerror = () => { ws.close(); };
  }

  useEffect(() => {
    const unsubEnabled = useBridgeStore.subscribe((state, prev) => {
      if (state.wsEnabled === prev.wsEnabled) return;
      if (state.wsEnabled) {
        stopped.current = false;
        retryDelay.current = RECONNECT_BASE_MS;
        connect();
      } else {
        stopped.current = true;
        disconnect();
      }
    });

    const unsubArrived = useBridgeStore.subscribe((state, prev) => {
      if (!state.arrivedLabel || state.arrivedLabel === prev.arrivedLabel) return;
      if (wsRef.current) send(wsRef.current, { type: 'arrived', payload: { target: state.arrivedLabel } });
      useBridgeStore.getState().setArrivedLabel(null);
    });

    const unsubGame = useGameStore.subscribe((s, prev) => {
      const relevant =
        s.coins          !== prev.coins          ||
        s.pumpkinsOwned  !== prev.pumpkinsOwned  ||
        s.plots.some((p, i) => p.status !== prev.plots[i]?.status);
      if (relevant && wsRef.current) sendState(wsRef.current);
    });

    const unsubEconomy = useEconomyStore.subscribe((s, prev) => {
      const relevant =
        s.marketPrice    !== prev.marketPrice    ||
        s.currentEventId !== prev.currentEventId;
      if (relevant && wsRef.current) sendState(wsRef.current);
    });

    return () => {
      stopped.current = true;
      disconnect();
      unsubEnabled();
      unsubArrived();
      unsubGame();
      unsubEconomy();
    };
  }, []);
}
