import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { freshInc } from '../incrementalV02/state';
import { freshLiving } from '../livingHome/rules';
import { TrainingSheet } from '../livingHome/LivingHome';
import { ReputationCard } from '../careerReputation/ReputationCard';
import { homeEvolution } from '../waveX2/HomeEvolution';
import { HomeRoom, type HomeRoomLife } from './HomeRoom';
import { MomentCard } from './HomeMoment';
import { RoomThings } from './OffCourt';
import { freshWorldBlock } from './model';

const t = (en: string) => en, ru = (_: string, value: string) => value;
const state = createDelta(0), inc = freshInc(state);
const life = (pose: NonNullable<HomeRoomLife['living']>['pose']): HomeRoomLife => ({ titles: [], bankCents: 0,
  living: { pose, part: 1, badge: <span>Timer</span>, says: 'Open training', kit: null } });
const room = (pose: NonNullable<HomeRoomLife['living']>['pose']) => renderToStaticMarkup(<HomeRoom tier={0} plate={null} hero={null} life={life(pose)} disabled={false} onGear={() => {}} onTrain={() => {}} t={t} noir />);

describe('truthful Home artwork and controls', () => {
  it('celebrates the new room, never the old room under a different name', () => {
    const next = homeEvolution(3, 4, false, true)!;
    const html = renderToStaticMarkup(<MomentCard moment={{kind:'move',tier:3}} inc={{...inc,tier:3}} onClose={() => {}} t={t} ru={false}/>);
    expect(html).toContain(next.name);
    expect(html).toContain(next.plate.src);
    expect(html).not.toContain(homeEvolution(2,4,false,true)!.plate.src);
  });
  it('shows an activity badge only for activity or rest, never the idle room', () => {
    expect(room('idle')).not.toContain('data-testid="lh-badge"');
    expect(room('rope')).toContain('data-testid="lh-badge"');
    expect(room('rest')).toContain('data-testid="lh-badge"');
  });
  it('keeps the Home decor shortcut named and accessible', () => {
    const html=renderToStaticMarkup(<RoomThings tier={0} world={freshWorldBlock()} disabled={false} onShop={() => {}} />);
    expect(html).toContain('aria-label="Things for your home"');
    expect(html).toContain('>Decor<');
  });
  it('lets a tired player see the rest status and optionally plan without starting another session', () => {
    const tired:DeltaState={...state,livingV1:{...freshLiving(),energyMs:0,tired:true}};
    const html=renderToStaticMarkup(<TrainingSheet state={tired} inc={inc} act={() => {}} disabled={false} courtNoir/>);
    expect(html).toContain('Matches stay open');
    expect(html).toContain('Choose a workout after waking');
    expect(html).toContain('data-testid="cn-lh-rest-plan"');
    expect(html).not.toMatch(/<details[^>]*data-testid="cn-lh-rest-plan"[^>]*open=""/);
    expect(html.match(/<button[^>]+data-testid="cn-lh-action"[^>]*>/)?.[0]).toMatch(/ disabled/);
    const ready=renderToStaticMarkup(<TrainingSheet state={{...state,livingV1:freshLiving()}} inc={inc} act={() => {}} disabled={false} courtNoir/>);
    expect(ready).not.toContain('cn-lh-rest-plan');
    expect(ready).toContain('Start training');
  });
  it('gives the true starting reputation a friendly Home label without changing the rank or Russian text', () => {
    const home={...inc,world:freshWorldBlock(),career:{v:1 as const,log:[],perks:[],projects:0}};
    const cards=(lang:boolean,local:boolean)=>renderToStaticMarkup(<ReputationCard state={state} inc={home} disabled={false} t={lang?ru:t} ru={lang} homeNoir={local}/>);
    expect(cards(false,true)).toContain('Local Newcomer');
    expect(cards(false,true)).toContain('data-rank="0"');
    expect(cards(false,false)).toContain('Unknown name');
    expect(cards(true,true)).toContain('Пока без имени');
  });
});
