import {describe,expect,it} from 'vitest';
import {createDelta,type DeltaState} from '../w19/deltaEngine';
import {freshRoad} from '../longTerm/preCrownRoad';
import {comparableCatalog,COMPARABLE_WORLD_GATES} from '../longTerm/comparableRating';
import {freshSmoothEconomy} from '../economyPilot/comparableEconomy';
import {createArchiveCareer} from '../v10g/sportFirst';
import {FEATURES} from './opening';
import {freshAlphaRating,freshRating,type RatingEntry,type RatingV1} from '../liveSettlement/ratingLedger';
import {freshWorldBlock,isGuideNote,rememberGuide} from './model';
import {BEATS} from './storyBeats';
import {PEOPLE,sceneMark,storyCount} from './storyline';
import {alphaStoryContentEnabled,alphaChapterBeats,alphaStoryCount,alphaStoryNext,alphaMainQuest,alphaResultMoment,alphaInterludes,alphaUnreadInterludes} from './alphaStoryContent';

const born=createDelta(77);
const base:DeltaState={...born,roadV1:freshRoad('ladder')};
const ledger=freshAlphaRating(String(base.athlete.createdAtMs),'hybrid','ladder');
const match=(seq:number,won:boolean,rating:number,extra:Partial<Extract<RatingEntry,{t:'match'}>>={}):Extract<RatingEntry,{t:'match'}>=>
  ({t:'match',seq,matchId:'m'+seq,kind:'club',rival:'Nora & Sam',won,change:won?6:-2,rating,foe:16,road:null,...extra});
const forfeit:RatingEntry={t:'forfeit',seq:1,reservation:1,setup:'f',event:null,kind:'club',rival:'Nora & Sam',change:0,rating:0,road:null,foe:16};
const log=(...entries:RatingEntry[]):RatingV1=>({...ledger,log:entries,rating:entries.at(-1)?.rating??0});
const text=(beats:ReturnType<typeof alphaChapterBeats>)=>beats?.map(b=>b.text[0]).join(' ')??'';
const ids=(s:DeltaState,r:RatingV1=ledger)=>alphaInterludes(s,r,undefined,false).map(i=>i.id);

