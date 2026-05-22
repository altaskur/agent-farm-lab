import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { soundManager } from '../../assets/audio/SoundManager';

interface MainMenuProps {
  readonly onStartNewGame: () => void;
  readonly onStartContinueGame: () => void;
}

export function MainMenu({ onStartNewGame, onStartContinueGame }: MainMenuProps) {
  const [hasSave, setHasSave] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setHasSave(!!localStorage.getItem('pumpkinFarmSave'));
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const withClick = useCallback((action: () => void) => () => {
    soundManager.playSound('click');
    action();
  }, []);

  const handleNewGame = useCallback(() => {
    localStorage.removeItem('pumpkinFarmSave');
    useGameStore.getState().resetGame();
    onStartNewGame();
  }, [onStartNewGame]);

  const handleCredits = useCallback(() => {
    alert('🎮 Desarrollado con React + Three.js + Vite\n📜 Fecha: ' + new Date().toLocaleDateString());
  }, []);

  const buttons = useMemo(() => [
    {
      label: '🌱 Nueva Partida',
      action: handleNewGame,
      className: 'bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white',
    },
    ...(hasSave ? [{
      label: '💾 Continuar',
      action: onStartContinueGame,
      className: 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white',
    }] : []),
    {
      label: 'Créditos',
      action: handleCredits,
      className: 'bg-transparent hover:bg-white/5 text-slate-500 hover:text-slate-300 text-sm',
    },
  ], [hasSave, handleNewGame, onStartContinueGame, handleCredits]);

  const focusedIndexRef = useRef(focusedIndex);
  const buttonsRef = useRef(buttons);
  focusedIndexRef.current = focusedIndex;
  buttonsRef.current = buttons;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const count = buttonsRef.current.length;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex(i => (i + 1) % count);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex(i => (i - 1 + count) % count);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        soundManager.playSound('click');
        buttonsRef.current[focusedIndexRef.current]?.action();
      }
    };
    globalThis.addEventListener('keydown', handleKey);
    return () => globalThis.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <div
      className={`absolute inset-0 flex flex-col items-center justify-center bg-slate-900/95 backdrop-blur-md z-50 transition-opacity duration-500 ${
        mounted ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        className={`mb-12 text-center transition-all duration-700 delay-100 ${
          mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
        }`}
      >
        <h1 className="text-6xl font-bold text-amber-400 mb-2 animate-pulse">
          🎃 Pumpkin Farm
        </h1>
        <p className="text-slate-400 text-lg">Cultiva, vende, prospera</p>
      </div>

      <div
        className={`flex flex-col gap-4 w-64 transition-all duration-700 delay-200 ${
          mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        {buttons.map((btn, i) => (
          <button
            key={btn.label}
            onClick={withClick(btn.action)}
            className={`px-8 py-4 font-bold rounded-xl shadow-lg transition-all duration-150 transform
              ${btn.className}
              ${focusedIndex === i
                ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-105'
                : 'hover:scale-105'
              }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      <div
        className={`mt-12 text-center text-slate-400 text-sm max-w-md space-y-1 transition-all duration-700 delay-300 ${
          mounted ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <p>
          <span className="text-emerald-400 font-bold">100 💰</span> iniciales •
          <span className="text-amber-400 font-bold"> 10 💰</span> por semilla •
          <span className="text-emerald-400 font-bold"> 25 💰</span> por calabaza
        </p>
        <p>WASD para moverse • ESPACIO para interactuar</p>
        <p className="text-xs text-slate-500">
          <span className="font-mono bg-white/10 px-1 rounded">↑↓</span>{' '}navegar •{' '}
          {' '}<span className="font-mono bg-white/10 px-1 rounded">ESPACIO</span>{' '}seleccionar
        </p>
      </div>
    </div>
  );
}
