import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { HOME_NAMES } from '../incrementalV02/IncHomePanel';
import { WaveX2Home } from './WaveX2Home';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { archivePrice, archiveTier } from '../bplus/archive';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { deltaFrontier } from '../w19/deltaEngine';
import type { DeltaState } from '../w19/deltaEngine';
vi.mock('../collectionMastery/ChapterBanner', () => ({ ChapterBanner: () => null }));
vi.mock('../premiumVisualPilot/flag', () => ({ usePremiumVisualPilot: () => true }));

const noop = () => undefined;
const state = createArchiveCareer(1_800_000_000_000, 'sport-stable');
const render = (tier: number, ru: boolean, active?: boolean, world = false) => renderToStaticMarkup(
  <WaveX2Home state={state} playtest living experience premium2 clubhouse ru={ru} t={(en,local) => ru ? local : en}
    disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
    onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} displayName="Elmar"
    incremental={{tier,tiers:8,...(world ? {world:{titles:[],bankCents:0}} : {}),panel:<span data-testid="real-home-panel" />}}
    competitionEntry={<a href="#competition">Existing entry</a>}
    activeCompetition={active ? <button>Existing resume</button> : undefined}/>,
);

it('shows the named resident and all eight real homes with the committed tier marked', () => {
  for (const ru of [false,true]) for (let i=0; i<8; i++) {
    const html = render(i,ru);
    expect(html).toContain('data-testid="clubhouse-resident">Elmar');
    expect(html).toContain(`data-housing-tier="${i}"`);
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    for (const name of HOME_NAMES[ru?'ru':'en']) expect(html).toContain(name);
    expect(html).toContain('data-testid="real-home-panel"');
    expect(html.match(/data-testid="wx-home-play"/g)).toHaveLength(1);
  }
});
it('places the active event before secondary housing and never shows a competing normal action', () => {
  const html = render(0,false,true);
  expect(html.indexOf('Existing resume')).toBeLessThan(html.indexOf('pv-home-ladder'));
  expect(html).not.toContain('Existing entry');
  expect(html).not.toContain('data-testid="wx-home-play"');
});

it('puts the sole Play action and real shortcuts before passive text, with no second athlete wordmark', () => {
  const html = render(0,false);
  expect(html).not.toContain('pv-home-wordmark');
  const play = html.indexOf('data-testid="wx-home-play"');
  const rail = html.indexOf('class="pv-home-rail"');
  expect(play).toBeGreaterThan(0);
  expect(play).toBeLessThan(rail);
  expect(html.indexOf('data-testid="wx-wardrobe-anchor"')).toBeGreaterThan(rail);
  expect(html.indexOf('data-testid="wx-train-anchor"')).toBeGreaterThan(rail);
  expect(html).toContain('Clubhouse notes</summary>');
  expect(html).toContain('Existing entry');
  expect(html).toContain('Review move requirements');
});

it('keeps the real pair comparison behind Notes rather than pushing shortcuts below the match ticket', () => {
  const html = render(0,false);
  const rail = html.indexOf('class="pv-home-rail"');
  const notes = html.indexOf('Clubhouse notes</summary>');
  expect(rail).toBeGreaterThan(0);
  expect(notes).toBeGreaterThan(rail);
  expect(html.indexOf('Pair details</summary>')).toBeGreaterThan(notes);
  expect(html.indexOf('data-testid="wx-ticket-rival"')).toBeGreaterThan(notes);
});

