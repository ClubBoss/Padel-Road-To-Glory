import { Activity, BookOpen, CircleDot } from 'lucide-react';
import { ClubDiorama, HomeDiorama } from '../v10e/ProductWorld';
import type { PrimaryAxisId } from '../../core/types';
import type { FrameId } from '../v10b/catalog';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { heroArt, type AthletePose } from '../../game/assets/livingAthleteArt';
import { V6WorldArt } from './visual/V6WorldArt';
import { RoomPlate, type ArtDirection, type ArtKit } from '../bplus/ArtSlice';
import { MasterclassAthlete } from './visual/MasterclassAthlete';
import type { RacketSpecs } from '../../core/types';

// Original Delta room composition. Furniture sprites are the project's existing
// code-authored club-furniture assets; no donor art or external dependencies.
function DeltaRoom({ tier, titles }: { tier: number; titles: number }) {
  return <svg data-testid="delta-room-art" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
    <defs>
      <pattern id="delta-plaster" width="24" height="16" patternUnits="userSpaceOnUse">
        <rect width="24" height="16" fill="#71504c"/><path d="M2 3h8v1H2zm15 9h5v1h-5z" fill="#805a50"/><path d="M3 13h4v1H3zM18 2h3v1h-3z" fill="#664641"/>
      </pattern>
      <pattern id="delta-floor" width="48" height="12" patternUnits="userSpaceOnUse">
        <rect width="48" height="12" fill="#7d5941"/><path d="M0 0h48v1H0zM24 0h1v6h-1zM0 6h48v1H0zM12 6h1v6h-1z" fill="#4b3937"/><path d="M2 2h18v1H2zM28 8h16v1H28z" fill="#a27850"/>
      </pattern>
    </defs>
    <rect width="320" height="180" fill="#362b34"/>
    <rect x="5" y="4" width="310" height="117" fill="url(#delta-plaster)"/>
    <path d="M5 4h310v8H5zM5 111h310v10H5z" fill="#49383a"/>
    <path d="M5 114h310v2H5z" fill="#bd8b60"/>
    <rect x="0" y="121" width="320" height="59" fill="url(#delta-floor)"/>
    <path d="M0 121h320v4H0z" fill="#392e36"/>
    <rect x="190" y="17" width="101" height="76" fill="#3a3038"/>
    <rect x="194" y="21" width="93" height="67" fill="#324e65"/>
    <path d="M194 46h93v42h-93z" fill="#546f7a"/>
    <path d="M194 70h18V55h15v33h11V63h18v25h31V75h-10V60h-15V51h-8V39h-8v12h-9v14h-12V45h-9V58h-22z" fill="#263d4d"/>
    <g fill="#d7b16a" opacity=".8"><rect x="218" y="59" width="3" height="4"/><rect x="248" y="68" width="3" height="4"/><rect x="266" y="64" width="3" height="4"/><rect x="271" y="75" width="3" height="4"/></g>
    <path d="M195 21h91v2h-91zM239 21h4v67h-4zM194 54h93v4h-93z" fill="#a88062"/>
    <rect x="188" y="89" width="106" height="5" fill="#b88b66"/>
    {/* Window light hits the room in the same warm palette as the sporting venues. */}
    <path d="M202 122h73l26 55h-83z" fill="#d4ac76" opacity=".14"/>
    <path d="M242 123h4l25 55h-4z" fill="#423c42" opacity=".22"/>
    <path d="M12 14h70v3H12zM12 17h2v104h-2z" fill="#916e5b" opacity=".8"/>
    <path d="M16 96h13v2H16zM43 22h9v1h-9zM150 35h8v1h-8z" fill="#a48067" opacity=".8"/>
    <path d="M194 18h6v70h-6zM283 18h5v70h-5z" fill="#985f50" opacity=".8"/>
    <path d="M183 13h115v4H183z" fill="#392e38"/>
    <path d="M184 17h10v67h-10zM288 17h9v67h-9z" fill="#b57557"/>
    {/* Environmental storytelling: patched plaster, a small practice calendar and a folded kit. */}
    <path d="M71 21h37v26H71z" fill="#47363a"/><path d="M73 23h33v22H73z" fill="#d0bd96"/>
    <path d="M73 23h33v5H73z" fill="#aa6b52"/><path d="M77 32h24M77 36h24M77 40h24M83 29v14M89 29v14M95 29v14" stroke="#897a65" strokeWidth=".7"/>
    <path d="M90 36h5v4h-5z" fill="#537975"/>
    <path d="M15 105h39v4H15zM17 102h30v3H17z" fill="#a17e68" opacity=".5"/>
    <rect x="21" y="30" width="45" height="56" fill="#392e38"/>
    <rect x="24" y="33" width="39" height="50" fill="#d0ad77"/>
    <rect x="28" y="37" width="31" height="31" fill="#3d6b69"/>
    <path d="M31 65l6-23h12l7 23H31zm2-10h20m-9-13v23" fill="none" stroke="#b8d3b8" strokeWidth="1.5"/>
    <path d="M31 73h25v2H31zm5 4h15v2H36z" fill="#6c5144"/>
    <rect x="80" y="80" width="84" height="4" fill="#352b34"/>
    <rect x="82" y="76" width="80" height="4" fill="#aa7954"/>
    <rect x="90" y="68" width="17" height="8" fill="#514c57"/>
    <rect x="92" y="66" width="14" height="2" fill="#bfa58a"/>
    <rect x="111" y="71" width="19" height="5" fill="#8c9b85"/>
    {Array.from({ length: Math.min(4, titles) }, (_, i) => <g key={i} transform={`translate(${82+i*19} 54)`}><path d="M4 1h12v4h3v6h-5v4h-4v4h5v3H4v-3h5v-4H5v-4H1V5h3z" fill="#e8b65e"/><path d="M6 3h3v8H6z" fill="#f8dc8a"/></g>)}
    <rect x="116" y="135" width="93" height="29" fill="#443d46"/>
    <path d="M118 137h89v25h-89z" fill="#496a6b"/><path d="M122 141h81v17h-81z" fill="#648582"/><path d="M129 144h68v11h-68z" fill="#496a6b"/>
    <image href="/assets/club-furniture/bed_t1.png" x="5" y="87" width="109" height="76" style={{ imageRendering: 'pixelated' }}/>
    <image href={tier ? '/assets/club-furniture/desk_t2.png' : '/assets/club-furniture/desk_t1.png'} x="208" y="87" width="107" height="76" style={{ imageRendering: 'pixelated' }}/>
    {tier > 0 && <image href="/assets/club-furniture/pc_t1.png" x="243" y="77" width="44" height="42" style={{ imageRendering: 'pixelated' }}/>}
    <image href={tier ? '/assets/club-furniture/chair_t2.png' : '/assets/club-furniture/chair_t1.png'} x="225" y="126" width="40" height="47" style={{ imageRendering: 'pixelated' }}/>
    <g transform="translate(118 102)">
      <path d="M0 11h21v19H0zM5 6h11v5h-3V8H8v3H5z" fill="#302e38"/>
      <path d="M2 13h17v14H2z" fill={tier ? '#5c8785' : '#706252'}/>
      <path d="M3 17h15v2H3zM10 13h2v14h-2z" fill="#b4a283"/>
      <path d="M1 28h5v3H1zM16 28h5v3h-5z" fill="#242b34"/>
    </g>
    {tier === 0 ? <g><path d="M14 166h28v5H14zM17 162h18v4H17z" fill="#a8987d"/><path d="M18 164h14v1H18z" fill="#76695b"/></g> :
      <g><path d="M298 97h7v17h-7zM287 110h23v4h-23z" fill="#614a40"/><path d="M286 89h24l-5 13h-14z" fill="#d8ac68"/><path d="M289 92h18l-3 7h-12z" fill="#f5d08a"/></g>}
    <path d="M166 110l9-18 3 1-9 19z" fill="#b89a75"/><ellipse cx="179" cy="89" rx="6" ry="9" transform="rotate(28 179 89)" fill="#d8ad70" stroke="#302e38" strokeWidth="2"/><g fill="#4f6668">{[[-2,-3],[1,-2],[-3,0],[0,1],[3,0],[-1,4]].map(([x,y],i)=><circle key={i} cx={179+x!} cy={89+y!} r=".8"/>)}</g>
  </svg>;
}

