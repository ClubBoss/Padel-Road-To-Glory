import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { DeltaState } from '../w19/deltaEngine';
import { ClubhouseTalk } from './ClubhouseTalk';
import { clubhouseTalk, readAnswered, writeAnswered, type TalkMoment } from './talkModel';

const t = (en: string) => en;

/** A saved career shape only: never written to a real save. */
function career(opts: { cleared: number; rivals: Record<string, [number, number]>; last?: { rival: string; won: boolean; score: [number, number]; partner?: string };
  partner?: string; history?: Record<string, [number, number]>; draft?: boolean }): DeltaState {
  const base = createArchiveCareer(1000, 'sport-stable');
  const played = Object.values(opts.rivals).reduce((sum, [p]) => sum + p, 0);
  const wins = Object.values(opts.rivals).reduce((sum, [, w]) => sum + w, 0);
  const partner = opts.partner ?? 'partner_mateo';
  const pairHistory = Object.fromEntries(Object.entries(opts.history ?? { [partner]: [played, wins] })
    .map(([id, [p, w]]) => [id, { played: p, wins: w, sessions: 0 }]));
  const seq = played;
  const last = opts.last && {
    champion: false, advanced: false, cashCents: 0, xp: 0, rivalAxes: { power: 5, agility: 5, control: 5 }, athleteAxes: { power: 5, agility: 5, control: 5 },
    match: { opponentName: opts.last.rival, partnerName: opts.last.partner ?? 'Mateo Vega', seed: `${base.athlete.createdAtMs}:delta:${seq}`,
      winner: opts.last.won ? 'player_pair' : 'opponent_pair',
      finalScore: { gamesPlayer: opts.last.score[0], gamesOpponent: opts.last.score[1], setsWonPlayer: Number(opts.last.won), setsWonOpponent: Number(!opts.last.won) } },
  };
  return {
    ...base, matchSeq: seq, wins, cleared: opts.cleared, titles: opts.cleared,
    world: { version: 1, integrated: true, functional: { storyRead: 0 }, importedSets: 0, series: { won: 0, lost: 0 },
      rivals: Object.fromEntries(Object.entries(opts.rivals).map(([name, [p, w]]) => [name, { played: p, won: w }])) },
    athlete: { ...base.athlete, selectedPartnerId: partner, partnerChemistry: { ...base.athlete.partnerChemistry, [partner]: 70 },
      story: { ...base.athlete.story, pairHistory } },
    last: last as unknown as DeltaState['last'],
    draft: opts.draft ? ({ seq: seq + 1 } as unknown as DeltaState['draft']) : null,
  };
}

const kinds = (moments: TalkMoment[]) => moments.map(m => m.kind);

// The real 16-set Regional save this wave was checked against, reduced to its recorded facts.
const regional = career({ cleared: 1,
  rivals: { 'Inez & Dani': [13, 1], 'Mia & Leo': [1, 1], 'Nora & Sam': [1, 1], 'Rafa & Bea': [1, 1] },
  last: { rival: 'Rafa & Bea', won: true, score: [4, 2] } });

