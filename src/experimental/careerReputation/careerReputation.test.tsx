import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { audienceCentsH, bankHours, clipFans, incCurve, configOf, passiveCapacity, reconcile, sponsorCentsH, trackYield, validInc, type IncState } from '../incrementalV02/state';
import { incExtension, type IncSave } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate } from '../liveSettlement/candidateSave';
import { homeEvolution } from '../waveX2/HomeEvolution';
import type { DeltaState } from '../w19/deltaEngine';
import { careerReputationFlag } from './flag';
import { deedGoal, ReputationCard, ResultReputation, withDeeds } from './ReputationCard';
import {
  careerEffects, careerView, cupTitles, DEEDS, deedById, HOME_BENEFITS, nextDeeds, nextProject, NO_EFFECTS, openChoice, PERKS, PROJECTS, rankFor, RANKS, renown,
  settleCareer, showcaseCrowd, validCareer, wantedSeries, type CareerBlock,
} from './model';

const HOUR = 3_600_000;
const ext = incExtension('phase2-200', 2, 'rpg3', true), plain = incExtension('phase2-200', 2, 'rpg3');
const saves = new Map<string, IncSave>();
const t = (en: string) => en, tr = (_: string, ru: string) => ru;
beforeAll(async () => {
  const marks = [60, 150, 300];
  for (const reputation of [true, false]) await playCareer(BASE_SEED, 'returning', 'rpg3', 300, 'mixed', (s, n) => { if (marks.includes(n)) saves.set(`${reputation}-${n}`, s); },
    marks, .6, 'top', undefined, false, 2, true, false, { reputation, projects: true, clips: true });
}, 60_000);
const at = (n: number, on = true) => saves.get(`${on}-${n}`)!;
/** A career block that owns exactly enough logged deeds for the given rank, with no habit chosen. */
const ranked = (rank: number): CareerBlock => { const log: [string, number][] = []; for (const d of DEEDS) { if (rankFor(renown({ v: 1, log, perks: [], projects: 0 })) >= rank) break; log.push([d.id, 1]); } return { v: 1, log, perks: [], projects: 0 }; };
const withInc = (s: IncSave, patch: Partial<IncState>): IncSave => ({ ...s, inc: { ...s.inc!, ...patch } });

describe('Career Reputation model', () => {
  it('has unique deeds, one pair of habits per rank and rising ranks', () => {
    expect(new Set(DEEDS.map(d => d.id)).size).toBe(DEEDS.length);
    expect(PERKS.length).toBe(RANKS.length);
    expect(new Set(PERKS.flat().map(p => p.id)).size).toBe(PERKS.length * 2);
    expect(RANKS.every((r, i) => i === 0 || r.need > RANKS[i - 1]!.need)).toBe(true);
    expect(DEEDS.reduce((n, d) => n + d.points, 0)).toBeGreaterThan(RANKS.at(-1)!.need);
    for (const d of DEEDS) expect(d.title.every(Boolean)).toBe(true);
  });
  it('logs only facts of the career, in order, once', () => {
    const s = at(150), log = s.inc!.career!.log;
    expect(log.length).toBeGreaterThan(30);
    expect(new Set(log.map(([id]) => id)).size).toBe(log.length);
    expect(log.every(([, seq], i) => i === 0 || seq >= log[i - 1]![1])).toBe(true);
    expect(settleCareer(s.delta, s.inc!)).toBe(s.inc!.career);
    expect(ext.reconcile(s)).toEqual(s);
  });
  it('spreads deeds and choices between sets 74 and 297 and after them', () => {
    const early = at(60).inc!.career!, mid = at(150).inc!.career!, late = at(300).inc!.career!;
    expect(mid.log.length - early.log.length).toBeGreaterThanOrEqual(12);
    expect(late.log.length - mid.log.length).toBeGreaterThanOrEqual(10);
    expect(new Set(late.log.filter(([, seq]) => seq > 74).map(([id]) => deedById(id)!.family)).size).toBeGreaterThanOrEqual(7);
    expect(mid.perks.length).toBeGreaterThan(early.perks.length);
    expect(late.perks.length).toBeGreaterThan(mid.perks.length);
    expect(late.perks.length).toBeLessThan(RANKS.length);
    expect(nextDeeds(at(300).delta, at(300).inc!).length).toBeGreaterThanOrEqual(5);
  });
  it('adds no wins, titles, PP, items or XP by itself: a matched career earns the same', () => {
    for (const n of [60, 150, 300]) {
      const a = at(n).delta, b = at(n, false).delta;
      expect([a.wins, a.titles, a.cleared, a.archive!.ppHalf, a.archive!.owned]).toEqual([b.wins, b.titles, b.cleared, b.archive!.ppHalf, b.archive!.owned]);
      expect(at(n).rpg!.xp).toBe(at(n, false).rpg!.xp);
    }
  });
});