// Furnish the original higher-tier room plates instead of discarding them.
// All added props are original geometry or existing approved furniture.
function FurnishedPlate({ tier, titles }: { tier: number; titles: number }) {
  return <svg aria-hidden="true" data-testid="delta-furnished-plate" className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">
    <g shapeRendering="crispEdges">
      <ellipse cx="156" cy="151" rx="95" ry="12" fill="#281f28" opacity=".45"/>
      <path d="M77 130h161l15 34H58z" fill={tier === 3 ? '#6d4840' : '#466565'} opacity=".92"/>
      <path d="M81 134h152l10 25H69z" fill={tier === 3 ? '#a16b51' : '#72928a'}/>
      <path d="M87 138h140l7 17H78z" fill={tier === 3 ? '#704a43' : '#496d6b'}/>
      <path d="M205 102h78l23 56h-89z" fill="#e0bb7d" opacity=".13"/>
      <rect x="99" y="43" width="114" height="45" fill="#293a43" opacity=".68"/>
      <path d="M99 43h114v2H99zM99 85h114v3H99zM99 43h2v45h-2zM211 43h2v45h-2z" fill="#b8946b"/>
      <rect x="103" y="78" width="105" height="5" fill="#392e38"/>
      <rect x="105" y="74" width="101" height="4" fill="#b88b66"/>
      {Array.from({length:Math.min(titles,4)},(_,i)=><g key={i} transform={`translate(${110+i*23} 52)`}><path d="M4 1h12v4h3v6h-5v4h-4v4h5v3H4v-3h5v-4H5v-4H1V5h3z" fill="#e7b45d"/><path d="M6 3h3v8H6z" fill="#ffe39a"/></g>)}
      <image href="/assets/club-furniture/bed_t2.png" x="4" y="82" width="112" height="79" style={{imageRendering:'pixelated'}}/>
      <image href="/assets/club-furniture/desk_t2.png" x="198" y="84" width="116" height="82" style={{imageRendering:'pixelated'}}/>
      <image href="/assets/club-furniture/pc_t2.png" x="237" y="71" width="49" height="42" style={{imageRendering:'pixelated'}}/>
      <image href="/assets/club-furniture/chair_t2.png" x="216" y="124" width="39" height="47" style={{imageRendering:'pixelated'}}/>
      <g transform="translate(179 108)"><path d="M0 8h17v22H0z" fill="#303d45"/><path d="M2 10h13v16H2z" fill="#638d83"/><path d="M5 5h7v3H5zM3 18h11v2H3z" fill="#d8b877"/></g>
      {tier === 3 && <image href="/assets/club-furniture/decor_t2.png" x="121" y="93" width="51" height="44" style={{imageRendering:'pixelated'}}/>}
    </g>
  </svg>;
}

