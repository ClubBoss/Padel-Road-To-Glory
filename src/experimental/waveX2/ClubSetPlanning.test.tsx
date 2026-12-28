import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { ClubSetPlanning, clubSetChoices } from './ClubSetPlanning';
import { matchIntent } from './waveX2Model';

const t = (_en: string, ru: string) => ru;
const initial = initializeFunctionalWorld({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 1, localWins: 1 });
const render = (state: typeof initial) => renderToStaticMarkup(<ClubSetPlanning state={state} ru t={t} onChoose={() => {}} />);

it('presents two actual eligible regional practice rivals with separate style and genuinely recorded sets', () => {
  const rated = { ...initial, world: recordCareerWorld(initial, 'Lina & Hugo', false, false), matchSeq: initial.matchSeq + 1 };
  expect(clubSetChoices(rated).map(pair => pair.name)).toEqual(['Lina & Hugo', 'Rafa & Bea']);
  const html = render(rated);
  expect(html).toContain('Lina &amp; Hugo');
  expect(html).toContain('Rafa &amp; Bea');
  expect(html).toContain('Учтённые сеты: 0В–1П');
  expect(html).toContain('только открывает подготовку');
  expect(html).not.toContain('Camila &amp; Diego');
  expect(html).not.toMatch(/<details[^>]+ open/);
});

it('offers no ordinary chooser for an unrecorded title-ready roster or unavailable qualification', () => {
  expect(render({ ...initial, localWins: 2 })).toBe('');
  expect(render({ ...initial, world: undefined })).toBe('');
  expect(render({ ...initial, cleared: 4, localWins: 2 })).toBe('');
});

it('keeps the post-Crown path an ordinary Quick qualifier, not a cup entry or a Live match', () => {
  const arena = { ...initial, cleared: 4, localWins: 0 };
  const afterLoss = { ...arena, world: recordCareerWorld(arena, 'Bruno & Alba', false, false), matchSeq: arena.matchSeq + 1 };
  expect(clubSetChoices(afterLoss).map(pair => pair.name)).toEqual(['Bruno & Alba', 'Santi & Clara']);
  const html = render(afterLoss);
  expect(html).toContain('data-mode="quick"');
  expect(html).toContain('Bruno &amp; Alba');
  expect(html).toContain('Santi &amp; Clara');
  expect(html).toContain('Учтённые сеты: 0В–1П');
  expect(html).toContain('Выбор только открывает подготовку быстрого сета');
  expect(html).not.toContain('Helena &amp; Marco');
  expect(render({...afterLoss, localWins:2})).toBe('');
});

it('retains a title-ready choice only for an exact played tied or trailing current-club Live rivalry', () => {
  const result = (rivals: NonNullable<typeof initial.world>['rivals']) =>
    ({...initial, localWins:2, matchSeq:5, wins:3, world:{...initial.world!, rivals}});
  // Fixture mirrors the genuine Regional rev433 choice: Rafa 1–1, Lina 1–0.
  const ready = result({'Rafa & Bea':{played:2, won:1}, 'Lina & Hugo':{played:1, won:1},
    'Mia & Leo':{played:1, won:0}, 'Camila & Diego':{played:1, won:0}});
  expect(clubSetChoices(ready).map(pair => pair.name)).toEqual(['Rafa & Bea']);
  expect(matchIntent(ready, {kind:'title'})).toMatchObject({live:true, champion:true, rivalName:'Camila & Diego'});
  const html = render(ready);
  expect(html).toContain('data-mode="live"');
  expect(html).toContain('Необязательные встречи с соперниками');
  expect(html).toContain('Матч за титул остаётся доступен');
  expect(html).toContain('Равный счёт в учтённых сетах: 1В–1П');
  expect(html).toContain('Rafa &amp; Bea');
  expect(html).not.toMatch(/Lina &amp; Hugo|Mia &amp; Leo|Camila &amp; Diego/);
  expect(html.match(/<button/g)).toHaveLength(1);

  const behind = result({'Lina & Hugo':{played:3, won:0}, 'Rafa & Bea':{played:0,won:0}});
  expect(clubSetChoices(behind).map(pair => pair.name)).toEqual(['Lina & Hugo']);
  expect(render(behind)).toContain('Вы уступаете в учтённых сетах: 0В–3П');
  expect(render(result({'Rafa & Bea':{played:1, won:2}}))).toBe('');
  expect(render(result({'Rafa & Bea':{played:6, won:0}}))).toBe('');
  expect(render({...ready, localWins:2.5})).toBe('');
  expect(render({...ready, draft:{rivalName:'Rafa & Bea'} as NonNullable<typeof ready.draft>})).toBe('');
  expect(render({...ready, cleared:4})).toBe('');
  expect(render({...ready, world:undefined})).toBe('');
});

it('keeps the ordinary Live and Quick pair picker reachable after Arena is already available', () => {
  const crowned = { ...initial, cleared: 4, titles: 4, localWins: 2,
    athlete: { ...initial.athlete, economy: { ...initial.athlete.economy, ledgerVersion: 2 as const } } };
  const html = renderToStaticMarkup(<ClubSetPlanning state={crowned} ru t={t} onChoose={() => {}} postCrownLive />);
  expect(html).toContain('data-mode="live-or-quick"');
  expect(html).toContain('Bruno &amp; Alba');
  expect(html).toContain('Santi &amp; Clara');
  expect(html).not.toContain('Helena &amp; Marco');
  expect(render(crowned)).toBe('');
});

it('places only the legal named rematch directly on the English decision sheet, without inventing a meeting', () => {
  const ready = {...initial, localWins:2, matchSeq:5, wins:3, world:{...initial.world!,rivals:{
    'Rafa & Bea':{played:2,won:1},'Lina & Hugo':{played:1,won:1}
  }}};
  const html=renderToStaticMarkup(<ClubSetPlanning notebook state={ready} ru={false} t={en=>en} onChoose={()=>{}} />);
  expect(html).toContain('Prepare against Rafa &amp; Bea');
  expect(html).toContain('data-mode="live"');
  expect(html).toContain('data-optional-rivalry="true"');
  expect(html).toContain('1W · 1L');
  expect(html).not.toContain('Lina &amp; Hugo');
  expect(html).not.toContain('<details');
  const fresh=renderToStaticMarkup(<ClubSetPlanning notebook state={initial} ru={false} t={en=>en} onChoose={()=>{}} />);
  expect(fresh).toContain('No recorded sets');
  const gated=renderToStaticMarkup(<ClubSetPlanning notebook state={ready} ru t={t} onChoose={()=>{}} />);
  expect(gated).not.toContain('Prepare against');
});
