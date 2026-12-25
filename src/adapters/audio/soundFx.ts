/**
 * Lightweight, zero-asset Web Audio synth for warm sports & UI feedback.
 * Strictly respects user mute setting and browser autoplay policies.
 */
export type CourtCadenceKind = 'fault' | 'game_win' | 'game_loss' | 'set_win' | 'set_loss' | 'title_win' | 'pressure_win' | 'pressure_loss';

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

export type PhoneCue = CourtCadenceKind | 'point_win' | 'point_loss';
type Note = readonly [hz: number, at: number, seconds: number, level: number];
/** Score cues for a phone speaker. Told apart by rhythm, not only pitch: a point is two notes, an important point is two
 * equal knocks and an answer, a game is three steps, the match is a longer phrase. Ours rise, theirs settle lower. */
export const PHONE_CUES: Readonly<Record<PhoneCue, readonly Note[]>> = {
  point_win: [[784, 0, .06, .03], [1175, .055, .12, .038]],
  point_loss: [[784, 0, .06, .028], [587, .055, .12, .032]],
  pressure_win: [[659, 0, .05, .036], [659, .11, .05, .036], [1319, .24, .24, .046]],
  pressure_loss: [[659, 0, .05, .034], [659, .11, .05, .034], [523, .24, .24, .038]],
  game_win: [[784, 0, .08, .036], [988, .08, .08, .04], [1175, .16, .2, .046]],
  game_loss: [[784, 0, .08, .03], [698, .08, .08, .03], [587, .16, .2, .034]],
  set_win: [[784, 0, .1, .042], [988, .1, .1, .044], [1175, .2, .1, .046], [1568, .32, .16, .05], [1175, .5, .08, .04], [1568, .6, .42, .052]],
  // A new title: the call of a set won, then a rise that a set never has, and a held chord.
  title_win: [[784, 0, .12, .044], [784, .14, .07, .04], [784, .23, .07, .04], [1047, .33, .3, .05], [988, .66, .12, .046], [1047, .8, .12, .046], [1175, .94, .3, .05],
    [1319, 1.28, .12, .05], [1568, 1.42, .95, .054], [1047, 1.42, .95, .034], [1319, 1.42, .95, .034]],
  set_loss: [[784, 0, .12, .034], [659, .14, .12, .034], [587, .28, .12, .032], [523, .44, .34, .034]],
  fault: [[622, 0, .05, .03], [554, .08, .08, .028]],
};

