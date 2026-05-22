import { Canvas } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Physics } from '@react-three/rapier';
import { Lights } from './components/scene/Lights';
import { Ground } from './components/scene/Ground';
import { IsometricCamera } from './components/camera/IsometricCamera';
import { Player } from './components/player/Player';
import { Boundaries } from './components/scene/Boundaries';
import { Merchant } from './components/scene/Merchant';
import { Plot } from './components/farm/Plot';
import { NotificationDisplay } from './components/ui/NotificationDisplay';
import { ShopPanel } from './components/ui/ShopPanel';
import { MainMenu } from './components/ui/MainMenu';
import { PauseMenu } from './components/ui/PauseMenu';
import { useGameStore } from './store/useGameStore';
import { useEconomyStore } from './store/useEconomyStore';
import { MarketDisplay } from './components/ui/MarketDisplay';
import { AudioNotifications } from './assets/audio/AudioNotifications';
import { AudioControl } from './assets/audio/AudioControl';
import { AudioProvider } from './assets/audio/AudioProvider';
import { EconomyTicker } from './systems/EconomyTicker';
import { PlotTimerHUD } from './components/ui/PlotTimerHUD';
import { useWebSocketBridge } from './hooks/useWebSocketBridge';
import { BridgeControl } from './components/ui/BridgeControl';

type ScreenState = 'menu' | 'playing' | 'paused';

function GameBridge() {
  useWebSocketBridge();
  return null;
}

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('menu');
  const autoSaveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const coins = useGameStore((state) => state.coins);
  const pumpkinsOwned = useGameStore((state) => state.pumpkinsOwned);
  const plots = useGameStore((state) => state.plots);

  const AUTO_SAVE_INTERVAL_MS = 2 * 60 * 1000;

  const performAutoSave = useCallback(() => {
    const { coins, pumpkinsOwned, plots } = useGameStore.getState();
    localStorage.setItem('pumpkinFarmSave', JSON.stringify({
      coins,
      pumpkinsOwned,
      plots,
      savedAt: Date.now(),
      economy: useEconomyStore.getState().getEconomySnapshot(),
    }));
  }, []);

  const startNewGame = useCallback(() => {
    useGameStore.getState().resetGame();
    useGameStore.getState().setPaused(false);
    setScreen('playing');
  }, []);

  const startContinueGame = useCallback(() => {
    try {
      const raw = localStorage.getItem('pumpkinFarmSave');
      if (raw) {
        const save = JSON.parse(raw);
        if (save.economy) {
          useEconomyStore.getState().loadFromSave(save.economy);
        }
        useGameStore.getState().reconcilePlots();
      }
    } catch {
    }
    useGameStore.getState().setPaused(false);
    setScreen('playing');
  }, []);

  const exitToMenu = useCallback(() => {
    useGameStore.getState().setPaused(false);
    setScreen('menu');
  }, []);

  const resumeGame = useCallback(() => {
    useGameStore.getState().setPaused(false);
    setScreen('playing');
  }, []);

  const saveAndExit = useCallback(() => {
    performAutoSave();
    exitToMenu();
  }, [performAutoSave, exitToMenu]);

  const clearSave = useCallback(() => {
    if (globalThis.confirm('¿Seguro que quieres borrar la partida?')) {
      localStorage.removeItem('pumpkinFarmSave');
      exitToMenu();
    }
  }, [exitToMenu]);

  useEffect(() => {
    if (screen !== 'playing') return;

    autoSaveIntervalRef.current = setInterval(performAutoSave, AUTO_SAVE_INTERVAL_MS);

    return () => {
      if (autoSaveIntervalRef.current) clearInterval(autoSaveIntervalRef.current);
    };
  }, [screen, performAutoSave, AUTO_SAVE_INTERVAL_MS]);

  const shopOpen = useGameStore((state) => state.isShopOpen);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && screen === 'playing' && !shopOpen) {
        e.preventDefault();
        useGameStore.getState().setPaused(true);
        setScreen('paused');
      }
    };

    globalThis.addEventListener('keydown', handleEscape);
    return () => globalThis.removeEventListener('keydown', handleEscape);
  }, [screen, shopOpen]);

  return (
    <AudioProvider>
      <div className="w-screen h-screen bg-slate-900 overflow-hidden relative" ref={canvasRef}>
        {screen === 'menu' ? (
          <MainMenu
            onStartNewGame={startNewGame}
            onStartContinueGame={startContinueGame}
          />
        ) : (
          <>
            <Canvas shadows="percentage" dpr={[1, 2]} style={{ touchAction: 'none' }}>
              <Suspense fallback={null}>
                <IsometricCamera zoom={50} />
                <Lights>
                  <group />
                </Lights>
                <Physics paused={screen === 'paused'}>
                  <Ground size={20} />
                  <Boundaries />
                  <Player />

                  {plots.map((plot) => (
                    <Plot
                      key={plot.id}
                      id={plot.id}
                      position={plot.position}
                      status={plot.status}
                      plantedAt={plot.plantedAt}
                    />
                  ))}

                  <Merchant />
                </Physics>
              </Suspense>
            </Canvas>

            {screen === 'paused' && (
              <div className="absolute inset-0 bg-black/80 backdrop-blur-lg z-50 flex items-center justify-center">
                <PauseMenu
                  onResume={resumeGame}
                  onSaveAndExit={saveAndExit}
                  onClearSave={clearSave}
                />
              </div>
            )}
          </>
        )}

        {screen === 'playing' && (
          <>
            <GameBridge />
            <NotificationDisplay />
            <ShopPanel />
            <PlotTimerHUD />
            <AudioNotifications />
            <BridgeControl />
            <AudioControl />
            <EconomyTicker />

            <div className="absolute top-5 left-5 flex flex-col gap-2 pointer-events-none select-none">
              <div className="flex items-center gap-3 px-4 py-3 bg-black/60 text-white rounded-xl font-bold border border-white/10 shadow-2xl backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <span className="text-xl">💰</span>
                  <span className="text-slate-300 text-sm">Monedas</span>
                  <span className="text-amber-400 font-extrabold tabular-nums animate-hud-pop">
                    {coins}
                  </span>
                </div>
                <div className="h-5 w-px bg-white/20" />
                <div className="flex items-center gap-2">
                  <span className="text-xl">🎃</span>
                  <span className="text-slate-300 text-sm">Calabazas</span>
                  <span className="text-orange-400 font-extrabold tabular-nums animate-hud-pop">
                    {pumpkinsOwned}
                  </span>
                </div>
              </div>

              <MarketDisplay />
            </div>

            <div className="absolute bottom-5 left-5 p-4 bg-black/60 text-slate-300 rounded-lg text-sm border border-white/10 pointer-events-none select-none max-w-xs space-y-1">
              <div className="font-bold text-white mb-1">🎮 Controles</div>
              <div>• <span className="text-amber-400 font-bold">WASD / Flechas</span>: Moverse</div>
              <div>• <span className="text-amber-400 font-bold">Espacio</span>: Sembrar / Cosechar / Abrir tienda</div>
              <div>• <span className="text-amber-400 font-bold">ESC</span>: Pausa / Menú</div>
              <div className="text-xs text-slate-500 mt-1 italic">Acércate al NPC morado para vender.</div>
            </div>
          </>
        )}
      </div>
    </AudioProvider>
  );
}
