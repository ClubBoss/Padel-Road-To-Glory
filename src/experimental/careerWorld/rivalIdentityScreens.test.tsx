import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { freshCareerBlock } from '../careerReputation/model';
import { freshInc } from '../incrementalV02/state';
import { EventRecord } from '../longTerm/RankedCupCard';
import { initializeFunctionalWorld } from '../v10d/career';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { WaveX2Career } from '../waveX2/WaveX2Career';
import { TitleLog } from './CareerWorld';
import { freshWorldBlock, type SetFact, type WorldBlock } from './model';
import { freshStars } from './rivalStars';

/** The club's third pair and the world pair of the same name, as a TEST career keeps them. Synthetic records, no career is played. */
const NAME = 'Lara & Teo', KEY = 'Lara & Teo#n40';
const state = initializeFunctionalWorld(createDelta(0));
const test: DeltaState = { ...state, rivalIdentityV1: 1 };
const wonAt = (seq: number, against: number) => ({ first: [seq, 1, 4, against], last: [seq, 1, 4, against], run: 1, best: [seq, 1, 4, against], plans: { balanced: [1, 0] } });

describe('rival identity on the screens of a TEST career', () => {
  it('gives the star of a first win over the world pair, although the club pair already has it', () => {
    const world = { ...freshWorldBlock(test), rivals: { [NAME]: wonAt(9, 1), [KEY]: wonAt(12, 0) } } as unknown as WorldBlock;
    const fact = { seq: 12, rival: NAME, key: KEY, won: true, gamesFor: 4, gamesAgainst: 0, plan: 'balanced' } as SetFact;
    expect(freshStars(world, fact)).toEqual(['balanced', 'clean']);
  });
  it('shows on a cup or league set the head-to-head of that world pair and not of the club pair', () => {
    const club = { [NAME]: { played: 4, won: 3 } }, t = (en: string) => en;
    const cup = { next: { rivalName: NAME, rivalId: 'n40' } }, league = { next: { name: NAME, id: 'n40' } };
    const show = (s: DeltaState, on: { cup?: typeof cup; league?: typeof league }) => renderToStaticMarkup(<EventRecord state={s} {...on} t={t} />);
    const never: DeltaState = { ...test, world: { ...test.world!, rivals: club } };
    const lost: DeltaState = { ...test, world: { ...test.world!, rivals: { ...club, [KEY]: { played: 1, won: 0 } } } };
    for (const on of [{ cup }, { league }]) {
      expect(show(never, on)).not.toContain('Career vs this pair');
      expect(show(lost, on)).toContain('<strong>0–1</strong>');
      // An ordinary career keeps one record under the name, as before.
      expect(show({ ...state, world: { ...state.world!, rivals: club } }, on)).toContain('<strong>3–1</strong>');
    }
  });
  it('names the pair without the world id in the trophy cabinet and on the record card', () => {
    const inc = { ...freshInc(test), career: freshCareerBlock(), world: { ...freshWorldBlock(test), seq: 12, titles: [['cup-open', 12, KEY, 4, 2] as const] } };
    const noop = () => {}, t = (en: string) => en;
    const screens = [
      renderToStaticMarkup(<TitleLog inc={inc} t={t} ru={false} />),
      renderToStaticMarkup(<TitleLog notebook inc={inc} t={t} ru={false} />),
      renderToStaticMarkup(<WaveX2Career courtNoir playtest state={{ ...test, matchSeq: 12, wins: 6, cleared: 4 }} pilotInc={inc} ru={false} t={t} worldPanel={extra => <>{extra.map(e => <div key={e.id}>{e.panel}</div>)}</>}
        disabled={false} muted={false} onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop} onDismissChapter={noop} onGoPlay={noop} />),
    ];
    expect(screens[2]).toContain('data-testid="cn-record-title"');
    for (const html of screens) {
      expect(html).toContain('Lara &amp; Teo');
      expect(html).not.toContain('#n40');
    }
  });
});
