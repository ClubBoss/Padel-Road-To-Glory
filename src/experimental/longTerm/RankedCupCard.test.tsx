import {generatedWorldRoster} from './worldCourtProfile';
import {expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {RankedCupCard,type RankedCupView,type RankedCupAccess} from './RankedCupCard';
const visualPilot=vi.hoisted(()=>({on:false}));
vi.mock('../premiumVisualPilot/flag',()=>({usePremiumVisualPilot:()=>visualPilot.on}));
const noop=()=>{},t=(en:string)=>en,ru=(_:string,translated:string)=>translated;
const bruno={id:'bruno',name:'Bruno & Alba',club:3,role:'ordinary' as const},santi={id:'santi',name:'Santi & Clara',club:3,role:'ordinary' as const},veteran={id:'veteran',name:'Mia & Leo',club:0,role:'veteran' as const};
const roster=[bruno,santi,veteran],totals={events:0,championships:0,finals:0,actualWins:0,actualLosses:0};
const base:RankedCupView={career:totals,season:totals,seasonNumber:1,seasonEvents:0,abandonedEvents:0};
const access:RankedCupAccess={ready:true,roster,qualifiedBy:2};
const props={access,t,you:'Alex',canStart:true,disabled:false,onStart:noop,onPlay:noop,onAbandon:noop};
const semi={a:santi,b:veteran,gamesA:2,gamesB:5,winnerId:veteran.id,simulated:true as const};
const semiWon={rivalId:bruno.id,won:true,gamesFor:5,gamesAgainst:3};
const semiLost={...semiWon,won:false,gamesFor:3,gamesAgainst:5};
const finalWon={rivalId:veteran.id,won:true,gamesFor:5,gamesAgainst:4};
const finalLost={...finalWon,won:false,gamesFor:4,gamesAgainst:5};
it('qualifies entry only from real mini-league win, not from projected ranking',()=>{
 const locked=renderToStaticMarkup(<RankedCupCard {...props} view={base} access={{ready:false,reason:'mini-win-required'}} leagueCompleted={0}/>);
 expect(locked).toContain('Complete a World League event with at least one real Live win.');
 expect(locked).toMatch(/data-testid="ranked-cup-start" disabled=""/);
 expect(locked).not.toContain('ranked-cup-last-result');
 const ready=renderToStaticMarkup(<RankedCupCard {...props} view={base} leagueCompleted={2}/>);
 expect(ready).toContain('League event 2 earned your entry.');
 expect(ready).toContain('stage-club-3.webp');
 expect(ready).not.toContain('NPC simulation');expect(ready).not.toContain('Cup champion');
});
it('first actual semifinal and resumed final have different cues; no NPC result before settlement',()=>{
 const initial={...base,active:{ordinal:1,roster,playerLegs:[],next:{rivalId:bruno.id,rivalName:bruno.name}}};
 const first=renderToStaticMarkup(<RankedCupCard {...props} view={initial}/>);
 expect(first).toContain('Prepare Live semifinal');expect(first).toContain('Bruno &amp; Alba');expect(first).toContain('bruno.webp');
 expect(first).not.toContain('data-testid="ranked-cup-npc"');
 const active:RankedCupView={...base,active:{ordinal:1,roster,playerLegs:[semiWon],next:{rivalId:veteran.id,rivalName:veteran.name,revisitClub:0},npcSemi:semi}};
 const second=renderToStaticMarkup(<RankedCupCard {...props} view={active} t={ru} resume/>);
 expect(second).toContain('Кубок 1 · финал');expect(second).toContain('Mia &amp; Leo');expect(second).toContain('Симуляция NPC');
 expect(second).toContain('Alex 5–3 Bruno &amp; Alba');expect(second).toContain('Продолжить сет кубка');
 expect(second).toMatch(/data-testid="ranked-cup-abandon" disabled=""/);
 expect(second).not.toContain('data-testid="ranked-cup-last-result"');
});
it('semifinal loss has NPC-only final, while champion and runner-up require the real final',()=>{
 const npcFinal={a:bruno,b:veteran,gamesA:2,gamesB:5,winnerId:veteran.id,simulated:true as const};
 const lost:RankedCupView={...base,last:{ordinal:1,roster,playerLegs:[semiLost],npcSemi:semi,npcFinal,winnerId:veteran.id,placement:'semifinal'}};
 const loss=renderToStaticMarkup(<RankedCupCard {...props} view={lost}/>);
 expect(loss).toContain('Semifinal finish');expect(loss).toContain('Final · NPC simulation');
 expect(loss.match(/data-testid="ranked-cup-real-leg"/g)).toHaveLength(1);expect(loss).not.toContain('Cup champion');
 const win:RankedCupView={...base,last:{ordinal:2,roster,playerLegs:[semiWon,finalWon],npcSemi:semi,winnerId:'you',placement:'champion'}};
 const champion=renderToStaticMarkup(<RankedCupCard {...props} view={win}/>);
 expect(champion).toContain('Cup champion');expect(champion).toContain('Final · Played Live');
 expect(champion).not.toContain('Final · NPC simulation');expect(champion.match(/data-testid="ranked-cup-real-leg"/g)).toHaveLength(2);
 const runner:RankedCupView={...base,last:{ordinal:3,roster,playerLegs:[semiWon,finalLost],npcSemi:semi,winnerId:veteran.id,placement:'runner-up'}};
 const second=renderToStaticMarkup(<RankedCupCard {...props} view={runner}/>);
 expect(second).toContain('Runner-up');expect(second).not.toContain('Cup champion');
 const impossible:RankedCupView={...base,last:{...win.last!,playerLegs:[semiWon]}};
 expect(renderToStaticMarkup(<RankedCupCard {...props} view={impossible}/>)).not.toContain('Cup champion');
});
it('shows additive Regional entry only from real Open Cup qualification, not a League place',()=>{
 const locked=renderToStaticMarkup(<RankedCupCard {...props} view={base} regionalAccess={{ready:false,reason:'open-champion-required'}} onStartRegional={noop}/>);
 expect(locked).toContain('Enter Open Cup');expect(locked).toContain('Win a completed Open Cup on court to qualify.');
 expect(locked).toMatch(/data-testid="ranked-regional-start" disabled=""/);
 const unavailable=renderToStaticMarkup(<RankedCupCard {...props} view={base} t={ru} regionalAccess={{ready:false,reason:'veteran-roster-required'}} onStartRegional={noop}/>);
 expect(unavailable).toContain('три доступные пары ветеранов');
 const ready=renderToStaticMarkup(<RankedCupCard {...props} view={base} regionalAccess={{ready:true,qualifiedBy:2,qualifiedOpenBy:4,roster}} canStartRegional onStartRegional={noop}/>);
 expect(ready).toContain('Unlocked by an actual Open Cup championship.');
 expect(ready).not.toMatch(/data-testid="ranked-regional-start" disabled=""/);
 expect(ready).not.toContain('Regional Cup champion');
});
it('real Regional bracket and actual placement are distinguished from Open Cup and no fake title',()=>{
 const active:RankedCupView={...base,active:{ordinal:4,tier:'regional',roster,playerLegs:[semiWon],next:{rivalId:veteran.id,rivalName:veteran.name,revisitClub:0},npcSemi:semi}};
 const ongoing=renderToStaticMarkup(<RankedCupCard {...props} t={ru} view={active}/>);
 expect(ongoing).toContain('Региональный кубок 4 · финал');
 expect(ongoing).not.toContain('Чемпион регионального кубка');
 const last:RankedCupView={...base,last:{ordinal:4,tier:'regional',roster,playerLegs:[semiWon,finalWon],npcSemi:semi,winnerId:'you',placement:'champion'}};
 const done=renderToStaticMarkup(<RankedCupCard {...props} view={last}/>);
 expect(done).toContain('Regional Cup champion');expect(done).toContain('Regional Cup 4 complete');
 expect(done).toContain('Final · Played Live');
});
const generated=(id:string,name:string,level:'national'|'international'|'elite',rating:number,style:'power'|'agility'|'control')=>({id,name,club:3,role:'world' as const,worldProfile:{rating,style,level}});
const genA=generated('gen-a','Lara & Silvia','national',102,'power'),genB=generated('gen-b','Ivo & Dario','national',104,'agility'),genC=generated('gen-c','Mila & Rami','national',107,'control');
const nationalRoster=[genA,genB,genC];
it('National and World access use actual prior cup champions, while eligible generated field shows frozen profile',()=>{
 const locked=renderToStaticMarkup(<RankedCupCard {...props} view={base} nationalAccess={{ready:false,reason:'regional-champion-required'}} worldAccess={{ready:false,reason:'national-champion-required'}} onStartNational={noop} onStartWorld={noop}/>);
 expect(locked).toContain('Win a completed Regional Cup on court to qualify.');
 expect(locked).toContain('Win a completed National Cup on court to qualify.');
 expect(locked).toMatch(/data-testid="ranked-national-start" disabled=""/);
 expect(locked).toMatch(/data-testid="ranked-world-start" disabled=""/);
 const ready=renderToStaticMarkup(<RankedCupCard {...props} view={base}
   nationalAccess={{ready:true,roster:nationalRoster,qualifiedBy:1,qualifiedTierBy:2,worldWeek:4}} canStartNational onStartNational={noop}
   worldAccess={{ready:false,reason:'world-roster-required'}} onStartWorld={noop}/>);
 expect(ready).toContain('Lara &amp; Silvia');expect(ready).toContain('National · rating 102');
 expect(ready).toContain('Power-focused athlete style');expect(ready).toContain('Three eligible pairs in this strength band are not available yet.');
 expect(ready).not.toMatch(/data-testid="ranked-national-start" disabled=""/);
 expect(ready).not.toContain('National Cup champion');
});
it('generated world opponent has actual authority profile, no invented portrait or result, and champion requires two actual wins',()=>{
 const elite=generated('elite','NoraX & Taro','elite',119,'control');
 const worldRoster=[elite,genB,genC];
 const active:RankedCupView={...base,active:{ordinal:6,tier:'world',roster:worldRoster,playerLegs:[],next:{rivalId:elite.id,rivalName:elite.name,worldProfile:elite.worldProfile}}};
 const ongoing=renderToStaticMarkup(<RankedCupCard {...props} view={active}/>);
 expect(ongoing).toContain('World Cup 6 · Semifinal');
 expect(ongoing).toContain('NoraX &amp; Taro');expect(ongoing).toContain('World elite · rating 119');
 expect(ongoing).toContain('Control-focused athlete style');expect(ongoing).toContain('ranked-league-crest');
 expect(ongoing).not.toContain('World Cup winner');
 const actual:RankedCupView={...base,last:{ordinal:6,tier:'world',roster:worldRoster,playerLegs:[{...semiWon,rivalId:elite.id},{...finalWon,rivalId:genC.id}],npcSemi:{a:genB,b:genC,gamesA:3,gamesB:5,winnerId:genC.id,simulated:true},winnerId:'you',placement:'champion'}};
 const done=renderToStaticMarkup(<RankedCupCard {...props} view={actual}/>);
 expect(done).toContain('World Cup winner · TEST');expect(done).toContain('Final · Played Live');
 expect(done).toContain('ranked-earned-cup-recognition');expect(done).not.toContain('Final · NPC simulation');
 // Read-only UI projection, no sporting state is awarded. Alpha reserves Crown for two verified World Cup wins.
 vi.stubGlobal('location',{search:'?unifiedAlphaTest=1'});
 try {
   expect(renderToStaticMarkup(<RankedCupCard {...props} view={active}/>)).not.toContain('Crown Champion');
   expect(renderToStaticMarkup(<RankedCupCard {...props} view={actual}/>)).toContain('World Cup · Crown Champion');
   const falseWinner:RankedCupView={...actual,last:{...actual.last!,playerLegs:[actual.last!.playerLegs[0]!]}};
   expect(renderToStaticMarkup(<RankedCupCard {...props} view={falseWinner}/>)).not.toContain('Crown Champion');
   const runnerUp:RankedCupView={...actual,last:{...actual.last!,placement:'runner-up',winnerId:genC.id,playerLegs:[actual.last!.playerLegs[0]!,{...actual.last!.playerLegs[1]!,won:false}]}};
   expect(renderToStaticMarkup(<RankedCupCard {...props} view={runnerUp}/>)).not.toContain('Crown Champion');
 } finally { vi.unstubAllGlobals(); }
});
it('earned history counts only two genuinely won legs, not abandoned or NPC-only titles',()=>{
 const history=[{ordinal:1,tier:'open' as const,legs:[semiWon,finalWon]},{ordinal:2,tier:'regional' as const,legs:[semiWon,finalLost]},
  {ordinal:3,tier:'national' as const,legs:[semiWon,finalWon]},{ordinal:4,tier:'world' as const,legs:[semiWon]}];
 const html=renderToStaticMarkup(<RankedCupCard {...props} view={base} history={history}/>);
 expect(html).toContain('Latest earned championship');expect(html).toContain('National Cup 3');
 expect(html).toContain('data-tier="open"');expect(html).toContain('data-tier="national"');
 expect(html).not.toContain('data-tier="world"');expect(html).not.toContain('data-tier="regional"');
});
import {createDelta} from '../w19/deltaEngine';
it('rival and partner relationship copy reads existing career records only',()=>{
 const initial=createDelta(1796800400000),partner=initial.athlete.selectedPartnerId;
 const active:RankedCupView={...base,active:{ordinal:1,roster,playerLegs:[],next:{rivalId:bruno.id,rivalName:bruno.name}}};
 const absent=renderToStaticMarkup(<RankedCupCard {...props} view={active} careerState={initial}/>);
 expect(absent).not.toContain('ranked-cup-relationships');
 const state={...initial,world:{version:1 as const,importedSets:0,series:{won:0,lost:0},rivals:{[bruno.name]:{played:5,won:2}}},
  athlete:{...initial.athlete,story:{...initial.athlete.story,pairHistory:{[partner]:{played:9,wins:4,sessions:1}}}}};
 const present=renderToStaticMarkup(<RankedCupCard {...props} view={active} careerState={state}/>);
 expect(present).toContain('Career vs this pair');expect(present).toContain('2–3');expect(present).toContain('9</strong> shared sets');
 expect(present).not.toContain('chemistry bonus');
});

it('makes genuine tier progress and return-to-final stakes visible in Premium only, no synthetic title',()=>{
 const history=[{ordinal:1,tier:'open' as const,legs:[semiWon,finalWon]},{ordinal:2,tier:'regional' as const,legs:[semiWon,finalLost]},{ordinal:3,tier:'national' as const,legs:[semiWon]}];
 const higher={...props,history,regionalAccess:access,onStartRegional:noop,nationalAccess:{ready:false,reason:'regional-champion-required'} as const,worldAccess:{ready:false,reason:'national-champion-required'} as const,onStartNational:noop,onStartWorld:noop};
 const markup=renderToStaticMarkup(<RankedCupCard {...higher} view={base} showTierProgress/>);
 expect(markup).toContain('Champion · defend your title');
 expect(markup).toContain('Finalist · return for the title');
 expect(markup).toMatch(/data-testid="ranked-tier-national-journey"[^]*?Qualification required/);
 expect(markup).toMatch(/data-testid="ranked-national-start" disabled=""/);
 expect(renderToStaticMarkup(<RankedCupCard {...higher} view={base} showTierProgress={false}/>)).not.toContain('ranked-tier-journey');
 const ongoing:RankedCupView={...base,active:{ordinal:4,tier:'regional',roster,playerLegs:[],next:{rivalId:bruno.id,rivalName:bruno.name}}};
 const current=renderToStaticMarkup(<RankedCupCard {...higher} view={ongoing} showTierProgress/>);
 expect(current).toContain('You reached the final before. Fight for your first title.');
 expect(current).not.toContain('ranked-tier-journey');
});
it('keeps earned qualification and removes repetitive prize caveats under a shared note',()=>{
 const html=renderToStaticMarkup(<RankedCupCard {...props} view={base} sharedNote/>);
 expect(html).not.toContain('ranked-league-note');expect(html).not.toContain('No automatic title or new prize.');
 expect(html).toContain('League event 2 earned your entry.');expect(html).toContain('Earn your place through results on court.');
});

it('prioritizes the highest actually enterable Cup without hiding earned placement or changing other access',()=>{
 visualPilot.on=true;
 try{
  const last: RankedCupView={...base,last:{ordinal:4,tier:'regional',roster,playerLegs:[semiWon,finalLost],npcSemi:semi,winnerId:veteran.id,placement:'runner-up'}};
  for(const lang of [t,ru]){
   const html=renderToStaticMarkup(<RankedCupCard {...props} view={last} t={lang}
     regionalAccess={access} canStartRegional onStartRegional={noop}
     nationalAccess={{ready:false,reason:'regional-champion-required'}} onStartNational={noop}
     worldAccess={access} canStartWorld={false} onStartWorld={noop}/>);
   const focus=html.indexOf('ranked-cup-priority'), other=html.indexOf('ranked-cup-start');
   expect(focus).toBeGreaterThan(0);
   expect(html.indexOf('ranked-regional-start')).toBeLessThan(other);
   expect(html).toMatch(/data-testid="ranked-national-start" disabled=""/);
   expect(html).toMatch(/data-testid="ranked-world-start" disabled=""/);
   expect(html).toContain('ranked-cup-last-result');
   expect(html).toContain('ranked-cup-result-bracket');
   expect(html).not.toContain('ranked-earned-cup-recognition');
  }
 }finally{visualPilot.on=false}
});

it('keeps the real reserved final as the only primary action under the pilot',()=>{
 visualPilot.on=true;
 try{
  const active:RankedCupView={...base,active:{ordinal:4,tier:'regional',roster,playerLegs:[semiWon],
    next:{rivalId:veteran.id,rivalName:veteran.name},npcSemi:semi}};
  const html=renderToStaticMarkup(<RankedCupCard {...props} view={active} resume regionalAccess={access} canStartRegional onStartRegional={noop}/>);
  expect(html).toContain('Resume cup set');
  expect(html).not.toContain('ranked-cup-priority');
  expect(html).not.toContain('ranked-regional-start');
  expect(html).toMatch(/data-testid="ranked-cup-abandon" disabled=""/);
  expect(html).toContain('ranked-cup-real-leg');
 }finally{visualPilot.on=false}
});

it('shows the actual first-ranked field pair and all other eligible opponents before entry with a distinct review route',()=>{
 visualPilot.on=true;
 try{
  const ready=renderToStaticMarkup(<RankedCupCard {...props} view={base} regionalAccess={access} canStartRegional onStartRegional={noop} onReviewGear={noop}
    nationalAccess={{ready:false,reason:'regional-champion-required'}} onStartNational={noop}/>);
  expect(ready).toContain('ranked-cup-preview-field');
  expect(ready).toMatch(/data-semi-rival="true"[^]*?Your semifinal[^]*?Bruno &amp; Alba/);
  expect(ready).toContain('bruno.webp');expect(ready).toContain('Other semifinal');
  expect(ready).toContain('Santi &amp; Clara');
  expect(ready).toContain('ranked-cup-review-gear');expect(ready).toContain('ranked-open-review-gear');
  expect(ready).not.toContain('ranked-national-review-gear');expect(ready).not.toContain('ranked-cup-semifinal-earned');
  expect(ready).toMatch(/data-testid="ranked-national-start" disabled=""/);
  const locked=renderToStaticMarkup(<RankedCupCard {...props} view={base} access={{ready:false,reason:'mini-win-required'}} onReviewGear={noop}/>);
  expect(locked).not.toContain('ranked-cup-preview-field');expect(locked).not.toContain('ranked-cup-review-gear');
  const active:RankedCupView={...base,active:{ordinal:4,tier:'regional',roster,playerLegs:[semiWon], next:{rivalId:veteran.id,rivalName:veteran.name},npcSemi:semi}};
  const match=renderToStaticMarkup(<RankedCupCard {...props} view={active} t={ru} onReviewGear={noop}/>);
  expect(match).toMatch(/ranked-cup-semifinal-earned[^]*?Полуфинал выигран[^]*?5–3 · Bruno &amp; Alba/);
  expect(match).not.toContain('ranked-cup-preview-field');expect(match).not.toContain('ranked-cup-review-gear');
 }finally{visualPilot.on=false}
});

it('offers gear, actual technique and partner review only before an eligible event is entered',()=>{
 visualPilot.on=true;
 try{
  const ready=renderToStaticMarkup(<RankedCupCard {...props} view={base} regionalAccess={access} canStartRegional onStartRegional={noop} onReviewGear={noop} onReviewSection={noop} techniquesAvailable/>);
  expect(ready).toContain('ranked-cup-review-talents'); expect(ready).toContain('ranked-cup-review-partner');
  expect(ready).toContain('ranked-open-review-partner'); expect(ready).not.toContain('ranked-national-review-partner');
  const locked=renderToStaticMarkup(<RankedCupCard {...props} view={base} access={{ready:false,reason:'mini-win-required'}} onReviewGear={noop} onReviewSection={noop} techniquesAvailable/>);
  expect(locked).not.toContain('ranked-cup-review-talents');expect(locked).not.toContain('ranked-cup-review-partner');
  const active:RankedCupView={...base,active:{ordinal:4,tier:'regional',roster,playerLegs:[semiWon],next:{rivalId:veteran.id,rivalName:veteran.name},npcSemi:semi}};
  const match=renderToStaticMarkup(<RankedCupCard {...props} view={active} onReviewGear={noop} onReviewSection={noop} techniquesAvailable/>);
  expect(match).not.toContain('ranked-cup-review-talents');expect(match).not.toContain('ranked-cup-review-partner');
 }finally{visualPilot.on=false}
});

it('names the actual Regional first pair even when a higher cup is the primary action',()=>{
 visualPilot.on=true;
 try{
  const secondary={...access,ready:true as const,roster:[veteran,santi,bruno],rotatingDraw:1 as const};
  const html=renderToStaticMarkup(<RankedCupCard {...props} view={base} regionalAccess={secondary} canStartRegional onStartRegional={noop} nationalAccess={access} canStartNational onStartNational={noop}/>);
  expect(html).toContain('Your semifinal: Mia &amp; Leo');expect(html).toContain('Santi &amp; Clara · Bruno &amp; Alba');
 }finally{visualPilot.on=false;}
});

it('World draw bracket uses the actual first drawn profile without representing a projected title',()=>{
 const tier='national',identity='1796800400000',week=23,roster=generatedWorldRoster(identity,week,tier,3)!.map(worldProfile=>({
   id:worldProfile.pairId,name:worldProfile.name,club:3,role:'world' as const,worldProfile
 }));
 const next=roster[0]!;
 const view:RankedCupView={...base,active:{ordinal:4,tier,roster,playerLegs:[],next:{rivalId:next.id,rivalName:next.name,worldProfile:next.worldProfile}}};
 const html=renderToStaticMarkup(<RankedCupCard {...props} view={view}/>);
 expect(html).toContain(next.name.replace('&','&amp;'));
 expect(html).toContain(roster[1]!.name.replace('&','&amp;'));
 expect(html).toContain(roster[2]!.name.replace('&','&amp;'));
 expect(html).toContain('Result not yet available');
 expect(html).not.toContain('National Cup champion');
 expect(html).not.toContain('Final · Played Live');
});
