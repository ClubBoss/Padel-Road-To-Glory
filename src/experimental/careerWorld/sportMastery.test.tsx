import { expect,it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { freshArchive } from '../bplus/archive';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import type { LivePoint } from '../livePractice/liveObjectives';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { freshWorldBlock, rememberSetForm, settleWorld, validWorld } from './model';
import { markKinds, masteryTotal, sportMasteryEnrolled } from './sportMastery';
import { MasteryGain, MasteryTrack } from './SportMasteryView';
const stroke=(actor:string,action:string,offGlass=false)=>({kind:'stroke',actor,action,offGlass,speed:20,stretch:0});
const end=(actor:string,winner='near',kind='winner')=>({kind:'point',winner,terminal:{kind,actor,team:winner,action:'drive'}});
const point=(winner:string,events:unknown[])=>({result:{winner},events}) as unknown as LivePoint;
const positive=[
 point('near',[stroke('alex','lob',true),stroke('mia','drive'),stroke('alex','drive'),end('alex')]),
 point('near',[stroke('alex','lob',true),end('mateo')]),
 point('far',[stroke('alex','lob',true),end('mia','far')]),
];
function host(seq:number, won:boolean, opts:{guard?:boolean,verified?:boolean,veteran?:boolean,stale?:boolean,quick?:boolean,points?:readonly LivePoint[]}={}){
 const base=createDelta(1000), delta={...base,matchSeq:seq,wins:won?1:0,archive:{...freshArchive('sport-stable'),...(opts.guard===false?{}:{sportMasteryEnrolledV1:1})}} as DeltaState;
 const record={matchId:'m'+seq,setup:{seq:opts.stale?seq-1:seq,seed:`1000:delta:${seq}`,rivalName:'Mia & Leo',styles:{near:'balanced'},champion:false,partnerId:'partner_mateo',...(opts.veteran?{clubRevisitV1:1}:{})},outcome:{winner:won?'near':'far',finalScore:won?{gamesPlayer:3,gamesOpponent:2}:{gamesPlayer:2,gamesOpponent:3}}} as unknown as LiveMatchRecord;
 if(opts.verified!==false)rememberSetForm(record,opts.points??positive);
 return {delta,result:{source:opts.quick?'canonical':'live',record}};
}
it('credits personal useful actions only on actually won points, not a partner or lost point',()=>{
 expect(markKinds(positive)).toEqual(['glass','lob','winner']);
 expect(markKinds([point('near',[stroke('mateo','lob',true),end('mateo')]),point('far',[stroke('alex','lob',true),end('mia','far')])])).toEqual([]);
 expect(markKinds([point('near',[stroke('alex','drive'),end('mia','far','unforced_error')])])).toEqual([]);
});
it('positive marks are equally credited on win/loss exactly once and persist without granting resources',()=>{
 const loss=host(1,false),win=host(1,true),before=structuredClone(loss.delta);
 const a=settleWorld(loss,freshWorldBlock(),0),b=settleWorld(win,freshWorldBlock(),0);
 expect(a.sportMasteryV1).toEqual(b.sportMasteryV1);
 expect(masteryTotal(a.sportMasteryV1!)).toBe(3);
 expect(settleWorld(loss,a,0)).toBe(a);
 expect(loss.delta).toEqual(before);
 const restored=JSON.parse(JSON.stringify(a));expect(validWorld(restored,1)).toBe(true);
 expect(masteryTotal(settleWorld(host(2,false),restored,0).sportMasteryV1!)).toBe(6);
});
it('fails closed on missing guard, missing verify handoff, stale record, Quick, veteran or prior sequence gap',()=>{
 for (const opts of [{guard:false},{verified:false},{stale:true},{quick:true},{veteran:true}])
  expect(settleWorld(host(1,false,opts),freshWorldBlock(),0).sportMasteryV1).toBeUndefined();
 expect(settleWorld(host(2,false),freshWorldBlock(),0).sportMasteryV1).toBeUndefined();
 expect(settleWorld(host(1,false,{points:[]}),freshWorldBlock(),0).sportMasteryV1).toBeUndefined();
 expect(sportMasteryEnrolled(host(1,false,{guard:false}).delta)).toBe(false);
});
it('rejects malformed counters and repeated receipt kinds and shows only earned actual gains',()=>{
 const d=host(1,false),w=settleWorld(d,freshWorldBlock(),0),m=w.sportMasteryV1!;
 expect(validWorld({...w,sportMasteryV1:{...m,glass:2}},1)).toBe(false);
 expect(validWorld({...w,sportMasteryV1:{...m,last:[1,['lob','lob']]}},1)).toBe(false);
 expect(renderToStaticMarkup(<MasteryGain state={d.delta} world={w}/>)).toContain('Glass · Lob · Winner');
 expect(renderToStaticMarkup(<MasteryGain state={{...d.delta,matchSeq:2}} world={{...w,seq:2}}/>)).toBe('');
 expect(renderToStaticMarkup(<MasteryTrack state={d.delta} world={w}/>)).toContain('3 of 10');
 expect(renderToStaticMarkup(<MasteryTrack state={{...d.delta,archive:undefined}} world={w}/>)).toBe('');
});