it('makes an eligible earned case an immediate optional action, without opening another disclosure', () => {
  // Read-only presentation fixture: the real purchase gate still owns entitlement.
  const tier = archiveTier(state.cleared);
  const price = archivePrice(tier, {kind:'sport'});
  const funded = {...state, archive:{...state.archive!,ppHalf:price*2}};
  const renderReady = (ru:boolean, eligible:boolean, blocked:boolean) => renderToStaticMarkup(
    <CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}>
      <WaveX2Home state={eligible?funded:state} playtest living experience premium2 clubhouse ru={ru}
        t={(en,local)=>ru?local:en} disabled={false} busyPlay={false}
        onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop}
        onUpgradeHome={noop} onCollect={noop} onOpenCases={blocked?undefined:noop}/>
    </CollectionMasteryProvider>);
  for(const ru of [false,true]) {
    const html=renderReady(ru,true,false);
    expect(html).toContain('data-testid="pv-home-reward-action"');
    expect(html).toContain('data-testid="home-case-ready"');
    expect(html).toContain(ru?'Посмотреть спорт-кейс':'View Sport case');
    expect(html).not.toContain(ru?'Кейс доступен</summary>':'Case ready</summary>');
    expect(html.indexOf('wx-home-play')).toBeLessThan(html.indexOf('home-case-ready'));
    expect(renderReady(ru,true,true)).not.toContain('pv-home-reward-action');
    expect(renderReady(ru,false,false)).not.toContain('home-case-ready');
  }
});

it('offers the actual next home from the room itself, without a second journey through the ladder', () => {
  for (const ru of [false,true]) for (let i=0; i<7; i++) {
    const html = render(i,ru);
    const room = html.slice(html.indexOf('data-testid="wx-living-room"'), html.indexOf('data-testid="wx-next-ticket"'));
    expect(room).toContain('data-testid="pv-home-next-home"');
    expect(room).toContain(HOME_NAMES[ru?'ru':'en'][i+1]);
    expect(room).not.toContain('data-testid="pv-home-review-move"');
  }
  expect(render(7,false)).not.toContain('data-testid="pv-home-next-home"');
  expect(render(0,false,true)).not.toContain('data-testid="pv-home-next-home"');
});

it('keeps the next move outside closed folds in the interactive World room without fake progress', () => {
  for(const ru of [false,true]) for(const tier of [0,3,6,7]){
    const html=render(tier,ru,false,true);
    const room=html.slice(html.indexOf('data-testid="wx-living-room"'),html.indexOf('data-testid="wx-next-ticket"'));
    expect(room).toContain(HOME_NAMES[ru?'ru':'en'][tier]);
    // The room names only the home the player lives in; the next one waits behind the tap on investments.
    expect(html).not.toContain('data-testid="pv-home-next-home"');
    expect(html).toContain('data-testid="wx-next-ticket"');
    expect(room).not.toContain('data-testid="cw-room-trophies"');
  }
});


it('keeps a lawful alternate club set alongside the title retry after two unanswered defeats in Career World', () => {
  let career = initializeFunctionalWorld(state);
  const club = deltaFrontier(career), champion = club.champion.name, alternate = club.ordinaryRivals[1]!.name;
  const meet = (d: DeltaState, rival: string, won: boolean) => ({ ...d, world: recordCareerWorld(d, rival, false, won), matchSeq: d.matchSeq + 1 });
  career = meet(meet(meet(career, champion, false), champion, false), alternate, true);
  const html = (d: DeltaState, active = false) => renderToStaticMarkup(
    <WaveX2Home state={d} playtest living experience premium2 clubhouse ru={false} t={en => en}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
      onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} onChooseOpponent={noop}
      intent={{champion: true, live: true, rivalName: champion}}
      incremental={{tier:0,tiers:8,world:{titles:[],bankCents:0},panel:null}}
      activeCompetition={active ? <button>Continue cup</button> : undefined}/>);
  expect(html(career)).toContain('data-testid="pv-home-build-up"');
  expect(html(career)).toContain(`aria-label="Or a club set · ${alternate.replace("&", "&amp;")} · you lead 1–0"`);
  expect(html(career)).toContain('data-testid="wx-home-play"');
  expect(html(meet(career, champion, true))).not.toContain('data-testid="pv-home-build-up"');
  expect(html(career, true)).not.toContain('data-testid="pv-home-build-up"');
});


