import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect,it,vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, type DeltaState } from '../w19/deltaEngine';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { LivingResult } from './LivingResult';

const noop=()=>undefined;
const url=localCareerUrl({profile:'full',unifiedAlpha:true});
const render=(state:DeltaState,change:Partial<WaveXRewardInfo>={},ru=false,freshReward=false)=>{
  const last=state.last!;
  const reward:WaveXRewardInfo={source:'canonical',champion:last.champion,arenaEvent:last.arenaEvent,
    rival:last.match.opponentName,won:last.match.winner==='player_pair',scoreLabel:`${last.match.finalScore.gamesPlayer}–${last.match.finalScore.gamesOpponent}`,
    cashCents:last.cashCents,xp:last.xp,...change};
  return renderToStaticMarkup(<LivingResult state={state} reward={reward} clubhouse explainRewardSource ru={ru}
    t={(en,rus)=>ru?rus:en} busy={false} freshReward={freshReward} equipFailed={false} nextLive={false}
    onEquip={noop} onViewGear={noop} onRematch={noop} onTrain={noop} onNext={noop} onHome={noop}/>);
};
afterEach(()=>vi.unstubAllGlobals());

// Bounded engine contract fixture: advanced state supplied explicitly to avoid a
// lengthy lead-in. Only the tested canonical matches and entitlements are real;
// this is not a claim about a naturally progressed player's career.
const fresh=createArchiveCareer(1765100000000,'sport-stable');
const crown:DeltaState={...fresh,cleared:4,titles:4,localWins:2,
  athlete:{...fresh.athlete,axes:{power:30,agility:30,control:30}}};
const play=(d:DeltaState,elite=false)=>settleDeltaMatch(
  lockDeltaTactic(prepareDeltaMatch(d,true,'net_pressure','overhead',elite),'net_pressure'),'net_pressure');

it('recognizes the actual first Arena medal and subsequent newly earned mastery, never a routine repeated win',()=>{
  const medal=play(crown),mastery=play({...medal,localWins:2}),repeat=play({...mastery,localWins:2});
  expect(medal.last?.match.winner).toBe('player_pair');
  expect(medal.archive?.cases.at(-1)).toMatchObject({kind:'earned',milestone:'milestone:cup:overhead',seq:medal.matchSeq});
  expect(mastery.last?.arenaMastered).toBe(true);
  expect(repeat.last?.match.winner).toBe('player_pair');
  expect(repeat.last?.arenaMastered).toBeUndefined();
  vi.stubGlobal('window',{location:url,matchMedia:()=>({matches:false})});
  const before=JSON.stringify([medal,mastery,repeat]);
  const earned=render(medal), mastered=render(mastery), ordinary=render(repeat);
  expect(earned).toContain('data-result-recognition="arena-medal"');
  expect(earned).toContain('Overhead Cup medal earned');
  expect(mastered).toContain('data-result-recognition="arena-mastery"');
  expect(mastered).toContain('Overhead Cup mastery earned');
  for (const html of [earned,mastered]) {
    expect(html).toContain('data-testid="wx-result-earned-cup-medal"');
    expect(html).toContain('/assets/duet-visual-excellence/career/medal-overhead-cup.webp');
    expect(html.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
    expect(html).not.toContain('Skip effect');
  }
  expect(render(mastery,{},true)).toContain('Мастерство получено: Кубок смэша');
  expect(ordinary).toContain('Cup won');
  expect(ordinary).not.toContain('data-result-recognition="arena-');
  expect(ordinary).not.toContain('wx-result-earned-cup-medal');
  for (const html of [
    render({...mastery,matchSeq:mastery.matchSeq+1}),
    render({...mastery,arenaMastery:[]}),
    render(mastery,{arenaEvent:'glass'}),
    render(mastery,{won:false}),
    render(medal,{scoreLabel:'1–4'}),
  ]) expect(html).not.toContain('data-result-recognition="arena-');
  expect(JSON.stringify([medal,mastery,repeat])).toBe(before);
  vi.stubGlobal('window',{location:url,matchMedia:()=>({matches:true})});
  expect(render(mastery,{},false,true)).toContain('Skip effect');
  expect(render(mastery)).not.toContain('Skip effect');
  vi.stubGlobal('window',{location:{pathname:'/playtest',search:'',hostname:'127.0.0.1'}});
  expect(render(mastery)).not.toContain('data-result-recognition="arena-');
});

it('recognizes an Elite completion only when this exact winning receipt has the earned completion entitlement',()=>{
  const medal=play(crown),mastery=play({...medal,localWins:2}),repeat=play({...mastery,localWins:2});
  // Two prior qualifying rounds supplied as a contract fixture. This final
  // actual canonical settlement, with capture off, earns the existing case.
  const terminal=play({...repeat,localWins:2,arenaMedals:['glass','precision','overhead'],
    arenaMastery:['glass','precision','overhead'],tour:{completed:{styles:1,mastery:0},
      active:{format:'styles',elite:true,rounds:[{seq:1,event:'glass',tactic:'balanced'},{seq:2,event:'precision',tactic:'patient_defense'}]}}},true);
  expect(terminal.tour?.active).toBeUndefined();
  expect(terminal.tour?.latest).toBeUndefined();
  expect(terminal.tour?.eliteCompleted?.styles).toBe(1);
  expect(terminal.archive?.cases.at(-1)).toMatchObject({kind:'earned',milestone:'milestone:elite:styles:1',seq:terminal.matchSeq});
  vi.stubGlobal('window',{location:url,matchMedia:()=>({matches:false})});
  const html=render(terminal);
  expect(html).toContain('data-result-recognition="elite-tour"');
  expect(html).toContain('Elite Styles tour completed');
  expect(html.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
  // An aggregate without this receipt (e.g. beyond the case cap) is no proof.
  const missing={...terminal,archive:{...terminal.archive!,cases:terminal.archive!.cases.slice(0,-1)}};
  expect(render(missing)).not.toContain('data-result-recognition="elite-tour"');
  expect(render({...terminal,tour:{...terminal.tour!,eliteCompleted:{styles:2,mastery:0}}})).not.toContain('data-result-recognition="elite-tour"');
  expect(render({...terminal,last:{...terminal.last!,arenaElite:undefined}})).not.toContain('data-result-recognition="elite-tour"');
  expect(render({...terminal,matchSeq:terminal.matchSeq+1})).not.toContain('data-result-recognition="elite-tour"');
});
