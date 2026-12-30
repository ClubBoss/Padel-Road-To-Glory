import type { MatchPlan } from '../../core/match/rallyTrace';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import type { Pair } from './lessons';
import { BRANDS, GIFT_AFTER, ownedThings } from './life';
import type { RivalMemory, WorldBlock } from './model';
import { WON_FROM } from './moments';
import { rivalBook, starTally } from './rivalStars';
import { LIST_MARK, pairList } from './ladder';

/**
 * Awards for how the career was played, not for how much: a comeback, a settled score, one pair beaten in three different
 * ways, titles won beside different partners. Reputation deeds count volume; these read the memory of rivals, titles and
 * moments that every set already writes. The last shelf is about life beside the court. They pay nothing and none of them can be lost again.
 */
export type FeatShelf = 'character' | 'tactics' | 'team' | 'life';
export type PlayFeat = Readonly<{ id: string; shelf: FeatShelf; title: Pair; have: number; need: number; /** The set it was done in, when it is known. */ seq?: number; go?: HorizonGoal['route'] }>;
/** Retrospective sporting memories, never a prospective task or completion target. */
export const isMemoryFeat = (id: string): boolean => /^(comeback|revenge|settled|lead|mirror|marathon)-/.test(id);
const bothText = (text: string): Pair => [text,text];
const PLANS: readonly MatchPlan[] = ['balanced', 'net_pressure', 'patient_defense'];
const plansWon = (r: RivalMemory) => PLANS.filter(p => (r.plans[p]?.[0] ?? 0) > 0).length;
/** How many of the three plans have beaten the pair that came closest to all three. */
export const mostPlansOnOnePair = (world: WorldBlock): number => Math.max(0, ...Object.values(world.rivals).map(plansWon));

