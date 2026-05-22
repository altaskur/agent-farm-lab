export type SoundType = 'plant' | 'harvest' | 'coin' | 'click' | 'grow' | 'error';

export interface SoundEffect {
  name: SoundType;
  volume: number;
  play: () => void;
}

export class SoundManager {
  public audioContext: AudioContext | null = null;
  public gainNode: GainNode | null = null;
  public enabled: boolean = true;

  constructor() {
    const initAudio = () => {
      if (!this.audioContext) {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContext) {
          this.audioContext = new AudioContext();
          this.gainNode = this.audioContext.createGain();
          this.gainNode.connect(this.audioContext.destination);
          this.gainNode.gain.value = 0.5;
        }
      }

      if (this.audioContext?.state === 'suspended') {
        this.audioContext.resume();
      }
    };

    const handleUserInteraction = () => {
      initAudio();
      window.removeEventListener('click', handleUserInteraction);
      window.removeEventListener('keydown', handleUserInteraction);
    };

    document.addEventListener('click', handleUserInteraction);
    document.addEventListener('keydown', handleUserInteraction);
  }

  private playTone(frequency: number, type: OscillatorType, duration: number): void {
    if (!this.audioContext || !this.gainNode) {
      console.warn('SoundManager: audioContext or gainNode not initialized');
      return;
    }

    try {
      const oscillator = this.audioContext.createOscillator();
      const nodeGain = this.audioContext.createGain();

      oscillator.connect(nodeGain);
      nodeGain.connect(this.audioContext.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = type;

      nodeGain.gain.setValueAtTime(0.5 * this.gainNode.gain.value, this.audioContext.currentTime);
      nodeGain.gain.linearRampToValueAtTime(0.5 * this.gainNode.gain.value, this.audioContext.currentTime + 0.01);
      nodeGain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);

      console.log(`SoundManager: Playing tone - freq: ${frequency}Hz, type: ${type}, duration: ${duration}s`);
      oscillator.start();
      oscillator.stop(this.audioContext.currentTime + duration);
    } catch (error) {
      console.error('SoundManager: Error playing tone:', error);
    }
  }

  playSound(type: SoundType): void {
    if (!this.enabled) return;

    switch (type) {
      case 'plant':
        this.playTone(220, 'sine', 0.15);
        break;

      case 'harvest':
        this.playTone(440, 'triangle', 0.1);
        setTimeout(() => this.playTone(554, 'triangle', 0.1), 100);
        setTimeout(() => this.playTone(659, 'triangle', 0.2), 200);
        break;

      case 'coin':
        this.playTone(1200, 'sine', 0.3);
        setTimeout(() => this.playTone(1600, 'sine', 0.3), 100);
        setTimeout(() => this.playTone(1200, 'sine', 0.4), 200);
        break;

      case 'click':
        this.playTone(800, 'sine', 0.05);
        break;

      case 'grow':
        this.playTone(300, 'sine', 0.3);
        setTimeout(() => this.playTone(400, 'sine', 0.3), 150);
        setTimeout(() => this.playTone(550, 'sine', 0.4), 300);
        break;

      case 'error':
        this.playTone(150, 'sawtooth', 0.2);
        setTimeout(() => this.playTone(100, 'sawtooth', 0.3), 150);
        break;
    }
  }

  play(type: SoundType): void {
    this.playSound(type);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  getVolume(): number {
    return this.gainNode?.gain.value || 0.5;
  }

  setVolume(volume: number): void {
    if (this.gainNode) {
      this.gainNode.gain.value = Math.min(Math.max(volume, 0), 1);
    }
  }

  getAudioState(): { context: string; enabled: boolean; gain: number } {
    return {
      context: this.audioContext?.state || 'not_initialized',
      enabled: this.enabled,
      gain: this.gainNode?.gain.value || 0,
    };
  }

  playTest(): void {
    console.log('=== SOUND TEST ===');
    console.log('State:', this.getAudioState());

    this.playTone(150, 'sine', 0.5);
    setTimeout(() => this.playTone(440, 'sine', 0.5), 200);
    setTimeout(() => this.playTone(880, 'sine', 0.5), 400);
    setTimeout(() => this.playTone(1760, 'square', 0.5), 600);
    setTimeout(() => this.playTone(50, 'sawtooth', 1), 800);
  }
}

export const soundManager = new SoundManager();

(window as any).soundTest = () => soundManager.playTest();
(window as any).audioState = () => soundManager.getAudioState();
