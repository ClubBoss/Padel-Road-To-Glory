import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { HOME_NAMES } from '../incrementalV02/IncHomePanel';
import { WaveX2Home } from './WaveX2Home';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { archivePrice, archiveTier } from '../bplus/archive';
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
    expect(room).toContain('data-testid="r7-home-tier-pips"');
    expect(room.includes('data-testid="pv-home-next-home"')).toBe(tier<7);
    if(tier<7)expect(room).toContain(HOME_NAMES[ru?'ru':'en'][tier+1]);
    expect(room).not.toContain('data-testid="cw-room-trophies"');
  }
  expect(render(0,false,true,true)).not.toContain('data-testid="pv-home-next-home"');
});