describe('choices and effects', () => {
  it('takes one habit per reached rank and nothing else', () => {
    const s = withInc(at(150), { career: ranked(1) });
    const pick = PERKS[0]![0].id;
    expect(ext.act(s, { op: 'career-perk', id: PERKS[1]![0].id })).toBeNull();
    const done = ext.act(s, { op: 'career-perk', id: pick }) as IncSave;
    expect(done.inc!.career!.perks).toEqual([pick]);
    expect(done.delta).toBe(s.delta);
    expect(openChoice(done.inc!.career)).toBeUndefined();
    expect(ext.act(done, { op: 'career-perk', id: PERKS[0]![1].id })).toBeNull();
    expect(ext.act(withInc(s, { career: ranked(0) }), { op: 'career-perk', id: pick })).toBeNull();
  });
  it('credits exactly the drill effort it promises', () => {
    const base = withInc(at(150), { career: ranked(1), tier: 0, local: { power: 0, agility: 0, control: 0, endurance: 0, computer: 0 } }).inc!;
    const trained = { ...base, career: { ...base.career!, perks: ['dawn-drills'] } };
    expect(trackYield(trained, 'power') - trackYield(base, 'power')).toBe(250);
    expect(trackYield(trained, 'computer')).toBe(trackYield(base, 'computer'));
    const program = { axis: 'power' as const, remainingMs: 0, durationMs: 0, effort: 12, paused: false };
    const live = at(150).inc!, more: IncState = { ...live, career: { ...live.career!, perks: [] } };
    const gain = (i: IncState) => incCurve(configOf(i), i).bonus(program, 'home');
    expect(gain(live) - gain(more)).toBe(3 * (careerEffects(live).drill - careerEffects(more).drill) / 250);
  });
  it('fills the bank for the promised extra hours and no longer', () => {
    const s = at(150), empty = { ...s, delta: { ...s.delta, bankCents: 0, draft: null }, inc: { ...s.inc!, bankCents: 0, remainder: 0, content: null, tier: s.inc!.tier, career: { ...ranked(2), perks: ['dawn-drills', 'reliable-agent'] } } } as IncSave;
    const hours = bankHours(empty.inc!);
    expect(hours).toBe(8 + 2 + (empty.inc!.tier >= 5 ? 4 : 0));
    const later = (h: number) => { const next = { ...empty.delta, clockMs: empty.delta.clockMs + h * HOUR, bankCents: Math.round(Math.min(h, 8) * (sponsorCentsH(empty.delta) - (empty.inc!.seen.sponsorBonusCentsH ?? 0))) }; return (ext.reconcile({ ...empty, delta: next }) as IncSave).inc!.bankCents; };
    expect(later(hours)).toBeGreaterThan(later(8));
    expect(later(hours + 20)).toBe(later(hours));
    expect(later(hours)).toBeLessThanOrEqual(passiveCapacity(empty.inc!, empty.delta));
    expect(later(hours)).toBeGreaterThanOrEqual(passiveCapacity(empty.inc!, empty.delta) - 2);
  });
  it('gives homes 5–8 different benefits that survive the next move', () => {
    const inc = (tier: number): IncState => ({ ...at(150).inc!, tier, career: { v: 1, log: [], perks: [], projects: 0 } });
    expect(careerEffects(inc(3))).toEqual(NO_EFFECTS);
    const totals = [4, 5, 6, 7].map(tier => careerEffects(inc(tier)));
    totals.forEach((e, i) => { if (i) for (const k of Object.keys(e) as (keyof typeof e)[]) expect(e[k]).toBeGreaterThanOrEqual(totals[i - 1]![k]); });
    expect(new Set(Object.values(HOME_BENEFITS).map(e => Object.entries(e).filter(([, v]) => v).map(([k]) => k).join())).size).toBe(4);
    expect(clipFans(inc(6), 2000, 4)).toBe(Math.floor(clipFans(inc(5), 2000, 4) * 1.25));
    expect(audienceCentsH(inc(7))).toBeGreaterThan(audienceCentsH({ ...inc(7), tier: 6 }));
    expect(careerEffects({ ...inc(7), career: undefined })).toBe(NO_EFFECTS);
  });
  it('makes unworn items useful and names the missing one', () => {
    const s = at(150), owned = s.delta.archive!.owned;
    expect(showcaseCrowd(s.inc, owned)).toBeGreaterThanOrEqual(Math.floor(owned.length / 2));
    expect(showcaseCrowd({ ...s.inc!, career: undefined }, owned)).toBe(0);
    const wanted = wantedSeries(s.delta)!;
    expect(wanted.missing.every(id => !owned.includes(id))).toBe(true);
    expect(wanted.have + wanted.missing.length).toBe(6);
  });
  it('sells each club project once, for its price, from Cash on hand', () => {
    const s = withInc(at(150), { career: { ...ranked(0) } }), project = nextProject(s.delta, s.inc!.career)!;
    const paid = ext.act(s, { op: 'career-project', number: 1 }) as IncSave;
    expect(s.delta.athlete.economy.cashCents - paid.delta.athlete.economy.cashCents).toBe(project.cents);
    expect(paid.inc!.spentCents).toBe(s.inc!.spentCents);
    expect(validInc(paid.inc, paid.delta, 2)).toBe(true);
    expect((ext.reconcile(paid) as IncSave).inc!.career!.log.map(([id]) => id)).toContain('project-1');
    expect(ext.act(paid, { op: 'career-project', number: 1 })).toBeNull();
    expect(ext.act(s, { op: 'career-project', number: 2 })).toBeNull();
    const poor = { ...s, delta: { ...s.delta, athlete: { ...s.delta.athlete, economy: { ...s.delta.athlete.economy, cashCents: project.cents - 1 } } } } as IncSave;
    expect(ext.act(poor, { op: 'career-project', number: 1 })).toBeNull();
    expect(nextProject(s.delta, { ...s.inc!.career!, projects: PROJECTS.length })).toBeUndefined();
  });
});

