import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { WaveX2Career } from './WaveX2Career';

const noop = () => {};
const fresh = () => createArchiveCareer(1797000000000, 'sport-stable');
function render(clubhouse: boolean, ru: boolean, state = fresh()) {
  return renderToStaticMarkup(<WaveX2Career {...{clubhouse,ru,state}} t={(en,localized)=>ru?localized:en}
    living livingV05 legacies playtest disabled={false} muted={false}
    universe={<aside data-testid="existing-universe">Universe</aside>}
    story={<aside data-testid="existing-journal">Journal</aside>}
    onToggleMute={noop} onCollectBank={noop} onStartStudy={noop} onPauseStudy={noop} onCancelStudy={noop}
    onDismissChapter={noop} onGoPlay={noop}/>);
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

it('shows a gentle Arena callback only after the existing Masters chapter has been seen', () => {
  const state = {...fresh(),cleared:3};
  expect(render(true,false,{...state,seenChapters:4})).not.toContain('data-testid="wx-career-story-echo"');
  expect(render(true,false,{...state,seenChapters:5})).toContain('Your road through the Arena is still open');
  expect(render(true,true,{...state,seenChapters:5})).toContain('Ваш путь на Арене');
  expect(render(true,false,{...state,cleared:4,seenChapters:6})).not.toContain('data-testid="wx-career-story-echo"');
});
