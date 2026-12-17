import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { DELTA_ARENA_EVENTS } from '../w19/deltaEngine';
import { WaveX2Career } from './WaveX2Career';

const noop = () => {};
const fresh = () => createArchiveCareer(1797000000000, 'sport-stable');
function render(clubhouse: boolean, ru: boolean, state = fresh(), canOpenCup = false) {
  return renderToStaticMarkup(<WaveX2Career {...{clubhouse,ru,state}} t={(en,localized)=>ru?localized:en}
    living livingV05 legacies playtest disabled={false} muted={false}
    universe={<aside data-testid="existing-universe">Universe</aside>}
    story={<aside data-testid="existing-journal">Journal</aside>}
    onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop}
    onDismissChapter={noop} onGoPlay={noop} onOpenArenaCup={canOpenCup ? noop : undefined}/>);
}

it('keeps the existing sporting CTA first, then one optional World group with both existing entries and a working native disclosure', () => {
  for (const ru of [false,true]) {
    const html = render(true,ru);
    const play = html.indexOf('data-testid="wx-career-play"');
    const world = html.indexOf('data-testid="wx-career-world"');
    const journal = html.indexOf('data-testid="existing-journal"');
    expect(play).toBeGreaterThan(0);
    expect(world).toBeGreaterThan(play);
    expect(journal).toBeGreaterThan(world);
    expect(html.match(/data-testid="existing-journal"/g)).toHaveLength(1);
    expect(html).toContain('<details class="clubhouse-career-practice" data-testid="wx-career-school-practice"><summary>');
    expect(html).toContain(ru ? 'Школьные тренировки и заметки' : 'School practice and local notes');
    expect(html).toContain('class="pier-route"');
    expect(html).not.toContain('data-testid="wx-career-story-echo"');
    const off = render(false,ru);
    expect(off).not.toContain('data-testid="wx-career-world"');
    expect(off).toContain('data-testid="existing-universe"');
    expect(off.indexOf('data-testid="existing-journal"')).toBeGreaterThan(off.indexOf('data-testid="wx-study-panel"'));
  }
});

it('does not infer a read narrative or reveal it from a migrated legacy count', () => {
  const state = {...fresh(),cleared:3,seenChapters:7};
  const html = render(true,false,state);
  expect(html).not.toContain('Your road through the Arena is still open');
  expect(html).toContain('data-testid="existing-journal"');
});

it('illustrates the actual next rival only in the Clubhouse with no new action', () => {
  const state = fresh();
  const markup = (clubhouse: boolean, ru: boolean, named: boolean) =>
    renderToStaticMarkup(<WaveX2Career {...{clubhouse,ru,state}} t={(en,localized)=>ru?localized:en}
      living livingV05 legacies playtest disabled={false} muted={false}
      intent={named ? {champion:false,live:true,rivalName:'Nora & Sam',ordinaryName:'Nora & Sam'} : null}
      onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop}
      onDismissChapter={noop} onGoPlay={noop}/>);
  for (const ru of [false,true]) {
    const selected = markup(true,ru,true);
    expect(selected).toContain('data-testid="wx-career-next-art"');
    expect(selected).toContain('data-pair="Nora &amp; Sam"');
    expect(selected.match(/data-testid="wx-career-play"/g)).toHaveLength(1);
    expect(markup(true,ru,false)).not.toContain('data-testid="wx-career-next-art"');
    expect(markup(false,ru,true)).not.toContain('data-testid="wx-career-next-art"');
  }
});

it('distinguishes earned Cup mastery, an optional Cup objective, and separate Elite records', () => {
  // Component fixtures, not earned career evidence.
  const late = { ...fresh(), cleared:4, localWins:2, arenaMedals:[...DELTA_ARENA_EVENTS],
    arenaMastery:['glass' as const], tour:{ completed:{styles:1, mastery:0}, eliteCompleted:{styles:0, mastery:2} } };
  const en = render(true,false,late,true);
  expect(en).toContain('data-testid="wx-cup-mastery-glass"');
  expect(en).toContain('data-testid="wx-cup-optional-overhead"');
  expect(en).not.toContain('wx-cup-optional-glass');
  expect(en).toContain('It’s optional; your medal stays yours.');
  expect(en).toContain('Regular tours completed: styles 1 · mastery 0');
  expect(en).toContain('Elite tours completed: styles 0 · mastery 2');
  const readOnly = render(true,true,late,false);
  expect(readOnly).toContain('Цель выполнена');
  expect(readOnly).not.toMatch(/wx-career-cup-|wx-optional-cup-objective|wx-cup-optional-/);
  const arena = {...fresh(),cleared:4,localWins:0};
  expect(render(true,true,arena)).not.toMatch(/wx-cup-mastery-|wx-optional-cup-objective|wx-career-elite-tour-record/);
  expect(render(false,false,late,true)).not.toMatch(/wx-cup-mastery-|wx-career-elite-tour-record/);
});
