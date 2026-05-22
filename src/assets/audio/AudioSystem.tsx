import { useEffect, useRef } from 'react';
import { soundManager } from '../audio/SoundManager';
import type { SoundType } from '../audio/SoundManager';

export const AudioSystem = () => {
    const audioEnabled = useRef(true);

    useEffect(() => {
        const handleUserInteraction = () => {
            audioEnabled.current = true;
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
        (window as any).playSound = (type: SoundType) => soundManager.play(type);
    }, []);

    return null;
};
