import { courtPairNames, firstCourtName } from './courtLife';
import { HeroFace } from '../heroLook/HeroFace';
import { resolveX3PairArt } from '../waveX3/waveX3Assets';
import { frozenCourtPartner } from './frozenCourtBrief';
import { rankedCourtPresentation } from './rankedCourtPresentation';
import { ordinaryCourtVenue } from './ordinaryCourtVenue';
import type { LoadedSetup } from './careerSetup';
import type { LiveAthleteIdentity } from './liveAthleteIdentity';

type T = (en:string,ru:string)=>string;

/** Use only the roster that actually entered ordinary Unified Live. No
 * representative portrait for an unverified partner or unknown rival. */
export function frozenCourtCast(eligible:boolean,loaded:LoadedSetup|null|undefined,identity?:LiveAthleteIdentity) {
  if (!eligible || loaded?.source!=='career' || loaded.setup.unifiedAlphaV1!==1 ||
      !ordinaryCourtVenue(true,loaded.setup)) return;
  const partner=frozenCourtPartner(true,loaded);
  const hero=loaded.setup.athletes[0];
  const rival=loaded.setup.rivalName;
  if (!partner || hero?.id!=='hero' || !hero.name || loaded.setup.athletes[2]?.name!==rival ||
      loaded.setup.athletes[3]?.name!==rival) return;
  const art=resolveX3PairArt(rival,true,true,true);
  if (art.kind!=='busts') return;
  return {hero:identity?.name ?? hero.name, partner, rival, art};
}

/** Generated pairs use neutral initials, never another authored athlete's portrait. */
export function frozenRankedCourtCast(eligible:boolean,loaded:LoadedSetup|null|undefined,identity?:LiveAthleteIdentity){
  if(!eligible||loaded?.source!=='career'||!rankedCourtPresentation(true,loaded.setup)?.generated)return;
  const partner=frozenCourtPartner(true,loaded),hero=loaded.setup.athletes[0];
  const profile=loaded.setup.worldCourtV1;
  if(!partner||!hero||hero.id!=='hero'||!hero.name||!profile)return;
  const initials=profile.name.split(' & ').map(name=>name.trim().charAt(0).toUpperCase()).join('');
  return {hero:identity?.name??hero.name,partner,rival:profile.name,art:{kind:'crest' as const,initials}};
}

/** Visible only on the optional tactical break or the actual terminal set.
 * Portraits are identity art, not an inferred emotional pose; the earned
 * outcome accent comes from the settled court winner. */
export function FrozenCourtCast({cast,winner,t,shortNames}:{cast:NonNullable<ReturnType<typeof frozenCourtCast>|ReturnType<typeof frozenRankedCourtCast>>;winner?:'near'|'far';t:T;shortNames?:boolean}) {
  const display = (name: string) => shortNames ? firstCourtName(name) : name;
  const own = `${display(cast.hero)} & ${display(cast.partner.name)}`;
  const rival = shortNames ? courtPairNames(cast.rival) : cast.rival;
  return <span className="live-frozen-cast" data-testid="live-frozen-cast" data-winner={winner}
    role="group" aria-label={t('Actual match participants','Участники текущего матча')}>
    <span className="live-frozen-cast-side" data-side="near" title={own}>
      <span className="live-frozen-cast-art" aria-hidden="true">
        <HeroFace alt="" width={25} height={25}/>
        <img src={cast.partner.src} alt="" width={25} height={25}/>
      </span>
      <span className="live-frozen-cast-name">{own}</span>
    </span>
    <span className="live-frozen-cast-vs" aria-hidden="true">×</span>
    <span className="live-frozen-cast-side" data-side="far" title={rival}>
      <span className="live-frozen-cast-art" aria-hidden="true">
        {cast.art.kind==='busts'?<><img src={cast.art.thumbA} alt="" width={25} height={25}/><img src={cast.art.thumbB} alt="" width={25} height={25}/></>:
          <span className="live-ranked-rival-crest" data-testid="live-ranked-rival-crest">{cast.art.initials}</span>}
      </span>
      <span className="live-frozen-cast-name">{rival}</span>
    </span>
  </span>;
}
