import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { LivingCareerHeader } from './LivingCareerHeader';
import { matchIntent } from './waveX2Model';
import { earlierRivalries } from './earlierRivalries';

const t = (en: string) => en;
const ru = (_en: string, local: string) => local;

it('connects real recorded, earlier-club opponents with the active sporting path, not a fictional lifetime record', () => {
  let state = initializeFunctionalWorld({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 2, matchSeq: 5, wins: 3 });
  expect(earlierRivalries(state, false)).toEqual([]);
  for (const [name, won] of [['Mia & Leo', false], ['Mia & Leo', true], ['Lina & Hugo', false], ['Marcos & Elena', true]] as const) {
    state = { ...state, world: recordCareerWorld(state, name, false, won), matchSeq: state.matchSeq + 1, wins: state.wins + Number(won) };
  }
  expect(earlierRivalries(state, false).map(({ name, won, lost }) => ({ name, won, lost }))).toEqual([
    { name: 'Lina & Hugo', won: 0, lost: 1 }, { name: 'Mia & Leo', won: 1, lost: 1 },
  ]);
  const intent = matchIntent(state, {kind:'ordinary', name:'Marcos & Elena'});
  const props = {state, intent, disabled:false, onGoPlay:() => {}};
  const html = renderToStaticMarkup(<LivingCareerHeader {...props} clubhouse ru={false} t={t}/>);
  expect(html).toContain('Marcos &amp; Elena');
  expect(html).toContain('Recorded sets: 1W–1L');
  expect(html).not.toContain('Nora &amp; Sam');
  expect(html.match(/<button/g)).toHaveLength(1);
  expect(renderToStaticMarkup(<LivingCareerHeader {...props} clubhouse ru t={ru}/>)).toContain('Учтённые сеты: 1В–1П');
  expect(renderToStaticMarkup(<LivingCareerHeader {...props} ru={false} t={t}/>)).not.toContain('wx-prior-rivalries');
});