// These are deliberately projected read-only UI facts, not forged native careers
// or a claim that synthetic ledger entries pass sporting save authority.
describe('isolated first chapters and optional narrative moments',()=>{
  it('requires the actual Alpha identity, matching field, and English scope; leaves the old control intact',()=>{
    const old=JSON.stringify(BEATS),ordinary={...base,roadV1:undefined},road={...base,roadV1:freshRoad()};
    for(const [state,rating,ru] of [
      [ordinary,ledger,false],[road,ledger,false],[base,freshRating(ledger.career),false],
      [base,{...ledger,career:'another'},false],[base,{...ledger,field:'card' as const},false],[base,ledger,true],
    ] as const){
      expect(alphaStoryContentEnabled(state,rating,ru)).toBe(false);
      expect(alphaChapterBeats(0,state,rating,ru)).toBeUndefined();
      expect(alphaInterludes(state,rating,undefined,ru)).toEqual([]);
    }
    expect(alphaStoryContentEnabled(base,ledger,false)).toBe(true);
    expect(text(alphaChapterBeats(0,base,ledger,false))).toContain('pink racket with a duck');
    expect(text(alphaChapterBeats(0,base,ledger,false))).not.toContain('Mia and Leo are already on court');
    expect(alphaChapterBeats(1,base,ledger,false)).toBeUndefined();
    expect(alphaChapterBeats(2,base,ledger,false)).toBeUndefined();
    expect(JSON.stringify(BEATS)).toBe(old);
  });
  it('requires an actual settled first win, and reacts to a first loss without treating a forfeit as a played loss',()=>{
    const won={...base,matchSeq:1,wins:1},lost={...base,matchSeq:1,wins:0};
    expect(alphaChapterBeats(1,won,ledger,false)).toBeUndefined();
    expect(alphaChapterBeats(1,won,log(match(2,true,6)),false)).toBeUndefined();
    expect(text(alphaChapterBeats(1,won,log(match(1,true,6)),false))).toContain('final score is blank');
    expect(ids(lost,log(match(1,false,0)))).toContain('alphafirst');
    expect(ids(lost,log(forfeit))).not.toContain('alphafirst');
    expect(ids(won,log(match(1,true,6)))).not.toContain('alphafirst');
    expect(alphaInterludes({...won,matchSeq:2},log(match(1,true,8),match(2,false,8)),undefined,false).find(x=>x.id==='alphafirst')?.seq).toBe(2);
    expect(storyCount(won)).toBe(2);expect(storyCount(lost)).toBe(1);
  });
  it('retains an earned admission page after rating falls but never invents the opening',()=>{
    const d={...base,matchSeq:2,wins:1};
    expect(ids(d,log(match(1,true,49),match(2,false,48)))).not.toContain('alphaentry');
    expect(ids(d,log(match(1,true,50),match(2,false,48)))).toContain('alphaentry');
    expect(ids({...d,matchSeq:0},log(match(1,true,50)))).not.toContain('alphaentry');
    const entry={...base,roadV1:{...base.roadV1!,entered:1,active:{kind:'title' as const,chapter:0,edition:1,wins:[]}}};
    expect(ids(entry)).toContain('alphaentry');
    expect(ids({...entry,roadV1:{...entry.roadV1!,active:{...entry.roadV1.active,kind:'open'}}})).not.toContain('alphaentry');
  });
  it('names one genuine beaten-on-rematch pair; no forfeit, unrelated pair, or unearned partner claim',()=>{
    const d={...base,matchSeq:3,wins:2};
    const other=match(2,true,6,{rival:'Mia & Leo'}),won=match(3,true,12);
    expect(ids(d,log(forfeit,other,won))).not.toContain('alpharem');
    const data=alphaInterludes(d,log(match(1,false,0),other,won),undefined,false);
    const rem=data.find(x=>x.id==='alpharem')!;
    expect(rem.seq).toBe(3);expect(text(rem.beats)).toContain('Nora & Sam again. This time, you won.');
    expect(text(rem.beats)).not.toMatch(/Mateo|Sofia|Lucas/);
    const sameNameNextClub=log(match(1,false,0),match(2,true,50,{kind:'title',road:{kind:'title',edition:1,round:1},rival:'Inez & Dani'}),won);
    expect(ids({...d,cleared:1},sameNameNextClub)).not.toContain('alpharem');
  });
  it('uses actual Regional activity and actual Arena final, not a rating prediction or a mere invitation',()=>{
    const title=(seq:number,edition:number,rival:string,round:number)=>match(seq,true,100*seq,{kind:'title',rival,road:{kind:'title',edition,round}});
    const l=log(title(1,1,'Inez & Dani',1),match(2,true,100,{rival:'Lina & Hugo'}),title(3,2,'Camila & Diego',2),title(4,3,'Valeria & Tomas',2));
    expect(ids({...base,cleared:1,matchSeq:1},l)).not.toContain('alphaclay');
    expect(ids({...base,cleared:1,matchSeq:2},l)).toContain('alphaclay');
    const arena={...base,cleared:3,matchSeq:4,wins:4};
    expect(ids(arena,l)).not.toContain('alphaarena');expect(ids(arena,l)).not.toContain('alphafinal');
    const run={kind:'title' as const,chapter:3,edition:4,wins:[5,6]};
    expect(ids({...arena,roadV1:{...arena.roadV1!,entered:4,active:run}},l)).toContain('alphaarena');
    expect(ids({...arena,roadV1:{...arena.roadV1!,entered:4,active:run}},l)).not.toContain('alphafinal');
    expect(ids({...arena,roadV1:{...arena.roadV1!,entered:4,active:{...run,wins:[5,6,7]}}},l)).toContain('alphafinal');
    const failed=match(8,false,428,{kind:'title',rival:'Helena & Marco',road:{kind:'title',edition:4,round:3}});
    const historical=alphaInterludes({...arena,matchSeq:8},log(...l.log,failed),undefined,false).find(x=>x.id==='alphafinal');
    expect(historical?.seq).toBe(8);
    const semifinals=match(7,true,430,{kind:'title',rival:'Other pair',road:{kind:'title',edition:4,round:2}});
    expect(ids({...arena,matchSeq:8},log(...l.log,semifinals,{...forfeit,seq:8,road:{kind:'title',edition:4,round:3}}))).toContain('alphafinal');expect(text(historical?.beats)).toContain('whatever you put in that square');expect(text(historical?.beats)).not.toContain('you won');
  });
  it('uses actual completed League I, never just a rank or a World Cup title, and leaves optional medals out of sporting consequences',()=>{
    const crowned={...base,cleared:4,matchSeq:30,wins:30};
    const cups={titles:{open:1,regional:1,national:1,world:1},open:[],division:{div:0 as const,open:true,have:12,need:12}};
    const pages=(c:typeof cups)=>alphaInterludes(crowned,ledger,c,false);
    expect(pages({...cups,division:{...cups.division,open:false}}).some(s=>s.id==='alphaleague')).toBe(false);
    expect(pages({...cups,titles:{...cups.titles,world:0}}).some(s=>s.id==='alphaleague')).toBe(false);
    const epic=pages(cups).find(s=>s.id==='alphaleague')!;
    expect(text(epic.beats)).toContain('World League I is complete');
    expect(storyCount(crowned,cups)).toBe(6); // The legacy profile's medals dependency stays untouched.
    expect(storyCount(crowned,cups,log(match(1,true,50)),false)).toBe(12);
  });
  it('opens twelve sequential Alpha chapters from true milestones, without Arena medals or a new League condition',()=>{
    const title=(seq:number,edition:number,rival:string,round:number,rating:number)=>match(seq,true,rating,{kind:'title',rival,road:{kind:'title',edition,round}});
    const r=[match(1,true,8),match(2,true,50),title(3,1,'Inez & Dani',1,65),title(4,2,'Camila & Diego',2,235),title(5,3,'Valeria & Tomas',2,300),match(6,true,420),title(7,4,'Helena & Marco',3,440)];
    const cups=(n:number)=>({titles:Object.fromEntries(['open','regional','national','world'].slice(0,n).map(t=>[t,1])),open:[]});
    const stages=[{seq:0,cleared:0,cups:0},{seq:1,cleared:0,cups:0},{seq:2,cleared:0,cups:0},{seq:3,cleared:1,cups:0},{seq:4,cleared:2,cups:0},{seq:5,cleared:3,cups:0},{seq:6,cleared:3,cups:0},{seq:7,cleared:4,cups:0},...Array.from({length:4},(_,i)=>({seq:7,cleared:4,cups:i+1}))];
    stages.forEach(({seq,cleared,cups:n},i)=>{
      const state={...base,matchSeq:seq,wins:seq,cleared,arenaMedals:[]};
      const rating=log(...r.slice(0,seq)),c=cups(n);
      expect(alphaStoryCount(state,rating,c,false),`stage ${i}`).toBe(i+1);
      expect(storyCount(state,c,rating,false)).toBe(i+1);
      expect(alphaChapterBeats(i,state,rating,false,c)).toBeDefined();
      expect(alphaChapterBeats(i+1,state,rating,false,c)).toBeUndefined();
      expect(alphaStoryCount({...state,arenaMedals:['glass','overhead','precision']},rating,c,false)).toBe(i+1);
      expect(storyCount(state,c,rating,true)).toBe(storyCount(state,c));
      expect(alphaStoryNext(i+1,i)).toBe(i);
      expect(alphaStoryNext(i+1,i+1)).toBeUndefined();
      expect(storyCount(state,c)).toBeLessThanOrEqual(i+1);
    });
    const arena={...base,matchSeq:7,wins:7,cleared:4};
    const alpha=log(...r);
    expect(text(alphaChapterBeats(7,arena,alpha,false,cups(0)))).toContain('Arena title belongs');
    expect(text(alphaChapterBeats(7,arena,alpha,false,cups(0)))).not.toContain('World Cup: the Crown');
    expect(alphaStoryCount(arena,alpha,{titles:{world:1},open:[]},false)).toBe(8);
    // Preserve the order of revealed clues and the two different historical finals.
    const municipal=alphaChapterBeats(3,arena,alpha,false,cups(0))!;
    expect(municipal.filter(b=>b.prop==='duck1')).toHaveLength(0);
    expect(municipal.filter(b=>b.prop==='duck2')).toHaveLength(1);
    expect(text(municipal)).toContain('The line for Elena is empty.');
    expect(text(alphaChapterBeats(5,arena,alpha,false,cups(0)))).not.toContain('Play your final');
    expect(text(alphaChapterBeats(6,arena,alpha,false,cups(0)))).toContain('Elena taps the draw');
    expect(text(alphaChapterBeats(7,arena,alpha,false,cups(0)))).toContain('Elena signs beside his name');
    const reconciliation=alphaChapterBeats(10,arena,alpha,false,cups(3))!;
    expect(text(reconciliation)).toContain('On the back she writes: “Today: 4:6 to Nora and Sam.”');
    expect(reconciliation.some(b=>b.prop==='filled')).toBe(false);
    const final=text(alphaChapterBeats(11,arena,alpha,false,cups(4)));
    expect(final).toContain('World Cup: the Crown');
    expect(final).toContain('Three point two kilos');
    expect(final).not.toContain('There is no higher board');
    expect(alphaInterludes(arena,alpha,cups(4),false).some(x=>x.id==='alphamedals')).toBe(false);
    expect(alphaInterludes({...arena,arenaMedals:['glass','overhead','precision']},alpha,cups(0),false).some(x=>x.id==='alphamedals')).toBe(true);
    expect(alphaStoryCount({...arena,cleared:3},alpha,cups(4),false)).toBe(7);
    expect(alphaStoryCount(arena,log(),cups(4),false)).toBe(1);
    const late={...base,cleared:3,matchSeq:7,wins:6};
    expect(alphaStoryCount(late,log(...r.slice(0,6),match(7,false,418)),cups(0),false)).toBe(7);
  });
  it('offers each new bridge only after its matching played fact, never again on later results',()=>{
    // Projected read-only facts. The production caller supplies a validated ledger.
    const set=(seq:number,rating:number,kind:'open'|'title',round:number,final=false)=>match(seq,true,rating,{kind:kind==='title'&&final?'title':'club',road:{kind,edition:seq,round}});
    const entries=[
      set(1,8,'open',0),set(2,16,'open',1),match(3,true,50),
      set(4,65,'title',1,true),match(5,true,100),match(6,true,150),
      set(7,155,'title',1),set(8,180,'title',2,true),match(9,true,240),
      match(10,true,290),set(11,305,'title',2,true),match(12,true,380),
      set(13,400,'open',3),set(14,440,'title',3,true),match(15,true,445,{kind:'league'}) ];
    const clearing=[0,0,0,1,1,1,1,2,2,2,3,3,3,4,4];
    const stages=[['alphaopen',2],['alpharegqual',6],['alpharegf',7],['alphacoast',9],['alphacoastq',10],['alphaarrive',12],['alphaacup',13],['alphaworld',15]] as const;
    const earned=(seq:number)=>alphaInterludes({...base,matchSeq:seq,wins:seq,cleared:clearing[seq-1]??0},log(...entries.slice(0,seq)),undefined,false);
    for(const [id,seq] of stages){
      expect(earned(seq-1).some(page=>page.id===id),id).toBe(false);
      const moment=earned(seq).find(page=>page.id===id)!;
      expect(moment?.seq).toBe(seq);
      expect(moment.beats).toHaveLength(2);
      expect(isGuideNote({seen:id})).toBe(true);
      expect(earned(15).filter(page=>page.id===id)).toHaveLength(1);
      expect(alphaResultMoment([moment],[],seq,true,false)?.id).toBe(id);
      expect(alphaResultMoment([moment],[],seq+1,true,false)).toBeUndefined();
      expect(alphaResultMoment([moment],[id],seq,true,false)).toBeUndefined();
      expect(alphaResultMoment([moment],[],seq,false,false)).toBeUndefined();
      expect(alphaResultMoment([moment],[],seq,true,true)).toBeUndefined();
      expect(alphaResultMoment([moment],Array.from({length:48},(_,i)=>String(i)),seq,true,false)).toBeUndefined();
    }
    const all=earned(15);expect(new Set(all.map(page=>page.id)).size).toBe(all.length);
    const blocked=log(entries[0]!,{...forfeit,seq:2,road:{kind:'open',edition:2,round:1}});
    expect(ids({...base,matchSeq:2,wins:1},blocked)).not.toContain('alphaopen');
    expect(alphaInterludes({...base,matchSeq:15,wins:15,cleared:4},log(...entries),undefined,true)).toEqual([]);
    const missedRanked=log(...entries.slice(0,14),match(15,false,430,{kind:'league'}));
    expect(ids({...base,matchSeq:15,wins:14,cleared:4},missedRanked)).not.toContain('alphaworld');
  });
  it('reads one next Main Quest from actual story progress and records no additional entitlement',()=>{
    const fresh=alphaMainQuest(base,ledger,undefined,false);
    expect(fresh).toEqual({count:1,next:'First win'});
    const d={...base,matchSeq:1,wins:1};
    expect(alphaMainQuest(d,log(match(1,true,8)),undefined,false)).toEqual({count:2,next:'Municipal Championship opens',detail:'Rating 8/50'});
    const admitted={...d,roadV1:{...base.roadV1!,active:{kind:'title' as const,chapter:0,edition:1,wins:[]}}};
    expect(alphaMainQuest(admitted,log(match(1,true,50)),undefined,false)).toEqual({count:3,next:'Municipal title',detail:'0/2 rounds won'});
    const late={...d,cleared:4};
    expect(alphaMainQuest(late,log(match(1,true,50)),{titles:{open:1,regional:1,national:1,world:1},open:[]},false)).toEqual({count:12,next:'World Cup Crown earned'});
    expect(alphaMainQuest(d,ledger,undefined,true)).toBeUndefined();
  });
  it('acknowledgements fit existing guide schema and can be filtered without mutating the saved facts or old scene markers',()=>{
    const state={...base,matchSeq:2,wins:1},r=log(match(1,false,0),match(2,true,50)),before=JSON.stringify([state,r]);
    const scenes=alphaInterludes(state,r,undefined,false);
    expect(scenes.length).toBe(3);
    const occupied=new Set(PEOPLE.flatMap(p=>[1,2,3].map(n=>sceneMark(p.id,n))));
    let w=freshWorldBlock(state);
    for(const s of scenes){expect(occupied.has(s.id)).toBe(false);expect(isGuideNote({seen:s.id})).toBe(true);w=rememberGuide(w,{seen:s.id})!;}
    expect(alphaUnreadInterludes(scenes,w.guide?.seen)).toEqual([]);
    expect(JSON.stringify([state,r])).toBe(before);
    expect(alphaInterludes(state,r,undefined,false)).toEqual(scenes);
  });
});


