import type { T } from '../waveX2/waveX2Model';
import { useLongTerm } from './context';
import { eventName, STAGES, TIER_NAMES, worldGoal } from './copy';
import { circuit, PLAYER, SEASON_WEEKS, WEEK_SETS, MAJORS, type Standing } from './worldAscent';

const ordinal = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
const row = (s: Standing, i: number, you: string, t: T) => <li key={s.id} data-you={s.id === PLAYER || undefined}
  style={s.id === PLAYER ? { fontWeight: 600 } : undefined}>
  {i + 1}. {s.id === PLAYER ? you : s.name}{s.authored ? ' ★' : ''} · {s.points} {t('pts', 'очк.')}
</li>;

/** Home: where the athlete stands in the world, the week that just ended and the next worthwhile goal. */
export function WorldCard({ t, you }: { t: T; you: string }) {
  const lt = useLongTerm();
  if (!lt?.crowned) return null;
  if (lt.worldUnavailable) return <section className="x2-card" data-testid="long-term-world-unavailable">
    <p className="x2-eyebrow">{t('Simulated world · TEST','Симуляция мира · TEST')}</p>
    <p className="x2-small">{t('No verified week journal is available for this career. Ordinary matches remain available.', 'Нет подтверждённого журнала недель этой карьеры. Обычные матчи доступны.')}</p>
  </section>;
  const w = lt.world;
  const here = circuit(w?.rank ?? null);
  const last = w?.lastWeek;
  const top = w?.ranking.slice(0, 8) ?? [];
  const mine = w && w.rank !== null && w.rank > 8 ? w.ranking[w.rank - 1] : undefined;
  return <section className="x2-card" data-testid="long-term-world">
    <p className="x2-eyebrow" style={{ margin: 0 }}>{t('Simulated world ranking · TEST', 'Симуляция мирового рейтинга · TEST')}</p>
    <h3 style={{ margin: '2px 0 0' }}>{w?.rank ? t(`World No. ${w.rank}`, `${w.rank}-е место в мире`) : t('Unranked', 'Без рейтинга')}
      <span className="x2-small"> · {t(...TIER_NAMES[here])}{w?.record.bestRank ? t(` · best No. ${w.record.bestRank}`, ` · лучшее: ${w.record.bestRank}`) : ''}</span></h3>
    <p className="x2-small" data-testid="long-term-world-goal" style={{ margin: '4px 0' }}><strong>{t('Next', 'Дальше')}</strong> · {worldGoal(w, t, Boolean(lt.durableWorld))}</p>
    {last && <p className="x2-small" data-testid="long-term-world-week" style={{ margin: '4px 0' }}>
      {t('Simulated last week', 'Симуляция прошлой недели')} · {eventName(t, last.name, last.tier)}: {last.won ? t('champions', 'победа в турнире') : t(...STAGES[last.stage]!)}
      {last.beatenBy ? t(`, lost to ${last.beatenBy}`, `, поражение от ${last.beatenBy}`) : ''}
      {' · '}{lt.durableWorld?t(`this week ${lt.weekSets}/${WEEK_SETS} ordinary sets`, `эта неделя: ${lt.weekSets}/${WEEK_SETS} обычных сетов`):t(`this week ${lt.weekSets}/${WEEK_SETS} sets`, `эта неделя: ${lt.weekSets}/${WEEK_SETS} сетов`)}
    </p>}
    {!last && <p className="x2-small" style={{ margin: '4px 0' }}>{lt.durableWorld?t(`First world week after ${WEEK_SETS} ordinary sets · ${lt.weekSets}/${WEEK_SETS}`, `Первая неделя мира через ${WEEK_SETS} обычных сетов · ${lt.weekSets}/${WEEK_SETS}`):t(`First world week after ${WEEK_SETS} sets · ${lt.weekSets}/${WEEK_SETS}`, `Первая неделя мира через ${WEEK_SETS} сетов · ${lt.weekSets}/${WEEK_SETS}`)}</p>}
    {w && <details data-testid="long-term-world-details">
      <summary className="x2-small">{t(`Season ${w.season} · week ${w.seasonWeek}/${SEASON_WEEKS}`, `Сезон ${w.season} · неделя ${w.seasonWeek}/${SEASON_WEEKS}`)}
        {w.seasonRank ? t(` · ${ordinal(w.seasonRank)} in the season`, ` · ${w.seasonRank}-е место в сезоне`) : ''}</summary>
      <p className="x2-small"><strong>{t('World ranking · rolling', 'Мировой рейтинг · скользящий')}</strong></p>
      <ol style={{ listStyle: 'none', padding: 0, margin: '6px 0' }} className="x2-small">
        {top.map((s, i) => row(s, i, you, t))}
        {mine && <>{'…'}{row(mine, w.rank! - 1, you, t)}</>}
      </ol>
      <p className="x2-small"><strong>{t('Season standings · resets each season', 'Таблица сезона · обнуляется каждый сезон')}</strong></p>
      {w.seasonRank && <ol className="x2-small" style={{ listStyle:'none',padding:0,margin:'6px 0' }}>
        {w.season_.slice(0,3).map((s,i)=>row(s,i,you,t))}
        {w.seasonRank>3&&<>{'…'}{row(w.season_[w.seasonRank-1]!,w.seasonRank-1,you,t)}</>}
      </ol>}
      <p className="x2-small" style={{ margin: '4px 0' }} data-testid="long-term-world-record">
        {t('Simulated titles', 'Титулы симуляции')}: {(['major', 'tour', 'national', 'regional', 'open', 'club'] as const).filter(k => w.record.titles[k]).map(k => `${t(...TIER_NAMES[k])} ${w.record.titles[k]}`).join(' · ') || t('none yet', 'пока нет')}
        {' · '}{t('Majors', 'Мейджоры')} {w.record.majors.length ? new Set(w.record.majors).size : 0}/{MAJORS.length}
        {w.record.weeksAtOne ? t(` · ${w.record.weeksAtOne} weeks at No. 1`, ` · ${w.record.weeksAtOne} нед. на первом месте`) : ''}
        {w.record.seasonsWon ? t(` · ${w.record.seasonsWon} seasons won`, ` · выиграно сезонов: ${w.record.seasonsWon}`) : ''}
      </p>
      <p className="x2-small" style={{ margin: 0, opacity: .8 }}>{t('★ named club and Arena pairs. Projected results, not competitions played by you. No rewards or sporting power.',
        '★ именованные пары клубов и Арены. Прогноз результатов, не сыгранные вами соревнования. Без наград и спортивной силы.')}</p>
    </details>}
  </section>;
}
