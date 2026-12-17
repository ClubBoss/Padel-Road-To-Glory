import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LivingUniverse, livingUniverseEnabled } from './LivingUniverse';
import { createArchiveCareer } from '../v10g/sportFirst';
import { deriveUniverseContext } from './universeContext';


const regionalSchools = deriveUniverseContext({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 1, wins: 3 }, false).schoolProgress;

describe('local Living Padel Universe', () => {
  it('is off by default, in legacy routes and without existing career/story surfaces', () => {
    for (const [path, query, available] of [
      ['/playtest', '', true], ['/playtest', 'universe4=0', true], ['/playtest', 'universe4=1', false],
      ['/career/live', 'universe4=1', true], ['/playtest', 'universe4=0&universe4=1', true],
    ] as const) expect(livingUniverseEnabled(path, new URLSearchParams(query), available)).toBe(false);
    expect(livingUniverseEnabled('/playtest', new URLSearchParams('universe4=1'), true)).toBe(true);
  });

  const context = {
    schoolProgress: regionalSchools, schoolId: 'slipstream' as const, sceneId: 'opening' as const,
    journal: { chapterId: 0, title: 'Club noticeboard', explanation: 'Current Journal', canOpen: true },
    preview: { label: 'Prototype', explanation: 'No change to your career' },
  };

  it('preserves the actual Journal entry without mixing the concept with rewards or a final action', () => {
    const markup = renderToStaticMarkup(<LivingUniverse ru={false} context={context} onJournal={() => {}} />);
    expect(markup).toContain('universe-mode-story');
    expect(markup).toMatch(/aria-pressed="true" data-testid="universe-school-slipstream"/);
    expect(markup).not.toContain('universe-earned');
    expect(markup).not.toContain('universe-scene-final');
    expect(markup).not.toContain('universe-prepare');
    expect(markup).not.toMatch(/href=|Claim reward|Play final/);
  });

  it('cannot open a Journal handoff when the genuine state makes it unavailable', () => {
    const markup = renderToStaticMarkup(<LivingUniverse ru context={{ ...context, journal: { ...context.journal, canOpen: false } }} onJournal={() => {}} />);
    expect(markup).not.toContain('universe-earned');
    expect(markup).toContain('universe-toggle');
  });
});

it('keeps the available career chapter discoverable on Clubhouse Schools and describes unavailable Live preparation as a note', () => {
  const context = { schoolProgress: regionalSchools, schoolId: 'slipstream', sceneId: 'opening', journal: {
    chapterId: 1, title: 'Someone noticed', explanation: 'First win', canOpen: true,
  }, preview: { label: 'Prototype', explanation: 'No career change' } } as const;
  const open = () => {};
  const markup = renderToStaticMarkup(<LivingUniverse clubhouse ru={false} context={context} onJournal={open}/>);
  expect(markup).toContain('data-testid="universe-school-earned"');
  expect(markup).toContain('Someone noticed');
  expect(markup).toContain('Court note · no Live setup here');
  expect(markup).not.toContain('data-testid="universe-prepare"');
  const actionable = renderToStaticMarkup(<LivingUniverse clubhouse ru context={context} onJournal={open}
    prepare={() => ({ label: 'Открыть подготовку к матчу Live', run: open })} />);
  expect(actionable).toContain('data-testid="universe-prepare"');
  expect(actionable).toContain('Дневник');
  expect(actionable).not.toContain('нет подготовки к Live');
  const blocked = renderToStaticMarkup(<LivingUniverse clubhouse ru context={{ ...context, journal: { ...context.journal, canOpen: false } }}
    onJournal={open}/>);
  expect(blocked).not.toContain('universe-school-earned');
  expect(blocked).toContain('нет подготовки к Live');
  expect(renderToStaticMarkup(<LivingUniverse ru={false} context={context} onJournal={open}/>)).not.toContain('universe-school-earned');
});

it('keeps preview artwork browseable but the future school cannot imply a Live setup is already unlocked', () => {
  const early = deriveUniverseContext(createArchiveCareer(1000, 'sport-stable'), false);
  const open = () => {};
  const chosen = { ...early, schoolId: 'slipstream' as const };
  const markup = renderToStaticMarkup(<LivingUniverse clubhouse ru={false} context={chosen}
    prepare={() => ({ label: 'Open Live match setup', run: open })}/>);
  expect(markup).toContain('data-school="slipstream"');
  expect(markup).toContain('data-universe-school="slipstream"');
  expect(markup).toContain('Slipstream, preview');
  expect(markup).toContain('Earn the Municipal Club title to reach this school.');
  expect(markup).not.toContain('universe-prepare');
  const completed = deriveUniverseContext({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 4, wins: 16 }, false);
  const complete = renderToStaticMarkup(<LivingUniverse clubhouse ru={false} context={completed}/>);
  expect(complete).toContain('Bedrock, completed');
  expect(complete).not.toContain('Suggested for this stage of your career');
});

it('offers a real current-school handoff from the career brief, not from a concept scene', () => {
  const state = { ...createArchiveCareer(1000, 'sport-stable'), cleared: 1, wins: 3 };
  const render = (ru: boolean, context = deriveUniverseContext(state, ru), clubhouse = true) =>
    renderToStaticMarkup(<LivingUniverse initialMode="story" clubhouse={clubhouse} ru={ru} context={context}
      onJournal={() => undefined} prepare={() => { throw new Error('Story cannot resolve a preparation action'); }} />);
  expect(render(false)).toContain('data-testid="universe-current-school">Explore current school · Slipstream');
  expect(render(true)).toContain('data-testid="universe-current-school">К текущей школе');
  const context = deriveUniverseContext(state, false);
  expect(render(false, { ...context, journal: { ...context.journal, canOpen: false } })).not.toContain('universe-current-school');
  expect(render(false, deriveUniverseContext({ ...state, cleared: 4 }, false))).not.toContain('universe-current-school');
  expect(render(false, context, false)).not.toContain('universe-current-school');
});