// These projected facts exercise the read-only selector; the native save
// authority separately proves receipt/identity/reward-witness integrity.
it('earns the same postcard from the first eligible signed world-win fact after four actual titles, before a Cup title',()=>{
  const title=(seq:number,round:number,rival:string)=>match(seq,true,seq*50,{kind:'title',rival,road:{kind:'title',edition:seq,round}});
  const titles=[title(1,1,'Inez & Dani'),title(2,2,'Camila & Diego'),title(3,2,'Valeria & Tomas'),title(4,3,'Helena & Marco')];
  const pair=comparableCatalog(ledger.career).find(p=>p.reference>=2200)!;
  const win=(seq:number,extra:Partial<Extract<RatingEntry,{t:'match'}>>={})=>match(seq,true,pair.reference+8,{kind:'world',opponentId:pair.id,rival:pair.name,foe:pair.reference,change:8,road:null,...extra});
  const rated=(law:'world-comparable-elo'|'world-long-ladder'|'hybrid',entries:RatingEntry[])=>({...log(...entries),law});
  const postcard=(entries:RatingEntry[],law:'world-comparable-elo'|'world-long-ladder'|'hybrid'='world-comparable-elo',cleared=4,seq=entries.at(-1)?.seq??0)=>alphaInterludes({...base,cleared,matchSeq:seq,wins:seq},rated(law,entries),undefined,false).find(x=>x.id==='alphaworld');
  const early=win(5);
  expect(postcard([...titles,early])).toMatchObject({seq:5,title:'A postcard from home'});
  expect(postcard([...titles,early])?.beats).toHaveLength(2);
  expect(postcard([...titles,early,match(6,true,2400,{kind:'cup'})])?.seq).toBe(5);
  // The story demands both a cleared state AND four preceding actual title facts.
  expect(postcard([...titles.slice(0,3),early])).toBeUndefined();
  expect(postcard([...titles,early],'world-comparable-elo',3)).toBeUndefined();
  expect(postcard([...titles,early],'world-comparable-elo',4,4)).toBeUndefined();
  expect(postcard([win(1),...titles.slice(1),title(5,1,'Inez & Dani')])).toBeUndefined();
  // A name alone, an unknown/other identity, wrong reference, zero gain or
  // a win outside the strict rating band do not accelerate the story.
  for(const bad of [win(5,{won:false}),win(5,{opponentId:undefined}),win(5,{opponentId:'unrated:world:'+pair.name}),
    win(5,{opponentId:'n999'}),win(5,{rival:'Other & Pair'}),win(5,{foe:pair.reference+1}),
    win(5,{change:0}),win(5,{rating:pair.reference+109}),win(5,{change:10}),
    win(5,{matchId:'quick:5'}),win(5,{road:{kind:'open',edition:5,round:0}}),
    {...forfeit,seq:5,kind:'world' as const,opponentId:pair.id,foe:pair.reference}])expect(postcard([...titles,bad])).toBeUndefined();
  const first=postcard([...titles,win(5,{change:0}),win(6)])!;
  expect(first.seq).toBe(6);
  expect(alphaResultMoment([first],[],6,true,false)?.id).toBe('alphaworld');
  expect(alphaResultMoment([first],['alphaworld'],6,true,false)).toBeUndefined();
  expect(alphaResultMoment([first],[],7,true,false)).toBeUndefined();
  expect(alphaResultMoment([first],[],6,true,true)).toBeUndefined();
  expect(alphaResultMoment([first],Array.from({length:48},(_,i)=>String(i)),6,true,false)).toBeUndefined();
  // The old long law already admits a separate world kind without an opponentId;
  // other profiles retain their original first Cup/League fallback.
  const oldWorld=win(5,{opponentId:undefined,foe:2690,change:32,rating:2145});
  expect(postcard([...titles,oldWorld],'world-long-ladder')?.seq).toBe(5);
  expect(postcard([...titles,oldWorld],'hybrid')).toBeUndefined();
  expect(postcard([...titles,oldWorld,match(6,true,2450,{kind:'league'})],'hybrid')?.seq).toBe(6);
  expect(postcard([...titles,match(5,true,2450,{kind:'cup'}),win(6)])?.seq).toBe(5);
});

