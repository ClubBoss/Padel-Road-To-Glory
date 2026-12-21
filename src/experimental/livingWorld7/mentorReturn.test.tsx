import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { incExtension } from '../incrementalV02/extension';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { LiveSet } from '../livePractice/liveSet';
import { clubExhibitionRally } from '../livePractice/clubExhibitionRally';
import type { DeltaState } from '../w19/deltaEngine';
import { clubExhibitionSetup } from './clubExhibition';
import { WorldBook } from './LivingWorld';
import { mentorReturn } from './mentorReturn';
import { crownMentorPreparation, crownMentorVisits } from './crownMentorPreparation';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { matchIntent } from '../waveX2/waveX2Model';

const base = initializeFunctionalWorld(createArchiveCareer(1700000000000, 'sport-stable'));
const record = (s: DeltaState, name: string, won: boolean) =>
  ({ ...s, world: recordCareerWorld(s, name, false, won), matchSeq: s.matchSeq + 1 });
const earned = record(record({ ...base, cleared: 1, titles: 1 }, 'Mia & Leo', true), 'Nora & Sam', false);
const EN = (en: string) => en;
const RU = (_en: string, ru: string) => ru;

describe('school return exhibitions', () => {
  it('prioritizes a real trailing rivalry but keeps all lawful old-club opponents selectable', () => {
    const view = mentorReturn(earned, 0)!;
    expect(view.school).toBe('tide');
    expect(view.rivals).toEqual([
      { name: 'Nora & Sam', won: 0, lost: 1 },
      { name: 'Mia & Leo', won: 1, lost: 0 },
    ]);
    expect(view.lesson).toBe('patient_defense');
    expect(view.compare).toBe('balanced');
  });

  it('does not surface a fake unlock, unreachable rival, or protected set', () => {
    expect(mentorReturn(base, 0)).toBeUndefined();
    expect(mentorReturn({ ...earned, titles: 0 }, 0)).toBeUndefined();
    expect(mentorReturn({ ...earned, draft: {} as NonNullable<DeltaState['draft']> }, 0)).toBeUndefined();
    expect(mentorReturn({ ...earned, tour: { active: {} } as NonNullable<DeltaState['tour']> }, 0)).toBeUndefined();
    expect(mentorReturn(record({ ...earned, cleared: 4, titles: 4 }, 'Bruno & Alba', true), 3)).toBeUndefined();
    expect(mentorReturn(record({ ...base, cleared: 1, titles: 1 }, 'Inez & Dani', true), 0)).toBeUndefined();
    const imported = { ...earned, world: { ...earned.world!, importedSets: earned.matchSeq } };
    expect(mentorReturn(imported, 0)).toBeUndefined();
  });

  it('makes the school prompt change an actual rally setup without writing the career', () => {
    const before = JSON.stringify(earned);
    const tide = mentorReturn(earned, 0)!;
    const [a, b] = [tide.lesson, tide.compare].map(plan => {
      const loaded = clubExhibitionSetup(earned, 0, tide.rivals[0]!.name, plan)!;
      return { setup: loaded.setup, rally: clubExhibitionRally(loaded, new LiveSet('far'), 0) };
    });
    expect(a.setup).toMatchObject({ rivalName: 'Nora & Sam', champion: false, frontierIndex: 0 });
    expect(a.rally.seed).toBe(b.rally.seed);
    expect(a.rally.styles.near).toBe('defensive');
    expect(b.rally.styles.near).toBe('balanced');
    expect(JSON.stringify(earned)).toBe(before);
  });

  it('does not promise return exhibitions for unrepresented identities even after a real title', () => {
    const regional = record({ ...earned, cleared: 2, titles: 2 }, 'Lina & Hugo', false);
    expect(mentorReturn(regional, 1)).toBeUndefined();
    const coastal = record({ ...regional, cleared: 3, titles: 3 }, 'Nadia & Victor', false);
    expect(mentorReturn(coastal, 2)).toBeUndefined();
  });

  it('stays off by default and replaces the duplicate pair launch only when the mentor route is available', () => {
    const props = { state: earned, initialProfile: 'Nora & Sam', exhibitSearch: '?clubExhibition1=1', exhibitSide: true, onExhibition: () => {} };
    const normal = renderToStaticMarkup(<WorldBook {...props} ru={false} t={EN} />);
    expect(normal).toContain('lw-play-club-exhibition');
    expect(normal).not.toContain('lw-mentor-return');
    const challenger = renderToStaticMarkup(<WorldBook {...props} ru t={RU} mentorInvitations />);
    expect(challenger).toContain('data-testid="lw-mentor-return-0"');
    expect(challenger).toContain('Елена');
    expect(challenger).toContain('без наград');
    expect(challenger.match(/data-testid="lw-play-club-exhibition"/g)).toHaveLength(1);
    expect(renderToStaticMarkup(<WorldBook {...props} onExhibition={undefined} ru={false} t={EN} mentorInvitations />))
      .not.toContain('lw-mentor-return');
  });
});

