import { titleGates, type RatingLawId } from '../liveSettlement/ratingLaws';
/**
 * English-first narrative slice for the isolated Unified Alpha TEST.
 * Read-only content: it introduces no gate, reward, match action or saved field.
 * Existing storyBeats/storyline remain the control. A consumer may replace only
 * the earned chapters returned here, and offer derived optional interludes.
 */
import type { CupProgress } from '../careerReputation/model';
import { ALPHA_RATING_PROFILE, earnedRatingPeak, type RatingEntry, type RatingV1 } from '../liveSettlement/ratingLedger';
import { roadRounds } from '../longTerm/preCrownRoad';
import { COMPARABLE_WORLD_GATES, comparableByIdentity, comparableStakes } from '../longTerm/comparableRating';
import type { DeltaState } from '../w19/deltaEngine';
import { BEATS, type Beat, type Who } from './storyBeats';

type StoryState = Pick<DeltaState,'athlete'|'cleared'|'matchSeq'|'wins'|'roadV1'|'arenaMedals'|'archive'>;
const line=(who:readonly Who[],text:string,prop?:Beat['prop'],place?:Beat['place']):Beat=>
  ({who,text:[text,text],...(prop?{prop}:{}),...(place?{place}:{})});

/** A caller must pass the already-authoritative rating context and saved athlete,
 * not a URL parameter. No other career or Russian view receives replacement text. */
export function alphaStoryContentEnabled(state:StoryState,rating:RatingV1|undefined,ru:boolean):boolean{
  return !ru && Boolean(state.roadV1?.field && rating?.profile===ALPHA_RATING_PROFILE && rating.v===4 &&
    rating.field===state.roadV1.field && rating.career===String(state.athlete.createdAtMs));
}

/** The pink racket and first earned name remain the same original story.
 * No fixed next pair: Alpha can choose a club match or a Knockout tournament. */
const PROLOGUE:readonly Beat[]=[
  line(['rosa'],'Rosa, the baker, catches you looking at the court again. “You’ll wear a hole in that window.”',undefined,'bakery'),
  line(['rosa'],'“You won our raffle.” She hands you a pink racket with a duck on it.', 'duck0','bakery'),
  line(['elena'],'Across the street, coach Elena looks at the duck for a long time. “Where did you get that?”','duck0'),
  line(['elena'],'“Hang this one at home. I’ll lend you a normal one.”'),
  line([], 'The club board is covered with names. You want yours at the very top.','names0'),
  line(['mateo','elena'],'“Meet Mateo,” says Elena. “Two against two. Let’s find out how you play.”'),
];
const FIRST_WIN:readonly Beat[]=[
  line([],'Your first win makes the town paper. The weather is on page seven.','paper'),
  line(['rosa'],'“For winners.” Rosa slips you the end piece of the bread. “An old rule of the house.”',undefined,'bakery'),
  line(['elena'],'Elena writes your name at the bottom of the board. It looks good there. It would look better at the top.','names1'),
  line(['nora'],'“Inez and Dani hold the club title,” says Nora. “They’ll be waiting in the Championship final.”'),
  line([],'Beside your new name is an old photo of Elena and a man. Their final score is blank.','score'),
  line(['elena'],'“Not a printing error,” says Elena. “That is my story. Go and play yours.”'),
];

type PlayedEntry=Extract<RatingEntry,{t:'match'}>;
const played=(state:StoryState,ledger:RatingV1):readonly PlayedEntry[]=>
  ledger.log.filter((e):e is PlayedEntry=>e.t==='match'&&e.seq>=1&&e.seq<=state.matchSeq);

/** Twelve stable presentation indexes, spaced over actual career milestones.
 * The original storyBeats remains the control for every other career/language. */
export const ALPHA_CHAPTERS = [
  {title:'The pink racket',club:0,face:'elena',ahead:'Start'},
  {title:'A name on the board',club:0,face:'nora',ahead:'First win'},
  {title:'The missing signature',club:0,face:'elena',ahead:'Municipal Championship opens'},
  {title:'The wave',club:1,face:'sofia',ahead:'Municipal title'},
  {title:'Two sides of the glass',club:2,face:'lucas',ahead:'Regional title'},
  {title:'The other invitation',club:3,face:'marco',ahead:'Masters title'},
  {title:'The lost pair',club:3,face:'elena',ahead:'Arena Championship opens'},
  {title:'Both signatures',club:3,face:'elena',ahead:'Arena Champion'},
  {title:'Ducks in the stands',club:0,face:'maestro',ahead:'Open Cup'},
  {title:'Closed today',club:1,face:'lucas',ahead:'Regional Cup'},
  {title:'Two tickets home',club:0,face:'rosa',ahead:'National Cup'},
  {title:'Room on the board',club:0,face:'rosa',ahead:'World Cup · Crown'},
] as const satisfies readonly {title:string;club:number;face:Who;ahead:string}[];