it('keeps an already earned title invitation reachable while the optional ordinary rematch is prepared', () => {
  const d = {...initializeFunctionalWorld(state), matchSeq:11, localWins:2, wins:5};
  const club = deltaFrontier(d), ordinary = club.ordinaryRivals[0]!.name;
  const html = renderToStaticMarkup(<WaveX2Home state={d} playtest living experience premium2 clubhouse ru={false} t={en => en}
    disabled={false} busyPlay={false} preparedRematch
    onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} onChooseOpponent={noop}
    intent={{champion:false, live:true, ordinaryName:ordinary,rivalName:ordinary}}
    incremental={{tier:0,tiers:8,world:{titles:[],bankCents:0},panel:null}} />);
  expect(html).toContain('data-testid="pv-home-title-return"');
  expect(html).toContain('Title set is open');
  expect(html).not.toContain('1 win to the title set');
  expect(html).toContain('Rematch');
});

it('shows real bank balance in the Work shortcut without collecting or returning a second Play action', () => {
  const show = (bankCents: number, collectible: boolean) => renderToStaticMarkup(
    <WaveX2Home state={state} playtest living experience premium2 clubhouse courtNoir ru={false} t={en=>en}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop}
      onUpgradeHome={noop} onCollect={noop} incremental={{tier:0,tiers:8,world:{titles:[],bankCents,hourCents:100, onCollect:collectible?noop:undefined},panel:null}} />);
  expect(show(3398,true)).toContain('data-testid="cn-home-work-ready">$33.98 ready');
  expect(show(3398,false)).not.toContain('cn-home-work-ready');
  expect(show(99,true)).not.toContain('cn-home-work-ready');
  expect(show(3398,true).match(/data-testid="wx-home-play"/g)).toHaveLength(1);
});

it('first champion makes earned optional doors discoverable without duplicating Play or forcing either action', () => {
  const show=(d:DeltaState, doors: {sofia?:()=>void;sponsor?:boolean}|undefined,ru=false,blocked=false)=>renderToStaticMarkup(
    <WaveX2Home state={d} playtest living experience premium2 clubhouse courtNoir ru={ru} t={(en,local)=>ru?local:en}
      disabled={blocked} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
      onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop}
      incremental={{tier:0,tiers:8,world:{titles:['club-0'],bankCents:0,hourCents:1550,sponsorRateCents:1200,audienceRateCents:350,firstChampion:doors},panel:null}}/>);
  const champion={...state,cleared:1,matchSeq:4,wins:3};
  const h=show(champion,{sofia:noop,sponsor:true});
  expect(h).toContain('data-first-champion="true"');
  expect(h).toContain('data-testid="cn-home-new-doors"');
  expect(h).toContain('data-testid="cn-first-sofia"');
  expect(h).toContain('Try Sofia');
  expect(h).toContain('data-testid="cn-first-sponsors"');
  expect(h).toContain('Sponsor offers');
  expect(h.match(/data-testid="wx-home-play"/g)).toHaveLength(1);
  expect(h).toContain('Sponsor $12/h');
  expect(h).toContain('Audience $3.50/h');
  expect(show(champion,{sponsor:true})).not.toContain('cn-first-sofia');
  expect(show(champion,{sofia:noop})).not.toContain('cn-first-sponsors');
  expect(show(champion,undefined)).not.toContain('cn-home-new-doors');
  expect(show(champion,{sofia:noop,sponsor:true},true)).not.toContain('cn-home-new-doors');
  expect(show(champion,{sofia:noop,sponsor:true},false,true)).not.toContain('cn-home-new-doors');
});

