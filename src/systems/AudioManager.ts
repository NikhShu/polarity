import type { Polarity } from '../game/types';

/**
 * Procedural WebAudio synthesis — zero external audio assets, no autoplay errors.
 * The AudioContext is created/resumed only after a user gesture via unlock().
 */
export class AudioManager {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = true;
  private volume = 0.7;

  unlock(): void {
    try {
      if (!this.context) {
        const AudioCtor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return;
        this.context = new AudioCtor();
        this.masterGain = this.context.createGain();
        this.masterGain.gain.value = this.enabled ? this.volume : 0;
        this.masterGain.connect(this.context.destination);
      }
      if (this.context.state === 'suspended') {
        void this.context.resume().catch(() => undefined);
      }
    } catch {
      this.context = null;
      this.masterGain = null;
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.applyVolume();
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0));
    this.applyVolume();
  }

  getVolume(): number {
    return this.volume;
  }

  private applyVolume(): void {
    if (!this.context || !this.masterGain) return;
    try {
      const now = this.context.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume : 0, now, 0.01);
    } catch {
      // Ignore audio graph errors; gameplay must continue.
    }
  }

  private tone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gain = 0.18,
    delay = 0,
  ): void {
    if (!this.enabled || !this.context || !this.masterGain) return;
    if (this.context.state !== 'running') return;
    try {
      const now = this.context.currentTime + delay;
      const osc = this.context.createOscillator();
      const envelope = this.context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, startFreq), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), now + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(envelope);
      envelope.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Audio failures never interrupt gameplay.
    }
  }

  playSwitch(polarity: Polarity): void {
    if (polarity === 1) {
      this.tone(320, 620, 0.11, 'triangle', 0.14);
    } else {
      this.tone(620, 300, 0.11, 'triangle', 0.14);
    }
  }

  playCollect(combo: number): void {
    const base = 480 + Math.min(combo, 12) * 45;
    this.tone(base, base * 1.5, 0.13, 'sine', 0.18);
    this.tone(base * 1.5, base * 2, 0.1, 'sine', 0.08, 0.05);
  }

  playHit(): void {
    this.tone(180, 48, 0.32, 'sawtooth', 0.22);
    this.tone(90, 36, 0.28, 'square', 0.1, 0.02);
  }

  playClick(): void {
    this.tone(520, 680, 0.06, 'sine', 0.1);
  }

  playMilestone(): void {
    this.tone(520, 520, 0.12, 'sine', 0.14);
    this.tone(780, 780, 0.18, 'sine', 0.14, 0.11);
  }

  playPattern(): void {
    this.tone(440, 660, 0.14, 'triangle', 0.1);
  }
}

export const audioManager = new AudioManager();
