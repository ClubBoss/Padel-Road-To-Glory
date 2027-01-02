import {describe,expect,it} from 'vitest';
import {createDelta,type DeltaState} from '../w19/deltaEngine';
import {freshRoad} from '../longTerm/preCrownRoad';
import {freshAlphaRating,freshRating,type RatingEntry,type RatingV1} from '../liveSettlement/ratingLedger';
import {freshWorldBlock,isGuideNote,rememberGuide} from './model';
import {BEATS} from './storyBeats';
import {PEOPLE,sceneMark,storyCount} from './storyline';
import {alphaStoryContentEnabled,alphaChapterBeats,alphaStoryCount,alphaStoryNext,alphaInterludes,alphaUnreadInterludes} from './alphaStoryContent';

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
