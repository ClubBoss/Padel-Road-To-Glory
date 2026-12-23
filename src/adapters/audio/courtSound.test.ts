import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildCourtImpulses } from './courtImpacts';
import { CourtSound } from './courtSound';
import { soundFx } from './soundFx';

const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
const context = (supportsPan: boolean) => {
  const gain = () => ({ ...node(), gain:{ value:0, setTargetAtTime: vi.fn() } });
  const panner = { ...node(), pan:{ value:0 } };
  const source = { ...node(), start:vi.fn(), stop:vi.fn(), playbackRate:{value:1}, onended:()=>{} };
  const gains = [gain(), gain()];
  const ctx = {
    currentTime:0, state:'running', destination:node(), createBuffer: vi.fn(()=>({copyToChannel:vi.fn()})),
    createGain:vi.fn().mockReturnValueOnce(gains[0]).mockReturnValue(gains[1]),
    createBufferSource:vi.fn(()=>source), createStereoPanner:supportsPan ? vi.fn(()=>panner) : undefined,
  };
  vi.stubGlobal('document',{hidden:false});
  vi.spyOn(soundFx,'activate').mockReturnValue(ctx as unknown as AudioContext);
  return { panner, source, ctx, gains };
};

afterEach(() => {vi.restoreAllMocks(); vi.unstubAllGlobals();});

describe('CourtSound stereo envelope', () => {
  it('connects a material voice to the stereo panner and cleans up its graph', () => {
    const { panner, source, ctx, gains } = context(true);
    const audio = new CourtSound();
    audio.configure('court', .72);
    audio.activate();
    audio.play('glass',{kind:'glass',strength:.85,pan:-.44});
    expect(panner.pan.value).toBe(-.44);
    expect(gains[1]!.connect).toHaveBeenCalledWith(panner);
    expect(panner.connect).toHaveBeenCalledWith(gains[0]);
    expect(source.start).toHaveBeenCalledOnce();
    source.onended();
    expect(panner.disconnect).toHaveBeenCalledOnce();
    audio.configure('court',0);
    audio.play('glass',{kind:'glass',strength:.85,pan:.44});
    expect(ctx.createBufferSource).toHaveBeenCalledOnce();
  });

  it('retains the centred material sound without a panner and uses separate point tones', () => {
    const { source, gains } = context(false);
    const tone = vi.spyOn(soundFx,'playCourtPoint').mockImplementation(()=>{});
    const audio = new CourtSound();
    audio.configure('court', .72);
    audio.activate();
    audio.play('glass',{kind:'glass',strength:.85,pan:.44});
    expect(gains[1]!.connect).toHaveBeenCalledWith(gains[0]);
    expect(source.start).toHaveBeenCalledOnce();
    audio.play('point_win');
    expect(tone).toHaveBeenCalledWith('point_win',gains[0]);
  });
});

it('leaves the legacy synth palette unchanged and suppresses court cue when muted or hidden', () => {
  const { gains } = context(false);
  const legacy = vi.spyOn(soundFx,'playTone').mockImplementation(()=>{});
  const scoreboard = vi.spyOn(soundFx,'playCourtPoint').mockImplementation(()=>{});
  const audio = new CourtSound();
  audio.activate();
  audio.play('point_loss');
  expect(legacy).toHaveBeenCalledWith('point_loss', gains[0]);
  audio.configure('court', .72);
  audio.play('point_loss');
  expect(scoreboard).toHaveBeenCalledWith('point_loss', gains[1]);
  audio.configure('court', 0);
  audio.play('point_win');
  audio.configure('court', .72);
  vi.stubGlobal('document', { hidden: true });
  audio.play('point_win');
  expect(scoreboard).toHaveBeenCalledOnce();
});

describe('Clubhouse frame audio foreground', () => {
  const footstep = {kind:'step',strength:.5} as const;
  it('does not mix a caught-up footstep into the frame containing a contact and the point cue', () => {
    const { gains, ctx, source } = context(false);
    const tone = vi.spyOn(soundFx,'playCourtPoint').mockImplementation(()=>{});
    const audio = new CourtSound();
    audio.configure('court',.72);
    audio.activate();
    // Auto may drain both contact and second-bounce terminal in the same UI frame.
    audio.play('glass',{kind:'glass',strength:.85});
    audio.play('point_win');
    audio.playQuietFrameStep(footstep,true);
    expect(ctx.createBufferSource).toHaveBeenCalledOnce();
    expect(tone).toHaveBeenCalledWith('point_win',gains[0]);
    expect(source.start.mock.invocationCallOrder[0]).toBeLessThan(tone.mock.invocationCallOrder[0]!);
  });

  it('allows only one real optional step, reserves capacity for ball events, and resets on mute', () => {
    const { ctx, source } = context(false);
    const more = Array.from({length:5},()=>({...source, start:vi.fn(),stop:vi.fn(),onended:()=>{}}));
    ctx.createBufferSource.mockImplementationOnce(()=>source);
    for (const voice of more) ctx.createBufferSource.mockImplementationOnce(()=>voice);
    const audio = new CourtSound();
    audio.configure('court',.72);
    audio.activate();
    audio.playQuietFrameStep(footstep,false);
    audio.playQuietFrameStep(footstep,false);
    expect(ctx.createBufferSource).toHaveBeenCalledOnce();
    source.onended();
    for (let i = 0; i < 3; i++) audio.play('glass',{kind:'glass',strength:.85});
    audio.playQuietFrameStep(footstep,false); // preserve two slots for the next court event
    expect(ctx.createBufferSource).toHaveBeenCalledTimes(4);
    audio.play('glass',{kind:'glass',strength:.85});
    audio.play('racket',{kind:'racket',strength:.5});
    expect(ctx.createBufferSource).toHaveBeenCalledTimes(6);
    audio.configure('court',0);
    audio.playQuietFrameStep(footstep,false);
    expect(ctx.createBufferSource).toHaveBeenCalledTimes(6);
    audio.configure('court',.72);
    audio.playQuietFrameStep(footstep,false);
    expect(ctx.createBufferSource).toHaveBeenCalledTimes(7);
  });
});

