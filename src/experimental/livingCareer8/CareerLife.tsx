import { BookOpen, Flag, Swords, Trophy, Users } from 'lucide-react';
import type { DeltaState } from '../w19/deltaEngine';
import { livingStory } from '../livingStory/storyModel';
import { X3PairArt } from '../waveX3/X3PairArt';
import type { T } from '../waveX2/waveX2Model';
import { athleteStatus, legacyPaths, openingHook, partnerLine, resultHistory, rivalSignatures, type Milestone } from './lifeModel';
import './careerLife.css';

const pct = (v: number, max: number) => `${Math.max(0, Math.min(100, max > 0 ? (v / max) * 100 : 0))}%`;

function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  return <div className="lc-meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)}>
    <span style={{ width: pct(value, max) }} />
  </div>;
}

/** Career tab: who this athlete is, earned status, the next honour and the people around them. */
export function AthleteCareerCard({ state, name, ru, t }: { state: DeltaState; name: string; ru: boolean; t: T }) {
  const status = athleteStatus(state, ru);
  if (!status) return null;
  const partner = partnerLine(state);
  const { best, toughest } = rivalSignatures(state);
  const losses = Math.max(0, state.matchSeq - state.wins);
  return (
    <section className="x2-card lc-athlete" data-testid="lc-athlete" data-status={status.id} aria-label={t('Your athlete', 'Ваш спортсмен')}>
      <header className="lc-athlete-head">
        <div>
          <span className="x2-eyebrow">{t('Your athlete', 'Ваш спортсмен')} · {state.wins}–{losses}</span>
          <h3 className="lc-athlete-name">{name}</h3>
          <p className="lc-status" data-testid="lc-status"><Trophy size={14} aria-hidden="true" />{status.title}</p>
        </div>
      </header>
      {status.next && <div className="lc-next" data-testid="lc-next">
        <div className="lc-row"><Flag size={14} aria-hidden="true" /><span><small>{t('Next honour', 'Следующая цель')}</small><strong>{status.next.title}</strong></span></div>
        <p className="x2-small">{status.next.detail}</p>
        {status.next.progress && <Meter value={status.next.progress.value} max={status.next.progress.max} label={status.next.detail} />}
      </div>}
      {(partner || best || toughest) && <ul className="lc-people" data-testid="lc-people">
        {partner && <li data-testid="lc-partner"><Users size={14} aria-hidden="true" /><span><small>{t('Partner', 'Напарник')}</small>
          <strong>{partner.name}</strong>{partner.played > 0 && <em>{t(`${partner.played} sets together · ${partner.wins} won`, `сетов вместе ${partner.played} · побед ${partner.wins}`)}</em>}</span></li>}
        {best && <li data-testid="lc-best"><Swords size={14} aria-hidden="true" /><span><small>{t('Best rivalry', 'Лучшее соперничество')}</small>
          <strong>{best.name}</strong><em>{t(`you lead ${best.record.won}–${best.record.lost}`, `вы ведёте ${best.record.won}–${best.record.lost}`)}</em></span></li>}
        {toughest && <li data-testid="lc-toughest"><Swords size={14} aria-hidden="true" /><span><small>{t('Toughest pair', 'Самая неудобная пара')}</small>
          <strong>{toughest.name}</strong><em>{t(`they lead ${toughest.record.lost}–${toughest.record.won}`, `они ведут ${toughest.record.lost}–${toughest.record.won}`)}</em></span></li>}
      </ul>}
    </section>
  );
}

function MilestoneRow({ m, t }: { m: Milestone; t: T }) {
  return <li className="lc-milestone" data-testid={`lc-milestone-${m.id}`}>
    <div className="lc-row"><span><strong>{m.title}</strong><small>{m.target ? `${m.value}/${m.target}` : t(`${m.value} · every rung reached`, `${m.value} · все ступени пройдены`)}</small></span>
      {m.reached > 0 && <b className="lc-rungs" aria-label={t(`${m.reached} rungs reached`, `пройдено ступеней: ${m.reached}`)}>{'●'.repeat(m.reached)}</b>}</div>
    {m.target && <Meter value={m.value} max={m.target} label={m.title} />}
  </li>;
}