it('connects the earned recollection and current school action to an actual named Live opponent', () => {
  const state = { ...createArchiveCareer(1000, 'sport-stable'), cleared: 2, wins: 10 };
  const render = (ru: boolean, prep = true, preview = false) => {
    const context = deriveUniverseContext(state, ru);
    return renderToStaticMarkup(<LivingUniverse clubhouse ru={ru}
      context={preview ? {...context, schoolId:'bedrock'} : context}
      prepare={() => prep ? {label:'Setup', rivalName:'Real Pair', run:() => {}} : undefined} />);
  };
  const en = render(false);
  expect(en).toContain('Before facing Real Pair');
  expect(en).toContain('The ball sat up.');
  expect(en).toContain('Game plan → Net pressure');
  expect(render(true)).toContain('Перед матчем: Real Pair');
  for (const unavailable of [render(false, false), render(false, true, true)]) {
    expect(unavailable).not.toContain('Real Pair');
    expect(unavailable).not.toContain('universe-field-note');
  }
});

it('lets the player compare interpretations without turning previews into playable schools', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  const render = (ru: boolean, cleared = 0, clubhouse = true) => renderToStaticMarkup(
    <LivingUniverse clubhouse={clubhouse} ru={ru}
      context={deriveUniverseContext({...state, cleared, wins: cleared ? 10 : 0}, ru)} />);
  const comparison = render(false).split('data-testid="universe-school-comparison"')[1]!;
  expect(comparison).toContain('Current school');
  expect(comparison).toContain('School preview');
  expect(comparison).toContain('A deep return keeps your pair back.');
  expect(comparison).not.toContain('universe-prepare');
  expect(comparison).not.toContain('I thought the rally was over.');
  expect(render(true)).toContain('Как сыграла бы другая школа?');
  expect(render(false, 2).split('data-testid="universe-school-comparison"')[1]).toContain('The ball sat up.');
  expect(render(false, 0, false)).not.toContain('universe-school-comparison');
});

it('makes all four landmarks legible without changing which schools are current or preview', () => {
  const state = {...createArchiveCareer(1000, 'sport-stable'), cleared: 1, wins: 3};
  const view = (ru: boolean, clubhouse = true, selected?: 'kiln') => {
    const context = deriveUniverseContext(state, ru);
    return renderToStaticMarkup(<LivingUniverse clubhouse={clubhouse} ru={ru}
      context={selected ? {...context, schoolId: selected} : context}
      prepare={() => ({label:'Existing setup', run:()=> {}})} />);
  };
  const en = view(false);
  for (const id of ['tide','slipstream','kiln','bedrock']) expect(en).toContain(`data-school-landmark="${id}"`);
  expect(en).toContain('Slipstream, current');
  expect(en).toContain('Kiln, preview');
  expect(en).toContain('Pale blue skies');
  expect(view(true)).toContain('Вы здесь');
  expect(view(false, true, 'kiln')).toContain('Terracotta walls');
  expect(view(false, true, 'kiln')).not.toContain('Existing setup');
  expect(view(false, false)).not.toContain('universe-place-choices');
});

it('offers a voluntary local exit from both school exploration and story preview, not another career action', () => {
  const context = deriveUniverseContext({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 1, wins: 3 }, false);
  for (const initialMode of ['school', 'story'] as const) {
    const en = renderToStaticMarkup(<LivingUniverse clubhouse context={context} initialMode={initialMode} ru={false}/>);
    const ru = renderToStaticMarkup(<LivingUniverse clubhouse context={context} initialMode={initialMode} ru/>);
    expect(en).toContain('data-testid="universe-close-exploration">Close exploration');
    expect(ru).toContain('data-testid="universe-close-exploration">Закрыть обзор');
    expect(en).not.toContain('data-testid="universe-prepare"');
  }
  expect(renderToStaticMarkup(<LivingUniverse context={context} ru={false}/>))
    .not.toContain('universe-close-exploration');
});

it('offers the already available comparison school approach, never a preview or duplicate action', () => {
  const coastal = { ...createArchiveCareer(1000, 'sport-stable'), cleared: 2, wins: 7 };
  const context = deriveUniverseContext(coastal, false);
  const prep = (school: string) => {
    if (school === 'tide') return { label: 'Open Techniques', run: () => {} };
    if (school === 'kiln') return { label: 'Open Live match setup', run: () => {} };
    return undefined;
  };
  const render = (ctx = context, prepare: typeof prep | undefined = prep) =>
    renderToStaticMarkup(<LivingUniverse clubhouse context={ctx} ru={false} prepare={prepare}/>);
  const ready = render();
  expect(ready).toContain('data-testid="universe-comparison-prepare"');
  expect(ready).toContain('Open Techniques');
  expect(ready).toContain('A different approach for this stage');
  expect(render(context, () => undefined)).not.toContain('universe-comparison-prepare');
  const fresh = deriveUniverseContext(createArchiveCareer(1000, 'sport-stable'), false);
  expect(render(fresh, () => ({ label: 'Unsupported preview action', run: () => {} })))
    .not.toContain('universe-comparison-prepare');
});