export function playFeats(state: DeltaState, world: WorldBlock): readonly PlayFeat[] {
  const rivals = Object.values(world.rivals), moments = world.moments ?? [], out: PlayFeat[] = [];
  /** One award per step; `dates` holds the set of every single event, so the third one is dated by the third set. */
  const steps = (shelf: FeatShelf, id: string, needs: readonly number[], have: number, title: (n: number) => Pair, go?: HorizonGoal['route'], dates?: readonly number[]) => {
    const sorted = dates && [...dates].sort((a, b) => a - b);
    for (const need of needs) { const seq = have >= need ? sorted?.[need - 1] : undefined; out.push({ id: `${id}-${need}`, shelf, title: title(need), have: Math.min(have, need), need, ...(seq ? { seq } : {}), ...(go && !isMemoryFeat(id+'-') ? { go } : {}) }); }
  };
  const at = (test: (id: string) => boolean) => moments.filter(m => test(m[0])).map(m => m[1]);
  // Character: what happened when a set or a rivalry was going the wrong way.
  const back = moments.find(m => m[0].startsWith('gap-') && Number(m[0].slice(4)) >= WON_FROM);
  steps('character', 'comeback', [1], back ? 1 : 0, () => ['Won from three games down', 'Выиграть со счёта 0:3'], 'match', back && [back[1]]);
  for (const losses of [2, 4]) { const hit = rivals.flatMap(r => r.broke && r.broke[1] >= losses ? [r.broke[0]] : []); steps('character', `revenge-${losses}`, [1], hit.length, () => [`Broke a ${losses}-loss streak`, `Победить после ${losses} поражений подряд`], 'match', hit); }
  const broke = rivals.flatMap(r => r.broke ? [r.broke[0]] : []), lead = at(id => id.startsWith('lead:'));
  steps('character', 'settled', [5, 10], broke.length, n => [`Turned around ${n} rivalries`, `Вернуть долг парам: ${n}`], 'match', broke);
  steps('character', 'lead', [1, 3], lead.length, n => n === 1 ? ['Took the lead in a rivalry', 'Обойти пару, которая вела'] : [`Took the lead in ${n} rivalries`, `Обойти пары, которые вели: ${n}`], 'match', lead);
  const best = Math.max(world.streak?.[1] ?? 0, ...moments.filter(m => m[0].startsWith('run-')).map(m => Number(m[0].slice(4))));
  for (const need of [5, 10, 15]) { const seq = moments.filter(m => m[0].startsWith('run-') && Number(m[0].slice(4)) === need)[0]?.[1]; out.push({ id: `run-${need}`, shelf: 'character', title: [`${need} wins in a row`, `${need} побед подряд`], have: Math.min(best, need), need, ...(seq ? { seq } : {}), go: 'match' }); }
  steps('character', 'days', [7, 30, 100], new Set(world.days.map(d => d[1])).size, n => [`Play on ${n} different days`, `Играть в разные дни: ${n}`]);

  // Two small automatic milestones from existing durable totals; no exact date is recorded.
  steps('character', 'distinct-pairs', [3], Object.values(state.world?.rivals ?? {}).filter(r=>r.won>0).length, () => bothText('Three different pairs beaten'));
  steps('life', 'first-drill', [1], Object.values(world.drills).reduce((n,count)=>n+count,0), () => bothText('First home workout'));

  // Tactics: the player's own choice of plan and the cleanest tennis it brought.
  const clean = rivals.flatMap(r => r.best && r.best[3] === 0 ? [r.best[0]] : []);
  steps('tactics', 'clean', [1, 5, 15], clean.length, n => n === 1 ? ['Win without dropping a game', 'Выиграть сет 4:0'] : [`Win without dropping a game against ${n} pairs`, `Обыграть 4:0 пары: ${n}`], 'match', clean);
  const all = rivals.filter(r => plansWon(r) === PLANS.length).length;
  out.push({ id: 'three-ways', shelf: 'tactics', title: ['Beat one pair with all three plans', 'Обыграть одну пару тремя планами'], have: mostPlansOnOnePair(world), need: 3, go: 'match' });
  steps('tactics', 'three-ways', [3, 8], all, n => [`Beat ${n} pairs with all three plans`, `Обыграть тремя планами пары: ${n}`], 'match');
  const each = Math.min(...PLANS.map(p => rivals.reduce((n, r) => n + (r.plans[p]?.[0] ?? 0), 0)));
  steps('tactics', 'every-plan', [5, 25, 60], each, n => [`${n} wins with each plan`, `Каждым планом по ${n} побед`], 'match');
  const answer = rivals.flatMap(r => r.worst && r.best && r.worst[2] === 0 && r.best[3] === 0 ? [Math.max(r.worst[0], r.best[0])] : []);
  steps('tactics', 'mirror', [1], answer.length, () => ['From shutout loss to clean win', 'Проиграть паре 0:4 и выиграть 4:0'], 'match', answer);
  steps('tactics', 'stars', [12, 24, 40], starTally(rivalBook(state, world)).have, n => [`${n} stars in the rivals' book`, `${n} stars in the rivals' book`], 'match');
  const errorless = at(id => id === 'skill-clean'), long = at(id => id === 'skill-long');
  steps('tactics', 'errorless', [1], errorless.length, () => ['Win a set on court without an error', 'Сет на корте без своих ошибок'], 'match', errorless);
  steps('tactics', 'marathon', [1], long.length, () => ['Won with 150+ own shots', 'Сет на корте: 150 своих ударов'], 'match', long);

  // Team: partners are chosen, so sharing the road among them is a choice too.
  const mates = Object.values(world.mates ?? {}), pairs = state.athlete.story.pairHistory ?? {}, who = ['partner_mateo', 'partner_sofia', 'partner_lucas'];
  const kinds = new Set(mates).size, least = Math.min(...who.map(p => pairs[p]?.wins ?? 0));
  steps('team', 'met', [3], who.filter(p => (pairs[p]?.played ?? 0) > 0).length, () => ['Play a set with every partner', 'Сыграть с каждым партнёром'], 'partner');
  steps('team', 'titles', [2, 3], kinds, n => [`Win titles with ${n} partners`, `Титулы с разными партнёрами: ${n}`], 'partner');
  steps('team', 'each-win', [5, 25, 75], least, n => [`${n} wins with each partner`, `С каждым партнёром по ${n} побед`], 'partner');
  steps('team', 'one-mate', [5, 9], Math.max(0, ...who.map(p => mates.filter(m => m === p).length)), n => [`${n} titles with one partner`, `Титулы с одним партнёром: ${n}`], 'match');

  // The list (ladder.ts): a mark at every tenth pair of the world beaten, one for all of them and one for each further round. After the Crown only.
  const list = pairList(state, world);
  if (list) {
    const mark = (id: string, text: string, round: number, need: number) => out.push({ id, shelf: 'tactics', title: [text, text], have: Math.min(list.rows.filter(r => r.level >= round).length, need), need, go: 'match' });
    for (let need = LIST_MARK; need < list.of; need += LIST_MARK) mark(`list-${need}`, `Beat ${need} pairs on your list`, 1, need);
    mark(`list-${list.of}`, 'Beat every pair on your list', 1, list.of);
    mark('list-round-2', 'Beat every pair a second way', 2, list.of); mark('list-round-3', 'Beat every pair all three ways', 3, list.of);
  }

  // Off court: sponsors who came back and a home that is lived in. English only for now.
  const both = (text: string): Pair => [text, text], kept = Object.values(world.deals?.kept ?? {}), total = kept.reduce((a, b) => a + b, 0), own = ownedThings(world.things, world.deals);
  steps('life', 'deals', [1, 5, 15, 40, 100], total, n => both(n === 1 ? 'Keep your first contract' : `Keep ${n} contracts`));
  steps('life', 'brands', [3, BRANDS.length], kept.length, n => both(n === BRANDS.length ? 'Keep a contract with every sponsor' : `Keep contracts with ${n} sponsors`));
  steps('life', 'gifts', [1, BRANDS.length], kept.filter(n => n >= GIFT_AFTER).length, n => both(n === 1 ? 'A gift from a sponsor' : 'A gift from every sponsor'));
  steps('life', 'things', [1, 5, 10, 17], own.filter(t => !t.from).length, n => both(n === 1 ? 'Something of your own at home' : `${n} things of your own at home`), 'home');
  steps('life', 'pets', [1, 3, 6], own.filter(t => t.place === 'pet').length, n => both(n === 1 ? 'Somebody waits at home' : `${n} friends at home`), 'home');
  return out;
}
/** Awards that the last settled set has brought. */
export const freshFeats = (state: DeltaState, world: WorldBlock): readonly PlayFeat[] => playFeats(state, world).filter(f => f.have >= f.need && f.seq === state.matchSeq);