/** After the Crown: two optional long paths for the same athlete. No reset, no rewards. */
export function LegacyPaths({ state, ru, t, disabled, canPrepare, onPrepare }: {
  state: DeltaState; ru: boolean; t: T; disabled?: boolean;
  canPrepare?: (rival: string) => boolean; onPrepare?: (rival: string, keyboard: boolean) => void;
}) {
  const view = legacyPaths(state, ru);
  if (!view) return null;
  return (
    <section className="x2-card lc-legacy" data-testid="lc-legacy" aria-label={t('Your legacy', 'Ваше наследие')}>
      <span className="x2-eyebrow">{t('Your legacy · optional', 'Ваше наследие · по желанию')}</span>
      <h3 className="x2-h3">{t('Same athlete, no reset', 'Тот же спортсмен, без сброса')}</h3>
      <div className="lc-path" data-testid="lc-path-rivals">
        <h4><Swords size={14} aria-hidden="true" />{t('Rivalries at the Arena', 'Соперничества на Арене')}</h4>
        <ul>
          {view.rivals.map(r => {
            const won = r.record?.won ?? 0;
            const ready = !disabled && !r.champion && onPrepare && canPrepare?.(r.name);
            return <li key={r.name} className="lc-rival" data-testid={`lc-legacy-rival-${r.name}`}>
              <X3PairArt name={r.name} variant="chip" />
              <span className="lc-rival-body"><strong>{r.name}</strong>
                <small>{r.record ? t(`Recorded ${r.record.won}–${r.record.lost} · next: ${r.target} wins`, `Учтено ${r.record.won}–${r.record.lost} · дальше: ${r.target} побед`)
                  : t(`No recorded sets · next: ${r.target} win`, `Нет учтённых сетов · дальше: ${r.target} победа`)}</small>
                <Meter value={won} max={r.target} label={r.name} /></span>
              {ready && <button type="button" className="x2-btn is-small" data-testid={`lc-legacy-prepare-${r.name}`}
                onClick={event => onPrepare!(r.name, event.detail === 0)}>{t('Prepare', 'К матчу')}</button>}
            </li>;
          })}
        </ul>
      </div>
      <div className="lc-path" data-testid="lc-path-career">
        <h4><Trophy size={14} aria-hidden="true" />{t('Career ladder', 'Лестница карьеры')}</h4>
        <ul>{view.milestones.map(m => <MilestoneRow key={m.id} m={m} t={t} />)}</ul>
        <p className="x2-small" data-testid="lc-legacy-cups">{t(`Arena cups ${view.cups}/3 · cup objectives ${view.mastered}/3`, `Кубки Арены ${view.cups}/3 · цели кубков ${view.mastered}/3`)}</p>
      </div>
    </section>
  );
}

/** Result: what this set changed in the recorded head-to-head, plus a career rung if exactly reached. */
export function ResultHistoryLine({ state, rival, won, ru, titleWon = false }: { state: DeltaState; rival: string; won: boolean; ru: boolean; titleWon?: boolean }) {
  const history = resultHistory(state, rival, won, ru);
  const status = titleWon && won ? athleteStatus(state, ru) : undefined;
  if (!history && !status) return null;
  return <>
    {status && <p className="lc-result-status" data-testid="lc-result-status"><Trophy size={14} aria-hidden="true" />
      <span><small>{ru ? 'Новый статус' : 'New status'}</small><strong>{status.title}</strong></span></p>}
    {history && <p className="lc-result-history" data-testid="lc-result-history" data-kind={history.kind}>
      <Swords size={13} aria-hidden="true" /><span>{history.text}</span>
      {history.milestone && <b data-testid="lc-result-milestone">{history.milestone}</b>}
    </p>}
  </>;
}

/** One optional journal entry point after Play, plus earned sporting context. */
export function HomeCareerBrief({ state, ru, seen = 0, onOpen }: {
  state: DeltaState; ru: boolean; seen?: number; onOpen: () => void;
}) {
  if (state.draft || state.tour?.active) return null;
  const t = (en: string, local: string) => ru ? local : en;
  const chapters = livingStory(state, ru, true);
  const chapter = chapters.at(-1);
  if (!chapter) return null;
  const hook = openingHook(state, ru);
  const status = athleteStatus(state, ru);
  const { best, toughest } = rivalSignatures(state);
  const rivalry = [toughest, best].find(candidate => candidate && candidate.record.played > 1);
  return <aside className="lc-home-brief" data-testid="lc-home-brief" aria-label={t('Your story', 'Ваша история')}>
    {status && status.id !== 'newcomer' && <p className="lc-home-status" data-testid="lc-home-status">
      <Trophy aria-hidden="true" size={14} /><strong>{status.title}</strong>
    </p>}
    <button type="button" className="lc-pin" data-testid={hook ? 'lc-opening-pin' : 'lc-continue-pin'} onClick={onOpen}>
      <BookOpen size={18} aria-hidden="true" />
      <span className="lc-pin-line"><strong>{chapter.title}</strong>{hook && <small>{hook.line}</small>}</span>
      <span className="lc-pin-cta">{seen < chapters.length ? t('Read', 'Читать') : t('Journal', 'Дневник')}</span>
    </button>
    {rivalry && <p className="lc-home-rivalry" data-testid="lc-home-rivalry">
      <Swords aria-hidden="true" size={13} />
      <span>{t('Head-to-head', 'Личные встречи')} · <strong>{rivalry.name}</strong> · {rivalry.record.won}–{rivalry.record.lost}</span>
    </p>}
  </aside>;
}
