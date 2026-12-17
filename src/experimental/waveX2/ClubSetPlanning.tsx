import { ChevronDown } from 'lucide-react';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { matchIntent, styleTail, titleProgress, type T } from './waveX2Model';

export function clubSetChoices(state: DeltaState) {
  const club = FRONTIERS[state.cleared];
  if (!club || state.draft || state.tour?.active || titleProgress(state).ready) return [];
  return club.ordinaryRivals.filter(pair => {
    const intent = matchIntent(state, {kind:'ordinary', name:pair.name});
    return intent?.live && !intent.champion && intent.rivalName === pair.name;
  });
}

export function ClubSetPlanning({ state, ru, t, onChoose }: {
  state: DeltaState;
  ru: boolean;
  t: T;
  onChoose: (name: string, keyboard: boolean) => void;
}) {
  const choices = clubSetChoices(state);
  if (choices.length < 2) return null;
  return <details className="x2-details clubhouse-club-set" data-testid="wx-career-club-planning">
    <summary>{t('Choose a club opponent', 'Выбрать клубного соперника')}<ChevronDown size={16} aria-hidden="true" /></summary>
    <div className="x2-details-body">
      <p className="x2-small">{t('A win against either pair counts toward the title set. Choosing only opens match setup.',
        'Победа над любой из этих пар приближает матч за титул. Выбор только открывает подготовку.')}</p>
      <ul>{choices.map(pair => {
        const record = state.world?.rivals[pair.name];
        return <li key={pair.name}>
          <button className="x2-btn" type="button" onClick={event => onChoose(pair.name, event.detail === 0)}>
            <strong>{pair.name}</strong><span>{styleTail(pair.style, ru)}</span>
            {record?.played ? <small>{t(`Recorded sets: ${record.won}W–${record.played - record.won}L`,
              `Учтённые сеты: ${record.won}В–${record.played - record.won}П`)}</small> : null}
          </button>
        </li>;
      })}</ul>
    </div>
  </details>;
}