describe('ranked cup titles', () => {
  const leg = (won: boolean) => ({ won }) as never;
  const book = (...rows: [tier: 'regional' | 'national' | 'world' | undefined, ...won: boolean[]][]) => ({ completed: rows.map(([tier, ...won]) => ({ ...(tier ? { tier } : {}), legs: won.map(leg) })) }) as never;
  it('counts only cups won in both matches', () => {
    expect(cupTitles(undefined)).toEqual({});
    expect(cupTitles(book([undefined, true, true], [undefined, true, false], ['regional', false], ['regional', true, true], ['regional', true, true]))).toEqual({ open: 1, regional: 2 });
  });
  it('logs a title once, in the set that settled it, and never without the cup book', () => {
    const s = at(300), before = s.inc!.career!, titles = cupTitles(book([undefined, true, true], ['regional', true, true]));
    expect(settleCareer(s.delta, s.inc!)).toBe(before);
    const after = settleCareer(s.delta, s.inc!, titles)!;
    expect(after.log.slice(before.log.length)).toEqual([['cup-open-1', 300], ['cup-regional-1', 300]]);
    expect(renown(after) - renown(before)).toBe(4);
    expect(settleCareer(s.delta, { ...s.inc!, career: after }, titles)).toBe(after);
    expect(settleCareer(s.delta, { ...s.inc!, career: undefined }, titles)).toBeUndefined();
    expect((ext.reconcile({ ...s, rankedCupV1: book([undefined, true, true]) } as never) as IncSave).inc!.career!.log.at(-1)).toEqual(['cup-open-1', 300]);
  });
  it('offers only a cup the player may enter and opens the existing cups screen', () => {
    const s = at(300), won = { ...s.inc!, career: settleCareer(s.delta, s.inc!, { open: 1 })! }, cups = (open: readonly ('open' | 'regional')[]) => nextDeeds(s.delta, won, { titles: { open: 1 }, open }).filter(d => d.deed.cup).map(d => d.deed.id);
    expect(nextDeeds(s.delta, s.inc!).some(d => d.deed.cup)).toBe(false);
    expect(cups([])).toEqual([]);
    expect(cups(['open'])).toEqual(['cup-open-3']);
    expect(cups(['open', 'regional'])).toEqual(['cup-regional-1']);
    const step = nextDeeds(s.delta, s.inc!, { titles: {}, open: ['open'] }).find(d => d.deed.cup)!;
    expect(deedGoal(s.delta, step, careerView(s.delta, s.inc!)!).route).toBe('cup');
  });
  it('keeps a ranked Result to what the set added', () => {
    const s = at(300), career = settleCareer(s.delta, s.inc!, { open: 1 }), quiet = { ...s.inc!, career: { ...s.inc!.career!, log: s.inc!.career!.log.filter(([, seq]) => seq < 300) } };
    expect(renderToStaticMarkup(<ResultReputation state={s.delta} inc={quiet} ru={false} addedOnly />)).toBe('');
    const html = renderToStaticMarkup(<ResultReputation state={s.delta} inc={{ ...s.inc!, career }} ru addedOnly />);
    expect(html).toContain('Победа в Открытом кубке'); expect(html).not.toContain('result-next-deed');
  });
});