function WorkshopProps({ level, fitting, edition }: { level: number; fitting: boolean; edition: 'original' | 'placement' | 'overhead' }) {
  const frameColor = edition === 'placement' ? '#5a9c91' : edition === 'overhead' ? '#be7957' : level >= 5 ? '#4b8986' : '#8b777a';
  return <svg aria-hidden="true" data-testid="delta-workbench-art" className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
    {/* The actual equipped frame is set on the bench, separate from display stock. */}
    <g transform="translate(42 137) rotate(60)">
      <path d="M-3 12h6v21h-6z" fill="#e2c6a3" stroke="#302e38" strokeWidth="2"/>
      <ellipse rx="12" ry="17" fill={frameColor} stroke="#302e38" strokeWidth="3"/>
      <g fill="#c5d5c1">{[-9,-3,3,9].flatMap(y=>[-5,0,5].map(x=><circle key={x+':'+y} cx={x} cy={y} r="1.1"/>))}</g>
      {level >= 5 && <path d="M-8 -13h3v8h-3z" fill="#e7bf79"/>}
      {level >= 10 && <path d="M5 -13h3v8H5z" fill="#e7bf79"/>}
    </g>
    {fitting && <g><rect x="66" y="132" width="40" height="17" rx="2" fill="#142a31"/><path d="M70 136h32v9H70z" fill="#cba45b"/><path d="M74 139h24v3H74z" fill="#29454c"/></g>}
  </svg>;
}