class SoundFxService {
  private ctx: AudioContext | null = null;
  private muted = false;
  private retryAfter = 0;
  private resumePending = false;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private ensureContext(ignoreMute = false): AudioContext | null {
    if ((this.muted && !ignoreMute) || typeof window === 'undefined') return null;
    // Optional platform audio must not interrupt set playback. Avoid retrying a
    // denied device every frame, while allowing a new explicit gesture to retry.
    const now = Date.now();
    if (!ignoreMute && now < this.retryAfter) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (!this.resumePending && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
        const resume = this.ctx.resume();
        this.resumePending = true;
        void resume.then(
          () => { this.resumePending = false; },
          () => { this.resumePending = false; this.retryAfter = Date.now() + 1000; },
        );
      }
      this.retryAfter = 0;
      return this.ctx;
    } catch {
      this.retryAfter = now + 1000;
      return null;
    }
  }

  /** Call from a user gesture before starting the isolated audio comparison. */
  activate(): AudioContext | null {
    return this.ensureContext(true);
  }

  private playNote(
    ctx: BaseAudioContext,
    destination: AudioNode,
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
    gain.connect(destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  /** A restrained local scoreboard cue, emitted only for actual point events.
   * Shared first tap means “score changed”; an ascending answer marks our point.
   * Opponent points settle lower, without a punitive/error-like sound. */
  playCourtPoint(kind: 'point_win' | 'point_loss', output: GainNode): void {
    const ctx = output.context;
    this.playNote(ctx, output, 'triangle', 466.16, 466.16, 0, 0.058, 0.032);
    const answer = kind === 'point_win' ? 698.46 : 349.23;
    this.playNote(ctx, output, 'sine', answer, answer, 0.046, 0.10, 0.041);
  }

  playPhoneCue(kind: PhoneCue, output: GainNode): void {
    for (const [hz, at, seconds, level] of PHONE_CUES[kind]) this.playNote(output.context, output, 'triangle', hz, hz, at, seconds, level);
  }

  /** Distinct, restrained sporting punctuation for service faults, games, and sets. */
  playCourtCadence(
    kind: CourtCadenceKind,
    output: GainNode,
  ): void {
    const ctx = output.context;
    switch (kind) {
      case 'fault':
        this.playNote(ctx, output, 'triangle', 293.66, 261.63, 0, 0.065, 0.028);
        this.playNote(ctx, output, 'sine', 246.94, 233.08, 0.07, 0.085, 0.024);
        break;
      case 'pressure_win':
      case 'pressure_loss': {
        // A short held breath, then a resolving answer. Replaces (never layers
        // on) a normal score cue; keep both directions equally brief and quiet.
        const won = kind === 'pressure_win';
        this.playNote(ctx, output, 'triangle', 392, 369.99, 0, .085, .032);
        this.playNote(ctx, output, 'sine', won ? 523.25 : 329.63, won ? 698.46 : 293.66, .11, .135, .04);
        break;
      }
      case 'game_win':
        this.playNote(ctx, output, 'triangle', 466.16, 466.16, 0, 0.065, 0.036);
        this.playNote(ctx, output, 'sine', 587.33, 587.33, 0.055, 0.085, 0.042);
        this.playNote(ctx, output, 'sine', 698.46, 698.46, 0.115, 0.15, 0.046);
        break;
      case 'game_loss':
        this.playNote(ctx, output, 'triangle', 440.0, 440.0, 0, 0.07, 0.03);
        this.playNote(ctx, output, 'sine', 349.23, 329.63, 0.065, 0.13, 0.032);
        break;
      case 'set_win':
        this.playNote(ctx, output, 'triangle', 523.25, 523.25, 0, 0.09, 0.042);
        this.playNote(ctx, output, 'sine', 659.25, 659.25, 0.075, 0.10, 0.046);
        this.playNote(ctx, output, 'sine', 783.99, 783.99, 0.15, 0.12, 0.048);
        this.playNote(ctx, output, 'sine', 1046.5, 1046.5, 0.23, 0.24, 0.052);
        break;
      case 'title_win':
        this.playPhoneCue('title_win', output);
        break;
      case 'set_loss':
        this.playNote(ctx, output, 'triangle', 392.0, 392.0, 0, 0.09, 0.034);
        this.playNote(ctx, output, 'sine', 329.63, 329.63, 0.085, 0.11, 0.034);
        this.playNote(ctx, output, 'sine', 293.66, 261.63, 0.175, 0.18, 0.032);
        break;
    }
  }

  playTone(kind: SoundKind, output?: GainNode): void {
    const ctx = output?.context ?? this.ensureContext();
    if (!ctx) return;
    const destination = output ?? ctx.destination;
    try {
      switch (kind) {
        case 'tap':
          this.playNote(ctx, destination, 'triangle', 520, 640, 0, 0.045, 0.045);
          break;
        case 'coin':
          this.playNote(ctx, destination, 'sine', 660, 660, 0, 0.07, 0.055);
          this.playNote(ctx, destination, 'sine', 987.77, 987.77, 0.055, 0.13, 0.055);
          break;
        case 'chime':
          this.playNote(ctx, destination, 'sine', 523.25, 523.25, 0, 0.11, 0.055);
          this.playNote(ctx, destination, 'sine', 659.25, 659.25, 0.075, 0.12, 0.055);
          this.playNote(ctx, destination, 'sine', 783.99, 783.99, 0.15, 0.18, 0.055);
          break;
        case 'racket':
          // Crisp carbon-fiber padel pop
          this.playNote(ctx, destination, 'triangle', 390, 175, 0, 0.055, 0.055);
          this.playNote(ctx, destination, 'sine', 820, 420, 0.004, 0.032, 0.024);
          break;
        case 'smash':
          // Punchy overhead crack + bass thump
          this.playNote(ctx, destination, 'triangle', 260, 95, 0, 0.09, 0.075);
          this.playNote(ctx, destination, 'sawtooth', 620, 210, 0, 0.045, 0.032);
          break;
        case 'lob':
          // Airy lifting arc
          this.playNote(ctx, destination, 'sine', 340, 560, 0, 0.085, 0.04);
          break;
        case 'bounce':
          this.playNote(ctx, destination, 'triangle', 180, 95, 0, 0.045, 0.026);
          break;
        case 'glass':
          // Bright tempered-glass wall rebound ping
          this.playNote(ctx, destination, 'sine', 1520, 1080, 0, 0.07, 0.034);
          this.playNote(ctx, destination, 'triangle', 2180, 1650, 0.006, 0.05, 0.018);
          break;
        case 'point':
        case 'point_win':
          this.playNote(ctx, destination, 'sine', 523.25, 523.25, 0, 0.09, 0.048);
          this.playNote(ctx, destination, 'sine', 659.25, 659.25, 0.065, 0.14, 0.052);
          break;
        case 'point_loss':
          this.playNote(ctx, destination, 'triangle', 330, 260, 0, 0.09, 0.036);
          this.playNote(ctx, destination, 'triangle', 247, 220, 0.07, 0.11, 0.03);
          break;
        case 'victory':
          this.playNote(ctx, destination, 'triangle', 523.25, 523.25, 0, 0.12, 0.06);
          this.playNote(ctx, destination, 'triangle', 659.25, 659.25, 0.09, 0.12, 0.06);
          this.playNote(ctx, destination, 'triangle', 783.99, 783.99, 0.18, 0.14, 0.065);
          this.playNote(ctx, destination, 'sine', 1046.5, 1046.5, 0.28, 0.28, 0.07);
          break;
        case 'level_up':
          this.playNote(ctx, destination, 'sine', 587.33, 587.33, 0, 0.09, 0.055);
          this.playNote(ctx, destination, 'sine', 739.99, 739.99, 0.07, 0.09, 0.055);
          this.playNote(ctx, destination, 'sine', 880, 880, 0.14, 0.11, 0.06);
          this.playNote(ctx, destination, 'sine', 1174.66, 1174.66, 0.22, 0.22, 0.065);
          break;
        case 'unlock':
          this.playNote(ctx, destination, 'sine', 659.25, 659.25, 0, 0.08, 0.05);
          this.playNote(ctx, destination, 'sine', 987.77, 987.77, 0.07, 0.1, 0.055);
          this.playNote(ctx, destination, 'sine', 1318.5, 1318.5, 0.15, 0.2, 0.05);
          break;
        case 'sponsor':
          this.playNote(ctx, destination, 'triangle', 440, 440, 0, 0.11, 0.05);
          this.playNote(ctx, destination, 'sine', 554.37, 554.37, 0.08, 0.12, 0.055);
          this.playNote(ctx, destination, 'sine', 659.25, 659.25, 0.16, 0.14, 0.055);
          this.playNote(ctx, destination, 'sine', 880, 880, 0.24, 0.24, 0.06);
          break;
        case 'error':
        default:
          this.playNote(ctx, destination, 'sawtooth', 210, 150, 0, 0.12, 0.035);
          break;
      }
    } catch {
      // Ignore audio errors on headless browsers
    }
  }
}

export const soundFx = new SoundFxService();