// Fair isolated TEST only: read-only presentation fixtures. Actual signed
// carrier coverage is separate; these deliberately do not emulate a save.
const fairBase={...base,roadV1:freshRoad('ladder',true),archive:{...createArchiveCareer(77,'sport-stable').archive!,comparableEconomyV1:freshSmoothEconomy(3)}};
const fairLedger=(...entries:RatingEntry[]):RatingV1=>({...log(...entries),law:'world-comparable-elo'});
const fairTitle=(seq:number,round:number,rival:string,rating:number)=>match(seq,true,rating,{kind:'title',rival,road:{kind:'title',edition:seq,round}});
const fairTitles=[fairTitle(1,1,'Inez & Dani',208),fairTitle(2,2,'Camila & Diego',858),fairTitle(3,2,'Valeria & Tomas',1708),fairTitle(4,3,'Helena & Marco',2208)];

it('shows the actual Regional and Coastal Main Quest rating target before qualification only in the fair profile',()=>{
  const clay={...fairBase,cleared:1,matchSeq:3,wins:2};
  const regional=match(2,true,530,{change:8}),lost=match(3,false,523,{change:-7});
  expect(alphaMainQuest(clay,fairLedger(fairTitles[0]!,regional,lost),undefined,false)).toEqual({count:4,next:'Regional title',detail:'Rating 523 · Best 530/850'});
  const coastal={...fairBase,cleared:2,matchSeq:3,wins:3};
  expect(alphaMainQuest(coastal,fairLedger(...fairTitles.slice(0,2),match(3,true,1284)),undefined,false)).toEqual({count:5,next:'Masters title',detail:'Rating 1284/1700'});
  const eligible=fairLedger(...fairTitles.slice(0,2),match(3,true,1700));
  expect(alphaMainQuest(coastal,eligible,undefined,false)?.detail).toBeUndefined();
  const active={...coastal,roadV1:{...coastal.roadV1!,active:{kind:'title' as const,chapter:2,edition:3,wins:[2]}}};
  expect(alphaMainQuest(active,eligible,undefined,false)?.detail).toBe('1/3 rounds won');
  const old={...clay,archive:{...clay.archive!,comparableEconomyV1:freshSmoothEconomy(2)}};
  expect(alphaMainQuest(old,fairLedger(fairTitles[0]!,regional,lost),undefined,false)?.detail).toBeUndefined();
});

