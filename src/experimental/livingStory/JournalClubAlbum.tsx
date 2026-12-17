import { useState } from 'react';
import { Trophy } from 'lucide-react';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { getRivalProfile } from '../../core/match/rivalProfiles';
import { RivalPairPortrait } from '../../ui/components/RivalPairPortrait';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { resolvePartnerPortrait } from '../waveX/waveXAssets';
import { earlierRivalries } from '../waveX2/earlierRivalries';
import { venueName } from '../waveX2/waveX2Model';

export function JournalClubAlbum({ state, ru }: {state: DeltaState; ru: boolean}) {
  const t = (en: string, russian: string) => ru ? russian : en;
  const [selected, select] = useState<string>();
  const index = state.cleared - 1;
  const club = Number.isSafeInteger(index) && index >= 0 ? FRONTIERS[index] : undefined;
  if (!club) return null;
  const venue = venueName(club.name, ru);
  const crew = Object.values(PARTNERS_CATALOG).flatMap(partner => {
    const played = state.athlete.story.pairHistory?.[partner.id]?.played;
    return typeof played === 'number' && Number.isSafeInteger(played) && played > 0 ? [{partner, played}] : [];
  });
  const rivals = earlierRivalries(state, ru).filter(rival => rival.venue === venue);
  const tabs = [
    ...crew.map(({partner, played}) => ({
      id: partner.id, name: partner.name,
      image: <CareerArtImg src={resolvePartnerPortrait(partner.id)} width={56} height={56} fallback={<span aria-hidden="true">{partner.name[0]}</span>} />,
      title: partner.id === state.athlete.selectedPartnerId ? t('Current regular partner', 'Ваш постоянный напарник')
        : t('Former or trial partner', 'Бывший или пробный напарник'),
      record: t(`Sets together across your career: ${played}`, `Совместных сетов за карьеру: ${played}`),
    })),
    ...rivals.map(rival => ({
      id: rival.name, name:rival.name,
      image: <RivalPairPortrait profile={getRivalProfile(rival.name)} size="lg" />,
      title: t('Recorded opponents at this club', 'Соперники по записям этого клуба'),
      record: t(`Recorded sets: ${rival.played}`, `Сетов в записях: ${rival.played}`),
    })),
  ];
  const person = tabs.find(item => item.id === selected) ?? tabs[0];
  return <details className="journal-club-album" data-testid="journal-club-album">
    <summary><CareerArtImg src={DUET_CLUB_EMBLEMS[index]!} width={36} height={36} fallback={<Trophy size={18} aria-hidden="true" />} />
      <span><strong>{t('Club album', 'Альбом клуба')}</strong><small>{venue} · {t('Title earned', 'Титул взят')}</small></span>
    </summary>
    {person && <>
      <div className="journal-album-choices" role="group" aria-label={t('People in your record', 'Люди в вашей истории')}>
        {tabs.map(item => <button key={item.id} type="button" aria-pressed={person.id === item.id}
          onClick={() => select(item.id)}>{item.name}</button>)}
      </div>
      <figure aria-live="polite">{person.image}<figcaption>
        <small>{person.title}</small><strong>{person.name}</strong><span>{person.record}</span>
      </figcaption></figure>
    </>}
  </details>;
}
