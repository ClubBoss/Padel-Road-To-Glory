import { buildCourtImpulses, IMPACT_SAMPLE_RATE, type CourtImpact, type CourtImpactKind } from './courtImpacts';
import { buildApplause, CROWD_SAMPLE_RATE, type CrowdReaction } from './crowdSound';
import { soundFx, type SoundKind, type CourtCadenceKind } from './soundFx';

export type CourtAudioMode = 'synth' | 'court';
export type { CourtCadenceKind } from './soundFx';
const MAX_VOICES = 5;

const PEAK_LEVEL: Readonly<Record<CourtImpactKind, number>> = {
  racket: 0.075, hard_racket: 0.102, soft_racket: 0.051,
  glass: 0.057, mesh: 0.049, turf: 0.04, net: 0.04, step: 0.018,
};

/** Levels for the phone palette: the same order of importance, evened out for what a small speaker plays. */
const PHONE_LEVEL: typeof PEAK_LEVEL = {
  racket: 0.085, hard_racket: 0.115, soft_racket: 0.068,
  glass: 0.066, mesh: 0.05, turf: 0.05, net: 0.06, step: 0.014,
};

/** Applause stays under the rackets: it answers a point, it never covers one. */
const CROWD_LEVEL: Readonly<Record<CrowdReaction, number>> = { polite: 0.03, warm: 0.06, big: 0.085, roar: 0.13 };

/** Live exhibition comparison owns a gain bus and a fixed-size sample bank. */
export class CourtSound {
  private ctx?: AudioContext;
  private bus?: GainNode;
  private readonly buffers = new Map<CourtImpactKind, AudioBuffer>();
  private readonly voices = new Set<AudioBufferSourceNode>();
  private quietStep?: AudioBufferSourceNode;
  private readonly applause = new Map<CrowdReaction, AudioBuffer>();
  private crowd?: AudioBufferSourceNode;
  private mode: CourtAudioMode = 'synth';
  private volume = 1;

  constructor(private readonly indoor = false, private readonly phone = false) {}

  activate(): void {
    // Incidental court touches must not take audio focus while muted.
    if (this.volume === 0) return;
    try {
      const ctx = soundFx.activate();
      if (!ctx) return;
      this.ctx = ctx;
      if (this.mode === 'court' && this.volume > 0) this.prepare();
    } catch {
      // An unavailable audio output never interrupts the set.
    }
  }

