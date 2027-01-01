import { CourtVoice } from './courtVoice';
import { buildCourtImpulses, IMPACT_SAMPLE_RATE, type CourtImpact, type CourtImpactKind } from './courtImpacts';
import { buildApplause, buildHush, CROWD_SAMPLE_RATE, type CrowdReaction } from './crowdSound';
import { soundFx, type SoundKind, type CourtCadenceKind } from './soundFx';

export type CourtAudioMode = 'synth' | 'court';
export type { CourtCadenceKind } from './soundFx';
const MAX_VOICES = 5;

const PEAK_LEVEL: Readonly<Record<CourtImpactKind, number>> = {
  racket: 0.075, hard_racket: 0.102, smash: 0.128, soft_racket: 0.051,
  glass: 0.057, mesh: 0.049, turf: 0.04, net: 0.04, step: 0.018,
};

/** Levels for the phone palette: the same order of importance, evened out for what a small speaker plays. */
const PHONE_LEVEL: typeof PEAK_LEVEL = {
  racket: 0.085, hard_racket: 0.115, smash: 0.145, soft_racket: 0.068,
  glass: 0.066, mesh: 0.05, turf: 0.05, net: 0.06, step: 0.014,
};

/** Applause stays under the rackets: it answers a point, it never covers one. */
const CROWD_LEVEL: Readonly<Record<CrowdReaction, number>> = { polite: 0.03, warm: 0.06, big: 0.085, roar: 0.13 };

/** The hall during a long rally, under everything else. */
const HUSH_LEVEL = [0, 0.018, 0.027, 0.036] as const;

/** Small steps of pitch, so that ten drives in a row are ten drives. */
const TAKES = [0, .035, -.03, .015, -.045, .028] as const;
/** Pitch and level of one contact. */
export function impactVoice(court: CourtImpact, phone: boolean, take = 0): { readonly rate: number; readonly gain: number } {
  const s = court.strength, level = (phone ? PHONE_LEVEL : PEAK_LEVEL)[court.kind] * (court.distanceGain ?? 1);
  return court.dynamic ? { rate: (.9 + s * .18) * (1 + TAKES[take % TAKES.length]!), gain: level * (.38 + .72 * s) } : { rate: 0.88 + s * 0.22, gain: level * (0.55 + s * 0.45) };
}

/** Live exhibition comparison owns a gain bus and a fixed-size sample bank. */
export class CourtSound {
  private readonly speech = new CourtVoice();
  private ctx?: AudioContext;
  private bus?: GainNode;
  private readonly buffers = new Map<CourtImpactKind, AudioBuffer>();
  private literalRacketBuffer?: AudioBuffer;
  private readonly voices = new Set<AudioBufferSourceNode>();
  private quietStep?: AudioBufferSourceNode;
  private readonly applause = new Map<CrowdReaction, AudioBuffer>();
  private crowd?: AudioBufferSourceNode;
  private hush?: { readonly source: AudioBufferSourceNode; readonly level: GainNode };
  private hushBuffer?: AudioBuffer;
  private room?: { source: AudioBufferSourceNode; level: GainNode; target: number };
  private accent?: AudioBufferSourceNode;
  private lastGasp = -Infinity;
  private take = 0;
  private mode: CourtAudioMode = 'synth';
  private volume = 1;

