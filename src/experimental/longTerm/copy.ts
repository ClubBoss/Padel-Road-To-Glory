import type { T } from '../waveX2/waveX2Model';
import { circuit, MAJORS, type EventTier, type WorldState } from './worldAscent';

export const TIER_NAMES: Record<EventTier, readonly [string, string]> = {
  major: ['Major', 'Мейджор'], tour: ['World Tour', 'Мировой тур'], national: ['National Series', 'Национальная серия'],
  regional: ['Regional Circuit', 'Региональный круг'], open: ['Open Series', 'Открытая серия'], club: ['Club League', 'Клубная лига'],
};
export const MAJOR_NAMES: Record<typeof MAJORS[number], readonly [string, string]> = {
  'Indoor Major': ['Indoor Major', 'Мейджор в зале'], 'Outdoor Major': ['Outdoor Major', 'Мейджор под открытым небом'],
  'Glass Court Major': ['Glass Court Major', 'Мейджор на стеклянном корте'], 'Finals Major': ['Finals Major', 'Финальный мейджор'],
};
export const STAGES: readonly (readonly [string, string])[] = [['round of 16', '1/8 финала'], ['quarter-final', 'четвертьфинал'],
  ['semi-final', 'полуфинал'], ['final', 'финал'], ['title', 'титул']];
const INTO: Partial<Record<EventTier, string>> = { open: 'Открытую серию', regional: 'Региональный круг', national: 'Национальную серию', tour: 'Мировой тур' };
const CUTOFF: Record<'club' | 'open' | 'regional' | 'national', [number, EventTier]> = { club: [64, 'open'], open: [48, 'regional'], regional: [32, 'national'], national: [16, 'tour'] };
export const eventName = (t: T, name: string, tier: EventTier) => tier === 'major' ? t(...(MAJOR_NAMES[name as typeof MAJORS[number]] ?? [name, name])) : t(...TIER_NAMES[tier]);

/** The one next worthwhile world goal, in the player's words. Never a task; the world moves on either way. */
export function worldGoal(w: WorldState | undefined, t: T, durable=true): string {
  if (!w || w.rank === null) return durable?t('Play on: each five ordinary final-club sets is a world week in the Club League.', 'Играйте дальше: каждые пять обычных сетов последнего клуба — неделя мира в Клубной лиге.'):t('Play on: each five sets is a world week in the Club League.', 'Играйте дальше: каждые пять сетов — неделя мира в Клубной лиге.');
  const here = circuit(w.rank);
  if (here !== 'tour') {
    const [cut, next] = CUTOFF[here];
    const gap = Math.max(1, (w.ranking[cut - 1]?.points ?? 0) - w.points + 1);
    return t(`Reach the ${TIER_NAMES[next][0]}: top ${cut} · ${gap} pts to go`, `Выйти в ${INTO[next]}: топ-${cut} · ещё ${gap} очк.`);
  }
  if (w.rank > 1) {
    const leader = w.ranking[0]!;
    const gap = leader.points - w.points;
    return w.record.weeksAtOne
      ? t(`Win back No. 1 · ${gap} pts behind ${leader.name}`, `Вернуть первое место · отставание ${gap} очк. от ${leader.name}`)
      : t(`Become world No. 1 · ${gap} pts behind ${leader.name}`, `Стать первым в мире · отставание ${gap} очк. от ${leader.name}`);
  }
  const missing = MAJORS.filter(m => !w.record.majors.includes(m));
  return missing.length
    ? t(`Defend No. 1 (${w.record.weeksAtOne} wk) · win the ${MAJOR_NAMES[missing[0]!][0]}`, `Удержать первое место (${w.record.weeksAtOne} нед.) · выиграть ${MAJOR_NAMES[missing[0]!][1]}`)
    : t(`Defend No. 1 (${w.record.weeksAtOne} wk) · every Major won`, `Удержать первое место (${w.record.weeksAtOne} нед.) · все мейджоры выиграны`);
}
