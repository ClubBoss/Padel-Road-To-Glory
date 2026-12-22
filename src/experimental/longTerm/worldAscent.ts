import { hash, mulberry, npcPopulation, npcRating, winChance, type NpcPair } from './npcWorld';

/**
 * Long-Term RPG TEST, Mission 3: professional, national and world competition after the four club titles.
 *
 * After the Crown, every five credited ordinary final-club sets is one simulated world week. Each week five 16-pair events run at once:
 * the World Tour event (a Major every fifth week), the National Series, the Regional Circuit, the Open Series and the
 * Club League. The world ranking
 * (points over the last 20 weeks) decides who enters which event, so eligibility is earned. The athlete always gets a
 * Club League wildcard. SIMULATED results come from strength: the athlete's recorded strength that week and the week's own
 * results, against the seeded world. Seasons of 20 weeks have their own standings; the permanent record (best rank,
 * weeks at No. 1, titles, Majors) never resets. No Cash, PP or item is granted. TEST numbers.
 */
export const WEEK_SETS = 5;
export const RANK_WEEKS = 20;
export const SEASON_WEEKS = 20;
/** World weeks that ran before the athlete arrives, so the ranking already means something on day one. */
export const WARMUP_WEEKS = 20;
export const MAJOR_EVERY = 5;
export const MAJORS = ['Indoor Major', 'Outdoor Major', 'Glass Court Major', 'Finals Major'] as const;
export const EVENTS = ['tour', 'national', 'regional', 'open', 'club'] as const;
export type EventTier = typeof EVENTS[number] | 'major';
/** Points by stage reached: lost in the round of 16, quarter-final, semi-final, final, champion. */
export const POINTS: Record<EventTier, readonly number[]> = {
  club: [1, 2, 3, 5, 8], open: [2, 4, 6, 10, 16], regional: [3, 6, 10, 15, 24], national: [4, 9, 16, 26, 40], tour: [10, 22, 40, 65, 100], major: [20, 44, 80, 130, 200],
};
export const PLAYER = 'you';

/** One closed simulated week: recorded start-of-week strength (x10) and genuine settled wins. */
export type WorldWeek = Readonly<{ r: number; w: number }>;
/** Local TEST projection cache only: never grants sporting stats, rewards or title authority. */
export type WorldJournal = Readonly<{ v: 2; identity: string; startSeq: number; seenSeq: number; observedWins: string; openRating: number; weeks: readonly WorldWeek[] }>;
/** Input from the authenticated archive outcome sequence and earned Crown title receipt. */
export type WorldEvidence = Readonly<{ identity: string; crownSeq: number; matchSeq: number; wins: string }>;
const validSeq = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x > 0;
const validRating = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x > 0 && x <= 2000;
const validBits = (x: unknown): x is string => typeof x === 'string' && !/[^01]/.test(x);
const countWins = (bits: string) => (bits.match(/1/g) ?? []).length;
const objectWithKeys = (x: unknown, keys: readonly string[]): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x,k));

function validJournal(raw: unknown, e: WorldEvidence): raw is WorldJournal {
  if (!objectWithKeys(raw,['v','identity','startSeq','seenSeq','observedWins','openRating','weeks']) ||
      raw.v !== 2 || raw.identity !== e.identity || raw.startSeq !== e.crownSeq ||
      !validSeq(raw.seenSeq) || raw.seenSeq < e.crownSeq || raw.seenSeq > e.matchSeq ||
      !validBits(raw.observedWins) || raw.observedWins.length !== raw.seenSeq ||
      !e.wins.startsWith(raw.observedWins) || !validRating(raw.openRating) ||
      !Array.isArray(raw.weeks) || raw.weeks.length !== Math.floor((raw.seenSeq-e.crownSeq)/WEEK_SETS)) return false;
  return raw.weeks.every((week, i) => {
    const start = e.crownSeq+i*WEEK_SETS;
    return objectWithKeys(week,['r','w']) && validRating(week.r) && week.w === countWins(e.wins.slice(start,start+WEEK_SETS));
  });
}

/** Close a simulated week only at an observed settlement boundary; fail closed for rollback, missing or
 * stale journal, so current gear/rating and cumulative wins cannot invent the missing historical weeks.
 * A missing sidecar is allowed only at the genuine Crown settlement itself. */
