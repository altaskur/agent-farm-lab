import { useEffect, useRef, useState } from 'react';
import { soundManager } from './SoundManager';

export const AudioControl = () => {
    const [enabled, setEnabled] = useState(false);
    const [volume, setVolume] = useState(0.5);
    const [expanded, setExpanded] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleUserInteraction = () => {
            setEnabled(true);
            soundManager.setEnabled(true);
            window.removeEventListener('click', handleUserInteraction);
            window.removeEventListener('keydown', handleUserInteraction);
        };
        window.addEventListener('click', handleUserInteraction);
        window.addEventListener('keydown', handleUserInteraction);
        return () => {
            window.removeEventListener('click', handleUserInteraction);
            window.removeEventListener('keydown', handleUserInteraction);
        };
    }, []);

    useEffect(() => {
        if (!expanded) return;
        const handleOutside = (e: MouseEvent) => {
            if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
                setExpanded(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [expanded]);

    const toggleMute = () => {
        const next = !enabled;
        soundManager.setEnabled(next);
        setEnabled(next);
    };

    const handleVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
        const v = Number.parseFloat(e.target.value);
        soundManager.setVolume(v);
        setVolume(v);
        if (v > 0 && !enabled) {
            soundManager.setEnabled(true);
            setEnabled(true);
        }
    };

    let icon = '🔊';
    if (!enabled || volume === 0) icon = '🔇';
    else if (volume < 0.4) icon = '🔈';
    else if (volume < 0.7) icon = '🔉';

    return (
        <div ref={panelRef} className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2">
            {expanded && (
                <div className="bg-black/80 border border-white/10 rounded-2xl px-4 py-3 backdrop-blur-md shadow-2xl flex items-center gap-3">
                    <button
                        onClick={toggleMute}
                        className="text-lg hover:scale-110 transition-transform"
                        title={enabled ? 'Silenciar' : 'Activar sonido'}
                    >
                        {icon}
                    </button>
                    <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={enabled ? volume : 0}
                        onChange={handleVolume}
                        className="w-28 accent-amber-400 cursor-pointer"
                    />
                    <span className="text-xs text-slate-400 w-8 text-right tabular-nums">
                        {enabled ? Math.round(volume * 100) : 0}%
                    </span>
                </div>
            )}
            <button
                onClick={() => setExpanded(prev => !prev)}
                className="w-10 h-10 rounded-full bg-black/70 border border-white/10 backdrop-blur-md shadow-xl flex items-center justify-center text-lg hover:bg-black/90 transition-colors"
            >
                {icon}
            </button>
        </div>
    );
};
