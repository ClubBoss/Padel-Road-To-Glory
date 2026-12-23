import {expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {RankedLeagueCard,type RankedLeagueView,type RankedLeagueStanding,type RankedLeagueLeg} from './RankedLeagueCard';
const pilot=vi.hoisted(()=>({on:false}));
vi.mock('../premiumVisualPilot/flag',()=>({usePremiumVisualPilot:()=>pilot.on}));
const noop=()=>{};
const t=(en:string)=>en;
const ru=(_:string,translated:string)=>translated;
const bruno={id:'bruno',name:'Bruno & Alba'},santi={id:'santi',name:'Santi & Clara'};
const base:RankedLeagueView={season:1,seasonEvents:0,completedEvents:0,careerTable:[],seasonTable:[]};
const props={t,you:'Alex',canStart:true,disabled:false,onStart:noop,onPlay:noop,onAbandon:noop};
const row=(id:string,name:string,rank:number):RankedLeagueStanding=>({id,name,rank,played:2,wins:rank===1?2:rank===2?1:0,losses:rank===1?0:rank===2?1:2,gamesFor:10-rank,gamesAgainst:5+rank});
const table=[row('bruno','Bruno & Alba',1),row('you','You',2),row('santi','Santi & Clara',3)];
const leg=(rivalId:string,legIndex:number,won:boolean):RankedLeagueLeg=>({eventOrdinal:1,legIndex,seq:120+legIndex,matchId:'fixture-'+legIndex,setupDigest:'setup-'+legIndex,rivalId,won,gamesFor:won?5:2,gamesAgainst:won?2:5});
it('shows optional entry, no invented result, no NPC fixture before two real player legs',()=>{
 const ready=renderToStaticMarkup(<RankedLeagueCard {...props} view={base}/>);
 expect(ready).toContain('Enter league event');expect(ready).toContain('stage-club-3.webp');
 expect(ready).toContain('No completed events yet.');
 const emptyRows=table.map(r=>({...r,rank:1,played:0,wins:0,losses:0,gamesFor:0,gamesAgainst:0}));
 const neutral=renderToStaticMarkup(<RankedLeagueCard {...props} view={{...base,careerTable:emptyRows,seasonTable:emptyRows}}/>);
 expect(neutral).not.toContain('<table');
 expect(ready).not.toContain('ranked-league-npc');expect(ready).not.toContain('ranked-league-last-result');
 const blocked=renderToStaticMarkup(<RankedLeagueCard {...props} view={base} canStart={false} unavailable="Finish your tour"/>);
 expect(blocked).toContain('Finish your tour');expect(blocked).toMatch(/data-testid="ranked-league-start" disabled=""/);
});
it('shows actual next named pair and one settled score, route-specific resume without false completion',()=>{
 const view={...base,active:{ordinal:1,played:1,next:santi}};
 const html=renderToStaticMarkup(<RankedLeagueCard {...props} t={ru} view={view} resume
   activeLegs={[{rival:bruno.name,gamesFor:5,gamesAgainst:2,won:true}]}/>);
 expect(html).toContain('сет 2 из 2');expect(html).toContain('Santi &amp; Clara');expect(html).toContain('santi.webp');
 expect(html).toContain('Продолжить сет лиги');expect(html).toContain('5–2');expect(html).toContain('Победа');
 expect(html).not.toContain('ranked-league-npc');expect(html).not.toContain('ranked-league-last-result');
 expect(html).toMatch(/disabled="" data-testid="ranked-league-abandon"/);
});
it('distinguishes the two authenticated player results from the one simulated NPC-only fixture and uses actual place',()=>{
 const view:RankedLeagueView={...base,completedEvents:1,seasonEvents:1,careerTable:table,seasonTable:table,
   last:{ordinal:1,playerLegs:[leg(bruno.id,0,false),leg(santi.id,1,true)],
     npc:{a:bruno,b:santi,gamesA:5,gamesB:3,winnerId:bruno.id,simulated:true},table}};
 const html=renderToStaticMarkup(<RankedLeagueCard {...props} view={view}/>);
 expect(html).toContain('Place 2 of 3');expect(html).toContain('1/2 Live wins');expect(html).toContain('Alex');
 expect(html).toContain('NPC-only simulated fixture');expect(html).toContain('Not a match you played.');
 expect(html).toContain('Bruno &amp; Alba 5–3 Santi &amp; Clara');expect(html).toContain('Enter next event');
 expect(html).not.toContain('champions');expect(html).not.toContain('trophy-club');
 const translated=renderToStaticMarkup(<RankedLeagueCard {...props} t={ru} view={view}/>);
 expect(translated).toContain('Место 2 из 3');expect(translated).toContain('Это не сыгранный вами матч.');
});
it('keeps NPC fixture explanation and suppresses redundant shared-footnote copy',()=>{
 const html=renderToStaticMarkup(<RankedLeagueCard {...props} view={base} sharedNote/>);
 expect(html).not.toContain('ranked-league-note');expect(html).toContain('third fixture is simulated');
});

it('provides a direct existing cup browse after a completed qualifying league but not an ongoing or ordinary event',()=>{
 const view:RankedLeagueView={...base,completedEvents:1,seasonEvents:1,careerTable:table,seasonTable:table,
   last:{ordinal:1,playerLegs:[leg(bruno.id,0,false),leg(santi.id,1,true)],
     npc:{a:bruno,b:santi,gamesA:5,gamesB:3,winnerId:bruno.id,simulated:true},table}};
 expect(renderToStaticMarkup(<RankedLeagueCard {...props} view={view} onReviewCups={noop}/>)).not.toContain('ranked-league-review-cups');
 pilot.on=true;
 try{
  expect(renderToStaticMarkup(<RankedLeagueCard {...props} view={view} />)).not.toContain('ranked-league-review-cups');
  expect(renderToStaticMarkup(<RankedLeagueCard {...props} view={view} onReviewCups={noop}/>)).toContain('Review qualified cups');
  const active={...view,active:{ordinal:2,played:1,next:santi}};
  const html=renderToStaticMarkup(<RankedLeagueCard {...props} view={active} onReviewCups={noop} activeLegs={[{rival:bruno.name,gamesFor:5,gamesAgainst:3,won:true}]}/>);
  expect(html).not.toContain('ranked-league-review-cups');
  expect(html.indexOf('5–3')).toBeLessThan(html.indexOf('ranked-league-play'));
  expect(html).toContain('aria-label="Played sets"');
 }finally{pilot.on=false}
});
it('offers preparation while entry is eligible only; an active event remains locked and direct start is preserved',()=>{
 pilot.on=true;
 try{
  const ready=renderToStaticMarkup(<RankedLeagueCard {...props} view={base} onReviewGear={noop}/>);
  expect(ready).toContain('ranked-league-review-gear');expect(ready).toContain('ranked-league-start');
  expect(ready).toContain('Kit, techniques and partner are locked after entry.');
  expect(renderToStaticMarkup(<RankedLeagueCard {...props} view={base} canStart={false} onReviewGear={noop}/>)).not.toContain('ranked-league-review-gear');
  expect(renderToStaticMarkup(<RankedLeagueCard {...props} view={{...base,active:{ordinal:1,played:0,next:bruno}}} onReviewGear={noop}/>)).not.toContain('ranked-league-review-gear');
 }finally{pilot.on=false;}
});