it('earns one fair world waymark from a real credited world-win fact at the regional rating threshold, never from a name or title claim',()=>{
  const gate=COMPARABLE_WORLD_GATES.regional;
  const pair=comparableCatalog(ledger.career).find(p=>p.reference>=gate&&p.reference<=gate+100)!;
  const win=(seq:number,extra:Partial<Extract<RatingEntry,{t:'match'}>>={}):Extract<RatingEntry,{t:'match'}>=>
    match(seq,true,pair.reference+8,{kind:'world',opponentId:pair.id,rival:pair.name,foe:pair.reference,change:8,road:null,...extra});
  const d={...fairBase,cleared:4,matchSeq:6,wins:6};
  const cue=(entries:RatingEntry[],state=d,r:RatingV1=fairLedger(...entries))=>alphaInterludes(state,r,undefined,false).find(x=>x.id==='alphawaymark');
  const won=win(5);
  const moment=cue([...fairTitles,won,win(6)])!;
  expect(moment).toMatchObject({seq:5,title:'Through the glass'});
  expect(moment.beats).toHaveLength(2);
  expect(cue([...fairTitles,won,win(6)],{...d,matchSeq:4})).toBeUndefined();
  expect(cue([...fairTitles.slice(0,3),won])).toBeUndefined();
  expect(cue([...fairTitles,won],{...d,cleared:3})).toBeUndefined();
  for(const bad of [win(5,{rating:gate-1}),win(5,{won:false}),win(5,{change:0}),win(5,{matchId:'quick:5'}),
    win(5,{foe:pair.reference+1}),win(5,{opponentId:'n999'}),win(5,{kind:'cup'}),
    {...forfeit,seq:5,kind:'world' as const,opponentId:pair.id,foe:pair.reference}])expect(cue([...fairTitles,bad])).toBeUndefined();
  expect(cue([...fairTitles,won],{...d,archive:{...d.archive!,comparableEconomyV1:freshSmoothEconomy(2)}})).toBeUndefined();
  expect(cue([...fairTitles,won],d,{...fairLedger(...fairTitles,won),law:'world-long-ladder'})).toBeUndefined();
  expect(alphaResultMoment([moment],[],5,true,false)).toEqual(moment);
  expect(alphaResultMoment([moment],[],6,true,false)).toBeUndefined();
  expect(alphaResultMoment([moment],[moment.id],5,true,false)).toBeUndefined();
  expect(alphaResultMoment([moment],[],5,true,true)).toBeUndefined();
  // All possible guide marks still fit. No widened validator, eviction, or
  // new save field. A completed reader can replay, not re-earn, the scene.
  const oldIds=['alphafirst','alphaentry','alphaclay','alpharem','alphaarena','alphafinal','alphamedals','alphaleague',
    'alphaopen','alpharegqual','alpharegf','alphacoast','alphacoastq','alphaarrive','alphaacup','alphaworld'];
  const keys=[...FEATURES.map(f=>f.id),...PEOPLE.flatMap(p=>[1,2,3].map(n=>sceneMark(p.id,n))),...oldIds,moment.id];
  expect(new Set(keys).size).toBe(48);
  let world=freshWorldBlock(d);
  for(const key of keys){expect(isGuideNote({seen:key})).toBe(true);world=rememberGuide(world,{seen:key})!;}
  expect(world.guide?.seen).toHaveLength(48);
  expect(rememberGuide(world,{seen:moment.id})).toBeNull();
  expect(alphaUnreadInterludes([moment],world.guide?.seen)).toEqual([]);
});
