import { useEffect, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { GROWTH_STAGE_MS } from '../../store/useEconomyStore';

function formatTime(ms: number): string {
  if (ms <= 0) return '0:00';
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export const PlotTimerHUD = () => {
  const highlightedId = useGameStore((s) => s.highlightedId);
  const plots         = useGameStore((s) => s.plots);
  const [, forceRender] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => forceRender((n) => n + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  if (!highlightedId || !highlightedId.startsWith('plot-')) return null;

  const plot = plots.find((p) => p.id === highlightedId);
  if (!plot || plot.status === 'empty') return null;

  const now = Date.now();

  let label = '';
  let timeLabel = '';
  let barPercent = 0;
  let colorClass = '';
  let icon = '';

  if (plot.status === 'mature') {
    icon        = '🎃';
    label       = '¡Lista para cosechar!';
    timeLabel   = '';
    barPercent  = 100;
    colorClass  = 'text-orange-400';
  } else if (plot.plantedAt) {
    const elapsed = now - plot.plantedAt;

    if (plot.status === 'seeded') {
      const remaining = Math.max(0, GROWTH_STAGE_MS - elapsed);
      const progress  = Math.min(100, (elapsed / GROWTH_STAGE_MS) * 100);
      icon        = '🌱';
      label       = 'Brotando en';
      timeLabel   = formatTime(remaining);
      barPercent  = progress;
      colorClass  = 'text-emerald-400';
    } else if (plot.status === 'sprouting') {
      const totalElapsed = elapsed;
      const remaining    = Math.max(0, GROWTH_STAGE_MS * 2 - totalElapsed);
      const progress     = Math.min(100, (totalElapsed / (GROWTH_STAGE_MS * 2)) * 100);
      icon        = '🌿';
      label       = 'Madurando en';
      timeLabel   = formatTime(remaining);
      barPercent  = progress;
      colorClass  = 'text-amber-400';
    }
  }

  if (!label) return null;

  return (
    <div className="absolute bottom-28 left-1/2 -translate-x-1/2 pointer-events-none select-none animate-fade-in">
      <div className="flex flex-col items-center gap-2 px-5 py-3 bg-black/70 border border-white/15 rounded-2xl backdrop-blur-md shadow-2xl min-w-[180px]">

        <div className="flex items-center gap-2">
          <span className="text-xl">{icon}</span>
          <span className={`font-bold text-sm ${colorClass}`}>
            {label}
            {timeLabel && (
              <span className="text-white ml-1">{timeLabel}</span>
            )}
          </span>
        </div>

        <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-1000 ${
              plot.status === 'mature'
                ? 'bg-orange-400'
                : plot.status === 'sprouting'
                ? 'bg-amber-400'
                : 'bg-emerald-400'
            }`}
            style={{ width: `${barPercent}%` }}
          />
        </div>

      </div>
    </div>
  );
};