  configure(mode: CourtAudioMode, volume: number): void {
    if (mode !== this.mode || volume === 0) this.stop();
    this.mode = mode;
    this.volume = volume;
    if (this.bus && this.ctx) this.bus.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.012);
  }

  /** Clubhouse motion belongs behind actual contacts. One optional step only
   * in a frame without a material or point cue, and leave capacity for the
   * next authentic ball event even when frame draining is accelerated. */
  playQuietFrameStep(step: CourtImpact | undefined, foreground: boolean): void {
    if (foreground || step?.kind !== 'step' || this.quietStep || this.voices.size >= MAX_VOICES - 2) return;
    this.play(undefined, step, true);
  }

  play(baseline?: SoundKind, court?: CourtImpact, quietStep = false): void {
    if (this.volume === 0 || !this.ctx || this.ctx.state !== 'running' || document.hidden) return;
    if (this.mode === 'synth' ? !baseline : !court && !baseline) return;
    try {
      if (!this.bus) {
        this.bus = this.ctx.createGain();
        this.bus.gain.value = this.volume;
        this.bus.connect(this.ctx.destination);
      }
      if (this.mode === 'synth' || !court) {
        if (this.mode === 'court' && (baseline === 'point_win' || baseline === 'point_loss')) {
          if (this.phone) soundFx.playPhoneCue(baseline, this.bus);
          else soundFx.playCourtPoint(baseline, this.bus);
        } else if (baseline) {
          soundFx.playTone(baseline, this.bus);
        }
        return;
      }
      this.prepare();
      if (this.voices.size >= MAX_VOICES) return;
      const source = this.ctx.createBufferSource();
      const level = this.ctx.createGain();
      source.buffer = this.buffers.get(court.kind)!;
      source.playbackRate.value = 0.88 + court.strength * 0.22;
      level.gain.value = (this.phone ? PHONE_LEVEL : PEAK_LEVEL)[court.kind] * (0.55 + court.strength * 0.45) * (court.distanceGain ?? 1);
      source.connect(level);
      let panner: StereoPannerNode | undefined;
      if (court.pan && Number.isFinite(court.pan)) {
        try {
          panner = this.ctx.createStereoPanner?.();
          if (panner) {
            panner.pan.value = Math.max(-1, Math.min(1, court.pan));
            panner.connect(this.bus);
          }
        } catch {
          panner?.disconnect();
          panner = undefined;
        }
      }
      level.connect(panner ?? this.bus);
      source.onended = () => {
        source.disconnect();
        level.disconnect();
        panner?.disconnect();
        this.voices.delete(source);
        if (this.quietStep === source) this.quietStep = undefined;
      };
      source.start();
      this.voices.add(source);
      if (quietStep) this.quietStep = source;
    } catch {
      // The output device can disappear between the availability check and play.
    }
  }

  /** Distinct court-mode cadence for faults, games, and completed sets. */
  playCadence(kind: CourtCadenceKind): void {
    if (this.mode !== 'court' || this.volume === 0 || !this.ctx || this.ctx.state !== 'running' || document.hidden) return;
    try {
      if (!this.bus) {
        this.bus = this.ctx.createGain();
        this.bus.gain.value = this.volume;
        this.bus.connect(this.ctx.destination);
      }
      if (this.phone) soundFx.playPhoneCue(kind, this.bus);
      else soundFx.playCourtCadence(kind, this.bus);
    } catch {
      // Output device can disappear between check and playback.
    }
  }

  /** The audience has its own single voice, so it never takes one from a ball contact. */
  playCrowd(kind: CrowdReaction): void {
    if (this.mode !== 'court' || this.volume === 0 || !this.ctx || this.ctx.state !== 'running' || document.hidden) return;
    try {
      if (!this.bus) {
        this.bus = this.ctx.createGain();
        this.bus.gain.value = this.volume;
        this.bus.connect(this.ctx.destination);
      }
      let buffer = this.applause.get(kind);
      if (!buffer) {
        const pcm = buildApplause(kind);
        buffer = this.ctx.createBuffer(1, pcm.length, CROWD_SAMPLE_RATE);
        buffer.copyToChannel(pcm, 0);
        this.applause.set(kind, buffer);
      }
      this.crowd?.stop();
      const source = this.ctx.createBufferSource(), level = this.ctx.createGain();
      source.buffer = buffer;
      level.gain.value = CROWD_LEVEL[kind];
      source.connect(level);
      level.connect(this.bus);
      source.onended = () => {
        source.disconnect();
        level.disconnect();
        if (this.crowd === source) this.crowd = undefined;
      };
      source.start(this.ctx.currentTime + 0.12);
      this.crowd = source;
    } catch {
      // The output device can disappear between check and playback.
    }
  }

  stop(): void {
    this.crowd?.stop();
    this.crowd = undefined;
    for (const voice of this.voices) voice.stop();
    this.voices.clear();
    this.quietStep = undefined;
    this.bus?.disconnect();
    this.bus = undefined;
  }

  private prepare(): void {
    if (!this.ctx || this.buffers.size) return;
    const buffers = new Map<CourtImpactKind, AudioBuffer>();
    for (const [kind, pcm] of buildCourtImpulses(this.indoor, this.phone)) {
      const buffer = this.ctx.createBuffer(1, pcm.length, IMPACT_SAMPLE_RATE);
      buffer.copyToChannel(pcm, 0);
      buffers.set(kind, buffer);
    }
    for (const [kind, buffer] of buffers) this.buffers.set(kind, buffer);
  }
}
