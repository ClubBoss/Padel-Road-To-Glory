import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PremiumScore, scoreBeat } from './PremiumScore';
import { ClubhouseSettingsOptions } from './LivePractice';

describe('premium court score hierarchy', () => {
  it('prints authoritative games before point score without adding another focus target', () => {
    const markup = renderToStaticMarkup(<PremiumScore own="Вы" games={[2, 3]} points={{ values: ['40','15'], label: 'Очки' }}/>);
    expect(markup.indexOf('2–3')).toBeGreaterThan(0);
    expect(markup.indexOf('40–15')).toBeGreaterThan(markup.indexOf('2–3'));
    expect(markup).toContain('Очки');
    expect(markup).not.toMatch(/tabindex|button|role="status"/i);
  });
  it('keeps the Clubhouse points aligned to their real pair scores and the tie-break semantic', () => {
    const markup = renderToStaticMarkup(<PremiumScore paired own="Вы" games={[4, 4]}
      points={{ values: ['12', '10'], label: 'ТБ', tieBreak: true }}/>);
    expect(markup).toContain('data-point-kind="tie-break"');
    expect(markup).toContain('class="paired-score-point paired-score-left">12</span>');
    expect(markup).toContain('class="paired-score-point paired-score-right">10</span>');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).not.toMatch(/tabindex|button|role="status"/i);
    const regular = renderToStaticMarkup(<PremiumScore paired own="You" games={[2, 3]}
      points={{ values: ['30', '15'], label: 'Pts' }}/>);
    expect(regular).toContain('data-point-kind="regular"');
    expect(regular).not.toContain('tie-break');
    expect(renderToStaticMarkup(<PremiumScore paired own="You" games={[0, 0]}/>))
      .not.toContain('paired-score-point');
  });
  it('marks golden point in the existing point cell, with tie-break still taking priority', () => {
    const gold = renderToStaticMarkup(<PremiumScore paired own="You" games={[2,2]}
      points={{ values: ['40', '40'], label: 'GP', golden: true }}/>);
    expect(gold).toContain('data-point-kind="golden"');
    expect(gold).toContain('class="paired-score-point-label">GP</span>');
    const tie = renderToStaticMarkup(<PremiumScore paired own="You" games={[4,4]}
      points={{ values: ['3', '3'], label: 'TB', tieBreak: true, golden: true }}/>);
    expect(tie).toContain('data-point-kind="tie-break"');
  });
  it('moves the score accent from the authentic serving pair to only an awarded outcome', () => {
    const set = { server: 'mia' as const };
    expect(scoreBeat('ready', set)).toEqual({ side: 'far', kind: 'serve' });
    expect(scoreBeat('ready', { server: 'mateo' })).toEqual({ side: 'near', kind: 'serve' });
    expect(scoreBeat('live', set)).toBeUndefined();
    expect(scoreBeat('ended', set, 'near', 'near')).toEqual({side:'near',kind:'game'});
    expect(scoreBeat('ended', set, 'near', 'far')).toEqual({side:'near',kind:'point'});
    expect(scoreBeat('ended', { ...set, fault:'fault' }, 'near', 'near')).toBeUndefined();
    expect(scoreBeat('ended', { ...set, winner:'near' }, 'near', 'near')).toEqual({side:'near',kind:'set'});
    expect(scoreBeat('paused', set, 'near')).toBeUndefined();
    expect(scoreBeat('ended', { ...set, fault: 'fault' }, 'near')).toBeUndefined();
    expect(scoreBeat('ended', { ...set, fault: 'double' }, 'near')).toEqual({ side: 'near', kind: 'point' });
    expect(scoreBeat('ended', { ...set, winner: 'far' }, 'near')).toEqual({ side: 'far', kind: 'set' });
    expect(scoreBeat('ended', undefined, 'near')).toBeUndefined();
    const markup = renderToStaticMarkup(<PremiumScore paired own="Вы" games={[3, 4]} beat={scoreBeat('ready', set)}/>);
    expect(markup).toContain('data-score-beat="serve" data-score-side="far"');
    expect(markup).not.toMatch(/tabindex|button|role="status"/i);
  });
  it('distinguishes tie-break and does not manufacture points before a set exists', () => {
    const tie = renderToStaticMarkup(<PremiumScore own="You" games={[4,4]} points={{ values: ['12','10'], label: 'TB' }}/>);
    expect(tie).toContain('TB');
    expect(tie).toContain('12–10');
    const loading = renderToStaticMarkup(<PremiumScore own="You" games={[0,0]}/>);
    expect(loading).not.toContain('premium-score-points');
    expect(loading.match(/0–0/g)?.length).toBe(1);
  });
});

describe('compact Clubhouse settings anatomy', () => {
  it('adds a named keyboard-scroll region for options only when opted in', () => {
    const contents = <><button type="button">Sound</button><details><summary>Guide</summary>Directions</details></>;
    const enabled = renderToStaticMarkup(<ClubhouseSettingsOptions active label="Настройки игры">{contents}</ClubhouseSettingsOptions>);
    expect(enabled).toMatch(/^<div[^>]*role="region"[^>]*aria-label="Настройки игры"[^>]*tabindex="0"/);
    expect(enabled).toContain('<button type="button">Sound</button>');
    expect(enabled).toContain('<details><summary>Guide</summary>Directions</details>');
    expect(renderToStaticMarkup(<ClubhouseSettingsOptions active={false} label="Options">{contents}</ClubhouseSettingsOptions>))
      .toBe(renderToStaticMarkup(contents));
  });
});
