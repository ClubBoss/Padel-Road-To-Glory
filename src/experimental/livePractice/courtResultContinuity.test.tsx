import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { PremiumScore } from './PremiumScore';
import { LivePractice } from './LivePractice';
import { courtResultStage, frozenScoreSides, SetResultAction } from './courtResultContinuity';
import type { LoadedSetup } from './careerSetup';

async function ordinarySetup(): Promise<LoadedSetup> {
  const career = new CandidateCareer(new MemoryAuthority(), true, true);
  const fresh = await career.open(1796800400000);
  expect(await career.write(fresh, { type: 'prepare', args: [false, 'balanced', undefined, false, 'Nora & Sam'] })).toBe('applied');
  const current = await career.open();
  return { source: 'career', setup: preparedLiveSetup(current.save.delta, current.save.rpg)!, builds: {} };
}

afterEach(() => vi.unstubAllGlobals());

describe('Clubhouse ordinary court to result', () => {
  it('anchors left and right score labels to the frozen setup without a second status or focus target', async () => {
    const loaded = await ordinarySetup();
    expect(frozenScoreSides(true, loaded, 'You')).toEqual({ own: 'You & Mateo', opponent: 'Nora & Sam' });
    expect(frozenScoreSides(false, loaded, 'You')).toBeUndefined();
    expect(frozenScoreSides(true, {...loaded, setup: {...loaded.setup, bo3Leg: {version:'bo3-short-v1', ordinal:0, first:'near'}}}, 'You')).toBeUndefined();
    const sides = frozenScoreSides(true, loaded, 'Вы')!;
    const markup = renderToStaticMarkup(<PremiumScore paired {...sides} games={[4,2]} points={{values:['40','30'],label:'ТБ'}}/>);
    expect(markup).toContain('Вы &amp; Mateo');
    expect(markup).toContain('Nora &amp; Sam');
    expect(markup).toContain('class="paired-score-value paired-score-right">2</strong>');
    expect(markup).not.toMatch(/tabindex|button|role="status"/i);
  });
  it('mounts the new labels only for an opted-in real ordinary court, including the loading frame', async () => {
    const loaded = await ordinarySetup();
    const flags = 'finish beta living integrity legacies convergence closure experience quickwins premium2 complete grand floors wave1 continuous next follow journeys outcomes inc2';
    const chain = '?' + flags.split(' ').map(x => x + '=1').join('&');
    const base = { loaded, onAttempt: () => {}, onBack: () => {}, onFinish: async () => 'failed' as const,
      notice: '', physical: true, visualMode: 'premium-v1' as const, unified: true, playtest: true, premium2: true, experience: true };
    const view = (search: string, extra: { returnSurface?: 'cup' } = {}) => {
      vi.stubGlobal('location', { pathname: '/playtest', search });
      return renderToStaticMarkup(<LivePractice disposable={{ ...base, ...extra }} />);
    };
    expect(view(chain + '&ux6=1')).toContain('data-score-teams="true"');
    expect(view(chain + '&ux6=1')).toContain('Alex &amp; Mateo Vega');
    expect(view(chain + '&ux6=1')).not.toMatch(/live-set-(saving|open)-result/);
    expect(view(chain)).not.toContain('data-score-teams');
    expect(view(chain + '&ux6=1', { returnSurface: 'cup' })).not.toContain('data-score-teams');
    expect(view('?ux6=1')).not.toContain('data-score-teams');
  });
  it('never offers Result before the committed receipt or during recovery; the old CTA remains on legacy surfaces', () => {
    const state = {eligible: true, winner: true, rewardReady: false, phase: 'ended', recovering: false};
    expect(courtResultStage(state)).toBe('pending');
    expect(courtResultStage({...state, rewardReady: true})).toBe('ready');
    expect(courtResultStage({...state, recovering: true})).toBeUndefined();
    expect(courtResultStage({...state, winner: false, rewardReady: true})).toBeUndefined();
    expect(courtResultStage({...state, eligible: false})).toBeUndefined();
    expect(courtResultStage({...state, phase: 'paused'})).toBeUndefined();
    const saving = renderToStaticMarkup(<SetResultAction stage="pending" ru={false} onOpen={() => {throw Error('unexpected');}} />);
    expect(saving).toContain('Saving set result');
    expect(saving).not.toContain('<button');
    const ready = renderToStaticMarkup(<SetResultAction stage="ready" ru onOpen={() => {}} />);
    expect(ready).toContain('<button');
    expect(ready).toContain('Посмотреть результат');
    expect(ready).toContain('live-set-open-result');
  });
});

it('keeps a blocked repeat confirmation visible while the already saved Result is opening', () => {
  const markup=renderToStaticMarkup(<SetResultAction stage="ready" opening ru={false} onOpen={()=>{}} />);
  expect(markup).toContain('disabled=""');
  expect(markup).toContain('Opening result');
  expect(markup).toContain('live-set-open-result');
});
