import { useEffect, useState, useRef, useCallback } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { soundManager } from '../../assets/audio/SoundManager';

interface PauseMenuProps {
  onResume: () => void;
  onSaveAndExit: () => void;
  onClearSave: () => void;
}

export function PauseMenu({ onResume, onSaveAndExit, onClearSave }: PauseMenuProps) {
  const coins = useGameStore((state) => state.coins);
  const pumpkinsOwned = useGameStore((state) => state.pumpkinsOwned);
  const plots = useGameStore((state) => state.plots);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const withClick = useCallback((action: () => void) => () => {
    soundManager.playSound('click');
    action();
  }, []);

  const handleInfo = () => {
    alert(
      `💾 Partida guardada\n\n💰 Monedas: ${coins}\n🎃 Calabazas: ${pumpkinsOwned}\n📍 Parcelas activas: ${plots.filter(p => p.status !== 'empty').length}/${plots.length}`
    );
  };

  const buttons = [
    { label: '▶️ REANUDAR',        action: onResume,      className: 'from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600' },
    { label: '💾 GUARDAR Y SALIR', action: onSaveAndExit, className: 'from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600' },
    { label: '🗑️ BORRAR PARTIDA',  action: onClearSave,   className: 'from-red-600 to-red-700 hover:from-red-500 hover:to-red-600' },
    { label: 'ℹ️ INFORMACIÓN',     action: handleInfo,    className: 'from-slate-600 to-slate-700 hover:from-slate-500 hover:to-slate-600' },
  ];

  const focusedIndexRef = useRef(focusedIndex);
  const actionsRef = useRef(buttons.map(b => b.action));
  focusedIndexRef.current = focusedIndex;
  actionsRef.current = buttons.map(b => b.action);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const count = actionsRef.current.length;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex(i => (i + 1) % count);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex(i => (i - 1 + count) % count);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        soundManager.playSound('click');
        actionsRef.current[focusedIndexRef.current]?.();
      }
    };
    globalThis.addEventListener('keydown', handleKey);
    return () => globalThis.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center">
      <h2 className="text-5xl font-bold text-white mb-8 tracking-wider">⏸️ PAUSA</h2>

      <div className="flex flex-col gap-3 w-72">
        {buttons.map((btn, i) => (
          <button
            key={btn.label}
            onClick={withClick(btn.action)}
            className={`px-10 py-5 bg-gradient-to-r ${btn.className} text-white font-bold text-lg rounded-xl shadow-lg
              transition-all duration-150 transform
              ${focusedIndex === i
                ? 'ring-2 ring-white ring-offset-2 ring-offset-black scale-105'
                : 'hover:scale-105 active:scale-95'
              }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      <div className="mt-10 text-center text-slate-400 text-sm space-y-2">
        <div className="flex items-center justify-center gap-4">
          <span className="text-amber-400 font-bold">{coins} 💰</span>
          <span className="text-orange-400 font-bold">{pumpkinsOwned} 🎃</span>
        </div>
        <div className="text-xs text-slate-500 space-x-2">
          <span className="font-mono bg-white/10 px-2 py-0.5 rounded">ESC</span>
          <span>reanudar</span>
          <span>·</span>
          <span className="font-mono bg-white/10 px-2 py-0.5 rounded">↑↓</span>
          <span>navegar</span>
          <span>·</span>
          <span className="font-mono bg-white/10 px-2 py-0.5 rounded">ESPACIO</span>
          <span>seleccionar</span>
        </div>
      </div>
    </div>
  );
}