function CourtProps({ venue, drill }: { venue: 'municipal' | 'coastal' | 'arena'; drill?: 'power' | 'agility' | 'control' }) {
  const accent = venue === 'arena' ? '#e4bf72' : venue === 'coastal' ? '#7cb6c8' : '#83b29c';
  return <svg aria-hidden="true" data-testid="delta-club-props" className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
    <rect x="9" y="9" width="99" height="20" fill="#243139" stroke={accent} strokeWidth="1"/>
    <path d="M15 14h12v10H15zm2 2h8v6h-8zM20 14v10" stroke={accent} fill="none" strokeWidth="1.5"/>
    <path d="M32 15h63v2H32zm0 5h42v2H32z" fill={accent}/>
    <g transform="translate(10 120)"><ellipse cx="25" cy="31" rx="24" ry="5" fill="#172a31" opacity=".6"/>
      <path d="M5 8h39v7H5zm4 7h4v17H9zm27 0h4v17h-4z" fill="#2e333c"/>
      <path d="M2 4h45v7H2z" fill="#b58a60"/><path d="M8 2h23v5H8z" fill="#547477"/>
      <path d="M15 0h10v2H15z" fill="#b8d6c4"/>
    </g>
    <g transform="translate(252 122)">
      <path d="M0 4h28l-3 24H3z" fill="#20343b" stroke={accent} strokeWidth="1"/>
      <path d="M5 8h18M6 13h16M7 18h14M8 23h12M7 7l2 19M14 7v19M21 7l-2 19" stroke={accent} strokeWidth=".7" opacity=".75"/>
      {[6,13,20].map((x,i)=><circle key={x} cx={x} cy={i===1?4:6} r="3" fill="#d5e77d"/>)}
    </g>
    {drill && <g data-testid="delta-drill-props">
      {drill === 'agility' ? [0,1,2,3].map(i=><path key={i} d={`M${120+i*24} 139l5 -10 5 10z`} fill="#e5a34f"/>) :
       drill === 'power' ? <g><rect x="125" y="139" width="47" height="4" fill="#b9c4b8"/><rect x="125" y="133" width="9" height="15" fill="#343940"/><rect x="163" y="133" width="9" height="15" fill="#343940"/></g> :
       <g><rect x="125" y="129" width="31" height="23" fill="#263b41" stroke="#b9cfaa"/><path d="M128 132h25v17h-25zM140 132v17" stroke="#e5ba73" fill="none"/><circle cx="170" cy="146" r="3" fill="#d4ee69"/></g>}
    </g>}
  </svg>;
}

// Normalized points from the Stage 1 brief and Stage 2 housing manifests.
const PREMIUM_ROOMS = [
  { athlete: [54, 76], kit: [43, 62], desk: [72, 49], train: [35, 83] },
  { athlete: [54, 76], kit: [43, 62], desk: [72, 49], train: [35, 83] },
  { athlete: [59, 76], kit: [44, 68], desk: [46, 43], train: [36, 83] },
  { athlete: [54, 75.5], kit: [46, 68], desk: [79, 58], train: [36, 82] },
] as const;
const roomPoint = ([x,y]: readonly [number, number]) => ({ left: x + '%', top: y + '%' });