it('adds a quiet indoor tail to ball contacts without adding voices or altering steps', () => {
  const dry = buildCourtImpulses();
  const indoor = buildCourtImpulses(true);
  for (const kind of ['glass', 'racket', 'hard_racket', 'soft_racket'] as const) {
    const original = dry.get(kind)!;
    const response = indoor.get(kind)!;
    expect(response.slice(0, 432)).toEqual(original.slice(0, 432));
    const tail = response.slice(original.length);
    expect(Math.max(...tail.map(Math.abs))).toBeGreaterThan(0.0001);
    expect(Math.max(...tail.map(Math.abs))).toBeLessThan(0.25);
    expect(response.at(-1)).toBe(0);
  }
  expect(indoor.get('step')).toEqual(dry.get('step'));
  expect(indoor.get('turf')).toEqual(dry.get('turf'));
  const { ctx } = context(true);
  const audio = new CourtSound(true);
  audio.configure('court', .72);
  audio.activate();
  audio.play('glass', { kind: 'glass', strength: .85, pan: -.44 });
  expect(ctx.createBufferSource).toHaveBeenCalledOnce();
});

it('plays distinct sporting cadences only in unmuted visible court mode', () => {
  const { gains } = context(false);
  const cadence = vi.spyOn(soundFx, 'playCourtCadence').mockImplementation(() => {});
  const audio = new CourtSound(true);
  audio.activate();
  // Synth mode ignores court cadence
  audio.playCadence('game_win');
  expect(cadence).not.toHaveBeenCalled();

  audio.configure('court', 0.72);
  audio.playCadence('fault');
  audio.playCadence('game_win');
  audio.playCadence('set_win');
  expect(cadence).toHaveBeenNthCalledWith(1, 'fault', gains[0]);
  expect(cadence).toHaveBeenNthCalledWith(2, 'game_win', gains[0]);
  expect(cadence).toHaveBeenNthCalledWith(3, 'set_win', gains[0]);

  audio.configure('court', 0);
  audio.playCadence('set_loss');
  expect(cadence).toHaveBeenCalledTimes(3);

  audio.configure('court', 0.72);
  vi.stubGlobal('document', { hidden: true });
  audio.playCadence('game_loss');
  expect(cadence).toHaveBeenCalledTimes(3);
});

it('plays the short dry fence response with one real material voice and no score-tone substitute', () => {
  const bank = buildCourtImpulses();
  expect(bank.get('mesh')!.length).toBeLessThan(bank.get('glass')!.length / 2);
  expect(buildCourtImpulses(true).get('mesh')).toEqual(bank.get('mesh'));
  const { ctx, source, panner } = context(true);
  const pointTone = vi.spyOn(soundFx, 'playCourtPoint').mockImplementation(() => {});
  const audio = new CourtSound(true);
  audio.configure('court', .72);
  audio.activate();
  audio.play(undefined, {kind:'mesh',strength:.6,pan:-.44});
  expect(source.start).toHaveBeenCalledOnce();
  expect(panner.pan.value).toBe(-.44);
  expect(pointTone).not.toHaveBeenCalled();
  audio.configure('court', 0);
  audio.play(undefined, {kind:'mesh',strength:.6,pan:-.44});
  expect(ctx.createBufferSource).toHaveBeenCalledOnce();
});

it('does not request or wake an audio device from incidental court gestures when sound is off', () => {
  const { ctx } = context(false);
  const audio = new CourtSound();
  audio.configure('court', 0);
  audio.activate();
  expect(soundFx.activate).not.toHaveBeenCalled();
  expect(ctx.createBuffer).not.toHaveBeenCalled();
  audio.configure('court', .72);
  audio.activate();
  expect(soundFx.activate).toHaveBeenCalledOnce();
  expect(ctx.createBuffer).toHaveBeenCalled();
});
