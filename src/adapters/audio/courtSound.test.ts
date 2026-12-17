import { afterEach, describe, expect, it, vi } from 'vitest';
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
    const tone = vi.spyOn(soundFx,'playTone').mockImplementation(()=>{});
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
