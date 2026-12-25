import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { PracticeEvent } from '../livePractice/simulation';
import { LessonNote, LessonWatch, lessonState, type CourtLesson } from './courtLesson';
import { lessonById, LESSONS } from './lessons';

const lesson = (id: CourtLesson['id'], marks = 0): CourtLesson => ({ id, title: lessonById(id)!.title[0], marks, need: lessonById(id)!.need });
const stroke = (stretch: number) => ({ kind: 'stroke', actor: 'alex', speed: 20, stretch }) as unknown as PracticeEvent;
const end = (kind: string, actor = 'alex') => ({ kind: 'point', terminal: { actor, kind } }) as unknown as PracticeEvent;
const games = { near: 0, far: 0 }, none = { strokes: 0, stretched: 0, errors: 0, winners: 0, speedSum: 0 };

it('speaks after a point that moved the lesson and at the end of a game, and is quiet otherwise', () => {
  const watch = new LessonWatch(lesson('kiln-4')), add = (e: PracticeEvent[], first = false, game = false) => watch.add(e, first, game, games, 'balanced');
  expect(add([stroke(.2), end('winner')], true)).toMatchObject({ kind: 'count', have: 1, need: 3 });
  expect(add([end('winner', 'mateo')])).toBeUndefined();
  expect(add([end('unforced')])).toBeUndefined();
  expect(add([stroke(.2)], false, true)).toMatchObject({ have: 1 });
});
it('counts the same errors as the settled lesson and says when the set can no longer finish it', () => {
  const watch = new LessonWatch(lesson('tide-4')), seen = [0, 1, 2].map(i => watch.add([end('unforced')], i === 0, false, games, undefined));
  expect(seen.map(s => [s!.have, s!.lost])).toEqual([[1, false], [2, false], [3, true]]);
  expect(watch.add([end('service_fault')], false, false, games, undefined)).toBeUndefined();
  const input = (errors: number) => ({ fact: { seq: 1, won: true } as never, before: undefined, drilled: [], form: { ...none, errors }, marks: [] });
  for (const errors of [0, 2, 3]) expect(lessonById('tide-4')!.mark(input(errors)).length === 0).toBe(lessonState(lesson('tide-4'), { ...none, errors }, games, undefined)!.lost);
});
it('does not count a set it did not see from the first point', () => {
  const watch = new LessonWatch(lesson('kiln-4'));
  expect(watch.add([end('winner')], false, true, games, undefined)).toBeUndefined();
  expect(watch.add([end('winner')], false, true, games, undefined)).toBeUndefined();
});
it('stays away from a set on another plan, and has a picture for every lesson', () => {
  expect(lessonState(lesson('tide-1'), none, games, 'net_pressure')).toBeUndefined();
  expect(lessonState(lesson('tide-1'), none, games, undefined)).toBeUndefined();
  for (const l of LESSONS) {
    const state = [undefined, 'patient_defense', 'net_pressure'].map(plan => lessonState(lesson(l.id), { ...none, strokes: 9, stretched: 5 }, games, plan as never)).find(Boolean);
    expect(state, l.id).toBeDefined();
    expect(renderToStaticMarkup(<LessonNote lesson={lesson(l.id)} state={state!} />)).toContain('live-lesson');
  }
});
