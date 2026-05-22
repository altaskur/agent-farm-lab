import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { useEconomyStore, MARKET_EVENTS } from '../../store/useEconomyStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import { soundManager } from '../../assets/audio/SoundManager';

const ACTIONS = ['sell-one', 'sell-all'] as const;
type ShopAction = typeof ACTIONS[number];

export const ShopPanel = () => {
  const { isShopOpen, closeShop, pumpkinsOwned, coins, addCoins, removePumpkins } = useGameStore();
  const { marketPrice, seedCost, registerSale, currentEventId } = useEconomyStore();
  const { setShowNotification } = useNotificationStore();
  const [selected, setSelected] = useState<ShopAction>('sell-one');
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  useEffect(() => {
    if (!isShopOpen) {
      setSelected('sell-one');
      return;
    }

    const handleKey = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'Escape':
          closeShop();
          break;
        case 'ArrowLeft':
        case 'KeyA':
          setSelected('sell-one');
          soundManager.play('click');
          break;
        case 'ArrowRight':
        case 'KeyD':
          setSelected('sell-all');
          soundManager.play('click');
          break;
        case 'Space':
        case 'Enter':
          e.preventDefault();
          if (selectedRef.current === 'sell-one') handleSellOne();
          else handleSellAll();
          break;
      }
    };

    globalThis.addEventListener('keydown', handleKey);
    return () => globalThis.removeEventListener('keydown', handleKey);
  }, [isShopOpen]);

  if (!isShopOpen) return null;

  const handleSellOne = () => {
    if (pumpkinsOwned === 0) {
      soundManager.play('error');
      setShowNotification('❌ No tienes calabazas', 'error');
      return;
    }
    const earnings = registerSale(1);
    addCoins(earnings);
    removePumpkins(1);
    soundManager.play('coin');
    setShowNotification(`💰 +${earnings} monedas`, 'success');
  };

  const handleSellAll = () => {
    if (pumpkinsOwned === 0) {
      soundManager.play('error');
      setShowNotification('❌ No tienes calabazas', 'error');
      return;
    }
    const earnings = registerSale(pumpkinsOwned);
    addCoins(earnings);
    removePumpkins(pumpkinsOwned);
    soundManager.play('coin');
    setShowNotification(`💰 +${earnings} monedas`, 'success');
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="pointer-events-auto bg-black/80 border border-purple-500/50 rounded-2xl p-6 w-80 shadow-2xl backdrop-blur-md text-white animate-fade-in">

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🧙</span>
            <div>
              <div className="font-extrabold text-purple-300 text-lg leading-none">Mercader</div>
              <div className="text-xs text-slate-400">Compro calabazas frescas</div>
            </div>
          </div>
          <button
            onClick={closeShop}
            className="text-slate-400 hover:text-white text-xl leading-none transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="h-px bg-white/10 mb-4" />

        <div className="flex justify-between text-sm mb-4">
          <div className="flex items-center gap-1">
            <span>🎃</span>
            <span className="text-slate-300">Calabazas:</span>
            <span className="font-bold text-orange-400">{pumpkinsOwned}</span>
          </div>
          <div className="flex items-center gap-1">
            <span>💰</span>
            <span className="text-slate-300">Monedas:</span>
            <span className="font-bold text-amber-400">{coins}</span>
          </div>
        </div>

        <div className="bg-white/5 rounded-lg p-3 mb-4 text-sm text-slate-300 text-center space-y-1">
          <div>
            Precio por calabaza:{' '}
            <span className={`font-bold ${
              marketPrice >= 35 ? 'text-emerald-400' :
              marketPrice >= 20 ? 'text-amber-400'   :
              marketPrice >= 12 ? 'text-orange-400'  :
                                  'text-red-500'
            }`}>
              {marketPrice} 💰
            </span>
          </div>
          <div className="text-xs text-slate-400">
            Semilla: <span className="text-amber-300">{Math.ceil(seedCost)} 💰</span>
          </div>
          {currentEventId !== 'calm' && (
            <div className="text-xs text-purple-300 border-t border-white/10 pt-1">
              📊 {MARKET_EVENTS.find(e => e.id === currentEventId)?.name ?? ''}
            </div>
          )}
        </div>

        <div className="flex gap-2 mb-4">
          <button
            onClick={handleSellOne}
            onMouseEnter={() => setSelected('sell-one')}
            disabled={pumpkinsOwned === 0}
            className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed
              ${selected === 'sell-one'
                ? 'bg-purple-500 ring-2 ring-purple-300 scale-[1.03]'
                : 'bg-purple-700 hover:bg-purple-600'
              }`}
          >
            Vender 1
          </button>
          <button
            onClick={handleSellAll}
            onMouseEnter={() => setSelected('sell-all')}
            disabled={pumpkinsOwned === 0}
            className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed
              ${selected === 'sell-all'
                ? 'bg-emerald-500 ring-2 ring-emerald-300 scale-[1.03]'
                : 'bg-emerald-700 hover:bg-emerald-600'
              }`}
          >
            Vender todo
          </button>
        </div>

        <div className="flex justify-between text-xs text-slate-500">
          <span><kbd className="bg-white/10 px-1 rounded">A</kbd> / <kbd className="bg-white/10 px-1 rounded">D</kbd> seleccionar</span>
          <span><kbd className="bg-white/10 px-1 rounded">Space</kbd> confirmar</span>
          <span><kbd className="bg-white/10 px-1 rounded">ESC</kbd> cerrar</span>
        </div>
      </div>
    </div>
  );
};
