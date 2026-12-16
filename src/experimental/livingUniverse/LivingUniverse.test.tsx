import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LivingUniverse, livingUniverseEnabled } from './LivingUniverse';

describe('local Living Padel Universe', () => {
  it('is off by default, in legacy routes and without existing career/story surfaces', () => {
    for (const [path, query, available] of [
      ['/playtest', '', true], ['/playtest', 'universe4=0', true], ['/playtest', 'universe4=1', false],
      ['/career/live', 'universe4=1', true], ['/playtest', 'universe4=0&universe4=1', true],
    ] as const) expect(livingUniverseEnabled(path, new URLSearchParams(query), available)).toBe(false);
    expect(livingUniverseEnabled('/playtest', new URLSearchParams('universe4=1'), true)).toBe(true);
  });

  const context = {
    schoolId: 'slipstream' as const, sceneId: 'opening' as const,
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
  const context = { schoolId: 'slipstream', sceneId: 'opening', journal: {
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
