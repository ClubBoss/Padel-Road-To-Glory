import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FirstTouch, firstSetAimCue, nextTouch, readTouches, writeTouches, touchLessonVisible } from './firstTouch';
import { pointWords } from './pointWords';
import { HomeRoom, type HomeRoomLife } from './HomeRoom';

describe('the first touches', () => {
  it('teaches running, then aiming, then never again', () => {
    let saved = '';
    const box = { getItem: () => saved, setItem: (_: string, v: string) => { saved = v; } };
    expect(nextTouch(readTouches(box))).toBe('run');
    writeTouches({ run: true }, box);
    expect(nextTouch(readTouches(box))).toBe('aim');
    writeTouches({ run: true, aim: true }, box);
    expect(nextTouch(readTouches(box))).toBeUndefined();
  });
  it('keeps Auto-only later sets quiet but starts the missing lesson when Manual is tried or requested', () => {
    expect(touchLessonVisible('points3', undefined, false)).toBe(true);
    expect(touchLessonVisible('games2', undefined, false)).toBe(false);
    expect(touchLessonVisible('games2', undefined, true)).toBe(true);
    expect(touchLessonVisible('full', true, false)).toBe(true);
    expect(touchLessonVisible('points3', false, true)).toBe(false);
    expect(touchLessonVisible('games2', false, true)).toBe(false);
  });
  it('invites optional aim only in the first set, with either hand and explicit tips off honored',()=>{
    expect(firstSetAimCue(1,undefined,false,false)).toBe('Auto · Drag right to aim');
    expect(firstSetAimCue(1,undefined,false,true)).toBe('Auto · Drag left to aim');
    expect(firstSetAimCue(1,undefined,false,false,'assisted')).toBe('Assisted · Drag right to aim');
    expect(firstSetAimCue(1,false,false,false)).toBeUndefined();
    expect(firstSetAimCue(1,true,true,false)).toBeUndefined();
    expect(firstSetAimCue(2,undefined,false,false)).toBeUndefined();
  });
  it('is shown again when the phone keeps nothing, and never throws', () => {
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(readTouches(broken)).toEqual({});
    expect(() => writeTouches({ run: true }, broken)).not.toThrow();
  });
  it('stands on the half of the screen it speaks about, also with the thumbs swapped', () => {
    const side = (show: 'run' | 'aim', aimOnLeft: boolean) => /data-side="(\w+)"/.exec(renderToStaticMarkup(<FirstTouch show={show} aimOnLeft={aimOnLeft} />))![1];
    expect([side('run', false), side('aim', false), side('run', true), side('aim', true)]).toEqual(['left', 'right', 'right', 'left']);
    expect(renderToStaticMarkup(<FirstTouch aimOnLeft={false} />)).toBe('');
    expect(renderToStaticMarkup(<FirstTouch show="aim" aimOnLeft={false} />)).toContain('Toward a corner');
    const aimed = renderToStaticMarkup(<FirstTouch done="aim" aimOnLeft={false} />);
    const moved = renderToStaticMarkup(<FirstTouch done="run" aimOnLeft={false} />);
    expect(aimed).toContain('aria-hidden="true">Aim received');
    expect(aimed).toContain('cw-touch-status-text">Aim input received');
    expect(moved).toContain('aria-hidden="true">Move received');
    expect(moved).toContain('cw-touch-status-text">Move input received');
    expect(aimed).toContain('role="status"');
    expect(moved).not.toContain('Drag to run');
  });
});

it('says how a point ended in everyday words and leaves everything else as it was', () => {
  const t = pointWords((en, ru) => `${en}|${ru}`);
  expect(t('Wall or fence before bounce', 'x')).toBe('missed the court|x');
  expect(t('Smash', 'x')).toBe('Smash|x');
});

it('shows the hourly income only while there is nothing to collect', () => {
  const room = (life: Partial<HomeRoomLife>) => renderToStaticMarkup(<HomeRoom tier={0} plate={null} hero={null} disabled={false} onGear={() => {}} onTrain={() => {}} t={(en: string) => en} life={{ titles: [], bankCents: 0, onCollect: () => {}, ...life }} />);
  expect(room({ hourCents: 600 })).toContain('$6/h');
  expect(room({ hourCents: 0 })).not.toContain('cw-room-hour');
  expect(room({ hourCents: 600, bankCents: 500 })).not.toContain('cw-room-hour');
});
