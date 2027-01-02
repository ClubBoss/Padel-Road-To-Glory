/**
 * English-first narrative slice for the isolated Unified Alpha TEST.
 * Read-only content: it introduces no gate, reward, match action or saved field.
 * Existing storyBeats/storyline remain the control. A consumer may replace only
 * the two earned chapters returned here, and offer derived optional interludes.
 */
import type { CupProgress } from '../careerReputation/model';
import { ALPHA_RATING_PROFILE, type RatingEntry, type RatingV1 } from '../liveSettlement/ratingLedger';
import { ROAD_TITLE_AT, roadRounds } from '../longTerm/preCrownRoad';
import type { DeltaState } from '../w19/deltaEngine';
import type { Beat, Who } from './storyBeats';

type StoryState = Pick<DeltaState,'athlete'|'cleared'|'matchSeq'|'wins'|'roadV1'>;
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

/** Return undefined for all untouched or unearned chapters; the caller falls
 * back to existing BEATS only after its existing earned-scene check succeeds. */
export function alphaChapterBeats(chapter:number,state:StoryState,rating:RatingV1|undefined,ru:boolean):readonly Beat[]|undefined{
  if(!alphaStoryContentEnabled(state,rating,ru))return;
  if(chapter===0)return PROLOGUE;
  if(chapter===1&&state.wins>0&&played(state,rating!).some(e=>e.won))return FIRST_WIN;
}

export type AlphaInterludeId='alphafirst'|'alphaentry'|'alphaclay'|'alpharem'|'alphaarena'|'alphafinal'|'alphaleague';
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
function admission(state:StoryState,rows:ReturnType<typeof withClub>,club:number):boolean{
  if(state.cleared>club)return true;
  if(state.cleared!==club)return false;
  if(state.roadV1?.active?.kind==='title'&&state.roadV1.active.chapter===club)return true;
  return rows.some(({entry,club:at})=>at===club&&entry.rating>=ROAD_TITLE_AT[club]!);
}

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
  if(admission(state,rows,0))out.push({id:'alphaentry',title:'A place in the draw',club:0,beats:[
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
  if(admission(state,rows,3))out.push({id:'alphaarena',title:'Before the Arena',club:3,beats:[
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
  // The World Cup has its existing ending. This is a distinct League epilogue;
  // never infer the Division I finish from rating, rank or generic post-Crown play.
  if(state.cleared>=4&&cups?.division?.open&&cups.division.div===0&&cups.titles.world)out.push({
    id:'alphaleague',title:'Still looking at the court',club:0,beats:[
      line(['rosa'],'“Still looking at the court instead of the bread.”',undefined,'bakery'),
      line(['elena'],'“World League I is complete. This board is yours now.”','page'),
      line(['elena'],'“Leave room for the next name.”'),
    ],
  });
  return out;
}

/** Acknowledgements may be stored by the existing guide operation, if the
 * presentation chooses to use it. They are never read/understood evidence. */
export const alphaUnreadInterludes=(earned:readonly AlphaInterlude[],seen:readonly string[]=[]):readonly AlphaInterlude[]=>
  earned.filter(scene=>!seen.includes(scene.id));
