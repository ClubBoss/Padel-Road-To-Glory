import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import { replayFinish } from './courtLife';
import type { PracticeEvent } from './simulation';

const CLIP_TICKS = 180;
const SAMPLE_TICKS = 3;

export type HighlightFrame = Readonly<{ tick: number; frame: MatchRenderFrame }>;
export type Highlight = Readonly<{ frames: readonly HighlightFrame[]; label: string; finish?: string }>;

/** Only completed rallies qualify. A fault should never displace a real exchange. */
export function highlightMerit(events: readonly PracticeEvent[], hits: number, decisive: boolean) {
  const end = events.at(-1);
  if (end?.kind !== 'point' || end.reason === 'service_fault' || hits < 2) return;
  const glass = events.some(event => event.kind === 'stroke' && event.offGlass);
  const smash = events.some(event => event.kind === 'stroke' && event.action === 'smash' && event.incoming > 0);
  return {
    score: hits + Number(decisive) * 4 + Number(glass) * 3 + Number(smash) * 2,
    label: decisive ? 'Decisive rally' : glass ? 'Off the glass' : smash ? 'Overhead exchange' : 'Best rally',
  };
}

/** Retain the tail of the live picture only. No input, recorder or save reference is kept. */
export class CourtHighlights {
  private frames: HighlightFrame[] = [];
  private best = 0;

  begin(): void { this.frames = []; }

  sample(tick: number, frame: MatchRenderFrame): void {
    const last = this.frames.at(-1);
    if (last && tick - last.tick < SAMPLE_TICKS) return;
    this.frames.push({ tick, frame: { ...frame, aimPreview: undefined, a633Reach: undefined, readyServeBox: undefined, readyServer: undefined, nearPairChaser: undefined } });
    while (this.frames.length && tick - this.frames[0]!.tick > CLIP_TICKS) this.frames.shift();
  }

  complete(events: readonly PracticeEvent[], hits: number, decisive: boolean): Highlight | undefined {
    const merit = highlightMerit(events, hits, decisive);
    if (!merit || merit.score <= this.best || this.frames.length < 4) return;
    this.best = merit.score;
    return { frames: this.frames.slice(), label: merit.label, finish: replayFinish(events, this.frames.at(-1)?.frame.actors) };
  }
}
