import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import { prepareDeltaMatch, startDeltaTour } from '../../src/experimental/w19/deltaEngine';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';
import { livingDestination, currentSeries } from '../../src/experimental/waveX2/livingCareerProgress';
import { matchIntent } from '../../src/experimental/waveX2/waveX2Model';
import { LivingCareerHeader, LivingCareerLadder } from '../../src/experimental/waveX2/LivingCareerHeader';
import { CollectionPanel } from '../../src/experimental/waveX2/CollectionPanel';

const base = createArchiveCareer(1796800400000, 'sport-stable');
const en = (a: string, _b: string) => a;
const ru = (_a: string, b: string) => b;
const render = (s: typeof base, chosen = matchIntent(s)) =>
  renderToStaticMarkup(
    <LivingCareerHeader ru={false} t={en} state={s} intent={chosen} disabled={false} onGoPlay={() => {}} />,
  );

describe('Living Career: projections do not advance, grant or equip', () => {
  it('separates the club title target from the scheduled pair only in Living V05', () => {
    const view = (state: typeof base, russian = false) => renderToStaticMarkup(
      <LivingCareerHeader livingV05 ru={russian} t={russian ? ru : en} state={state}
        intent={matchIntent(state)} disabled={false} onGoPlay={() => {}} />,
    );
    expect(render(base)).not.toContain('wx-title-target');
    expect(view(base)).toContain('2 wins to title match vs');
    expect(view(base)).toContain('Inez &amp; Dani');
    expect(view(base)).toContain('Mia &amp; Leo');
    const prepared = prepareDeltaMatch({ ...base, localWins: 1 }, false, 'balanced');
    expect(view(prepared, true)).toContain('Ещё 1 победа до матча за титул');
    expect(view(prepared, true)).toContain('Подготовлено');
    expect(view({ ...base, localWins: 2 })).not.toContain('wx-title-target');
    expect(view({ ...base, cleared: FRONTIERS.length })).not.toContain('wx-title-target');
    expect(view({ ...base, cleared: 1 })).toContain(FRONTIERS[1].champion.name.replace('&', '&amp;'));
  });
  it('names the chosen opponent without promising a title match merely because it unlocked', () => {
    expect(render(base)).toContain('Mia &amp; Leo');
    const ready = { ...base, localWins: 2, wins: 2, matchSeq: 2 };
    expect(render(ready)).toContain('Play title set');
    expect(render(ready)).toContain('Inez &amp; Dani');
    const selected = matchIntent(ready, { kind: 'ordinary', name: 'Nora & Sam' });
    expect(render(ready, selected)).toContain('Title set unlocked');
    expect(render(ready, selected)).toContain('Play club set');
    expect(render(ready, selected)).toContain('Nora &amp; Sam');
    expect(render(ready, null)).toContain('Choose opponent');
    expect(render(ready, null)).not.toContain('Play title set');
  });
  it('describes the committed draft and preserves stage statuses', () => {
    const draft = prepareDeltaMatch(base, false, 'balanced');
    const brief = livingDestination(draft, false, en, null);
    expect(brief).toMatchObject({ destination: draft.draft?.rivalName, action: 'Open match', draft: true });
    const club2 = { ...base, cleared: 1, localWins: 1 };
    const html = renderToStaticMarkup(<LivingCareerLadder ru t={ru} state={club2} />);
    expect(html).toContain('Титул взят');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('Закрыт');
  });
  it('classifies Arena counts independently of titles and names an active tour', () => {
    const arena = { ...base, cleared: FRONTIERS.length };
    expect(livingDestination(arena, false, en, matchIntent(arena))).toMatchObject({
      action: 'Open matchday',
      count: 0,
      goal: 2,
    });
    const ready = { ...arena, localWins: 2 };
    expect(livingDestination(ready, false, en, matchIntent(ready))).toMatchObject({
      action: 'Choose cup',
      count: 0,
      goal: 3,
    });
    const complete = { ...ready, arenaMedals: ['glass', 'overhead', 'precision'] as const };
    const available = { ...complete, arenaMedals: [...complete.arenaMedals] };
    expect(livingDestination(available, false, en, matchIntent(available))).toMatchObject({
      action: 'Choose cup or tour',
      count: 3,
    });
    const selectedCup = matchIntent(available, { kind: 'cup', event: 'glass' });
    expect(livingDestination(available, false, en, selectedCup)).toMatchObject({
      action: 'Open cup match',
      destination: 'Glass Cup',
    });
    const active = startDeltaTour(available, 'styles');
    expect(livingDestination(active, false, en, matchIntent(active))).toMatchObject({
      title: 'Styles tour',
      action: 'Continue tour',
      count: 0,
      goal: 3,
    });
  });
  it('never offers equip for past missing or locked items; optional catalogue does not change the count', () => {
    const state = { ...base, cleared: 1 };
    const collection = (living: boolean, initialPicked?: Parameters<typeof CollectionPanel>[0]['initialPicked']) =>
      renderToStaticMarkup(
        <CollectionPanel
          living={living}
          state={state}
          t={en}
          ru={false}
          disabled={false}
          onEquip={() => {}}
          initialOpen
          initialPicked={initialPicked}
        />,
      );
    expect(currentSeries(state)).toEqual({ tier: 2, owned: 0, available: 18 });
    expect(collection(true)).toContain('0/18');
    expect(collection(true)).not.toContain('/84');
    expect(collection(true)).not.toContain('wx-col-row-1');
    expect(collection(true)).not.toContain('wx-col-row-3');
    expect(collection(false)).toContain('/84');
    expect(collection(true, '1:racket:rare')).toContain('Past series');
    expect(collection(true, '1:racket:rare')).not.toContain('wx-col-equip');
    expect(collection(true, '3:racket:rare')).toContain('Future series');
    expect(collection(true, '3:racket:rare')).not.toContain('wx-col-equip');
    expect(currentSeries({ ...state, cleared: 3 })).toEqual({ tier: 4, owned: 0, available: 24 });
  });
});