export function recordWorld(raw: unknown, e: WorldEvidence, rating: number): WorldJournal | undefined {
  const frozen = Math.round(rating*10);
  if (!e.identity || !validSeq(e.crownSeq) || !validSeq(e.matchSeq) || e.matchSeq < e.crownSeq ||
      !validBits(e.wins) || e.wins.length !== e.matchSeq || e.wins[e.crownSeq-1]!=='1' || !validRating(frozen)) return;
  if (raw === null) return e.matchSeq === e.crownSeq
    ? { v: 2, identity:e.identity, startSeq:e.crownSeq, seenSeq:e.matchSeq, observedWins:e.wins, openRating:frozen, weeks:[] }
    : undefined;
  if (!validJournal(raw,e)) return;
  if (raw.seenSeq === e.matchSeq) return raw;
  if (raw.seenSeq + 1 !== e.matchSeq) return;
  const close = (e.matchSeq-e.crownSeq)%WEEK_SETS===0;
  return { ...raw, seenSeq:e.matchSeq, observedWins:e.wins,
    ...(close ? { openRating:frozen, weeks:[...raw.weeks,{r:raw.openRating,w:countWins(e.wins.slice(e.matchSeq-WEEK_SETS))}] } : {}) };
}
/** Real results tilt the week: each win above half of the five sets adds strength, each loss below removes it. */
export const playerWeekRating = (week: WorldWeek) => week.r / 10 + (week.w - WEEK_SETS / 2) * 0.8;

export type EventResult = Readonly<{ week: number; tier: EventTier; name: string; stage: number; beatenBy?: string; won: boolean }>;
export type Standing = Readonly<{ id: string; name: string; points: number; rating: number; authored?: boolean; style?: string; home?: string }>;
export type WorldState = Readonly<{
  simulated: true; week: number; season: number; seasonWeek: number;
  ranking: readonly Standing[]; season_: readonly Standing[];
  rank: number | null; points: number; seasonRank: number | null;
  results: readonly EventResult[];
  record: Readonly<{ bestRank: number | null; weeksAtOne: number; titles: Record<EventTier, number>; majors: readonly string[]; seasonsWon: number; finalsReached: number }>;
  lastWeek?: EventResult;
  /** NPC champions of the latest week, by tier. */
  champions: Readonly<Partial<Record<EventTier, string>>>;
}>;

const tierName = (tier: EventTier, week: number) => tier === 'major' ? MAJORS[Math.floor(week / MAJOR_EVERY) % MAJORS.length]! :
  tier === 'tour' ? 'World Tour' : tier === 'national' ? 'National Series' : tier === 'regional' ? 'Regional Circuit' : tier === 'open' ? 'Open Series' : 'Club League';

/** Shared deterministic 16-pair draw. Caller controls its admitted roster; NPC-only projection never passes PLAYER. */
export function worldCircuitDraws(order:readonly string[],cycle:number):[EventTier,string[]][] {
  return [[cycle % MAJOR_EVERY === MAJOR_EVERY - 1 ? 'major' : 'tour', order.slice(0, 16)],
    ['national', order.slice(16, 32)], ['regional', order.slice(32, 48)], ['open', order.slice(48, 64)], ['club', order.slice(64, 80)]];
}
export function simulateWorldBracket(draw:readonly string[],strength:(id:string)=>number,rnd:()=>number){
  // Seeded bracket: 1 v 16, 8 v 9, 4 v 13, 5 v 12, 2 v 15, 7 v 10, 3 v 14, 6 v 11.
  let round=[0,15,7,8,3,12,4,11,1,14,6,9,2,13,5,10].map(i=>draw[i]!);
  const reached=new Map(draw.map(id=>[id,0])),losses=new Map<string,string>();
  let stage=0;
  while(round.length>1){
    const next:string[]=[];
    for(let i=0;i<round.length;i+=2){
      const a=round[i]!,b=round[i+1]!;
      const winner=rnd()<winChance(strength(a),strength(b))?a:b;
      losses.set(winner===a?b:a,winner);
      next.push(winner);reached.set(winner,stage+1);
    }
    round=next;stage++;
  }
  return {champion:round[0]!,reached,losses};
}

