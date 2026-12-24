type SoundName = 'click' | 'coin' | 'march' | 'horn' | 'clash' | 'turn' | 'victory' | 'defeat';

class SoundSystem {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.45;

  setConfig(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  play(name: SoundName): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.value = this.volume * 0.28;
      master.connect(ctx.destination);

      const tone = (
        freq: number,
        endFreq: number,
        duration: number,
        type: OscillatorType,
        delay = 0,
        gainLevel = 0.5,
      ) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + delay);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + delay + duration);
        g.gain.setValueAtTime(0.001, now + delay);
        g.gain.linearRampToValueAtTime(gainLevel, now + delay + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
        osc.connect(g);
        g.connect(master);
        osc.start(now + delay);
        osc.stop(now + delay + duration + 0.02);
      };

      switch (name) {
        case 'click':
          tone(340, 210, 0.06, 'triangle', 0, 0.35);
          break;
        case 'coin':
          tone(980, 1280, 0.1, 'sine', 0, 0.3);
          tone(1320, 1650, 0.14, 'sine', 0.07, 0.25);
          break;
        case 'march':
          tone(120, 58, 0.14, 'sine', 0, 0.65);
          tone(110, 55, 0.14, 'sine', 0.18, 0.55);
          break;
        case 'horn':
          tone(196, 196, 0.45, 'sawtooth', 0, 0.28);
          tone(293.66, 293.66, 0.65, 'sawtooth', 0.18, 0.3);
          break;
        case 'clash':
          tone(520, 140, 0.12, 'square', 0, 0.22);
          break;
        case 'turn':
          tone(220, 165, 0.22, 'triangle', 0, 0.4);
          tone(330, 330, 0.28, 'sine', 0.1, 0.3);
          break;
        case 'victory':
          tone(261.63, 261.63, 0.25, 'triangle', 0, 0.35);
          tone(329.63, 329.63, 0.25, 'triangle', 0.18, 0.35);
          tone(392.0, 392.0, 0.45, 'triangle', 0.36, 0.42);
          tone(523.25, 523.25, 0.7, 'triangle', 0.58, 0.45);
          break;
        case 'defeat':
          tone(220, 196, 0.35, 'sawtooth', 0, 0.25);
          tone(174.6, 146.8, 0.65, 'sawtooth', 0.28, 0.28);
          break;
      }
    } catch {
      // Silencioso em ambientes sem suporte WebAudio
    }
  }
}

export const soundSystem = new SoundSystem();