const ALPHA_BEATS:readonly (readonly Beat[])[]=[
  PROLOGUE,FIRST_WIN,
  [
    line(['nora'],'“Inez and Dani are waiting in the Championship final. Now you have a place in the draw.”'),
    line(['nora'],'“That man in the photo is Marco. Elena and Marco reached a final together. Only one of them signed.”','score'),
    line(['elena'],'You ask about the blank score. Elena says, “Not every empty square is a loss.”'),
    line([], 'At home, the corner of the duck sticker has lifted. A small painted wave shows underneath.','duck1'),
  ],
  [
    BEATS[2]![0]!, BEATS[2]![1]!, BEATS[2]![2]!,
    line(['sofia'],'Sofia unfolds the invitation. Marco’s signature is there. The line for Elena is empty.','invitation'),
    line([], 'The sticker has loosened a little more. Next to the wave is the start of another mark.','duck2'),
    BEATS[2]![6]!,
  ],
  [
    ...BEATS[3]!.slice(0,5),
    line([], 'Lucas points to an older page, with four painted marks and three words: “They never came.”','duck2'),
  ],
  [
    BEATS[4]![0]!, BEATS[4]![1]!,
    line(['elena'],'That blank score was a final they never played, not a loss.','score'),
    BEATS[4]![3]!,
  ],
  [
    line(['helena'],'“You have earned a place in the Championship. The Arena title still has to be won.”'),
    ...BEATS[5]!.slice(2,4),
    BEATS[6]![3]!, BEATS[6]![4]!,
    line(['elena'],'Elena taps the draw. “This is the one with your name on it.”'),
  ],
  [
    BEATS[5]![0]!,
    line(['elena','marco'],'Marco holds the invitation flat. This time Elena signs beside his name.','signed'),
    line(['elena'],'“The Arena title belongs to your pair. Your score goes on the new board.”','page'),
    BEATS[6]![1]!, line(['sofia'],'“You have beaten every club. Next, earn your place in the Open Cup.”'),
    BEATS[7]![0]!,
    line(['elena'],'“Could you turn that racket to the wall?” she asks. “At least on Sundays.”','duck3'),
    BEATS[7]![4]!,
  ],
  [
    line([], 'You won the Open Cup. There are rubber ducks in the stands, but the cameras are looking the other way.'),
    BEATS[7]![2]!, ...BEATS[8]!.slice(1),
  ],
  BEATS[9]!,
  [
    BEATS[10]![0]!,
    line(['elena','marco'],'Elena and Marco are a pair again, for a friendly set. They play Nora and Sam.'),
    line(['elena'],'Elena turns the old photo over. On the back she writes: “Today: 4:6 to Nora and Sam.” “We lost,” she says. “At last.”','score'),
    ...BEATS[10]!.slice(3),
  ],
  [
    line(['rosa'],'You have won the World Cup: the Crown. Rosa takes the photo of the lost pair and writes 3:2 in the empty square.','weight'),
    ...BEATS[11]!.slice(1,3),
    line(['elena'],'Elena hangs your World Cup Crown page on the board where it all began.','page'),
    ...BEATS[11]!.slice(4),
  ],
];

/** Only return earned narrative in an independently admitted, signed Alpha view. */
export function alphaChapterBeats(chapter:number,state:StoryState,rating:RatingV1|undefined,ru:boolean,cups?:CupProgress):readonly Beat[]|undefined{
  const count=alphaStoryCount(state,rating,cups,ru);
  return count!==undefined&&Number.isInteger(chapter)&&chapter>=0&&chapter<count?ALPHA_BEATS[chapter]:undefined;
}

