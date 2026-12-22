import {expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ClubRevisitPicker} from './ClubRevisitPicker';
import {eligibleClubRevisitPairs} from './clubRevisit';
import {createDelta} from '../w19/deltaEngine';

it('offers only passed eligible roster entries and no Quick or automatic preparation',()=>{
  const onPlay=vi.fn();
  const render=(pairs:ReturnType<typeof eligibleClubRevisitPairs>,ru=false)=>renderToStaticMarkup(<ClubRevisitPicker
    pairs={pairs} plan="patient_defense" side="left" disabled={false} onPlay={onPlay} ru={ru} t={(en,r)=>ru?r:en}/>);
  expect(render(eligibleClubRevisitPairs(createDelta(1796800400000)))).toBe('');
  // Presentation input only: authority tests establish the actual earned list.
  const list=[{club:0,venue:'Frontier 1 · Municipal Club',rival:'Mia & Leo'}];
  const en=render(list);
  expect(en).toContain('data-testid="road8-rival-Mia &amp; Leo"');
  expect(en).toContain('ordinary Arena terms');
  expect(en).not.toContain('Quick');
  expect(en).not.toContain('road8-club-play-live'); // only after intentional selection
  expect(en).not.toContain('Nora &amp; Sam');
  expect(render(list,true)).toContain('Вернуться в прежние клубы');
  expect(onPlay).not.toHaveBeenCalled();
});
