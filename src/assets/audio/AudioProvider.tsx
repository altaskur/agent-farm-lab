import { createContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { soundManager } from './SoundManager';
import type { SoundType } from './SoundManager';

interface AudioContextType {
  play: (type: SoundType) => void;
  isAudioEnabled: boolean;
}

export const AudioContext = createContext<AudioContextType | null>(null);

export const AudioProvider = ({ children }: { children: ReactNode }) => {
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);

  useEffect(() => {
    const handleUserInteraction = () => {
      if (soundManager.audioContext?.state === 'suspended') {
        soundManager.audioContext.resume();
      }
      soundManager.setEnabled(true);
      setIsAudioEnabled(true);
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
    (window as any).playSound = soundManager.play;
  }, []);

  return (
    <AudioContext.Provider value={{ play: soundManager.play, isAudioEnabled }}>
      {children}
    </AudioContext.Provider>
  );
};