export type AlphaInterludeId='alphafirst'|'alphaentry'|'alphaclay'|'alpharem'|'alphaarena'|'alphafinal'|'alphamedals'|'alphaleague'|'alphaopen'|'alpharegqual'|'alpharegf'|'alphacoast'|'alphacoastq'|'alphaarrive'|'alphaacup'|'alphaworld'|'alphawaymark';
export type AlphaInterlude=Readonly<{
  /** Lowercase acknowledgement key compatible with the existing guide.seen limits.
   * Not an existing SceneId, chapter number, or sporting achievement. */
  id:AlphaInterludeId; title:string; club:0|1|2|3; beats:readonly Beat[];
  /** When known, the actual settled set which earned the page. */
  seq?:number;
}>;

/** Derive the club of each admitted rated match from genuine title wins.
 * The admitted Alpha ledger is already bound to the road, rating and career by
 * the save authority. Never reconstruct opponents or infer wins from forfeit. */
function withClub(state:StoryState,ledger:RatingV1):readonly Readonly<{entry:PlayedEntry;club:number}>[]{
  let club=0;
  return played(state,ledger).map(entry=>{
    const row={entry,club};
    if(entry.won&&entry.kind==='title'&&entry.road?.kind==='title')club++;
    return row;
  });
}

/** These are historical story moments, not new admission checks. After a gate
 * has been reached the page stays eligible for the Journal even if rating falls.
 * If the actual admission UI is currently locked it remains locked. */
function admission(state:StoryState,rows:ReturnType<typeof withClub>,club:number,law?:RatingLawId):boolean{
  if(state.cleared>club)return true;
  if(state.cleared!==club)return false;
  if(state.roadV1?.active?.kind==='title'&&state.roadV1.active.chapter===club)return true;
  return rows.some(({entry,club:at})=>at===club&&entry.rating>=titleGates(law)[club]!);
}

/** The actual result that first brought a rating admission into reach, if it
 * appears in the historical ledger. It is a story cue, never an admission rule. */
const admissionSet=(rows:ReturnType<typeof withClub>,club:number,law?:RatingLawId)=>
  rows.find(({entry,club:at})=>at===club&&entry.rating>=titleGates(law)[club]!)?.entry.seq;

/** A new chapter can only be earned after every preceding chapter's real fact.
 * Gates are presentation-only: Championship admission uses the already-verified
 * ledger and never requires Arena medals, Academy, a partner or a story read. */
export function alphaStoryCount(state:StoryState,rating:RatingV1|undefined,cups: CupProgress|undefined,ru:boolean):number|undefined{
  if(!alphaStoryContentEnabled(state,rating,ru))return undefined;
  const rows=withClub(state,rating!);
  const stages=[true,state.wins>0&&rows.some(({entry})=>entry.won),
    admission(state,rows,0,rating!.law),state.cleared>=1,state.cleared>=2,state.cleared>=3,
    admission(state,rows,3,rating!.law),state.cleared>=4,
    Boolean(cups?.titles.open),Boolean(cups?.titles.regional),Boolean(cups?.titles.national),Boolean(cups?.titles.world)];
  const next=stages.indexOf(false);
  return next<0?ALPHA_CHAPTERS.length:next;
}

/** The acknowledged prefix is the existing guide high-water, not proof of reading.
 * A deliberate jump to later earned material remains possible; the normal cue
 * starts at the earliest not yet acknowledged scene, without forcing viewing. */
export const alphaStoryNext=(count:number,seen:number):number|undefined=>seen>=0&&seen<count?seen:undefined;

export type AlphaMainQuest = Readonly<{count:number;next:string;detail?:string}>;
/** One next earned milestone: the existing story count and actual current
 * rating/round are read-only facts. The real road still owns every action. */