  constructor(private readonly indoor = false, private readonly phone = false, private readonly venueBed = false,
    private readonly literalRacket?: Float32Array<ArrayBuffer>) {}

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
    this.speech.configure(volume);
    if (this.bus && this.ctx) this.bus.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.012);
  }

  /** Clubhouse motion belongs behind actual contacts. One optional step only
   * in a frame without a material or point cue, and leave capacity for the
   * next authentic ball event even when frame draining is accelerated. */
  playQuietFrameStep(step: CourtImpact | undefined, foreground: boolean): void {
    if (foreground && !this.venueBed || step?.kind !== 'step' || this.quietStep || this.voices.size >= MAX_VOICES - 2) return;
    this.play(undefined, step, true);
  }

  play(baseline?: SoundKind, court?: CourtImpact, quietStep = false, literalHeroContact = false): void {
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
      const literal = literalHeroContact && (court.kind==='racket'||court.kind==='hard_racket'||court.kind==='soft_racket'||court.kind==='smash') ? this.literalRacketBuffer : undefined;
      // The cosmetic replaces (never layers over) the one real impact voice.
      source.buffer = literal ?? this.buffers.get(court.kind)!;
      const voice = impactVoice(court, this.phone, this.take++);
      source.playbackRate.value = voice.rate;
      level.gain.value = voice.gain * (quietStep && this.venueBed ? 1.55 : 1);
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

  /** A murmur that swells while a long rally goes on (1 to 3) and lets go when it ends (0). One quiet voice of its own. */
  playHush(rise: number): void {
    if (!rise) {
      const last = this.hush;
      this.hush = undefined;
      if (!last || !this.ctx) return;
      try { last.level.gain.setTargetAtTime(0, this.ctx.currentTime, .16); last.source.stop(this.ctx.currentTime + .8); } catch { /* The output is gone already. */ }
      return;
    }
    if (this.mode !== 'court' || this.volume === 0 || !this.ctx || this.ctx.state !== 'running' || document.hidden || !this.bus) return;
    try {
      if (!this.hush) {
        const source = this.ctx.createBufferSource(), level = this.ctx.createGain();
        source.buffer = this.crowdTexture(); source.loop = true; level.gain.value = 0;
        source.connect(level); level.connect(this.bus);
        source.onended = () => { source.disconnect(); level.disconnect(); };
        source.start();
        this.hush = { source, level };
      }
      this.hush.level.gain.setTargetAtTime(HUSH_LEVEL[Math.min(3, rise)]!, this.ctx.currentTime, .7);
    } catch {
      // The output device can disappear between check and playback.
    }
  }

  /** Quiet room tone under the existing court mix. Silence it while paused or muted. */
  ambience(active: boolean, tension = false): void {
    if (!this.venueBed || !this.ctx) return;
    if (!active) {
      if (this.room && this.room.target !== 0) {
        this.room.target = 0;
        this.room.level.gain.setTargetAtTime(0, this.ctx.currentTime, .08);
      }
      return;
    }
    if (this.mode !== 'court' || this.volume === 0 || this.ctx.state !== 'running' || document.hidden) return;
    try {
      if (!this.bus) {
        this.bus = this.ctx.createGain();
        this.bus.gain.value = this.volume;
        this.bus.connect(this.ctx.destination);
      }
      if (!this.room) {
        const source = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter(), level = this.ctx.createGain();
        source.buffer = this.crowdTexture();
        source.loop = true;
        source.playbackRate.value = this.indoor ? .72 : .92;
        filter.type = this.indoor ? 'lowpass' : 'bandpass';
        filter.frequency.value = this.indoor ? 850 : 1450;
        filter.Q.value = .55;
        level.gain.value = 0;
        source.connect(filter); filter.connect(level); level.connect(this.bus);
        source.onended = () => { source.disconnect(); filter.disconnect(); level.disconnect(); };
        source.start();
        this.room = { source, level, target: 0 };
      }
      const level = this.indoor ? .038 : .026;
      const target = tension ? level * .35 : level;
      if (this.room.target !== target) {
        this.room.target = target;
        this.room.level.gain.setTargetAtTime(target, this.ctx.currentTime, .22);
      }
    } catch { /* Output changes never interrupt play. */ }
  }

  /** One breath from the stands in a sustained rally, after an actual net touch. */
  gasp(): void {
    const ctx = this.ctx;
    if (!this.venueBed || !ctx || !this.bus || this.mode !== 'court' || this.volume === 0 ||
        ctx.state !== 'running' || document.hidden || this.accent || ctx.currentTime - this.lastGasp < 2) return;
    try {
      const source = ctx.createBufferSource(), level = ctx.createGain(), now = ctx.currentTime;
      source.buffer = this.crowdTexture();
      source.playbackRate.value = 1.28;
      level.gain.setValueAtTime(0, now);
      level.gain.linearRampToValueAtTime(.1, now + .105);
      level.gain.exponentialRampToValueAtTime(.001, now + .52);
      source.connect(level); level.connect(this.bus);
      source.onended = () => { source.disconnect(); level.disconnect(); if (this.accent === source) this.accent = undefined; };
      source.start(now, .46, .73);
      this.lastGasp = now;
      this.accent = source;
    } catch { /* An unavailable voice is fine. */ }
  }

  private crowdTexture(): AudioBuffer {
    if (!this.hushBuffer) {
      const pcm = buildHush();
      this.hushBuffer = this.ctx!.createBuffer(1, pcm.length, CROWD_SAMPLE_RATE);
      this.hushBuffer.copyToChannel(pcm, 0);
    }
    return this.hushBuffer;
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

  call(text: string, partner: boolean): void {
    if (this.volume === 0 || !this.ctx || this.ctx.state !== 'running') return;
    try { this.speech.play(text, partner); } catch { /* Device speech is optional. */ }
  }

  stop(): void {
    this.speech.stop();
    this.room?.source.stop(); this.room = undefined;
    this.accent?.stop(); this.accent = undefined;
    this.hush?.source.stop();
    this.hush = undefined;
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
    if(this.literalRacket) {
      try {
        const buffer=this.ctx.createBuffer(1,this.literalRacket.length,IMPACT_SAMPLE_RATE);
        buffer.copyToChannel(this.literalRacket,0);
        this.literalRacketBuffer=buffer;
      } catch { /* Optional cosmetic sample; stock impact remains available. */ }
    }
  }
}