it('bridges earned Tide preparation to the same career workbench without claiming exhibition mastery', () => {
  const props = { state: earned, initialProfile: 'Nora & Sam', exhibitSearch: '?clubExhibition1=1', exhibitSide: true, onExhibition: () => {} };
  const mentorDisciplines = { readiness: { angle: 'fluency-required', rush: 'equipped' } as const, open: () => {} };
  const defaultTide = renderToStaticMarkup(<WorldBook {...props} ru={false} t={EN} mentorInvitations />);
  expect(defaultTide).not.toContain('lw-mentor-disciplines');
  const active = renderToStaticMarkup(<WorldBook {...props} ru={false} t={EN} mentorInvitations mentorDisciplines={mentorDisciplines} />);
  expect(active).toMatch(/data-testid="lw-mentor-discipline-angle" data-readiness="fluency-required"/);
  expect(active).toMatch(/data-testid="lw-mentor-discipline-rush" data-readiness="equipped"/);
  expect(active).toContain('Needs ordinary Live evidence after the fourth title');
  expect(active).toContain('Equipped for ordinary Live');
  expect(active).toContain('This exhibition rehearses positioning only');
  expect(active.match(/data-testid="lw-play-club-exhibition"/g)).toHaveLength(1);
  expect(renderToStaticMarkup(<WorldBook {...props} ru t={RU} mentorInvitations mentorDisciplines={mentorDisciplines} />))
    .toContain('Нужно подтверждение в обычном Live после четвёртого титула');
  for (const unavailable of [{disabled: true}, {state: base}, {exhibitSearch: ''}, {mentorInvitations: false}]) {
    const blocked = renderToStaticMarkup(<WorldBook {...props} ru={false} t={EN} mentorInvitations
      mentorDisciplines={mentorDisciplines} {...unavailable} />);
    expect(blocked).not.toContain('lw-mentor-discipline-angle');
  }
});


it('offers the late tactics only within the existing earned mentor, without an older club start button',()=>{
  const title = (s:DeltaState,index:number) => ({...s,matchSeq:s.matchSeq+1,
    world:recordCareerWorld(s,FRONTIERS[index]!.champion.name,true,true)});
  const full=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(base)).delta;
  const late = record(title(title({...full,cleared:4,titles:4},2),3),'Bruno & Alba',false);
  const intent=matchIntent(late,{kind:'ordinary',name:'Bruno & Alba'},true);
  const visits=['kiln','bedrock'].flatMap(school=>{
    const visit=crownMentorPreparation(late,school,intent,'right');
    return visit ? [visit] : [];
  });
  expect(visits).toHaveLength(2);
  const mount=(schoolIndex:number,ru:boolean,disabled=false) => renderToStaticMarkup(
    <WorldBook state={late} initialProfile={FRONTIERS[schoolIndex]!.champion.name}
      crownMentorChoices={{visits,open:()=>{}}} ru={ru} t={ru?RU:EN} disabled={disabled} />);
  const kiln=mount(2,false);
  expect(kiln).toContain('data-testid="lw-crown-mentor-plan-kiln" data-rival="Bruno &amp; Alba" data-plan="net_pressure"');
  expect(kiln).not.toContain('lw-crown-mentor-plan-bedrock');
  expect(kiln).not.toContain('lw-play-club-exhibition');
  expect(mount(3,true)).toContain('data-testid="lw-crown-mentor-plan-bedrock" data-rival="Bruno &amp; Alba" data-plan="patient_defense"');
  expect(mount(2,false,true)).not.toContain('lw-crown-mentor-plan-kiln');
});
it('opens the same lawful school practice setup from the recorded old rival’s dossier, not straight into a set',()=>{
  const play=()=>{throw Error('Review must not launch an exhibition')};
  const props={state:earned,initialProfile:'Mia & Leo',exhibitSearch:'?clubExhibition1=1',onExhibition:play,mentorInvitations:true};
  const render=(over:Partial<Parameters<typeof WorldBook>[0]>={}, ru=false)=>
    renderToStaticMarkup(<WorldBook {...props} ru={ru} t={ru?RU:EN} {...over}/>);
  const html=render();
  expect(html).toMatch(/data-testid="lw-review-mentor-rival" data-rival="Mia &amp; Leo"/);
  expect(html).toContain('Review Tide practice vs Mia &amp; Leo');
  expect(html.match(/data-testid="lw-play-club-exhibition"/g)).toHaveLength(1);
  expect(render({},true)).toContain('Тренировка Tide против Mia &amp; Leo');
  for(const option of [
    {initialProfile:'Inez & Dani'}, {exhibitSearch:''}, {disabled:true}, {onExhibition:undefined},
    {state:{...earned,draft:{} as NonNullable<DeltaState['draft']>}},
    {state:{...earned,world:{...earned.world!,importedSets:earned.matchSeq}}},
  ]) expect(render(option)).not.toContain('lw-review-mentor-rival');
});


it('keeps the already selected pair as the default and displays an opponent chooser only with a real alternative',()=>{
  const full=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(base)).delta;
  const title=FRONTIERS[3]!.champion.name;
  const state=record(record(record({...full,cleared:4,titles:4},title,true),'Santi & Clara',false),'Bruno & Alba',true);
  const intent=matchIntent(state,{kind:'ordinary',name:'Santi & Clara'},true);
  const visits=crownMentorVisits(state,'bedrock',intent,'right');
  const open=()=>{throw Error('Preview must not prepare a match');};
  const html=(choices=visits,disabled=false,ru=false)=>renderToStaticMarkup(<WorldBook state={state} initialProfile={title}
    crownMentorChoices={{visits:choices,open}} ru={ru} t={ru?RU:EN} disabled={disabled} />);
  expect(html()).toContain('data-testid="lw-crown-mentor-pair-bedrock"');
  expect(html()).toContain('<option value="Santi &amp; Clara" selected="">');
  expect(html()).toContain('<option value="Bruno &amp; Alba">');
  expect(html()).toContain('data-testid="lw-crown-mentor-plan-bedrock" data-rival="Santi &amp; Clara" data-plan="patient_defense"');
  expect(html(visits,false,true)).toContain('Выберите знакомую пару для этого урока');
  expect(html(visits.slice(0,1))).not.toContain('lw-crown-mentor-pair-bedrock');
  expect(html(visits,true)).not.toContain('lw-crown-mentor-plan-bedrock');
});