describe('isolation and recovery', () => {
  it('neither profile opens or rewrites the other one’s save', async () => {
    for (const on of [true, false]) {
      const authority = new MemoryAuthority(), raw = encodeCandidate(at(150, on));
      await authority.adopt(CANDIDATE_SLOT, raw);
      const open = (reputation: boolean) => newGame(authority, 'rpg3', false, false, 2, true, reputation).open(BASE_SEED);
      await expect(open(!on)).rejects.toThrow();
      expect((await authority.read(CANDIDATE_SLOT))!.payload).toBe(raw);
      expect((await open(on)).save.delta.matchSeq).toBe(150);
    }
    expect(plain.act(at(150, false), { op: 'career-perk', id: 'dawn-drills' })).toBeNull();
    expect(plain.act(at(150, false), { op: 'career-project', number: 1 })).toBeNull();
    expect(() => incExtension('phase2-200', 2, false, true)).toThrow();
  });
  it('rejects damaged blocks and rebuilds the history from the same records', () => {
    const good = at(150).inc!.career!;
    for (const bad of [null, {}, { ...good, v: 2 }, { ...good, perks: ['nope'] }, { ...good, projects: 99 }, { ...good, log: [['nope', 1]] }, { ...good, log: [good.log[0], good.log[0]] },
      { ...good, log: [], perks: ['dawn-drills'] }, { ...good, log: [[good.log[0]![0], 1.5]] }]) expect(validCareer(bad)).toBe(false);
    expect(validCareer(good, 10)).toBe(false);
    const broken = { ...at(150), inc: { ...at(150).inc!, career: { ...good, projects: -1 } } } as IncSave;
    const healed = reconcile(broken, 'phase2-200', 2, 'rpg3') as IncSave;
    expect(validInc(healed.inc, healed.delta, 2)).toBe(true);
    expect(healed.inc!.tier).toBe(broken.inc!.tier);
    expect(healed.inc!.career!.log.length).toBeGreaterThan(20);
  });
  it('accepts only the exact flag set', () => {
    const base = { profile: 'full', staminaCareer: true, careerMastery: true, closedAlpha: true, unifiedAlpha: true, unifiedA633: true, unifiedA633V2: true, clubRevisit: true, incremental3: true, economyPilot: true,
      premiumJourney: 3, visionLongTerm: 7, visionControlJourney: true, assistedManual: true, premiumSport4: true, collectionMastery: 2, visualPilot: true } as const;
    const url = localCareerUrl({ ...base, manualServiceCareer: 3, careerReputation: true } as never) as URL;
    expect(careerReputationFlag(url.search)).toBe('on');
    const newest = localCareerUrl({ ...base, manualServiceCareer: 4, regionalRotation: 1, careerReputation: true } as never) as URL;
    expect(careerReputationFlag(newest.search)).toBe('on');
    expect(['manualServiceCareer1', 'regionalRotation1', 'careerReputation1'].map(k => newest.searchParams.get(k))).toEqual(['4', '1', '1']);
    expect(careerReputationFlag((localCareerUrl({ ...base, manualServiceCareer: 3 } as never) as URL).search)).toBe('off');
    expect(() => localCareerUrl({ ...base, manualServiceCareer: 2, careerReputation: true } as never)).toThrow(/Career Reputation/);
    for (const [key, value] of [['manualServiceCareer1', '2'], ['collectionMastery1', '1'], ['visualPilot1', '0'], ['careerReputation1', '2']] as const) { const q = new URLSearchParams(url.search); q.set(key, value); expect(careerReputationFlag(q)).toBe('invalid'); }
    expect(careerReputationFlag(url.search + '&careerReputation1=1')).toBe('invalid');
  });
});