it('keeps the active or completed sponsor challenge in the existing Club route and Work shortcut',()=>{
 const champion={...state,cleared:2,matchSeq:13,wins:7};
 const show=(challenge: {status:'active'|'ready'|'ended';badge:string;title:string;detail:string}|undefined)=>renderToStaticMarkup(
  <WaveX2Home state={champion} playtest living experience premium2 clubhouse courtNoir ru={false} t={en=>en}
   disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop}
   incremental={{tier:0,tiers:8,world:{titles:['club-0','club-1'],bankCents:0,hourCents:2400,firstChampion:{lucas:noop,challenge}},panel:null}}/>);
 const active=show({status:'active',badge:'Rayo 0/3',title:'Rayo Juice',detail:'Win 3 sets with Aggression · 18 sets left'});
 expect(active).toContain('data-testid="cn-home-new-doors">Rayo 0/3');
 expect(active).toContain('data-testid="cn-first-lucas"');
 expect(active).toContain('Win 3 sets with Aggression');
 expect(active.match(/data-testid="wx-home-play"/g)).toHaveLength(1);
 const ready=show({status:'ready',badge:'$60 ready',title:'Sponsor reward ready',detail:'Collect $60'});
 expect(ready).toContain('$60 ready');
 expect(ready).toContain('Sponsor reward ready');
 expect(show(undefined)).not.toContain('Rayo 0/3');
});

it('keeps the daily Clubhouse shortcuts ahead of optional return details, retaining the real work-ready amount and one Play action', () => {
  const html = renderToStaticMarkup(
    <WaveX2Home state={state} playtest living experience premium2 clubhouse courtNoir ru={false} t={en=>en}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop}
      onUpgradeHome={noop} onCollect={noop}
      returnPanel={<section data-testid="existing-return"><button type="button">Collect $33.98</button><span>Welcome back</span></section>}
      incremental={{tier:0,tiers:8,world:{titles:[],bankCents:3398,hourCents:100,onCollect:noop},panel:null}} />);
  expect(html.indexOf('data-testid="wx-home-play"')).toBeLessThan(html.indexOf('class="cn-home-rail"'));
  expect(html.indexOf('class="cn-home-rail"')).toBeLessThan(html.indexOf('data-testid="existing-return"'));
  expect(html).toContain('data-testid="cn-home-work-ready">$33.98 ready');
  expect(html.match(/data-testid="wx-home-play"/g)).toHaveLength(1);
  expect(html.match(/<button type="button">Collect \$33\.98<\/button>/g)).toHaveLength(1);
});

it('composes a separate room identity strip, compact earned case beside Play and one household drawer with the existing actions', () => {
  const html = renderToStaticMarkup(
    <WaveX2Home state={state} playtest living experience premium2 clubhouse courtNoir ru={false} t={en=>en}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop}
      onUpgradeHome={noop} onCollect={noop}
      returnPanel={<section data-testid="existing-return">Welcome back</section>}
      incremental={{tier:0,tiers:8,world:{titles:['club-0'],roomShop:noop,bankCents:1837,hourCents:100,onCollect:noop,
       reward:<button className="cw-case-row" data-testid="cw-case-open" aria-label="Open a case. 3 are waiting">3 cases</button>},panel:null}} />);
  expect(html).toContain('data-testid="cn-identity-strip"');
  expect(html).toMatch(/class="cn-home-play-row"[^>]*>[\s\S]*?data-testid="wx-home-play"[\s\S]*?data-testid="cw-case-open"/);
  expect(html).toContain('data-testid="cn-home-actions"');
  expect(html).not.toContain('data-attention="true"');
  expect(html.match(/data-testid="cw-room-shop"/g)).toHaveLength(1);
  expect(html.match(/data-testid="cw-room-trophies"/g)).toHaveLength(1);
  expect(html.match(/data-testid="cn-home-work"/g)).toHaveLength(1);
  expect(html).toContain('data-testid="cn-home-work-ready">$18.37 ready');
  expect(html.match(/data-testid="wx-home-play"/g)).toHaveLength(1);
  expect(html.match(/data-testid="cw-case-open"/g)).toHaveLength(1);
  const withDoor = renderToStaticMarkup(
    <WaveX2Home state={{...state, cleared: 1, matchSeq: 4, wins: 3}} playtest living experience premium2 clubhouse courtNoir ru={false} t={en=>en}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop}
      onUpgradeHome={noop} onCollect={noop}
      incremental={{tier:0,tiers:8,world:{titles:['club-0'],bankCents:0,hourCents:1550,firstChampion:{sofia:noop}},panel:null}} />);
  expect(withDoor).toMatch(/data-testid="cn-home-actions"[^>]*data-attention="true"/);
  expect(withDoor).toMatch(/data-testid="cn-home-actions"[^>]*>[\s\S]*?<small>Try Sofia<\/small>/);
});