describe('clubhouse talk from the recorded career', () => {
  it('turns the latest set, partner, mentor and toughest rivalry into four voluntary talks', () => {
    const talk = clubhouseTalk(regional, false, { nextRival: 'Lina & Hugo' });
    expect(kinds(talk)).toEqual(['rival', 'teammate', 'mentor', 'nemesis']);
    const [rival, mate, mentor, nemesis] = talk;
    expect(rival!.situation).toBe('First set against Rafa & Bea. You won 4–2.');
    expect(rival!.line).toContain('lobs');
    expect(rival!.replies[0].action).toEqual({ kind: 'rematch', rival: 'Rafa & Bea' });
    expect(mate!.speaker.name).toBe('Mateo');
    expect(mate!.replies[1].action).toEqual({ kind: 'plan', plan: 'net_pressure' });
    expect(mentor!.speaker.name).toBe('Sofia');
    expect(mentor!.replies[0].action).toEqual({ kind: 'school', school: 'slipstream' });
    expect(mentor!.replies[0].answer).toContain('pressure at the net');
    expect(nemesis!.situation).toContain('12–1');
    // An old club's pair is not selectable: no reply promises or offers a rematch.
    expect(nemesis!.replies.some(r => r.action)).toBe(false);
    expect(nemesis!.line).toBe('“The Municipal Club title is yours. The record is ours.”');
  });

  it('tells each rivalry by its actual record, not a counter', () => {
    const stage = (rec: [number, number], won: boolean) => clubhouseTalk(career({ cleared: 1,
      rivals: { 'Lina & Hugo': rec }, last: { rival: 'Lina & Hugo', won, score: won ? [4, 1] : [1, 4] } }), false)[0]!;
    expect(stage([4, 1], true).line).toBe('“Fine. One. We still lead 3–1.”');
    expect(stage([6, 1], false).line).toBe('“5–1. You keep coming back. We respect that.”');
    expect(stage([5, 4], true).line).toContain('figured out our pressure at the net');
    expect(stage([4, 2], true).line).toBe('“2–2. The next one decides who does the talking.”');
    expect(stage([5, 3], false).line).toBe('“One back. You still lead 3–2, for now.”');
  });

  it('keeps the club alive after the Crown with the resident pair you met least', () => {
    const crown = career({ cleared: 4, rivals: { 'Bruno & Alba': [6, 4], 'Santi & Clara': [2, 0], 'Helena & Marco': [3, 1] },
      last: { rival: 'Bruno & Alba', won: true, score: [4, 3] } });
    const talk = clubhouseTalk(crown, false);
    expect(kinds(talk)).toEqual(['rival', 'teammate', 'challenger']);
    const challenger = talk[2]!;
    expect(challenger.speaker.name).toBe('Santi & Clara');
    expect(challenger.line).toContain('2–0 to us');
    expect(challenger.replies[0].action).toEqual({ kind: 'rematch', rival: 'Santi & Clara' });
    // After the next set against them the conversation is a different one.
    const after = career({ cleared: 4, rivals: { 'Bruno & Alba': [6, 4], 'Santi & Clara': [3, 1], 'Helena & Marco': [3, 1] },
      last: { rival: 'Santi & Clara', won: true, score: [4, 2] } });
    const next = clubhouseTalk(after, false);
    expect(next[0]!.speaker.name).toBe('Santi & Clara');
    expect(next.find(m => m.kind === 'challenger')!.speaker.name).toBe('Bruno & Alba');
    expect(next.map(m => m.id)).not.toContain(challenger.id);
  });

  it('lets the Arena legends point at the cup or tour still open, only when the Arena is open', () => {
    const crown = career({ cleared: 4, rivals: { 'Bruno & Alba': [3, 2], 'Santi & Clara': [2, 1] },
      last: { rival: 'Bruno & Alba', won: true, score: [4, 2] } });
    expect(kinds(clubhouseTalk(crown, false))).not.toContain('legends');
    const open = { ...crown, localWins: 2, arenaMedals: ['glass' as const] };
    const cup = clubhouseTalk(open, false).find(m => m.kind === 'legends')!;
    expect(cup.speaker.name).toBe('Helena & Marco');
    expect(cup.line).toBe('“Glass Cup on your shelf. The Overhead Cup is still waiting.”');
    expect(cup.replies[0].action).toEqual({ kind: 'cup', event: 'overhead' });
    const all = { ...open, arenaMedals: ['glass' as const, 'overhead' as const, 'precision' as const] };
    const tours = clubhouseTalk(all, false).find(m => m.kind === 'legends')!;
    expect(tours.situation).toBe('All three Arena cups won · tours completed: 0.');
    expect(tours.replies[0].action).toEqual({ kind: 'tours' });
  });

  it('a current-club nemesis can be settled through the existing rematch route', () => {
    const grudge = career({ cleared: 4, rivals: { 'Santi & Clara': [5, 1], 'Bruno & Alba': [2, 1] },
      last: { rival: 'Bruno & Alba', won: false, score: [2, 4] } });
    const nemesis = clubhouseTalk(grudge, false).find(m => m.kind === 'nemesis')!;
    expect(nemesis.speaker.name).toBe('Santi & Clara');
    expect(nemesis.replies[0].action).toEqual({ kind: 'rematch', rival: 'Santi & Clara' });
  });

  it('lets a partner you already played with ask for a set, without touching chemistry', () => {
    const state = career({ cleared: 1, rivals: { 'Lina & Hugo': [5, 2] }, history: { partner_mateo: [2, 1], partner_sofia: [3, 1] },
      last: { rival: 'Lina & Hugo', won: false, score: [2, 4] } });
    const before = JSON.stringify(state);
    const waiting = clubhouseTalk(state, false).find(m => m.kind === 'waiting')!;
    expect(waiting.speaker.name).toBe('Sofia');
    expect(waiting.situation).toBe('Sofia has played 3 recorded sets with you, but you have been playing with Mateo.');
    expect(waiting.replies[0].action).toEqual({ kind: 'partners' });
    expect(JSON.stringify(state)).toBe(before);
  });

  it('a partner speaks only about a set you actually played together', () => {
    const trial = career({ cleared: 1, rivals: { 'Lina & Hugo': [2, 1] }, last: { rival: 'Lina & Hugo', won: true, score: [4, 2], partner: 'Sofia Navarro' } });
    expect(kinds(clubhouseTalk(trial, false))).not.toContain('teammate');
  });

  it('stays silent before the first set, during a draft and without the functional world', () => {
    expect(clubhouseTalk(career({ cleared: 0, rivals: {} }), false)).toEqual([]);
    expect(clubhouseTalk(career({ cleared: 1, rivals: { 'Lina & Hugo': [2, 1] }, draft: true }), false)).toEqual([]);
    const legacy = { ...regional, world: { ...regional.world!, functional: undefined } };
    expect(clubhouseTalk(legacy, false)).toEqual([]);
  });

  it('speaks Russian with Russian quotes and gendered verbs', () => {
    const talk = clubhouseTalk(regional, true, { nextRival: 'Lina & Hugo' });
    expect(talk.every(m => m.line.startsWith('«'))).toBe(true);
    expect(talk.find(m => m.kind === 'mentor')!.line).toContain('видела');
    expect(talk.find(m => m.kind === 'teammate')!.speaker.name).toBe('Матео');
  });

  it('remembers answered talks per career only, as presentation memory', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };
    writeAnswered('ns', '1000', ['a', 'b'], storage);
    expect(readAnswered('ns', '1000', storage)).toEqual(['a', 'b']);
    expect(readAnswered('ns', '2000', storage)).toEqual([]);
    store.set('ns:clubhouse-talk-v1', '{bad');
    expect(readAnswered('ns', '1000', storage)).toEqual([]);
  });

  it('renders one optional conversation with its two replies', () => {
    const html = renderToStaticMarkup(<ClubhouseTalk state={regional} ru={false} t={t} routes={{ namespace: 'ns', nextRival: 'Lina & Hugo' }} />);
    expect(html).toContain('data-kind="rival"');
    expect(html).toContain('3 more');
    expect(html).toContain('data-testid="ct-reply-a"');
    expect(html).toContain('no rewards');
  });
});
