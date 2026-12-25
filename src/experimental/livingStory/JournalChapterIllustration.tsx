import { faceArt } from '../careerWorld/careerArt';
import { BookOpen, Trophy } from 'lucide-react';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import { visualWorldClubTrophy } from '../visualWorld/visualWorldAssets';
import { V6WorldArt } from '../w19/visual/V6WorldArt';
import { DELTA_ARENA_EVENTS, deltaChapterCount, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { ARENA_NAMES, venueName } from '../waveX2/waveX2Model';
import { resolvePartnerPortrait } from '../waveX/waveXAssets';
import { resolveX3PairArt } from '../waveX3/waveX3Assets';

const CLUBS=[0,0,1,2,3,3,3] as const;
type Person={name:string;ru:string;src?:string;coach?:true};
const RUSSIAN:Readonly<Record<string,string>>={Mia:'Миа',Leo:'Лео',Helena:'Хелена',Marco:'Марко'};
const pair=(name:string):Person[]=>{
  const art=resolveX3PairArt(name,true,true,true);
  return art.kind==='busts'?[{name:art.nameA,ru:RUSSIAN[art.nameA] ?? art.nameA,src:art.thumbA},{name:art.nameB,ru:RUSSIAN[art.nameB] ?? art.nameB,src:art.thumbB}]:[];
};
const ELENA:Person={name:'Coach Elena',ru:'Тренер Елена',coach:true};
const SOFIA:Person={name:'Sofia',ru:'София',src:resolvePartnerPortrait('partner_sofia')};
const LUCAS:Person={name:'Lucas',ru:'Лукас',src:resolvePartnerPortrait('partner_lucas')};
const MATEO:Person={name:'Mateo',ru:'Матео',src:resolvePartnerPortrait('partner_mateo')};
const NORA:Person={name:'Nora',ru:'Нора',src:faceArt('Nora','/assets/max-art/nora.webp')};
const PEOPLE:readonly Person[][]=[
  [ELENA], [NORA,...pair('Mia & Leo')], [SOFIA], [LUCAS,ELENA],
  pair('Helena & Marco'), [...pair('Helena & Marco'),ELENA], [MATEO,SOFIA],
];

/** An illustrated reader's postcard, not a claim of a captured match or
 * newly generated scene. Every person appears in that chapter's canon.
 * The original Coach Elena crop is deliberately distinct from the Coastal
 * rival of the same name. Earned trophies must also exist in the live save. */
export function JournalChapterIllustration({state,chapter,ru}:{state:DeltaState;chapter:number;ru:boolean}) {
  if(!Number.isInteger(chapter)||chapter<0||chapter>=deltaChapterCount(state)) return null;
  const club=CLUBS[chapter], people=PEOPLE[chapter];
  if(club===undefined||!people) return null;
  const src=duetMatchdayBackdrop(club,true);
  const venue=venueName(FRONTIERS[club]!.name,ru);
  const earnedClub=chapter>=2 && chapter<=5 && state.cleared>=chapter-1 ? chapter-2 : undefined;
  const trophy=earnedClub===undefined?undefined:visualWorldClubTrophy(earnedClub);
  const medals=chapter===6?DELTA_ARENA_EVENTS.filter(event=>state.arenaMedals?.includes(event)):[];
  return <figure className="journal-chapter-postcard" data-testid="journal-chapter-postcard" data-chapter={chapter} data-club={club} aria-label={ru?'Иллюстрация главы':'Chapter illustration'}>
    <div className="journal-postcard-stage" data-testid="mw2-journal-venue">
      {src && <CareerArtImg className="journal-postcard-venue-art" src={src} alt="" width={320} height={120} decoding="async" fallback={null}/>}
      <div className="journal-postcard-label"><BookOpen size={13} aria-hidden="true"/><span>{venue}</span></div>
      {trophy && <span className="journal-postcard-trophy" data-testid="journal-chapter-earned-trophy"
        title={venueName(FRONTIERS[earnedClub!]!.name,ru)}>
        <CareerArtImg src={trophy} width={46} height={46} alt={ru?'Завоёванный титул':'Earned club title'} decoding="async" fallback={<Trophy size={22} aria-hidden="true"/>}/>
      </span>}
      {medals.length>0 && <span className="journal-postcard-trophy journal-postcard-medals">
        {medals.map(event=><CareerArtImg key={event} src={DUET_CUP_MEDALS[event]} width={31} height={31}
          alt={ARENA_NAMES[ru?'ru':'en'][event]} data-testid={`journal-chapter-medal-${event}`} decoding="async" fallback={<Trophy size={16} aria-hidden="true"/>}/>)}
      </span>}
    </div>
    <div className="journal-postcard-people" role="group" aria-label={ru?'Герои главы':'People in this chapter'}>
      {people.map(person=><div className="journal-postcard-person" key={person.name}>
        {person.coach ? <V6WorldArt kind="elena" className="journal-postcard-avatar" />
          : <CareerArtImg className="journal-postcard-avatar" src={person.src!} alt="" width={40} height={40}
            decoding="async" fallback={<span className="journal-postcard-avatar" aria-hidden="true">{person.name[0]}</span>}/>}
        <span>{ru?person.ru:person.name}</span>
      </div>)}
    </div>
  </figure>;
}
