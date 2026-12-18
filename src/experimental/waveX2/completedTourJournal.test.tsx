import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { completedTourJournalEnabled } from '../w19/tourJournal';
import { CompletedTourJournal } from './CompletedTourJournal';
import { ARENA_NAMES } from './waveX2Model';

it('uses an exact opt-in flag and leaves historical totals without invented round receipts', () => {
  expect(completedTourJournalEnabled('?finish=1')).toBe(false);
  expect(completedTourJournalEnabled('?tourJournal1=0')).toBe(false);
  expect(completedTourJournalEnabled('?tourJournal1=1')).toBe(true);
  expect(renderToStaticMarkup(<CompletedTourJournal tour={{completed:{styles:2,mastery:1}}} lang="en" t={x=>x}/>)).toBe('');
});

it('renders only counted rounds in recorded order with no replay action or claim', () => {
  const html=renderToStaticMarkup(<CompletedTourJournal tour={{completed:{styles:2,mastery:0},latest:{regular:{styles:{ordinal:1,rounds:[
    {event:'precision',tactic:'balanced',seq:10},
    {event:'glass',tactic:'net_pressure',seq:13},
    {event:'overhead',tactic:'patient_defense',seq:16},
  ]}}}}} lang="ru" t={(_en,ru)=>ru}/>);
  expect(html).toContain('Последние записанные туры');
  expect(html.indexOf(ARENA_NAMES.ru.precision)).toBeLessThan(html.indexOf(ARENA_NAMES.ru.glass));
  expect(html.indexOf(ARENA_NAMES.ru.glass)).toBeLessThan(html.indexOf(ARENA_NAMES.ru.overhead));
  expect(html).not.toMatch(/<button|<a /);
});
