import { useEconomyStore, MARKET_EVENTS } from '../../store/useEconomyStore';

export const MarketDisplay = () => {
  const marketPrice    = useEconomyStore((s) => s.marketPrice);
  const seedCost       = useEconomyStore((s) => s.seedCost);
  const currentEventId = useEconomyStore((s) => s.currentEventId);

  const currentEvent = MARKET_EVENTS.find((e) => e.id === currentEventId);

  const priceColorClass =
    marketPrice >= 35 ? 'text-emerald-400' :
    marketPrice >= 20 ? 'text-amber-400'   :
    marketPrice >= 12 ? 'text-orange-400'  :
                        'text-red-500';

  const trendIcon =
    marketPrice > 25 ? '▲' :
    marketPrice < 25 ? '▼' :
                       '─';

  const trendColor =
    marketPrice > 25 ? 'text-emerald-400' :
    marketPrice < 25 ? 'text-red-400'     :
                       'text-slate-400';

  return (
    <div className="flex flex-col gap-1 px-4 py-3 bg-black/60 text-white rounded-xl font-bold border border-white/10 shadow-2xl backdrop-blur-md select-none">

      <div className="flex items-center gap-3 text-sm">
        <span className="flex items-center gap-1">
          <span>🌱</span>
          <span className="text-slate-300 font-normal">Semilla:</span>
          <span className="text-amber-300">{Math.ceil(seedCost)} 💰</span>
        </span>

        <div className="h-4 w-px bg-white/20" />

        <span className="flex items-center gap-1">
          <span>🎃</span>
          <span className="text-slate-300 font-normal">Venta:</span>
          <span className={priceColorClass}>{marketPrice} 💰</span>
          <span className={`text-xs ${trendColor}`}>{trendIcon}</span>
        </span>
      </div>

      {currentEvent && currentEvent.id !== 'calm' && (
        <div className="text-xs text-purple-300 border-t border-white/10 pt-1">
          📊 {currentEvent.name}
        </div>
      )}
    </div>
  );
};
