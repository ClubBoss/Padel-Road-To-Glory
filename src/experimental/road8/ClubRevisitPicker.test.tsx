import {expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ClubRevisitPicker} from './ClubRevisitPicker';
import {eligibleClubRevisitPairs} from './clubRevisit';
import {createDelta} from '../w19/deltaEngine';

it('offers only passed eligible roster entries and no Quick or automatic preparation',()=>{
  const onSelect=vi.fn();
  const render=(pairs:Parameters<typeof ClubRevisitPicker>[0]['pairs'],ru=false)=>renderToStaticMarkup(<ClubRevisitPicker
    pairs={pairs} disabled={false} onSelect={onSelect} ru={ru} t={(en,r)=>ru?r:en}/>);
  expect(render(eligibleClubRevisitPairs(createDelta(1796800400000)))).toBe('');
  // Presentation input only: authority tests establish the actual earned list.
  const list=[{club:0,venue:'Frontier 1 · Municipal Club',rival:'Mia & Leo'}];
  const en=render(list);
  expect(en).toContain('data-testid="road8-rival-Mia &amp; Leo"');
  expect(en).toContain('ordinary Arena terms');
  expect(en).not.toContain('Quick');
  expect(en).not.toContain('road8-club-play-live'); // only after intentional selection
  expect(en).not.toContain('Nora &amp; Sam');
  expect(en).toContain('Veteran rivalries won: 0/1');
  expect(render([{...list[0],completed:true}])).toContain('Veteran rivalries won: 1/1');
  expect(render(list,true)).toContain('Вернуться в прежние клубы');
  expect(onSelect).not.toHaveBeenCalled();
});

import {WaveX2Matchday} from '../waveX2/WaveX2Matchday';
import {createArchiveCareer} from '../v10g/sportFirst';
import {matchIntent} from '../waveX2/waveX2Model';

it('replaces Arena play surface with a single explicit veteran Live action and shows actual selected venue and plan',()=>{
  // Presentation-only controlled input; separate signed authority evidence
  // demonstrates that this name/club may be legally selected.
  const state={...createArchiveCareer(1796800400000,'sport-stable'),cleared:4,titles:4};
  const no=vi.fn();
  const render=(selected:boolean,ru=false)=>renderToStaticMarkup(<WaveX2Matchday state={state}
    intent={matchIntent(state,undefined,true)} plan="balanced" ru={ru} t={(en,r)=>ru?r:en}
    clubhouse integratedSporting premiumProgram playtest living liveOnly disabled={false} pending={false} canPlayLive={false}
    formation={{side:'right',select:no}}
    clubRevisitSelection={selected?{club:1,rival:'Lina & Hugo',plan:'patient_defense',side:'left',
      onPlan:no,onSide:no,onBack:no,onPlay:no,onReviewGear:no,onReviewTechniques:no}:undefined}
    matchdayKit={selected?<span data-testid="existing-fit-witness">Existing owned fitting</span>:undefined}
    onSelectPlan={no} onPlay={no} onQuick={no} onStartLive={no} onCanonical={no}
    onDiscard={no} onRecover={no} onStartTour={no} onCancelTour={no}/>);
  const ordinary=render(false);
  expect(ordinary).toContain('wx-play-event');
  expect(ordinary).not.toContain('road8-club-play-live');
  const html=render(true);
  expect(html.match(/data-testid="road8-club-play-live"/g)).toHaveLength(1);
  expect(html).toContain('Play Live vs Lina &amp; Hugo');
  expect(html).toContain('Regional Clay Circuit');
  expect(html).toContain('road8-back-to-arena');
  expect(html).toContain('Receive left');
  expect(html).toContain('existing-fit-witness');
  expect(html).toContain('road8-revisit-review-gear');
  expect(html).toContain('road8-revisit-review-techniques');
  expect(ordinary).not.toContain('road8-revisit-review-gear');
  expect(render(true,true)).toContain('Проверить оснащённые приёмы');
  expect(html).not.toContain('wx-play-event');
  expect(html).not.toContain('wx-play-now');
  expect(html).not.toContain('wx-opponent-selector');
  expect(html).not.toContain('wx-arena-drawer');
  expect(render(true,true)).toContain('Назад на Арену');
  expect(no).not.toHaveBeenCalled();
});
