import { archiveModel, type ArchiveLoadout, type ArchiveSlot } from './archive';
export type ArtDirection = 'cinematic' | 'sport' | 'raster';
type ModelId = NonNullable<ArchiveLoadout[ArchiveSlot]>;
const series = ['#b56d43','#3f8c9c','#478b73','#ad8545'] as const;
const grades = {common:'#e5d3aa',rare:'#96d8e8',epic:'#caace8',legendary:'#f5cd75'} as const;
const starter = {shirt:'#d9d5c3',shorts:'#46565d',shoes:'#a9a99e',wrist:'#d2b295',grip:'#b3a28c',rim:'#677780',face:'#394950'};
function color(id:ModelId|undefined,fallback:string) {return id?series[archiveModel(id).tier-1]!:fallback;}
function accent(id:ModelId|undefined,fallback:string) {return id?grades[archiveModel(id).grade]:fallback;}
export function artKit(loadout:ArchiveLoadout|undefined) {
 const k=loadout??{};
 return {artLoadout:k,kitColors:{shirt:color(k.jersey,starter.shirt),shorts:color(k.shorts,starter.shorts),shoes:color(k.shoes,starter.shoes),wrist:k.wristband?color(k.wristband,starter.wrist):undefined,grip:color(k.overgrip,starter.grip),rim:color(k.racket,starter.rim),face:'#394f55',rimHighlight:accent(k.racket,'#9ba2a0'),seam:accent(k.jersey,'#a7a69b'),shortsTrim:accent(k.shorts,'#728286'),shoeTrim:accent(k.shoes,'#d3d2c8'),wristTrim:accent(k.wristband,'#b9a18b'),gripTrim:accent(k.overgrip,'#c6b8a4')}};
}
export type ArtKit = ReturnType<typeof artKit>;
export type KitColors = {shirt:string;shoes:string;wrist?:string;grip:string;shorts?:string;rim?:string;face?:string;seam?:string;shortsTrim?:string;shoeTrim?:string;wristTrim?:string;gripTrim?:string;rimHighlight?:string};
export function ItemPortrait({slot,id,large=false}:{slot:ArchiveSlot;id?:ModelId;large?:boolean}){
 const livingWorld=typeof window!=='undefined'&&['bplus-sport-living-world','bplus-sport-premium-diorama','bplus-sport-canonical-home','bplus-sport-premium-equipment','bplus-sport-premium-racket','bplus-sport-collection-identity','bplus-sport-shoes-art','bplus-sport-representative-kit','bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(new URLSearchParams(window.location.search).get('sportfirst')??'');
 const representativeKit=typeof window!=='undefined'&&['bplus-sport-representative-kit','bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(new URLSearchParams(window.location.search).get('sportfirst')??'');
 const shoesArt=representativeKit||typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('sportfirst')==='bplus-sport-shoes-art';
 const kitSlug=id==='1:jersey:common'?'jersey':id==='1:overgrip:common'?'overgrip':id==='1:wristband:common'?'wristband':undefined;
 if(representativeKit&&id&&kitSlug){const path='/assets/premium-equipment/backyard-rally-'+kitSlug+'-';return <img src={path+'256.png'} srcSet={path+'256.png 1x, '+path+'512.png 2x'} alt="" aria-hidden="true" data-testid="art-item-portrait" data-model-id={id} data-grade={archiveModel(id).grade} data-premium-item="true" className={large?'art-item-large':'art-item-small'}/>;}
 const collectionIdentity=shoesArt||typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('sportfirst')==='bplus-sport-collection-identity';
 if(shoesArt&&id==='1:shoes:common')return <img src="/assets/premium-equipment/backyard-rally-shoes-256.png" srcSet="/assets/premium-equipment/backyard-rally-shoes-256.png 1x, /assets/premium-equipment/backyard-rally-shoes-512.png 2x" alt="" aria-hidden="true" data-testid="art-item-portrait" data-model-id={id} data-grade={archiveModel(id).grade} data-premium-item="true" className={large?'art-item-large':'art-item-small'}/>;
 const premiumRacket=collectionIdentity||typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('sportfirst')==='bplus-sport-premium-racket';
 const collectionSlug=id==='1:racket:common'?'backyard-rally-racket':id==='1:racket:epic'?'backyard-pro-racket':id==='2:racket:common'?'northglass-rally-racket':undefined;
 if(collectionIdentity&&id&&collectionSlug){const path='/assets/premium-equipment/'+collectionSlug+'-a30-';return <img src={path+'256.png'} srcSet={path+'256.png 1x, '+path+'512.png 2x'} alt="" aria-hidden="true" data-testid="art-item-portrait" data-model-id={id} data-grade={archiveModel(id).grade} data-premium-item="true" className={large?'art-item-large':'art-item-small'}/>;}
 const premiumEquipment=premiumRacket||typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('sportfirst')==='bplus-sport-premium-equipment';
 if(premiumRacket&&id==='1:racket:common')return <img src="/assets/premium-equipment/backyard-rally-racket-256.png" srcSet="/assets/premium-equipment/backyard-rally-racket-256.png 1x, /assets/premium-equipment/backyard-rally-racket-512.png 2x" alt="" aria-hidden="true" data-testid="art-item-portrait" data-model-id={id} data-grade="common" data-premium-item="true" className={large?'art-item-large':'art-item-small'}/>;
 if(premiumEquipment&&id==='1:shorts:common')return <img src="/assets/premium-equipment/backyard-rally-shorts-256.png" srcSet="/assets/premium-equipment/backyard-rally-shorts-256.png 1x, /assets/premium-equipment/backyard-rally-shorts-512.png 2x" alt="" aria-hidden="true" data-testid="art-item-portrait" data-model-id={id} data-grade="common" data-living-world-item="true" data-premium-item="true" className={(large?'art-item-large':'art-item-small')+' living-world-item'}/>;
 if(livingWorld&&id==='1:shorts:common')return <img src="/assets/living-world/backyard-rally-shorts.svg" alt="" aria-hidden="true" data-testid="art-item-portrait" data-model-id={id} data-grade="common" data-living-world-item="true" className={(large?'art-item-large':'art-item-small')+' living-world-item'}/>;
 const model=id?archiveModel(id):undefined, c=color(id,'#899496'), a=accent(id,'#c5c4b9'), ink='#24373a', light='#fff0ce';
 return <svg aria-hidden="true" data-testid="art-item-portrait" data-model-id={id??'starter:'+slot} data-grade={model?.grade} viewBox="0 0 64 64" className={large?'art-item-large':'art-item-small'} shapeRendering="crispEdges">
 <rect x="2" y="2" width="60" height="60" rx="4" fill="#e9e1d0"/><path d="M7 49h50v8H7z" fill="#c8bda7"/><path d="M14 53h36v2H14z" fill="#9d9988"/>
 <g stroke={ink} strokeWidth="2" strokeLinejoin="miter">
 {slot==='racket'&&<g transform="translate(32 30) rotate(26)"><path d="M-3 10h6v21h-6z" fill="#777069"/><path d="M-4 20h8v12h-8z" fill={a}/><path d="M-12 -22H9v4h5v6h3V1h-3v6h-6v5H-8V7h-6V1h-3v-13h5z" fill={c}/><path d="M-9 -17H8v4h4V1H8v5H-8V1h-4v-14h3z" fill="#3d5356"/><g fill={a} stroke="none">{[-11,-5,1].flatMap(y=>[-7,0,7].map(x=><rect key={x+':'+y} x={x} y={y} width="2" height="2"/>))}</g><path d="M-11 -19h13v3h-13zM11 -8h3V1h-3z" fill={a} stroke="none"/></g>}
 {slot==='shoes'&&<><path d="M8 31h10v-9h9l5 15 13 5v8H8z" fill={c}/><path d="M19 17h10v-8h8l6 16 13 5v8H33l-4-9H19z" fill={c}/><path d="M8 45h37v5H8zM34 33h22v5H34z" fill={a}/><path d="M20 28h9m-7 5h9m2-17h8m-5 5h8" stroke={light}/></>}
 {slot==='jersey'&&<><path d="M11 15l13-7h16l13 7 5 15-12 5-4-8v27H22V27l-4 8-12-5z" fill={c}/><path d="M24 8h16l-3 8H27z" fill={a}/><path d="M22 43h20v4H22zM44 16l9 5-3 7-6-3z" fill={a}/><path d="M28 22h6v7h-6z" fill={light} stroke="none"/></>}
 {slot==='shorts'&&<><path d="M14 14h36l5 37H35l-3-11-3 11H9z" fill={c}/><path d="M14 14h36v7H14z" fill={a}/><path d="M31 21v15M15 26l8 3M49 26l-8 3" fill="none" stroke={a}/></>}
 {slot==='overgrip'&&<><path d="M12 15h29v7h7v25H14V33H8V22z" fill={c}/><ellipse cx="27" cy="22" rx="19" ry="12" fill={a}/><ellipse cx="27" cy="22" rx="9" ry="5" fill={ink}/><path d="M41 25h9v21h-9v8H28v-9h10V29z" fill={c}/><path d="M11 33h27m-24 6h25m-25 6h23" stroke={light}/></>}
 {slot==='wristband'&&<><path d="M13 20h38v28H13z" fill={c}/><ellipse cx="32" cy="20" rx="19" ry="10" fill={a}/><ellipse cx="32" cy="20" rx="12" ry="5" fill={ink}/><path d="M15 34h34v5H15z" fill={a}/><path d="M17 29h30m-30 14h30" stroke={light}/><path d="M19 31v11m5-11v11m5-11v11m5-11v11m5-11v11m5-11v11" stroke={ink} opacity=".35"/></>}
 </g>{model&&<g fill={a}>{Array.from({length:['common','rare','epic','legendary'].indexOf(model.grade)+1},(_,i)=><rect key={i} x={8+i*5} y="5" width="3" height="3"/>)}</g>}
 </svg>;
}
function RoomFurniture({tier}:{tier:number}){
 const upgraded=tier>=2, linen=upgraded?'#477f76':'#7b8092', wood='#9f704a', bright='#cda06d', dark='#423e3a';
 return <g data-testid="art-room-furniture" data-upgraded={upgraded}>
  <g data-room-object="bed">
   <path d="M3 145l75-22 49 24-83 21z" fill="#3b3b36" opacity=".26"/>
   <path d="M6 91l13-7 6 55-16 6z" fill={dark}/><path d="M9 94l9-5 4 43-11 6z" fill={wood}/>
   <path d="M13 111l34-16 69 13-33 20z" fill="#d9cbb2" stroke={dark} strokeWidth="2"/>
   <path d="M13 111l70 17 33-20v25l-33 20-70-18z" fill={wood} stroke={dark} strokeWidth="2"/>
   <path d="M15 110l31-14 69 13-32 19z" fill="#ebe1cb"/>
   <path d="M15 111l69 16 31-18v16l-31 18-69-16z" fill={linen} stroke={dark} strokeWidth="1"/>
   <path d="M21 115l62 15 27-16v4l-26 15-63-15z" fill="#d4cbb6" opacity=".7"/>
   <path d="M26 101l20-10 23 6-20 11z" fill="#f7e8cc" stroke={dark}/><path d="M26 101l23 7v4l-23-7z" fill="#c5b8a2"/>
   <path d="M14 135v15h5v-13M81 152v9h5v-11M112 132v12h4v-14" stroke={dark} strokeWidth="3"/>
   {upgraded&&<path d="M15 124l69 16 31-18v4l-31 18-69-16z" fill="#c0a565"/>}
  </g>
  <g data-room-object="desk">
   <path d="M203 143l83-13 29 17-85 16z" fill="#3b3b36" opacity=".24"/>
   <path d="M207 103l25-12 83 7-27 15z" fill={bright} stroke={dark} strokeWidth="2"/>
   <path d="M207 103l81 10 27-15v7l-27 15-81-10z" fill={wood} stroke={dark} strokeWidth="1.5"/>
   <path d="M213 111v39h5v-39M284 119v39h5v-39M308 108v32h5v-34" fill={dark}/>
   <path d="M219 114l62 8v4l-62-8z" fill={bright}/>
   {tier>0&&<g><path d="M250 71l32 1v25l-32-2z" fill="#39484a" stroke={dark} strokeWidth="2"/><path d="M253 74l26 1v17l-26-1z" fill="#6c9a9c"/><path d="M256 79h17v2h-17zM256 84h9v2h-9z" fill="#dce4cf"/><path d="M264 97v5m-8 0h18" stroke={dark} strokeWidth="2"/></g>}
   <path d="M241 133l21-8 20 6-21 9z" fill={upgraded?'#55867a':wood} stroke={dark} strokeWidth="2"/><path d="M240 108l22 5v22l-22-6z" fill={upgraded?'#55867a':bright} stroke={dark} strokeWidth="2"/><path d="M243 138v15m18-12v17m19-22v15" stroke={dark} strokeWidth="3"/>
  </g>
 </g>
}
export function RoomPlate({tier,titles,direction}:{tier:number;titles:number;direction:ArtDirection}){
 const warm=direction!=='sport', upgraded=tier>=2, loft=tier>=3;
 const wood=warm?'#a57a56':'#8c9286', edge=warm?'#654c40':'#495c59', wall=warm?(upgraded?'#dfc8a3':'#c8b499'):'#c7d5ce', shade=warm?'#b09a84':'#91aaa4';
 return <svg aria-hidden="true" data-testid="art-room-plate" data-housing={tier} data-titles={titles} data-direction={direction} className="absolute inset-0 -z-20 w-full h-full" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
 <rect width="320" height="180" fill={edge}/>
 <path d="M4 0h312v118H4z" fill={wall}/><path d="M4 0h42v118H4z" fill={shade}/><path d="M4 112h312v8H4z" fill={edge}/>
 <path d="M0 120h320v60H0z" fill={wood}/>{[121,134,148,164,179].map((y,i)=><g key={y}><path d={'M0 '+y+'h320'} stroke={edge} opacity=".65"/>{[20,70,120,170,220,270].map(x=><path key={x} d={'M'+(x+(i%2)*15)+' '+y+'v14'} stroke={edge} opacity=".38"/>)}</g>)}
 <path d="M182 9h121v88H182z" fill={edge}/><path d="M187 14h111v78H187z" fill={warm?'#91b4bb':'#a8c8d0'}/>
 <path d="M187 63h111v29H187z" fill="#6e9288"/>{[189,207,228,252,273].map((x,i)=><g key={x}><path d={'M'+x+' '+(54-i%3*9)+'h18v38h-18z'} fill={['#b1a28a','#d8c8a4','#998e7c'][i%3]}/><path d={'M'+(x+4)+' '+(60-i%3*9)+'h4v5h-4z'} fill="#6b8587"/></g>)}
 <path d="M241 14h4v78h-4zM187 46h111v4H187zM178 95h129v5H178z" fill={edge}/>{warm&&<g><path d="M187 14h111v2H187zM188 16v75h2V16zM246 50v40h2V50zM178 96h129v2H178z" fill="#f1d3a1"/><path d="M191 18h31l-29 35h-5zM249 50h17l-22 36V60z" fill="#f3e6c3" opacity=".22"/>{[19,37,55,73,91].map((y,i)=><g key={y} opacity=".42"><path d={'M4 '+y+'h40'} stroke={edge}/><path d={'M'+(16+i%2*17)+' '+y+'v18'} stroke={edge}/></g>)}</g>}
 {warm&&<><path d="M194 120h103l23 60H146z" fill="#f7dba0" opacity=".28"/><path d="M238 120h7l-17 60h-8z" fill="#735846" opacity=".16"/><path d="M6 7h169v4H6z" fill="#fff0c7" opacity=".6"/>{Array.from({length:8},(_,i)=><path key={i} d={'M'+(49+i*16)+' '+(19+(i%3)*20)+'h10v1h-10z'} fill={shade} opacity=".5"/>)}</>}
 <path d="M31 80h96v5H31z" fill={edge}/>{Array.from({length:Math.min(titles,4)},(_,i)=><g key={i} transform={'translate('+(36+i*22)+' 57)'}><path d="M3 0h12v5h4v7h-7v5H9v4h6v3H2v-3h6v-4H5v-5H0V5h3z" fill="#bc8743"/><path d="M5 2h3v10H5z" fill="#f9d98b"/></g>)}
 {upgraded&&<path d="M115 137h84l18 35H96z" fill={loft?'#ae8750':'#537b71'} stroke={edge} strokeWidth="2"/>}
 {warm?<RoomFurniture tier={tier}/>:<g> <image href={'/assets/club-furniture/bed_t'+(upgraded?2:1)+'.png'} x="5" y="85" width="112" height="79" style={{imageRendering:'pixelated'}}/>
 <image href={'/assets/club-furniture/desk_t'+(tier?2:1)+'.png'} x="207" y="86" width="109" height="77" style={{imageRendering:'pixelated'}}/>
 <image href={'/assets/club-furniture/chair_t'+(tier?2:1)+'.png'} x="226" y="125" width="40" height="47" style={{imageRendering:'pixelated'}}/>
 {tier>0&&<image href={'/assets/club-furniture/pc_t'+(upgraded?2:1)+'.png'} x="244" y="76" width="44" height="42" style={{imageRendering:'pixelated'}}/>}
</g>}
 {loft&&<g><path d="M288 125h20v20h-20z" fill="#a8774e"/><path d="M298 125v-25m0 13l-10-10m10 8l11-12" stroke="#4d7b62" strokeWidth="5"/></g>}
 </svg>;
}
