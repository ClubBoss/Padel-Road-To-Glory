/**
 * Lightweight, zero-asset Web Audio synth for warm sports & UI feedback.
 * Strictly respects user mute setting and browser autoplay policies.
 */
export type SoundKind =
  | 'tap'
  | 'coin'
  | 'chime'
  | 'racket'
  | 'smash'
  | 'lob'
  | 'glass'
  | 'point'
  | 'point_win'
  | 'point_loss'
  | 'victory'
  | 'level_up'
  | 'unlock'
  | 'sponsor'
  | 'error'
  | 'bounce';

class SoundFxService {
  private ctx: AudioContext | null = null;
  private muted = false;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playNote(
    ctx: AudioContext,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    startOffset: number,
    duration: number,
    peakGain: number,
  ): void {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playTone(kind: SoundKind): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      switch (kind) {
        case 'tap':
          this.playNote(ctx, 'triangle', 520, 640, 0, 0.045, 0.045);
          break;
        case 'coin':
          this.playNote(ctx, 'sine', 660, 660, 0, 0.07, 0.055);
          this.playNote(ctx, 'sine', 987.77, 987.77, 0.055, 0.13, 0.055);
          break;
        case 'chime':
          this.playNote(ctx, 'sine', 523.25, 523.25, 0, 0.11, 0.055);
          this.playNote(ctx, 'sine', 659.25, 659.25, 0.075, 0.12, 0.055);
          this.playNote(ctx, 'sine', 783.99, 783.99, 0.15, 0.18, 0.055);
          break;
        case 'racket':
          // Crisp carbon-fiber padel pop
          this.playNote(ctx, 'triangle', 390, 175, 0, 0.055, 0.055);
          this.playNote(ctx, 'sine', 820, 420, 0.004, 0.032, 0.024);
          break;
        case 'smash':
          // Punchy overhead crack + bass thump
          this.playNote(ctx, 'triangle', 260, 95, 0, 0.09, 0.075);
          this.playNote(ctx, 'sawtooth', 620, 210, 0, 0.045, 0.032);
          break;
        case 'lob':
          // Airy lifting arc
          this.playNote(ctx, 'sine', 340, 560, 0, 0.085, 0.04);
          break;
        case 'bounce':
          this.playNote(ctx, 'triangle', 180, 95, 0, 0.045, 0.026);
          break;
        case 'glass':
          // Bright tempered-glass wall rebound ping
          this.playNote(ctx, 'sine', 1520, 1080, 0, 0.07, 0.034);
          this.playNote(ctx, 'triangle', 2180, 1650, 0.006, 0.05, 0.018);
          break;
        case 'point':
        case 'point_win':
          this.playNote(ctx, 'sine', 523.25, 523.25, 0, 0.09, 0.048);
          this.playNote(ctx, 'sine', 659.25, 659.25, 0.065, 0.14, 0.052);
          break;
        case 'point_loss':
          this.playNote(ctx, 'triangle', 330, 260, 0, 0.09, 0.036);
          this.playNote(ctx, 'triangle', 247, 220, 0.07, 0.11, 0.03);
          break;
        case 'victory':
          this.playNote(ctx, 'triangle', 523.25, 523.25, 0, 0.12, 0.06);
          this.playNote(ctx, 'triangle', 659.25, 659.25, 0.09, 0.12, 0.06);
          this.playNote(ctx, 'triangle', 783.99, 783.99, 0.18, 0.14, 0.065);
          this.playNote(ctx, 'sine', 1046.5, 1046.5, 0.28, 0.28, 0.07);
          break;
        case 'level_up':
          this.playNote(ctx, 'sine', 587.33, 587.33, 0, 0.09, 0.055);
          this.playNote(ctx, 'sine', 739.99, 739.99, 0.07, 0.09, 0.055);
          this.playNote(ctx, 'sine', 880, 880, 0.14, 0.11, 0.06);
          this.playNote(ctx, 'sine', 1174.66, 1174.66, 0.22, 0.22, 0.065);
          break;
        case 'unlock':
          this.playNote(ctx, 'sine', 659.25, 659.25, 0, 0.08, 0.05);
          this.playNote(ctx, 'sine', 987.77, 987.77, 0.07, 0.1, 0.055);
          this.playNote(ctx, 'sine', 1318.5, 1318.5, 0.15, 0.2, 0.05);
          break;
        case 'sponsor':
          this.playNote(ctx, 'triangle', 440, 440, 0, 0.11, 0.05);
          this.playNote(ctx, 'sine', 554.37, 554.37, 0.08, 0.12, 0.055);
          this.playNote(ctx, 'sine', 659.25, 659.25, 0.16, 0.14, 0.055);
          this.playNote(ctx, 'sine', 880, 880, 0.24, 0.24, 0.06);
          break;
        case 'error':
        default:
          this.playNote(ctx, 'sawtooth', 210, 150, 0, 0.12, 0.035);
          break;
      }
    } catch {
      // Ignore audio errors on headless browsers
    }
  }
}

export const soundFx = new SoundFxService();
