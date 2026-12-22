import { CareerPath } from '../waveX2/CareerPath';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { DuplicateFocusPanel } from '../bplus/DuplicateFocusPanel';
import { rematchScoutingRecord, veteranRematchScoutingRecord, veteranRematchPlan, reviewRematchScouting } from '../waveX2/RematchScouting';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { expect, it, describe, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { clubRevisitProgress, clubRevisitResultProgress, nextClubRevisit, validVeteranPreparation, type VeteranPreparationPick } from './clubRevisit';
import { decodeCandidate } from '../liveSettlement/candidateSave';
import { careerHorizon } from '../waveX2/careerHorizonPlan';
import { CareerHorizonCard } from '../waveX2/CareerHorizonCard';
import { LivingResult } from '../waveX2/LivingResult';
import { createArchiveCareer } from '../v10g/sportFirst';
import { FRONTIERS } from '../w181/idleBattlerEngine';

const root = process.env.PADEL_VETERAN_HORIZON_EVIDENCE;
const no = () => {};
const t = (en:string, _ru:string) => en;

it('keeps the existing ordinary horizon without a veteran projection and has no next rival after completion', () => {
  const d = {...createArchiveCareer(1000,'sport-stable'), cleared:FRONTIERS.length, titles:FRONTIERS.length, wins:25, localWins:0};
  expect(careerHorizon(d,undefined,undefined)[0]?.id).toBe('arena-entry');
  const pair = {club:0,venue:FRONTIERS[0]!.name,rival:FRONTIERS[0]!.ordinaryRivals[0]!.name,completed:true};
  const complete = {completed:1,total:1,pairs:[pair]};
  expect(nextClubRevisit(complete)).toBeUndefined();
  expect(careerHorizon(d,undefined,undefined,complete)).toEqual(careerHorizon(d,undefined,undefined));
  const second = {...pair, rival:FRONTIERS[0]!.ordinaryRivals[1]!.name,completed:false};
  const incomplete = {completed:1,total:2,pairs:[pair,second]};
  const goals=careerHorizon(d,undefined,undefined,incomplete);
  expect(goals[0]).toMatchObject({id:'veteran-rivalry',veteran:{club:second.club,rival:second.rival}});
  expect(goals.some(goal=>goal.id==='arena-entry')).toBe(true);
  expect(renderToStaticMarkup(<CareerHorizonCard goals={goals} routes={{match:no}} t={t} ru={false}/>))
    .not.toContain('career-horizon-go-veteran-rivalry');
  expect(renderToStaticMarkup(<CareerHorizonCard goals={goals} routes={{veteran:no,match:no}} t={(_e,r)=>r} ru/>))
    .toContain('Победы в ветеранских встречах: 1/2');
});

describe.skipIf(!root)('existing exact signed veteran career carriers (no added match)', () => {
  function read(file:string,sha:string,sporting=false,mastery=false) {
    const bytes=readFileSync(join(root!,file));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(sha);
    const {row,claims}=JSON.parse(bytes.toString('utf8'));
    const save=decodeCandidate(row.payload,true,true,sporting?2:false,true,true,true,true,false,true,3,'rpg3',mastery,true,true,sporting?2:true,mastery,mastery,mastery);
    expect(save).not.toBeNull();
    return {save:save!,row,claims};
  }
  const before=()=>read('premium-journey.prereservation.json','0732799b984ff98d91d7fc3e394bc46ae182cdd975f725f35bc6872765a98d51');
  const settled=()=>read('premium-journey.settled.json','94a3c9ca76a3e57cbf8629a26eaed5b046d62e43f29e7692182b01ae7218e06f');

  it('projects actual 0/6 and 1/6 goals, still permits Arena qualification and only selects a next unclaimed pair',()=>{
    const b=before().save, s=settled().save;
    expect(b.delta.matchSeq).toBe(300);
    expect(b.delta.archive?.duplicateFocusV1).toBeUndefined();
    expect(renderToStaticMarkup(<DuplicateFocusPanel state={b.delta} t={t} disabled={false} buy={no}/>)).toBe('');
    expect(s.delta.matchSeq).toBe(301);
    for (const [save,count] of [[b,0],[s,1]] as const) {
      const progress=clubRevisitProgress(save.delta,save.clubRevisitWins);
      expect(progress).toMatchObject({completed:count,total:6});
      expect(nextClubRevisit(progress)).toMatchObject({completed:false});
      const goals=careerHorizon(save.delta,save.rpg,undefined,progress);
      expect(goals[0]).toMatchObject({id:'veteran-rivalry',have:count,need:6, veteran:{club:nextClubRevisit(progress)!.club,rival:nextClubRevisit(progress)!.rival}});
      expect(goals[0]!.choice).toBeUndefined();
      const route=vi.fn();
      const html=renderToStaticMarkup(<CareerHorizonCard goals={goals} routes={{veteran:route,match:no,choose:no}} t={t} ru={false}/>);
      expect(html).toContain(`Veteran rivalries won: ${count}/6`);
      expect(html).toContain('career-horizon-go-veteran-rivalry');
      expect(html).not.toContain('100 wins over Bruno');
      expect(route).not.toHaveBeenCalled();
      expect(careerHorizon(save.delta,save.rpg,undefined)).not.toContainEqual(expect.objectContaining({id:'veteran-rivalry'}));
    }
  });

  it('keeps the exact selected veteran plan and side across legal equipment review, invalidates stale context',()=>{
    const b=before().save;
    const rival=nextClubRevisit(clubRevisitProgress(b.delta,b.clubRevisitWins))!;
    const pick:VeteranPreparationPick={club:rival.club,rival:rival.rival,career:b.delta.athlete.createdAtMs,seq:b.delta.matchSeq,plan:'patient_defense',side:'left'};
    expect(validVeteranPreparation(b.delta,pick)).toEqual(pick);
    const archive=b.delta.archive!;
    expect(validVeteranPreparation({...b.delta,archive:{...archive,equipped:{...archive.equipped,racket:'2:racket:common'},revision:archive.revision+1}},pick)).toEqual(pick);
    expect(validVeteranPreparation({...b.delta,matchSeq:b.delta.matchSeq+1},pick)).toBeUndefined();
    expect(validVeteranPreparation(b.delta,{...pick,career:pick.career+1})).toBeUndefined();
    expect(validVeteranPreparation(b.delta,{...pick,club:FRONTIERS.length-1})).toBeUndefined();
  });

  it('admits only exact marked latest veteran records in existing combined profiles, with actual verified contact review',()=>{
    const standard=settled().save;
    const sporting=read('premium-sporting-journey.settled.json','3c3ec922074448a8a5b1b9a33f9e941a2ce4512b701772188cea627c9e64a8ff',true).save;
    const mastery=read('premium-mastery-journey.settled.json','0c53e39831f06ad5d37f1db484b789def8f8d29816d8b690c3e1a943f7973715',true,true).save;
    for (const save of [standard,sporting,mastery]) {
      if(save.result?.source!=='live')throw Error('expected signed veteran Live');
      const r=save.result.record,club=r.setup.clubRevisitV1!.club,rival=r.setup.rivalName,id=save.rpg?.earnedSets.at(-1);
      expect(rematchScoutingRecord(save.delta,rival,r,id)).toBeUndefined();
      expect(veteranRematchScoutingRecord(save.delta,club,rival,r,id)).toBe(r);
      expect(veteranRematchPlan(r)).toBe('balanced');
      expect(r.setup.courtSideV1).toBe('left');
      expect(veteranRematchScoutingRecord(save.delta,club,rival,r,'stale')).toBeUndefined();
      expect(veteranRematchScoutingRecord(save.delta,club+1,rival,r,id)).toBeUndefined();
      expect(veteranRematchScoutingRecord(save.delta,club,'Mia & Leo',r,id)).toBeUndefined();
      expect(veteranRematchScoutingRecord({...save.delta,matchSeq:save.delta.matchSeq+1},club,rival,r,id)).toBeUndefined();
      expect(veteranRematchScoutingRecord(save.delta,club,rival,{...r,setup:{...r.setup,clubRevisitV1:undefined}},id)).toBeUndefined();
      const observed=reviewRematchScouting(r);
      expect(observed).toBeDefined();
      expect(observed!.own.alex.contacts+observed!.own.mateo.contacts).toBeGreaterThan(0);
      expect(observed!.score).toBe(`${r.outcome.finalScore.gamesPlayer}–${r.outcome.finalScore.gamesOpponent}`);
    }
  });

  it('illustrates earned earlier pairs in milestone history with exact approved art only in Unified',()=>{
    const {save}=settled();
    const url=localCareerUrl({profile:'full',unifiedAlpha:true});
    const render=(ru:boolean)=>renderToStaticMarkup(<CareerPath state={save.delta} rpg={save.rpg} veteranWins={save.clubRevisitWins}
      t={(en,local)=>ru?local:en} ru={ru}/>);
    vi.stubGlobal('window',{location:url});
    try{
      const en=render(false),local=render(true);
      for(const html of [en,local]){
        const chapter=html.split('data-testid="milestone-chapter-rivals"')[1]!;
        const cover=chapter.split('</summary>')[0]!;
        expect(cover).toContain('data-milestone-rival="Lina &amp; Hugo"');
        expect(cover).toContain('/assets/floors-art/lina.webp');
        expect(cover).toContain('/assets/floors-art/hugo.webp');
        const earned=html.split('data-testid="milestone-veteran-Lina &amp; Hugo"')[1]!.split('</li>')[0]!;
        expect(earned).toContain('/assets/floors-art/lina.webp');
        expect(earned).toContain('/assets/floors-art/hugo.webp');
        expect(earned).toContain('aria-hidden="true"');
        expect(earned).toContain('alt=""');
        expect(earned).toContain('loading="lazy"');
      }
      expect(local).toContain('Ветеранская встреча выиграна: Lina &amp; Hugo');
      const legacy=new URL(url);legacy.hostname='example.com';
      vi.stubGlobal('window',{location:legacy});
      expect(render(false)).not.toContain('data-milestone-rival');
      // No earned veteran record means no veteran row, even when previous ordinary rival portraits are available.
      vi.stubGlobal('window',{location:url});
      expect(renderToStaticMarkup(<CareerPath state={save.delta} rpg={save.rpg} t={t} ru={false}/>)).not.toContain('milestone-veteran-Lina &amp; Hugo');
    }finally{vi.unstubAllGlobals();}
  });

  it('keeps signed veteran continuation progress and all original routes together in the adaptive footer (EN/RU)',()=>{
    const bytes=readFileSync(join(root!,'premium-sporting-control.signed-copy.json'));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe('27630bb8034e61177812e3e49b865fbb41ea9d3b37d3c9822402972dff54c0a5');
    const {row,claims}=JSON.parse(bytes.toString('utf8'));
    const save=decodeCandidate(row.payload,true,true,2,true,true,true,true,false,true,3,'rpg3',false,true,true,2,false,false,false,true);
    if(!save || save.result?.source!=='live')throw Error('expected verified signed Live');
    const {record,receipt}=save.result;
    expect(claims).toHaveLength(1);
    expect(claims[0]).toMatchObject({matchId:record.matchId,state:'applied'});
    const reward={source:'live' as const,rival:record.setup.rivalName,won:record.outcome.winner==='near',
      scoreLabel:`${record.outcome.finalScore.gamesPlayer}–${record.outcome.finalScore.gamesOpponent}`,cashCents:receipt.cashCents,xp:receipt.xp};
    const progress=clubRevisitResultProgress(save.delta,save.clubRevisitWins,record,save.rpg?.earnedSets.at(-1),reward);
    expect(save.delta.matchSeq).toBe(301);
    expect(progress).toMatchObject({completed:1,total:6});
    const route=vi.fn();
    const url=localCareerUrl({profile:'full',unifiedAlpha:true,closedAlpha:true,staminaCareer:true,careerMastery:true,unifiedA633:true,unifiedA633V2:true,premiumJourney:2 as unknown as boolean,clubRevisit:true,cashCommission:true,economyPilot:true,incremental3:true,assistedManual:true,sportingControlJourney:true});
    vi.stubGlobal('window',{location:url});
    try {
      const render=(ru:boolean,explainRewardSource=true)=>renderToStaticMarkup(<LivingResult state={save.delta} athleteRpg={save.rpg} liveRecord={record} reward={reward}
        clubhouse experience premium2 explainRewardSource={explainRewardSource} onReturnClubRevisit={route} onChooseClubRevisit={route}
        veteranProgress={progress} onNextVeteran={route} onVeteranRematch={route}
        ru={ru} t={(en,r)=>ru?r:en} busy={false} equipFailed={false} nextLive onTrain={no} onNext={no} onHome={route} onEquip={no} onViewGear={no}/>);
      for (const [ru,count] of [[false,'Veteran rivalries won: 1/6'],[true,'Победы в ветеранских встречах: 1/6']] as const) {
        const html=render(ru);
        const [body,footer]=html.split('<footer');
        expect(footer).toContain('data-veteran-continuation="true"');
        expect(body).toContain('data-receipt-adaptive="true"');
        expect(body).not.toContain('road8-revisit-result-progress');
        expect(footer.match(/data-testid="road8-revisit-result-progress"/g)).toHaveLength(1);
        expect(footer).toContain(count);
        expect(footer).toContain('data-testid="wx-reward-next"');
        expect(footer).toContain('road8-revisit-rematch');
        expect(footer).toContain('road8-revisit-next-rival');
        expect(footer).toContain('road8-revisit-choose-next');
        expect(footer).toContain('wx-reward-home');
        expect(footer).not.toContain('data-veteran-secondary-extra');
        expect(footer.indexOf(count)).toBeLessThan(footer.indexOf('wx-reward-next'));
      }
      const unbound=render(false,false);
      expect(unbound).not.toContain('data-veteran-continuation');
      expect(unbound.split('<footer')[0]).toContain('road8-revisit-result-progress');
      expect(route).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });

  it('shows actual signed Result progress with next distinct rival and Back to Arena; rejects stale, unsigned or mismatched projections',()=>{
    const {save,claims}=settled();
    if(save.result?.source!=='live')throw Error('expected verified signed Live');
    const {record,receipt}=save.result;
    const reward={source:'live' as const,rival:record.setup.rivalName,won:record.outcome.winner==='near',
      scoreLabel:`${record.outcome.finalScore.gamesPlayer}–${record.outcome.finalScore.gamesOpponent}`,cashCents:receipt.cashCents,xp:receipt.xp};
    expect(claims.find((x:{matchId:string})=>x.matchId===record.matchId)?.state).toBe('applied');
    const id=save.rpg?.earnedSets.at(-1);
    const progress=clubRevisitResultProgress(save.delta,save.clubRevisitWins,record,id,reward);
    expect(progress).toMatchObject({completed:1,total:6});
    expect(nextClubRevisit(progress)?.rival).not.toBe(reward.rival);
    expect(clubRevisitResultProgress(save.delta,save.clubRevisitWins,record,'stale',reward)).toBeUndefined();
    expect(clubRevisitResultProgress(save.delta,save.clubRevisitWins,record,id,{...reward,won:false})).toBeUndefined();
    expect(clubRevisitResultProgress(save.delta,save.clubRevisitWins,undefined,id,reward)).toBeUndefined();
    expect(clubRevisitResultProgress(save.delta,save.clubRevisitWins,{...record,setup:{...record.setup,clubRevisitV1:undefined}},id,reward)).toBeUndefined();
    expect(clubRevisitResultProgress(save.delta,save.clubRevisitWins,{...record,setup:{...record.setup,clubRevisitV1:{version:1,club:FRONTIERS.length}}},id,reward)).toBeUndefined();
    const route=vi.fn();
    const html=renderToStaticMarkup(<LivingResult state={save.delta} athleteRpg={save.rpg} liveRecord={record} reward={reward}
      clubhouse experience premium2 onReturnClubRevisit={no} onChooseClubRevisit={no} veteranProgress={progress} onNextVeteran={route} onVeteranRematch={route}
      ru={false} t={t} busy={false} equipFailed={false} nextLive onTrain={no} onNext={no} onHome={no} onEquip={no} onViewGear={no}/>);
    expect(html).toContain('Veteran rivalries won: 1/6');
    // The earlier pair greets its returning champion in its own words (Premium completion).
    expect(html).toContain('data-reaction-kind="rival"');
    expect(reward.rival).toBe('Lina & Hugo');
    expect(html).toContain('The Regional circuit is proud of its champion.');
    const ruHtml=renderToStaticMarkup(<LivingResult state={save.delta} athleteRpg={save.rpg} liveRecord={record} reward={reward}
      clubhouse experience premium2 onReturnClubRevisit={no} onChooseClubRevisit={no} veteranProgress={progress} onNextVeteran={route} onVeteranRematch={route}
      ru t={(_en,r)=>r} busy={false} equipFailed={false} nextLive onTrain={no} onNext={no} onHome={no} onEquip={no} onViewGear={no}/>);
    expect(ruHtml).toContain('Региональный круг гордится своим чемпионом');
    const plain=renderToStaticMarkup(<LivingResult state={save.delta} athleteRpg={save.rpg} liveRecord={record} reward={reward}
      clubhouse experience premium2 ru={false} t={t} busy={false} equipFailed={false} nextLive onTrain={no} onNext={no} onHome={no} onEquip={no} onViewGear={no}/>);
    expect(plain).not.toContain('The Regional circuit is proud of its champion.');
    expect(html).toContain('road8-revisit-next-rival');
    expect(html).toContain('Back to Arena');
    expect(html).toContain('road8-revisit-rematch');
    expect(html).toContain('Choose another veteran rivalry');
    expect(html).not.toContain('100 wins over Bruno');
    expect(route).not.toHaveBeenCalled();
  });
});