it('uses a progressive illustrated household hub without hiding any earned direct action', () => {
  const html = renderToStaticMarkup(
    <WaveX2Home state={{...state, cleared: 1, matchSeq: 4, wins: 3}} playtest living experience premium2 clubhouse courtNoir ru={false} t={en=>en}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop}
      onUpgradeHome={noop} onCollect={noop}
      incremental={{tier:0,tiers:8,world:{titles:['club-0'],roomShop:noop,bankCents:1837,hourCents:100,onCollect:noop,firstChampion:{sofia:noop}},panel:null}} />);
  const nav = html.match(/<nav class="cn-home-rail"[\s\S]*?<\/nav>/)?.[0] ?? '';
  for (const [id, zone] of [
    ['cw-room-train','daily'], ['cn-home-work','daily'], ['cw-room-gear','growth'],
    ['cn-home-improve','growth'], ['cn-home-clubhouse','growth'],
    ['cw-room-shop','keepsake'], ['cw-room-trophies','keepsake'],
  ]) {
    expect(nav.match(new RegExp('data-testid="'+id+'"','g'))).toHaveLength(1);
    expect(nav).toMatch(new RegExp('data-testid="'+id+'"[^>]*data-home-action-zone="'+zone+'"'));
  }
  expect(nav).toContain('/assets/career-art/things/cactus.webp');
  expect(nav).toContain('/assets/career-art/icons/trophy-club-0.webp');
  expect(nav).toContain('$18.37 ready');
  expect(nav).toContain('Try Sofia');
  expect(nav.match(/<button /g)).toHaveLength(7);
});

it('uses the actual room thumbnail and club identity for secondary More, without extra routes',()=>{
 const html=renderToStaticMarkup(<WaveX2Home state={state} playtest living experience premium2 clubhouse courtNoir ru={false} t={en=>en}
   disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
   onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} incremental={{tier:2,tiers:8,world:{titles:[],bankCents:0},panel:(_athlete,more)=>more}} />);
 expect(html).toContain('data-testid="cn-more-room-art"');
 expect(html).toContain('data-testid="cn-more-club-art"');
 expect(html.match(/data-testid="pv-home-housing"/g)).toHaveLength(1);
 expect(html.match(/data-testid="wx-home-play"/g)).toHaveLength(1);
});

it('gives the living home the same calm layout: one row under Play, and only the number the title waits for', () => {
  const html = renderToStaticMarkup(
    <WaveX2Home state={{...state, cleared: 1, matchSeq: 4, wins: 3}} playtest living experience premium2 clubhouse courtNoir ru={false} t={en=>en}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop}
      onUpgradeHome={noop} onCollect={noop}
      incremental={{tier:0,tiers:8,world:{titles:['club-0'],roomShop:noop,bankCents:0,hourCents:0,ready:<p data-testid="asks">asks</p>,story:<p data-testid="story">story</p>,
        living:{pose:'idle',part:1,says:'Open training',hint:'Power 7/8',kit:null}},panel:null}} />);
  expect(html).toMatch(/data-testid="cn-home-actions"[^>]*>[\s\S]*?<small>Power 7\/8<\/small>/);
  const sheet = html.indexOf('cn-home-activities-sheet');
  for (const id of ['asks', 'story', 'cw-room-train', 'cw-room-shop', 'cw-room-trophies']) {
    expect(html.match(new RegExp(`data-testid="${id}"`, 'g')), id).toHaveLength(1);
    expect(html.indexOf(`data-testid="${id}"`), id).toBeGreaterThan(sheet);
  }
  expect(html).toContain('data-testid="lh-hero"');
});