export function DeltaLocation({ art, title, detail, kit, pose, children, homeTier, titles = 0, premiumHero, earnedGear, workshopLevel, workshopTuning, fitting = false, workshopEdition = 'original', venue, drill, racketStyle, championShirt, homeInteractions, trainingGear, homeFrame, product=false, clubIndex, artDirection, visualKit, livingWorld=false, roomVariant, roomDisclaimer, modularShop }: {
  artDirection?:ArtDirection; visualKit?:ArtKit; livingWorld?:boolean; roomVariant?:'control'|'small'|'large'|'canonical'; roomDisclaimer?:string;
  art: string;
  title: string;
  detail: string;
  kit: number;
  pose: AthletePose;
  children?: ReactNode;
  homeTier?: number;
  titles?: number;
  workshopLevel?: number;
  workshopTuning?: number;
  fitting?: boolean;
  workshopEdition?: 'original' | 'placement' | 'overhead';
  venue?: 'municipal' | 'coastal' | 'arena';
  drill?: 'power' | 'agility' | 'control';
  racketStyle?: RacketSpecs['visualStyle'];
  championShirt?: boolean;
  trainingGear?: PrimaryAxisId[];
  homeFrame?: FrameId;
  product?: boolean;
  clubIndex?: number;
  premiumHero?: boolean;
  modularShop?: boolean;
  earnedGear?: number;
  homeInteractions?: { train?: () => void; trainLabel?: string; desk?: () => void; kit: () => void; deskLabel: string; kitLabel: string };
}) {
  const primaryPose: AthletePose = drill === 'power' ? 'lift' : workshopLevel !== undefined ? 'work_reach' : pose;
  const alternate: AthletePose = drill === 'power' ? 'lift_high' : drill === 'agility' ? 'run_stride' : drill === 'control' ? 'volley' : workshopLevel !== undefined ? 'work_reach' : pose === 'study' ? 'study' : pose === 'ready' ? 'step' : 'breathe';
  // Feedback reflects an observed increase in caller-owned progression only.
  // Mounting an existing career, changing tabs, or a cancelled fitting does not award anything.
  const previous = useRef({ homeTier, workshopLevel, workshopTuning, workshopEdition, titles });
  const [earned, setEarned] = useState<{ sequence: number; tone: 'routine' | 'milestone' } | null>(null);
  useEffect(() => {
    const old = previous.current;
    previous.current = { homeTier, workshopLevel, workshopTuning, workshopEdition, titles };
    const homeUpgrade = homeTier !== undefined && old.homeTier !== undefined && homeTier > old.homeTier;
    const titleEarned = homeTier !== undefined && old.homeTier !== undefined && titles > old.titles;
    const tuning = workshopLevel !== undefined && old.workshopLevel !== undefined && workshopLevel > old.workshopLevel;
    const carbonTuning = workshopEdition !== 'original' && workshopEdition === old.workshopEdition && workshopTuning !== undefined && old.workshopTuning !== undefined && workshopTuning > old.workshopTuning;
    if (homeUpgrade || titleEarned || tuning || carbonTuning) {
      setEarned(current => ({ sequence: (current?.sequence ?? 0) + 1, tone: homeUpgrade || titleEarned ? 'milestone' : 'routine' }));
    }
  }, [homeTier, workshopLevel, workshopTuning, workshopEdition, titles]);
  const furnished = homeTier !== undefined && homeTier < 2;
  const advancedRoom = homeTier !== undefined && homeTier >= 2;
  const premiumRoom = premiumHero && homeTier !== undefined ? PREMIUM_ROOMS[homeTier] : undefined;
  if (livingWorld && premiumRoom && homeInteractions) return <section className="living-world-room padel-panel rounded-xl" data-testid="living-world-room" data-housing={homeTier} data-titles={titles}>
    <header className="living-world-caption"><h2>{title}</h2><p>{detail}</p>{children}</header>
    <div className="pc-home-square">
      <img src={'/assets/unified-career/room-' + homeTier + '.webp'} data-testid="living-world-room-art" alt="" width="900" height="900" />
      <img src="/assets/unified-career/alex-home.webp" alt="" className="pc-home-athlete" style={roomPoint(premiumRoom.athlete)} />
      <button type="button" data-testid="living-home-kit-anchor" className="pc-home-anchor" style={roomPoint(premiumRoom.kit)} aria-label={homeInteractions.kitLabel} title={homeInteractions.kitLabel} onClick={homeInteractions.kit}><CircleDot size={16} aria-hidden="true"/></button>
      {homeInteractions.train && <button type="button" data-testid="v10c-train-anchor" className="pc-home-anchor" style={roomPoint(premiumRoom.train)} aria-label={homeInteractions.trainLabel} title={homeInteractions.trainLabel} onClick={homeInteractions.train}><Activity size={16} aria-hidden="true"/></button>}
      {homeInteractions.desk && <button type="button" data-testid="living-home-desk-anchor" className="pc-home-anchor" style={roomPoint(premiumRoom.desk)} aria-label={homeInteractions.deskLabel} title={homeInteractions.deskLabel} onClick={homeInteractions.desk}><BookOpen size={16} aria-hidden="true"/></button>}
    </div>
    {(titles > 0 || (earnedGear ?? 0) > 0) && <ul className="pc-room-earned" data-testid="premium-room-earned" aria-hidden="true">{Array.from({ length: Math.min(4, titles) }, (_, i) => <li key={i} className="pc-cup" />)}{(earnedGear ?? 0) > 0 && <li className="pc-room-gear">{earnedGear}/6</li>}</ul>}
  </section>;
  if (modularShop) return <section className="pc-shop-scene padel-panel rounded-xl">
    <header className="living-world-caption"><h2>{title}</h2><p>{detail}</p></header>
    <div>
      <img src={art} alt="" width="960" height="746" />
      <img src="/assets/unified-career/alex-home.webp" alt="" className="pc-shop-athlete" />
    </div>
  </section>;
  const newRoom=livingWorld&&homeTier===0&&titles===0&&!trainingGear?.length&&!visualKit?.artLoadout.racket&&(!homeFrame||homeFrame==='borrowed')&&homeInteractions;
  if(newRoom) return <section className="living-world-room padel-panel rounded-xl" data-testid="living-world-room" data-housing={homeTier} data-titles={titles} data-room-variant={roomVariant}>
    <header className="living-world-caption"><h2>{title}</h2><p>{detail}</p>{children}</header>
    <div className="living-world-canvas">
      <img src={roomVariant==='canonical'?'/assets/canonical-home/Padel_Canonical_Home_PR69_Master_1254.png':roomVariant&&roomVariant!=='control'?'/assets/premium-diorama/room-shared.jpg':'/assets/living-world/borrowed-room.svg'} data-testid="living-world-room-art" alt="" className="living-world-plate"/>
      <svg aria-hidden="true" data-testid="masterclass-location-athlete" viewBox="-28 -54 56 58" className="living-world-athlete">
        <ellipse cx="0" cy="1" rx="17" ry="2.5" fill="#151f29" opacity=".6"/>
        <MasterclassAthlete athlete={heroArt(artDirection?1:kit)} {...visualKit} artDirection={artDirection} pose={primaryPose} racketStyle={racketStyle} championShirt={championShirt} className="masterclass-pose-primary"/>
        <MasterclassAthlete athlete={heroArt(artDirection?1:kit)} {...visualKit} artDirection={artDirection} pose={alternate} phase="b" racketStyle={racketStyle} championShirt={championShirt} className="masterclass-pose-alternate"/>
      </svg>
      <div className="living-world-anchors" data-testid="living-home-anchors">
        <button type="button" data-testid="living-home-kit-anchor" className="living-world-anchor living-world-kit" aria-label={homeInteractions.kitLabel} title={homeInteractions.kitLabel} onClick={homeInteractions.kit}>{roomVariant==='canonical'?<span className="living-world-marker" aria-hidden="true"><CircleDot size={13} aria-hidden="true"/></span>:roomVariant?<CircleDot size={20} aria-hidden="true"/>:homeInteractions.kitLabel}</button>
        {homeInteractions.train&&<button type="button" data-testid="v10c-train-anchor" className="living-world-anchor living-world-train" aria-label={homeInteractions.trainLabel} title={homeInteractions.trainLabel} onClick={homeInteractions.train}>{roomVariant==='canonical'?<span className="living-world-marker" aria-hidden="true"><Activity size={13} aria-hidden="true"/></span>:roomVariant?<Activity size={20} aria-hidden="true"/>:homeInteractions.trainLabel}</button>}
        {homeInteractions.desk&&<button type="button" data-testid="living-home-desk-anchor" className="living-world-anchor living-world-desk" aria-label={homeInteractions.deskLabel} title={homeInteractions.deskLabel} onClick={homeInteractions.desk}>{roomVariant==='canonical'?<span className="living-world-marker" aria-hidden="true"><BookOpen size={13} aria-hidden="true"/></span>:roomVariant?<BookOpen size={20} aria-hidden="true"/>:homeInteractions.deskLabel}</button>}
      </div>
    </div>
    {roomDisclaimer&&<p className="premium-room-note" data-testid="room-art-disclaimer">{roomDisclaimer}</p>}
  </section>;
  return (
    <div data-product-scene={product||undefined} className="masterclass-location relative isolate min-h-[12rem] aspect-[16/10] overflow-hidden rounded-lg bg-[#18252c]">
      {artDirection && homeTier!==undefined ? <RoomPlate direction={artDirection} tier={homeTier} titles={titles}/> : product && homeTier!==undefined ? <HomeDiorama tier={homeTier} titles={titles} className="absolute inset-0 -z-20 h-full w-full"/> : product && clubIndex!==undefined ? <ClubDiorama index={clubIndex} className="absolute inset-0 -z-20 h-full w-full"/> : furnished ? <DeltaRoom tier={homeTier!} titles={titles} /> : <img className="absolute inset-0 -z-20 h-full w-full object-cover object-center [image-rendering:pixelated]" src={art} alt="" />}
      {furnished && !homeInteractions && <V6WorldArt kind="room" className="absolute inset-0 -z-10 h-full w-full" data-testid="v6-room-plate" />}
      {furnished && !homeInteractions && homeTier! > 0 && <svg aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full" viewBox="0 60 512 281" preserveAspectRatio="xMidYMid slice">
        <g transform="translate(337 172)"><path d="M0 0h55v32H0z" fill="#23343b" stroke="#9c7b50" strokeWidth="3"/><path d="M4 4h47v24H4z" fill="#426c77"/><path d="M8 8h25v3H8zm0 6h37v2H8zm0 5h20v2H8z" fill="#a3c8ac"/><path d="M-5 32h65l5 6h-75z" fill="#87796b"/></g>
      </svg>}
      {furnished && !homeInteractions && titles > 0 && <svg aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full" viewBox="0 60 512 281" preserveAspectRatio="xMidYMid slice">
        {Array.from({length:Math.min(4,titles)},(_,i)=><g key={i} transform={'translate('+(320+i*24)+' 93)'}><path d="M3 0h13v5h4v7h-6v4h-4v6h7v4H2v-4h7v-6H5v-4H0V5h3z" fill="#d8aa55" stroke="#4c3a2b" strokeWidth="1.4"/><path d="M5 2h3v9H5z" fill="#f8d992"/></g>)}
      </svg>}
      {!product && venue === 'municipal' && !drill && <V6WorldArt kind="club" className="absolute inset-0 -z-10 h-full w-full" data-testid="v6-club-plate" />}
      {workshopLevel !== undefined && <V6WorldArt kind="workshop" className="absolute inset-0 -z-10 h-full w-full" data-testid="v6-workshop-plate" />}
      {!product && advancedRoom && <FurnishedPlate tier={homeTier!} titles={titles} />}
      {trainingGear && <svg data-testid="v10c-home-training-art" aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        {trainingGear.includes('power') && <g transform="translate(111 112) scale(1.2)"><ellipse cx="12" cy="12" rx="13" ry="3" fill="#29383d"/><path d="M1 4h5v12H1zm17 0h5v12h-5z" fill="#34454d"/><path d="M6 8h12v4H6z" fill="#d1b18a"/><path d="M0 4h2v12H0zm23 0h2v12h-2z" fill="#73918b"/></g>}
        {trainingGear.includes('agility') && <g transform="translate(190 142)"><path d="M0 0h39v15H0z" fill="#304a4b"/><path d="M2 1h35v2H2zm0 11h35v2H2zM4 1h2v13H4zm9 0h2v13h-2zm9 0h2v13h-2zm9 0h2v13h-2z" fill="#e5b770"/></g>}
        {trainingGear.includes('control') && <g transform="translate(114 62)"><path d="M0 0h26v24H0z" fill="#453737"/><path d="M2 2h22v20H2z" fill="#698b82"/><path d="M7 5h12v14H7z" fill="#c8ad79"/><path d="M10 8h6v8h-6z" fill="#476361"/></g>}
        {homeFrame && <image data-testid="v10c-home-frame" href={'/assets/v10b/'+homeFrame+'.png'} x="160" y="77" width="31" height="31" style={{imageRendering:'pixelated'}}/>}
      </svg>}
      {venue && (!product || drill) && <CourtProps venue={venue} drill={drill} />}
      {workshopLevel !== undefined && <WorkshopProps level={workshopEdition === 'original' ? workshopLevel : workshopTuning ?? 0} fitting={fitting} edition={workshopEdition} />}
      {!advancedRoom && workshopLevel === undefined && <div className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-gradient-to-t from-[#0b141b]/70 to-transparent" />}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-lg border border-[#bfa17a]/35" />
      <svg aria-hidden="true" data-testid="masterclass-location-athlete" viewBox="-28 -54 56 58"
        className="pointer-events-none absolute bottom-1 h-[58%] w-auto"
        style={{ right: furnished || advancedRoom ? '37%' : drill ? '24%' : workshopLevel !== undefined ? '13%' : '5%' }}>
        <ellipse cx="0" cy="1" rx="17" ry="2.5" fill="#151f29" opacity=".6"/>
        <MasterclassAthlete athlete={heroArt(artDirection?1:kit)} {...visualKit} artDirection={artDirection} pose={primaryPose} racketStyle={racketStyle} championShirt={championShirt} className="masterclass-pose-primary"/>
        <MasterclassAthlete athlete={heroArt(artDirection?1:kit)} {...visualKit} artDirection={artDirection} pose={alternate} phase="b" racketStyle={racketStyle} championShirt={championShirt} className="masterclass-pose-alternate"/>
      </svg>
      {homeInteractions && <div className="pointer-events-none absolute inset-0" data-testid="living-home-anchors">
        <button type="button" data-testid="living-home-kit-anchor" className={`pointer-events-auto absolute ${homeInteractions.train ? 'right-2 top-2' : 'left-[38%] top-[38%]'} min-h-[44px] min-w-[44px] rounded-lg border border-[#d7bc85] bg-[#203b35]/95 px-2 text-xs font-semibold text-[#fff3dc] shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4c87a] active:scale-95 motion-reduce:transform-none`} onClick={homeInteractions.kit}>{homeInteractions.kitLabel}</button>
        {homeInteractions.train && <button type="button" data-testid="v10c-train-anchor" className="pointer-events-auto absolute bottom-2 left-2 min-h-[44px] min-w-[44px] rounded-lg border border-[#d7bc85] bg-[#203b35]/95 px-2 text-xs font-semibold text-[#fff3dc]" onClick={homeInteractions.train}>{homeInteractions.trainLabel}</button>}
        {homeInteractions.desk && <button type="button" data-testid="living-home-desk-anchor" className="pointer-events-auto absolute bottom-2 right-2 min-h-[44px] min-w-[44px] rounded-lg border border-[#d7bc85] bg-[#203b35]/95 px-2 text-xs font-semibold text-[#fff3dc] shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4c87a] active:scale-95 motion-reduce:transform-none" onClick={homeInteractions.desk}>{homeInteractions.deskLabel}</button>}
      </div>}
      {earned && <div key={earned.sequence} aria-hidden="true" data-testid="masterclass-location-earned" data-tone={earned.tone} className="masterclass-location-earned pointer-events-none absolute inset-0 rounded-lg" />}
      <div className={`masterclass-location-caption absolute ${furnished || advancedRoom || workshopLevel !== undefined ? 'top-2 left-2' : 'bottom-3 left-3'} max-w-[65%] px-2.5 py-1.5 flex flex-col gap-1`}>
        <p className="text-xs font-semibold text-[#f4c87a]">{detail}</p>
        <h2 className="text-xl font-bold leading-tight text-[#fdf3e3]">{title}</h2>
        {children}
      </div>
    </div>
  );
}