describe('Home and Result', () => {
  it('leads with the club title before the Crown and one deed after it', () => {
    const goal = (s: IncSave) => withDeeds([{ id: 'club-title', term: 'season', route: 'match', have: 0, need: 1, title: ['a', 'b'] }], s.delta, s.inc)[0]!.id;
    expect(goal({ ...at(60), delta: { ...at(60).delta, cleared: 3 } as DeltaState })).toBe('club-title');
    expect(goal(at(300))).toMatch(/^deed-/);
    expect(withDeeds([], at(150, false).delta, at(150, false).inc)).toEqual([]);
  });
  it('names the wanted item, its case, price and balance', () => {
    const s = at(150), goal = deedGoal(s.delta, { deed: deedById('series-2')!, have: 1, cost: 1 }, careerView(s.delta, s.inc!)!);
    expect(goal.need).toBe(6);
    expect(goal.brings![0]).toMatch(/Wanted: .+Sport case, \d+ PP \(you have \d+(\.5)?\)/);
    expect(goal.brings![1]).toMatch(/Ищем: /);
  });
  it('offers the choice in both languages and stays absent in every other profile', () => {
    const s = withInc(at(150), { career: ranked(1) }), card = (ru: boolean, save: IncSave) => renderToStaticMarkup(<ReputationCard state={save.delta} inc={save.inc} act={() => undefined} disabled={false} t={ru ? tr : t} ru={ru} />);
    expect(card(false, s)).toContain('Dawn drills');
    expect(card(true, s)).toContain('Утренние занятия');
    expect(card(true, s)).not.toMatch(/Reputation|renown/);
    expect(card(false, at(150, false))).toBe('');
    expect(renderToStaticMarkup(<ResultReputation state={at(150, false).delta} inc={at(150, false).inc} ru={false} />)).toBe('');
  });
  it('shows only what the last set added, then the next step', () => {
    const s = at(300), career = s.inc!.career!, fresh = { ...s.inc!, career: { ...career, log: [...career.log.slice(0, -1), [career.log.at(-1)![0], 300] as [string, number]] } };
    const html = renderToStaticMarkup(<ResultReputation state={s.delta} inc={fresh} ru={false} />);
    expect(html).toContain('result-deed'); expect(html).toMatch(/result-next-deed|result-reputation-choice/);
  });
  it('draws a room of its own for each home 5–8 and keeps every anchor', () => {
    const rooms = [4, 5, 6, 7].map(tier => ({ own: homeEvolution(tier, 8, true, true)!, old: homeEvolution(tier, 8, true)! }));
    expect(new Set(rooms.map(r => r.own.plate.src)).size).toBe(4);
    for (const { own, old } of rooms) {
      expect(existsSync(new URL('../../../public' + own.plate.src, import.meta.url))).toBe(true);
      expect({ ...own.plate, src: '' }).toEqual({ ...old.plate, src: '' });
      expect(old.authored).toBe(false);
    }
    expect(homeEvolution(3, 8, true, true)!.authored).toBe(false);
  });
});
