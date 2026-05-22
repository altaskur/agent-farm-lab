import { useEffect } from 'react';
import { soundManager } from './SoundManager';

export const AudioNotifications = () => {
    useEffect(() => {
        const handleUserInteraction = () => {
            if (soundManager.audioContext?.state === 'suspended') {
                soundManager.audioContext.resume();
            }
            soundManager.setEnabled(true);
            globalThis.removeEventListener('click', handleUserInteraction);
            globalThis.removeEventListener('keydown', handleUserInteraction);
        };

        globalThis.addEventListener('click', handleUserInteraction);
        globalThis.addEventListener('keydown', handleUserInteraction);

        return () => {
            globalThis.removeEventListener('click', handleUserInteraction);
            globalThis.removeEventListener('keydown', handleUserInteraction);
        };
    }, []);

    return null;
};