export function alphaMainQuest(state:StoryState,rating:RatingV1|undefined,cups:CupProgress|undefined,ru:boolean):AlphaMainQuest|undefined{
  const count=alphaStoryCount(state,rating,cups,ru);
  if(count===undefined)return undefined;
  if(count===ALPHA_CHAPTERS.length)return {count,next:'World Cup Crown earned'};
  const next=ALPHA_CHAPTERS[count]!.ahead;
  const gate=count===2?0:count===6?3:undefined;
  if(gate!==undefined){
    const r=rating!, need=titleGates(r.law)[gate]!;
    const peak=r.law==='world-comparable-elo'?earnedRatingPeak(r.log):r.rating;
    return {count,next,detail:peak!==r.rating?`Rating ${r.rating} · Best ${peak}/${need}`:`Rating ${r.rating}/${need}`};
  }
  // The fair long career spends many earned sets between its local title
  // chapters. Show the same actual rating target on Main Quest while waiting
  // for Regional/Coastal admission; the bracket still owns the match progress.
  if(fairStory(state,rating!)&&(count===4||count===5)){
    const r=rating!,need=titleGates(r.law)[count-3]!,peak=earnedRatingPeak(r.log);
    if(peak<need)return {count,next,detail:peak!==r.rating?`Rating ${r.rating} · Best ${peak}/${need}`:`Rating ${r.rating}/${need}`};
  }
  const cupGate=cups?.ratingGate;
  if(cupGate&&!cupGate.earned&&count>=8)return {count,next,detail:'Rating '+cupGate.current+' · Best '+cupGate.have+'/'+cupGate.need};
  const run=state.roadV1?.active;
  if(run?.kind==='title'&&run.chapter===state.cleared&&[3,4,5,7].includes(count))
    return {count,next,detail:`${run.wins.length}/${roadRounds(run.chapter)} rounds won`};
  return {count,next};
}

/** A result has room for one existing secondary story action. Offer an earned
 * moment only on its verified settled set, not every set until it is read.
 * A core chapter/people cue or unsafe activity always takes precedence. */
export function alphaResultMoment(earned:readonly AlphaInterlude[],seen:readonly string[],seq:number,available:boolean,hasStoryCue:boolean):AlphaInterlude|undefined{
  return available&&!hasStoryCue&&seen.length<48?earned.find(moment=>moment.seq===seq&&!seen.includes(moment.id)):undefined;
}

/** The caller supplies an already admitted ledger. The old long-world law
 * binds the ordinary world match through its signed kind and foe; the comparable
 * law additionally carries the fixed generated opponent ID. A win outside the
 * comparable window moves no rating and earns no earlier story moment. */
function ratedWorldWin(entry:PlayedEntry,ledger:RatingV1):boolean{
  if(entry.kind!=='world'||!entry.won||!Number.isSafeInteger(entry.change)||entry.change<=0||
    entry.road!==null||!entry.matchId||entry.matchId.startsWith('quick:'))return false;
  if(ledger.law==='world-long-ladder')return Number.isSafeInteger(entry.foe)&&entry.foe!>=0;
  if(ledger.law!=='world-comparable-elo'||!entry.opponentId||!/^n\d+$/.test(entry.opponentId))return false;
  const pair=comparableByIdentity(ledger.career,entry.opponentId),prior=entry.rating-entry.change;
  return Boolean(pair&&pair.name===entry.rival&&pair.reference===entry.foe&&Number.isSafeInteger(prior)&&prior>=0&&
    comparableStakes(prior,pair.reference,prior).win===entry.change);
}

/** Only the already isolated fair comparable career receives these additional
 * presentation details. The signed fresh profile marker is not a URL flag. */
const fairStory=(state:StoryState,ledger:RatingV1)=>
  ledger.law==='world-comparable-elo'&&state.roadV1?.comparableV1===1&&state.archive?.comparableEconomyV1?.v===3;

/** Optional snapshots are earned by existing facts. No repeated-loss challenge,
 * specific partner, extra Arena medal or reading requirement is introduced. */
