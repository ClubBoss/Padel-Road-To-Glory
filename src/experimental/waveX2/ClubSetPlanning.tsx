import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { pairsOf } from '../liveSettlement/threePairRoster';
import { X3PairArt } from '../waveX3/X3PairArt';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { recordedSets } from '../livingWorld7/worldModel';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { deltaFrontier, type DeltaState } from '../w19/deltaEngine';
import { matchIntent, styleTail, titleProgress, type T } from './waveX2Model';

export function clubSetChoices(state: DeltaState, postCrownLive = false) {
  const arenaQualifier = state.cleared === FRONTIERS.length;
  const club = arenaQualifier ? deltaFrontier(state) : FRONTIERS[state.cleared];
  const titleReady = titleProgress(state).ready;
  if (!club || state.draft || state.tour?.active ||
      (titleReady && ((arenaQualifier && !postCrownLive) || state.archive?.mode !== 'sport-stable' ||
        !Number.isSafeInteger(state.localWins) || !Number.isSafeInteger(state.matchSeq) || !Number.isSafeInteger(state.wins)))) return [];
  return (arenaQualifier ? club.ordinaryRivals : pairsOf(state, state.cleared)).filter(pair => {
    const intent = matchIntent(state, {kind:'ordinary', name:pair.name}, postCrownLive);
    if (!intent || intent.live !== !arenaQualifier || intent.champion || intent.arenaEvent ||
        intent.rivalName !== pair.name || intent.ordinaryName !== pair.name) return false;
    if (!titleReady) return true;
    if (arenaQualifier) return intent.postCrownOrdinaryLive === true;
    // An optional rivalry is supported memory, not the generic opponent list
    // and not an alternative title entitlement.
    const record = recordedSets(state, pair.name);
    return Boolean(record && record.played <= state.matchSeq && record.won <= state.wins && record.won <= record.lost);
  });
}

export function ClubSetPlanning({ state, ru, t, onChoose, notebook = false, postCrownLive = false }: {
  state: DeltaState;
  ru: boolean;
  t: T;
  postCrownLive?: boolean;
  notebook?: boolean;
  onChoose: (name: string, keyboard: boolean) => void;
}) {
  const choices = clubSetChoices(state, postCrownLive);
  const arenaQualifier = state.cleared === FRONTIERS.length;
  const titleReady = titleProgress(state).ready;
  const crownModes = arenaQualifier && postCrownLive && choices.some(pair =>
    matchIntent(state, { kind: 'ordinary', name: pair.name }, true)?.postCrownOrdinaryLive === true);
  const optionalRivalry = !arenaQualifier && titleReady;
  if (choices.length < (optionalRivalry ? 1 : 2)) return null;
  if (notebook && !ru) return <section className="cn-folio-choices" data-testid="wx-career-club-planning" data-mode={crownModes ? "live-or-quick" : arenaQualifier ? "quick" : "live"}
    data-optional-rivalry={optionalRivalry || undefined} aria-label="Opponent preparation">
    <h3>{optionalRivalry ? 'Rivals to revisit' : 'Choose your opponent'}</h3>
    {choices.map(pair => { const record = recordedSets(state, pair.name); return <button key={pair.name} type="button"
      aria-label={`Prepare against ${pair.name}`} onClick={e => onChoose(pair.name, e.detail === 0)}>
      <span className="cn-folio-face" aria-hidden="true"><X3PairArt variant="chip" name={pair.name} /></span>
      <span><strong>{pair.name}</strong><small>{record ? `${record.won}W · ${record.lost}L` : 'No recorded sets'} · {styleTail(pair.style, false)}</small></span><ChevronRight size={17} aria-hidden="true" />
    </button>; })}
    <small>{arenaQualifier && !crownModes ? 'Opens Quick setup' : 'Opens match setup'}</small>
  </section>;
  return <details className="x2-details clubhouse-club-set" data-testid="wx-career-club-planning" data-mode={crownModes ? "live-or-quick" : arenaQualifier ? "quick" : "live"}
    data-optional-rivalry={optionalRivalry || undefined}>
    <summary>{optionalRivalry ? t('Optional rival matches', 'Необязательные встречи с соперниками') : crownModes ? t(arenaCopy('Choose a post-Crown opponent'), 'Выбрать соперника после Короны') : arenaQualifier ? t('Choose an Arena qualifier · Quick', 'Выбрать соперника для отбора · быстрый сет')
      : t('Choose a club opponent', 'Выбрать клубного соперника')}<ChevronDown size={16} aria-hidden="true" /></summary>
    <div className="x2-details-body">
      <p className="x2-small">{optionalRivalry
        ? t('The title set stays available. Choose a rival to review setup, not to start a set.',
            'Матч за титул остаётся доступен. Выбор соперника откроет подготовку, но не начнёт сет.')
        : crownModes
        ? titleReady
          ? t('Choose a pair to open setup for Live or Quick.', 'Выбор пары откроет подготовку к Live или быстрому сету.')
          : t('Choose a pair for Live or Quick setup. A win in either mode counts toward Arena qualification.',
              'Выберите пару для Live или быстрого сета. Победа в любом режиме засчитывается в отборе на Арену.')
        : arenaQualifier
        ? t('A win against either pair counts toward opening Arena Cups. Choosing only opens Quick setup.',
            'Победа над любой из этих пар засчитывается в отборе на кубки арены. Выбор только открывает подготовку быстрого сета.')
        : t('A win against either pair counts toward the title set. Choosing only opens match setup.',
            'Победа над любой из этих пар приближает матч за титул. Выбор только открывает подготовку.')}</p>
      <ul>{choices.map(pair => {
        const record = recordedSets(state, pair.name);
        return <li key={pair.name}>
          <button className="x2-btn" type="button" onClick={event => onChoose(pair.name, event.detail === 0)}>
            <strong>{pair.name}</strong><span>{styleTail(pair.style, ru)}</span>
            {record ? <small>{optionalRivalry
              ? record.won === record.lost
                ? t(`Level in recorded sets: ${record.won}W–${record.lost}L`, `Равный счёт в учтённых сетах: ${record.won}В–${record.lost}П`)
                : t(`Trailing in recorded sets: ${record.won}W–${record.lost}L`, `Вы уступаете в учтённых сетах: ${record.won}В–${record.lost}П`)
              : t(`Recorded sets: ${record.won}W–${record.lost}L`, `Учтённые сеты: ${record.won}В–${record.lost}П`)}</small> : null}
          </button>
        </li>;
      })}</ul>
    </div>
  </details>;
}
