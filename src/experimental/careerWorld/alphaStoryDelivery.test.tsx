import { renderToStaticMarkup } from 'react-dom/server';
import { describe,expect,it,vi } from 'vitest';
import { initializeFunctionalWorld } from '../v10d/career';
import { createDelta } from '../w19/deltaEngine';
import { freshInc } from '../incrementalV02/state';
import { freshCareerBlock } from '../careerReputation/model';
import { freshWorldBlock } from './model';
import { StoryScene, ResultSteps, QuestCard } from './Story';
import { StoryBoard } from './StoryBoard';
import { CareerRoad } from './CareerRoad';
import { BEATS } from './storyBeats';
import { freshRoad } from '../longTerm/preCrownRoad';
import { freshAlphaRating, type RatingEntry } from '../liveSettlement/ratingLedger';
import { alphaChapterBeats, alphaInterludes } from './alphaStoryContent';
import { chapterTitle, pageToTell } from './storyline';
const state=initializeFunctionalWorld(createDelta(0));
const inc={...freshInc(state),career:freshCareerBlock(),world:freshWorldBlock(state)};
const earned={...state,matchSeq:2,wins:1};
const noop=()=>{};
const withAlpha=(fn:()=>void)=>{
  vi.stubGlobal('location',{search:'?unifiedAlphaTest=1'});
  try{fn()}finally{vi.unstubAllGlobals();}
};
describe('Unified Alpha cinematic reader, existing authored beats and earned gates only',()=>{
  it('renders the first real beat, location, explicit previous/next/skip without revealing the later score',()=>withAlpha(()=>{
    const html=renderToStaticMarkup(<StoryScene scene={0} inc={inc} courtNoir onClose={noop} ru={false}/>);
    expect(html).toContain('data-alpha-story="true"');
    expect(html).toContain(BEATS[0]![0]!.text[0]);expect(html).toContain('Rosa’s bakery');
    expect(html).toMatch(/data-testid="cw-scene-back"[^>]*disabled/);
    expect(html).toContain('data-testid="cw-scene-next"');expect(html).toContain('Skip the scene');
    expect(html).not.toContain('Blank final score');
    expect(pageToTell(0,0,0)).toBe(0);expect(pageToTell(1,0,2)).toBeUndefined();
  }));
  it('uses an unlocked chapter moment count and keeps future plot titles unavailable, with only the existing milestone visible',()=>withAlpha(()=>{
    const markup=renderToStaticMarkup(<StoryBoard state={earned} inc={inc} seen={1} onScene={noop} onTab={noop} tab="chapters" courtNoir ru={false}/>);
    expect(markup).toContain('data-alpha-story-book="true"');
    expect(markup).toContain(`${BEATS[1]!.length} moments`);expect(markup).toContain('Read scene');
    expect(markup).toContain('data-testid="cw-chapter-0"');expect(markup).toContain('data-testid="cw-chapter-1"');
    expect(markup).not.toContain('data-testid="cw-chapter-2"');expect(markup).not.toContain(chapterTitle(2)[0]);
    expect(markup).toContain('Next story unlock');expect(markup).toContain('Club title');
  }));
  it('makes the actual new scene discoverable from the map, removes the extra cue after visiting and retains the replay thumbnail',()=>withAlpha(()=>{
    const render=(seen:number)=>renderToStaticMarkup(<CareerRoad state={earned} inc={inc} seen={seen} courtNoir ru={false} onScene={noop} onRivals={noop}/>);
    expect(render(1)).toContain('data-testid="alpha-story-current"');expect(render(1)).toContain('New story · Chapter 2');
    expect(render(1)).not.toContain('data-testid="cw-road-2"');
    expect(render(2)).not.toContain('data-testid="alpha-story-current"');expect(render(2)).toContain('data-testid="cw-road-1"');
  }));
  it('shows only actually projected story moments, separate from earned numeric chapters, and acknowledges via existing guide',()=>withAlpha(()=>{
    const d={...earned,roadV1:freshRoad('ladder')};
    const rating={...freshAlphaRating(String(d.athlete.createdAtMs),'hybrid','ladder'),log:[{t:'match',seq:1,kind:'club',won:true,rival:'Nora & Sam',change:8,rating:8,matchId:'one'},{t:'match',seq:2,kind:'club',won:false,rival:'Nora & Sam',change:0,rating:8,matchId:'two'}] as RatingEntry[]};
    const moments=alphaInterludes(d,rating,undefined,false);
    const board=(visited:boolean)=>renderToStaticMarkup(<StoryBoard state={d} inc={visited?{...inc,world:{...inc.world!,guide:{seen:['alphafirst']}}}:inc} rating={rating} moments={moments} onMoment={noop} seen={2} onScene={noop} onTab={noop} tab="chapters" courtNoir ru={false}/>);
    expect(board(false)).toContain('Back to the glass');expect(board(false)).toContain('Read moment');expect(board(false)).not.toContain('A place in the draw');expect(board(true)).toContain('Replay moment');
    const road=(seen:number)=>renderToStaticMarkup(<CareerRoad state={d} inc={inc} seen={seen} courtNoir ru={false} moment={moments[0]} onMoment={noop} onScene={noop} onRivals={noop}/>);
    expect(road(1)).not.toContain('data-testid="alpha-story-moment"');expect(road(2)).toContain('data-testid="alpha-story-moment"');
    const scene=renderToStaticMarkup(<StoryScene inc={inc} interlude={moments[0]} courtNoir ru={false} onClose={noop}/>);
    expect(scene).toContain('data-scene="alphafirst"');expect(scene).not.toContain('data-chapter=');expect(scene).toContain('That set is over.');
    const prologue=renderToStaticMarkup(<StoryScene scene={0} inc={inc} replacement={alphaChapterBeats(0,d,rating,false)} courtNoir ru={false} onClose={noop}/>);
    expect(prologue).toContain('Rosa, the baker');expect(prologue).not.toContain(BEATS[0]![0]!.text[0]);
  }));
  it('features the earliest unacknowledged new scene and keeps all other earned chapters accessible, even with zero medals',()=>withAlpha(()=>{
    const d={...earned,cleared:4,roadV1:freshRoad('ladder'),arenaMedals:[]};
    const rating={...freshAlphaRating(String(d.athlete.createdAtMs),'hybrid','ladder'),log:[{t:'match',seq:1,kind:'club',won:true,rival:'Nora & Sam',change:8,rating:8,matchId:'one'}] as RatingEntry[]};
    const c={titles:{},open:[]};
    const board=renderToStaticMarkup(<StoryBoard state={d} inc={inc} rating={rating} cups={c} seen={2} onScene={noop} onTab={noop} tab="chapters" courtNoir ru={false}/>);
    expect(board).toContain('Chapter 3 of 12');
    expect(board).toContain('Other earned chapters · 7');
    expect(board).toContain('data-testid="cw-chapter-7"');
    expect(board).not.toContain('data-testid="cw-chapter-8"');
    expect(board).toContain('Next story unlock');
    expect(board).toContain('Open Cup');
    expect(board).not.toContain('Three Arena cups');
    const road=renderToStaticMarkup(<CareerRoad state={d} inc={inc} rating={rating} cups={c} seen={2} courtNoir ru={false} onScene={noop} onRivals={noop}/>);
    expect(road).toContain('Continue story · Chapter 3');
    expect(road).toContain('The missing signature');
    expect(road).toContain('Ch. 8/12');
  }));
  it('reuses one secondary Result story slot without overriding an existing main or people scene',()=>withAlpha(()=>{
    const d={...earned,roadV1:freshRoad('ladder')};
    const rating={...freshAlphaRating(String(d.athlete.createdAtMs),'hybrid','ladder'),log:[{t:'match',seq:1,kind:'club',won:true,rival:'Nora & Sam',change:8,rating:8,matchId:'one'},{t:'match',seq:2,kind:'club',won:false,rival:'Nora & Sam',change:0,rating:8,matchId:'two'}] as RatingEntry[]};
    const moment=alphaInterludes(d,rating,undefined,false)[0]!;
    const render=(scene?:number,alphaStory=true,busy=false)=>renderToStaticMarkup(<ResultSteps chapter={undefined} scene={scene} alphaStory={alphaStory} moment={moment} onMoment={noop} onScene={noop} busy={busy} ru={false}/>);
    expect(render()).toContain('data-testid="cw-result-moment"');
    expect(render()).toContain('Back to the glass');
    expect(render()).not.toContain('cw-result-scene');
    expect(render(1)).toContain('cw-result-scene');
    expect(render(1)).not.toContain('cw-result-moment');
    expect(render(undefined,false)).not.toContain('cw-result-moment');
    expect(render(undefined,true,true)).toContain('disabled');
  }));
  it('labels the current Main Quest as a single existing row, leaving optional activities separate',()=>{
    const html=renderToStaticMarkup(<QuestCard inc={inc} chapter={{id:1,quests:[],left:[],sealed:[]}} storyChapter={1} mainQuest={{count:2,next:'Municipal Championship opens',detail:'Rating 8/50'}} unread={true} onScene={noop} ru={false}/>);
    expect(html).toContain('Main Quest · 2/12');
    expect(html).toContain('Municipal Championship opens');
    expect(html).toContain('Rating 8/50');
    expect(html).toContain('Optional career activities below');
    expect(html.match(/data-testid="cw-story-row"/g)).toHaveLength(1);
    const complete=renderToStaticMarkup(<QuestCard inc={inc} chapter={{id:11,quests:[],left:[],sealed:[]}} storyChapter={11} mainQuest={{count:12,next:'World Cup Crown earned'}} unread={false} onScene={noop} ru={false}/>);
    expect(complete).toContain('Main Quest complete · 12/12');
    expect(complete).not.toContain('Next: World Cup Crown earned');
  });
  it('outside Alpha keeps the existing reader controls and archive',()=>{
    const html=renderToStaticMarkup(<StoryScene scene={0} inc={inc} courtNoir onClose={noop} ru={false}/>);
    expect(html).not.toContain('data-alpha-story');expect(html).not.toContain('cw-scene-back');
    expect(html).toContain('data-testid="cw-scene-next"');
    const board=renderToStaticMarkup(<StoryBoard state={earned} inc={inc} seen={1} onScene={noop} onTab={noop} tab="chapters" courtNoir ru={false}/>);
    expect(board).not.toContain('data-alpha-story-book');expect(board).toContain('Read chapter');
  });
});