export function alphaInterludes(state:StoryState,rating:RatingV1|undefined,cups:CupProgress|undefined,ru:boolean):readonly AlphaInterlude[]{
  if(!alphaStoryContentEnabled(state,rating,ru))return [];
  const rows=withClub(state,rating!),out:AlphaInterlude[]=[];
  const first=rows.find(({entry})=>!entry.won);
  // The first played loss is a distinct experience, even if the first set was a win.
  if(first)out.push({id:'alphafirst',title:'Back to the glass',club:Math.min(3,first.club) as 0|1|2|3,seq:first.entry.seq,beats:[
    line(['elena'],'“That set is over. You are still here.”'),
    line(['elena'],'“Pick one ball you would play differently. There is another set when you’re ready.”'),
  ]});
  if(admission(state,rows,0,rating!.law))out.push({id:'alphaentry',title:'A place in the draw',club:0,seq:admissionSet(rows,0,rating!.law),beats:[
    line(['elena'],'“Getting into the Championship is one thing. Winning it is another.”'),
    line(['nora'],'“Inez and Dani wait in the final. Leave them something to worry about.”'),
  ]});
  const clay=rows.find(row=>row.club===1);
  if(state.cleared>=1&&clay)out.push({id:'alphaclay',title:'Room for two',club:1,seq:clay.entry.seq,beats:[
    line(['sofia'],'“Most people run towards the ball. Look where your partner is first.”'),
    line(['sofia'],'“You don’t have to reach every ball to play a very good set.”'),
  ]});
  // One actual rematch won against the same pair after a recorded loss.
  // Exclude forfeits and stop at the Crown; this is not a repeatable quest.
  const lost=new Set<string>();
  for(const {entry,club} of rows){
    if(club>=4)break;
    const key=`${club}:${entry.rival}`;
    if(!entry.won){lost.add(key);continue;}
    if(!lost.has(key))continue;
    out.push({id:'alpharem',title:'The second answer',club:club as 0|1|2|3,seq:entry.seq,beats:[
      line([], `You faced ${entry.rival} again. This time, you won.`),
      line(['elena'],'“Same net. New result. What changed?”'),
    ]});
    break;
  }
  if(admission(state,rows,3,rating!.law))out.push({id:'alphaarena',title:'Before the Arena',club:3,seq:admissionSet(rows,3,rating!.law),beats:[
    line(['helena'],`“The Championship asks for ${roadRounds(3)} wins in a row. No one carries yesterday’s win onto the next court.”`),
    line(['marco'],'“Your pair, your plan. Give yourselves something worth remembering.”'),
  ]});
  const final=rows.find(({entry,club})=>club===3&&entry.road?.kind==='title'&&(entry.road.round===roadRounds(3)-1||entry.won&&entry.road.round===roadRounds(3)-2));
  const run=state.roadV1?.active;
  if(state.cleared>=3&&(final||run?.kind==='title'&&run.chapter===3&&run.wins.length===roadRounds(3)-1))out.push({
    id:'alphafinal',title:'Your empty square',club:3,...(final?{seq:final.entry.seq}:{}),beats:[
      line(['elena'],'“You made the final. Never let anyone call reaching it nothing.”'),
      line(['elena'],'“The score belongs to you and your partner, whatever you put in that square.”'),
    ],
  });
  // Small authored bridges between the long competitive chapters. Each fact
  // is reached once per career, regardless of the number of repeated Opens.
  const open=rows.find(({entry,club})=>club===0&&entry.won&&entry.road?.kind==='open'&&entry.road.round===roadRounds(0)-1);
  if(open)out.push({id:'alphaopen',title:'A little silver',club:0,seq:open.entry.seq,beats:[
    line(['nora'],'“Your first Knockout trophy. We can put a score under it.” Nora glances at Elena’s photograph.'),
    line(['sam'],'“I asked once,” says Sam. “She handed me a pen. I gave it back.”'),
  ]});
  if(admission(state,rows,1,rating!.law))out.push({id:'alpharegqual',title:'Two signatures',club:1,seq:admissionSet(rows,1,rating!.law),beats:[
    line(['sofia'],'Sofia turns the old invitation over. “One name is not a pair.”','invitation'),
    line(['sofia'],'“When you and your partner make a plan, make sure both of you heard it.”'),
  ]});
  const regionalFinal=rows.find(({entry,club})=>club===1&&entry.won&&entry.road?.kind==='title'&&entry.road.round===roadRounds(1)-2);
  if(regionalFinal)out.push({id:'alpharegf',title:'The spare lunchbox',club:1,seq:regionalFinal.entry.seq,beats:[
    line(['sofia'],'“You are in the final.” Sofia brings two matching lunchboxes, one for you and one for your partner.'),
    line(['sofia'],'“Both boxes are yours,” says Sofia. “The one with the dent opens if you hit it.”'),
  ]});
  const coastal=rows.find(({club})=>club===2);
  if(state.cleared>=2&&coastal)out.push({id:'alphacoast',title:'The margin of the notebook',club:2,seq:coastal.entry.seq,beats:[
    line(['lucas'],'Lucas shows you a plan crossed out halfway down a page. “There was room for another idea.”'),
    line(['lucas'],'“In the old notes, they never crossed anything out. Not even when it hurt.”'),
  ]});
  if(admission(state,rows,2,rating!.law))out.push({id:'alphacoastq',title:'The other handwriting',club:2,seq:admissionSet(rows,2,rating!.law),beats:[
    line(['lucas'],'“Have you seen this? Two kinds of handwriting in the same notebook.”'),
    line(['elena'],'Elena closes it gently. “We each wrote what we meant. We forgot to say it.”'),
  ]});
  const arena=rows.find(({club})=>club===3);
  if(state.cleared>=3&&arena)out.push({id:'alphaarrive',title:'Helena at the net',club:3,seq:arena.entry.seq,beats:[
    line(['helena'],'“Marco had a partner before me. I have a partner now. Those are different things.”'),
    line(['helena'],'“When you get to our final, I want to play you. Not the old photograph.”'),
  ]});
  const arenaCup=rows.find(({entry,club})=>club===3&&entry.won&&entry.road?.kind==='open'&&entry.road.round===roadRounds(3)-1);
  if(arenaCup)out.push({id:'alphaacup',title:'Room on the shelf',club:3,seq:arenaCup.entry.seq,beats:[
    line(['marco'],'“An Arena Knockout trophy.” Marco pauses by the board. “I used to think a trophy could settle every argument.”'),
    line(['helena'],'Helena moves the trophy a little to the left. “Leave room. Someone else won it with you.”'),
  ]});
  // The same postcard now has an earlier, real opportunity in the long World
  // climb. Four preceding Championship wins, not a generated opponent name or
  // pre-Arena comparable match, establish the narrative boundary.
  const ranked=rows.find(({entry,club})=>club>=4&&entry.won&&(entry.kind==='cup'||entry.kind==='league'||ratedWorldWin(entry,rating!)));
  if(state.cleared>=4&&ranked)out.push({id:'alphaworld',title:'A postcard from home',club:0,seq:ranked.entry.seq,beats:[
    line(['rosa'],'A postcard arrives from Rosa: “Sold two loaves to a man who wanted to know whose racket you’ve got.”',undefined,'bakery'),
    line(['rosa'],'“He’s coming back tomorrow. I’ll bake three.”',undefined,'bakery'),
  ]});
  // One spare acknowledgement slot remains (10 features + 21 people + 16
  // original interludes). The world rating waymark is a real credited win,
  // not a claim that a Cup was entered, won, or that a roster is ready.
  if(state.cleared>=4&&fairStory(state,rating!)){
    const waymark=rows.find(({entry,club})=>club>=4&&entry.rating>=COMPARABLE_WORLD_GATES.regional&&ratedWorldWin(entry,rating!));
    if(waymark)out.push({id:'alphawaymark',title:'Through the glass',club:0,seq:waymark.entry.seq,beats:[
      line(['elena'],'Elena sends a photo of the club board. “Taken from outside, through the glass.”'),
      line(['elena'],'“Not so long ago, that was your view.”'),
    ]});
  }
  // The Arena medals remain a genuine optional sporting celebration, not a story ticket.
  if(state.cleared>=4&&(['glass','overhead','precision'] as const).every(event=>state.arenaMedals?.includes(event)))out.push({
    id:'alphamedals',title:'Three Arena cups',club:3,beats:[
      line(['elena'],'“All three Arena cups are yours.”'),
      line(['marco'],'“If you want another challenge, the Arena tours are waiting.”'),
    ],
  });
  // The World Cup has its existing ending. This is a distinct League epilogue;
  // never infer the Division I finish from rating, rank or generic post-Crown play.
  if(state.cleared>=4&&cups?.division?.open&&cups.division.div===0&&cups.titles.world)out.push({
    id:'alphaleague',title:'Still looking at the court',club:0,beats:[
      line(['rosa'],'“Still looking at the court instead of the bread.”',undefined,'bakery'),
      line(['elena'],'“World League I is complete. This board is yours now.”','page'),
      line(['elena'],'“Leave room for the next name.”'),
    ],
  });
  return out.sort((a,b)=>(a.seq??state.matchSeq+1)-(b.seq??state.matchSeq+1));
}

/** Acknowledgements may be stored by the existing guide operation, if the
 * presentation chooses to use it. They are never read/understood evidence. */
export const alphaUnreadInterludes=(earned:readonly AlphaInterlude[],seen:readonly string[]=[]):readonly AlphaInterlude[]=>
  earned.filter(scene=>!seen.includes(scene.id));
