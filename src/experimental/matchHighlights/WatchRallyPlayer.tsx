import { useEffect, useMemo, useRef, useState } from 'react';
import { Scan } from 'lucide-react';
import { computeCourtStageRect, projectCourtToStage } from '../integratedMatch/courtProjection';
import { frameOn } from '../careerWorld/courtSpectacle';
import { PadelMatchRenderer } from '../integratedMatch/PadelMatchRenderer';
import { loadPadelSpritePack, type PadelSpritePack } from '../integratedMatch/spriteAtlas';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { MAX_CLIP_TICKS, paintRally, recordedKit } from './paintRally';
import type { RallyClip } from './recordedHighlights';
import { criticalRallyCaption } from './criticalRally';
import { unifiedPremiumSignature } from '../careerReputation/flag';
import { attachRegionalCourtBanks, rankedRegionalCourtPair, regionalCourtPair } from '../livePractice/regionalCourtPilot';
import { loadHallArt } from '../livePractice/hallArt';
import { venueCourtLabel } from '../integratedMatch/venueAtmosphere';
import { recordedCourtVenue, replayCourtContrast, replayHallEnabled } from './replayPresentation';

import './recordedRally.css';
import {readHighContrastCourt} from '../livePractice/courtContrastPref';

export default function WatchRallyPlayer({record,locale}:{record:LiveMatchRecord;locale:'en'|'ru'}) {
  const ru=locale==='ru', [reduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [clips,setClips]=useState<RallyClip[]>(),[pack,setPack]=useState<PadelSpritePack>(),[failed,setFailed]=useState(false),[selected,setSelected]=useState(0);
  const [playing,setPlaying]=useState(!reduced),[speed,setSpeed]=useState(1),[focusFinish,setFocusFinish]=useState(false);
  const [contrastPref]=useState(()=>readHighContrastCourt());
  const highContrastCourt=replayCourtContrast(contrastPref,record.setup);
  const [second,setSecond]=useState(0), [seekRevision,setSeekRevision]=useState(0);
  const elapsed=useRef(0), canvas=useRef<HTMLCanvasElement>(null), renderer=useRef<PadelMatchRenderer|null>(null);
  const clip=clips?.[selected];
  const [hallTest]=useState(()=>replayHallEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const venue=useMemo(()=>recordedCourtVenue(hallTest,record.setup),[hallTest,record]);
  const [hallArt,setHallArt]=useState<HTMLImageElement>();
  useEffect(()=>{
    let alive=true;
    let worker:Worker|undefined;
    let readyClips:RallyClip[]|undefined, basePack:PadelSpritePack|undefined;
    let pendingRegional:PadelSpritePack['regional'];
    let pendingHall:HTMLImageElement|undefined, published=false;
    // Use the recorded setup, never the current roster or the player's new gear.
    // Choose the bank once at clip admission; a slow or failed optional atlas
    // neither delays the worker/base pack nor swaps an actor mid-rally.
    const q=new URLSearchParams(location.search);
    const pair=rankedRegionalCourtPair(location.pathname,location.hostname,q,record.setup,true) ??
      (venue ? regionalCourtPair(location.pathname,location.hostname,q,venue,record.setup,true) : undefined);
    const publish=()=>{
      if(!alive || published || !readyClips || !basePack)return;
      published=true;
      setHallArt(pendingHall);
      setPack(attachRegionalCourtBanks(basePack,pendingRegional,pair,'ready',0,false));
      setClips(readyClips);
    };
    if(pair)void import('../integratedMatch/regionalSprites').then(m=>m.loadRegionalSpriteBanks())
      .then(banks=>{if(alive)pendingRegional=banks;}).catch(()=>{ /* optional art; fallback stays honest */ });
    // Venue art, like the optional regional atlas, is opportunistic. Start it
    // beside verification; never hold or replace an in-flight replay for art.
    if(venue && venue.frontierIndex>0)void loadHallArt(venue.frontierIndex)
      .then(art=>{if(alive && !published)pendingHall=art;}).catch(()=>{ /* optional art */ });
    try {
      worker=new Worker(new URL('./rallyVerifier.worker.ts',import.meta.url),{type:'module'});
      worker.onmessage=(e:MessageEvent<RallyClip[]>)=>{if(alive){if(!e.data.length)setFailed(true);else {readyClips=e.data;publish();}}worker?.terminate();};
      worker.onerror=()=>{if(alive)setFailed(true);worker?.terminate();};
      worker.postMessage({record, showCritical:location.pathname==='/playtest' && ['localhost','127.0.0.1','[::1]'].includes(location.hostname) && unifiedPremiumSignature(q), includeMoments:!ru});
      void loadPadelSpritePack(recordedKit(record)).then(v=>{if(alive){basePack=v;publish();}}).catch(()=>{if(alive)setFailed(true)});
    }catch{setFailed(true)}
    return ()=>{alive=false;worker?.terminate()};
  },[record,venue,ru]);
  const frames=useMemo(()=>{if(!clip||!pack)return;try{return paintRally(record,clip,pack,locale,reduced)}catch{return []}},[record,clip,pack,locale,reduced]);
  const duration=frames?.length ? (frames[frames.length-1]!.tick-frames[0]!.tick)/60 : 0;
  useEffect(()=>{
    const cv=canvas.current;
    if(!cv||!frames?.length||!pack)return;
    const ctx=cv.getContext('2d');if(!ctx){setFailed(true);return}
    const draw=()=>{
      const w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
      if(w<1||h<1)return;
      if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const tick=frames[0]!.tick+Math.round(elapsed.current*60);
      // Sampling every two ticks with an additional exact terminal tick.
      const ix=tick>=frames[frames.length-1]!.tick?frames.length-1:Math.min(frames.length-1,Math.floor((tick-frames[0]!.tick)/2));
      const row=frames[ix]!;
      const stage=computeCourtStageRect(w,h,'Cplus');
      // Optional close framing during the final 2.4s: strictly clamped inside the court, disabled under reduced motion.
      const tail=duration-elapsed.current;
      if(focusFinish && !reduced && tail<=2.4){
        const endPos=frames[frames.length-1]!.frame.ball.position;
        if(endPos.mode==='world-3d'){
          const pt=projectCourtToStage(endPos.x,Math.max(0,endPos.y),endPos.z,stage,'Cplus');
          const blend=Math.min(1,(2.4-tail)/0.65), z=1+0.24*blend*blend*(3-2*blend);
          const cam=frameOn(pt,z,w,h,0.52);
          ctx.translate(cam.x,cam.y);
          ctx.scale(cam.zoom,cam.zoom);
        }
      }
      (renderer.current??=new PadelMatchRenderer()).render(ctx,venue ? {...row.frame,venue,ordinaryCourtFx:true} : row.frame,pack,w,h,stage,
        {reducedMotion:reduced,showContactOverlay:false,locale,elapsedSec:row.tick/60,ballNameplateGap:true,ballNameplateCutout:true,highContrastCourt,
          ...(venue ? {paintedHall:true,hallArt} : {})});
      cv.dataset.tick=String(row.tick);
    };
    let id=0,prev:number|undefined;
    const raf=(t:number)=>{
      if(prev!==undefined)elapsed.current=Math.min(duration,elapsed.current+Math.min(0.1,(t-prev)/1000)*speed);
      prev=t;
      draw();setSecond(Math.floor(elapsed.current));
      if(elapsed.current>=duration){setPlaying(false);return}
      id=requestAnimationFrame(raf);
    };
    draw();
    const ro=new ResizeObserver(draw);ro.observe(cv);
    if(playing)id=requestAnimationFrame(raf);
    const hide=()=>{if(document.hidden)setPlaying(false)};
    document.addEventListener('visibilitychange',hide);
    return ()=>{cancelAnimationFrame(id);ro.disconnect();document.removeEventListener('visibilitychange',hide)};
  },[frames,pack,duration,speed,reduced,locale,playing,venue,hallArt,highContrastCourt,focusFinish,seekRevision]);
  if(failed || (frames&&!frames.length))return <p role="status">{ru?'Запись не удалось воспроизвести.':'This recording could not be played.'}</p>;
  if(!clip||!frames||!clips)return <p role="status">{ru?'Готовим запись розыгрыша…':'Preparing the recorded rally…'}</p>;
  const select=(i:number)=>{elapsed.current=0;setSecond(0);setSelected(i);setPlaying(!reduced)};
  const done=elapsed.current>=duration;
  const labelOf=(kind:RallyClip['kind'])=>kind==='decider'?(ru?'Решающее очко':'Set point'):kind==='critical'?(ru?'Ваш ключевой мяч':'Your key point'):kind==='glass'?'Glass recovery':kind==='winner'?'Best winner':(ru?'Длинный розыгрыш':'Longest rally');
  const replayFacts = <p className="x2-small" style={{margin:'5px 0'}}>{venue && <>{venueCourtLabel(venue,locale)}{venue.frontierIndex>0 && !hallArt &&
      (ru?' · Изображение корта недоступно':' · Venue artwork unavailable')}<br/></>}{record.setup.athletes[0].name} &amp; {record.setup.athletes[1].name} · {record.setup.rivalName}<br/>
      {clip.critical && <span data-testid="recorded-critical-point">{criticalRallyCaption(clip.critical,ru)}<br/></span>}{ru && <>Очко {clip.index+1} · Ударов: {clip.hits}</>}
      {clip.end>MAX_CLIP_TICKS && (ru?' · Последние 12 с':' · Final 12s')}
      {done && (clip.winner==='near'?(ru?' · Очко вашей пары':' · Your pair won the point'):(ru?' · Очко соперников':' · Opponents won the point'))}</p>;
  return <div data-testid="recorded-rally-player">
    <div className={!ru?'recorded-rally-moments':undefined} style={{display:'flex',flexWrap:'wrap',gap:6}} role="group" aria-label={ru?undefined:'Choose recorded moment'}>{clips.map((item,i)=>
      <button type="button" key={`${item.kind}-${item.index}`} aria-pressed={i===selected} disabled={i===selected} className="x2-btn is-quiet" style={{minHeight:44}}
        onClick={()=>select(i)}>{labelOf(item.kind)}</button>)}</div>
    <canvas ref={canvas} data-testid="recorded-rally-court"
      data-recorded-venue={venue?.frontierIndex} data-high-contrast={highContrastCourt || undefined}
      data-hall-art={venue ? venue.frontierIndex===0?'original':hallArt?'loaded':'fallback' : undefined}
      aria-label={ru?'Записанный розыгрыш на корте':'Recorded rally on court'}
      style={{display:'block',width:'100%',height:'min(48dvh, 22rem)',marginTop:6,borderRadius:12,background:'#13292c'}}/>
    {!ru && <div className="recorded-rally-timeline"><progress aria-label="Replay progress" value={done ? duration : second} max={Math.max(1,duration)} /><span>{done ? Math.ceil(duration) : second}s / {Math.ceil(duration)}s</span></div>}
    <div className="recorded-rally-transport" role="group" aria-label={ru ? undefined : 'Playback'} style={{display:'flex',gap:6,alignItems:'center',flexWrap:'wrap',marginBlockStart:6}}>
      <button type="button" data-testid="recorded-rally-play" className="x2-btn" style={{minHeight:44,minWidth:64}} onClick={()=>{
        if(done){elapsed.current=0;setSecond(0)}setPlaying(!playing);
      }}>{playing?(ru?'Пауза':'Pause'):done?(ru?'Ещё раз':'Replay'):(ru?'Смотреть':'Play')}</button>
      <button type="button" aria-label={ru?'Скорость воспроизведения':'Playback speed'} className="x2-btn is-quiet" style={{minHeight:44,minWidth:44}}
        onClick={()=>setSpeed(s=>s===1?0.5:1)}>{speed}×</button>
      {duration>3.5 && !ru && <button type="button" data-testid="recorded-rally-finish" className="x2-btn is-quiet" style={{minHeight:44}}
        onClick={()=>{elapsed.current=Math.max(0,duration-3);setSecond(Math.floor(elapsed.current));setSeekRevision(n=>n+1);setPlaying(!reduced);}}>Final 3s</button>}
      {!reduced && !ru && <button type="button" data-testid="recorded-rally-framing" aria-pressed={focusFinish} aria-label="Focus finish" title="Focus finish" className="x2-btn is-quiet recorded-focus" style={{minHeight:44}}
        onClick={()=>setFocusFinish(f=>!f)}><Scan size={19} aria-hidden="true" /><span>Focus</span></button>}
      {ru && <span style={{marginLeft:'auto',fontSize:13}}>{second}s / {Math.ceil(duration)}s</span>}
    </div>
    {clip.story && !ru && <div data-testid="recorded-moment-story" className="recorded-moment-story">
      <strong style={{display:'block',fontSize:14,color:'#fff4d6'}}>{clip.story.headline}</strong>
      <small style={{display:'block',fontSize:12.5,color:'#c8dbe5',marginTop:2}}>{clip.story.detail}</small>
    </div>}
    {ru ? replayFacts : <details className="recorded-rally-facts" data-testid="road9-replay-details"><summary>Point {clip.index+1} · {clip.hits} {clip.hits === 1 ? 'shot' : 'shots'}</summary>{replayFacts}</details>}
  </div>;
}