export function simulateWorld<T extends Pick<WorldJournal,'identity'|'weeks'>>(journal: T, pairs: readonly NpcPair[] = npcPopulation(journal.identity)): WorldState {
  const ids = [...pairs.map(p => p.id), PLAYER];
  const byId = new Map(pairs.map(p => [p.id, p]));
  const history = new Map(ids.map(id => [id, [] as number[]]));
  const season = new Map(ids.map(id => [id, 0]));
  const results: EventResult[] = [];
  const record = { bestRank: null as number | null, weeksAtOne: 0, titles: { club: 0, open: 0, regional: 0, national: 0, tour: 0, major: 0 }, majors: [] as string[], seasonsWon: 0, finalsReached: 0 };
  const total = WARMUP_WEEKS + journal.weeks.length;
  let champions: Partial<Record<EventTier, string>> = {};
  const rolling = (id: string) => history.get(id)!.slice(-RANK_WEEKS).reduce((n, v) => n + v, 0);
  const strength = (id: string, w: number) => id === PLAYER ? playerWeekRating(journal.weeks[w - WARMUP_WEEKS]!) : npcRating(byId.get(id)!, w);
  const rankingAt = (w: number, withPlayer: boolean) => ids.filter(id => withPlayer || id !== PLAYER)
    .sort((a, b) => rolling(b) - rolling(a) || (a === PLAYER ? 1 : b === PLAYER ? -1 : strength(b, w) - strength(a, w)));
  for (let w = 0; w < total; w++) {
    const playing = w >= WARMUP_WEEKS;
    const order = rankingAt(w, playing);
    const draws = worldCircuitDraws(order,w);
    if (playing && !draws.some(([, d]) => d.includes(PLAYER))) draws[4]![1][15] = PLAYER;
    const rnd = mulberry(hash(journal.identity, 'week', w));
    const weekPoints = new Map<string, number>();
    champions = {};
    for (const [tier, draw] of draws) {
      const {champion,reached,losses}=simulateWorldBracket(draw,id=>strength(id,w),rnd);
      const playerLoss=playing?losses.get(PLAYER):undefined;
      champions[tier] = champion === PLAYER ? PLAYER : byId.get(champion)!.name;
      for (const [id, st] of reached) weekPoints.set(id, POINTS[tier][st]!);
      if (playing && draw.includes(PLAYER)) {
        const st = reached.get(PLAYER)!;
        results.push({ week: w - WARMUP_WEEKS, tier, name: tierName(tier, w), stage: st, won: st === 4, ...(playerLoss ? { beatenBy: byId.get(playerLoss)!.name } : {}) });
        if (st === 4) { record.titles[tier]++; if (tier === 'major') record.majors.push(tierName(tier, w)); }
        if (st >= 3) record.finalsReached++;
      }
    }
    for (const id of ids) {
      history.get(id)!.push(weekPoints.get(id) ?? 0);
      if (playing) season.set(id, (season.get(id) ?? 0) + (weekPoints.get(id) ?? 0));
    }
    if (playing) {
      const rank=rankingAt(w,true).indexOf(PLAYER)+1;
      if (rolling(PLAYER)>0) {record.bestRank=Math.min(record.bestRank??rank,rank); if(rank===1)record.weeksAtOne++;}
    }
    if (playing && (w - WARMUP_WEEKS + 1) % SEASON_WEEKS === 0) {
      const top = [...season.entries()].sort((a, b) => b[1] - a[1])[0]!;
      if (top[0] === PLAYER) record.seasonsWon++;
      for (const id of ids) season.set(id, 0);
    }
  }
  const lastW = total - 1;
  const standing = (id: string, points: number): Standing => {
    const p = byId.get(id);
    return p ? { id, name: p.name, points, rating: Math.round(npcRating(p, lastW) * 10) / 10, authored: p.authored, style: p.style, home: p.home }
      : { id, name: PLAYER, points, rating: journal.weeks.length ? journal.weeks[journal.weeks.length - 1]!.r / 10 : 0 };
  };
  const ranking = rankingAt(total, true).map(id => standing(id, rolling(id)));
  const season_ = [...season.entries()].sort((a, b) => b[1] - a[1] || (a[0] === PLAYER ? -1 : 1)).map(([id, pts]) => standing(id, pts));
  const rank = ranking.findIndex(s => s.id === PLAYER) + 1;
  const weeks = journal.weeks.length;
  return { simulated: true, week: weeks, season: Math.floor(weeks / SEASON_WEEKS) + 1, seasonWeek: weeks % SEASON_WEEKS,
    ranking, season_, rank: weeks && rolling(PLAYER) > 0 ? rank : null, points: rolling(PLAYER),
    seasonRank: weeks % SEASON_WEEKS ? season_.findIndex(s => s.id === PLAYER) + 1 : null,
    results, record, ...(results.length ? { lastWeek: results[results.length - 1] } : {}), champions };
}

/** The circuit the athlete belongs to by world rank. */
export function circuit(rank: number | null): typeof EVENTS[number] {
  return rank === null || rank > 64 ? 'club' : rank > 48 ? 'open' : rank <= 16 ? 'tour' : rank <= 32 ? 'national' : 'regional';
}
