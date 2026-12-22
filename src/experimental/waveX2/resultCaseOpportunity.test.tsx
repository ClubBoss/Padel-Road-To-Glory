import {expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {LivingResult} from './LivingResult';
import {createArchiveCareer} from '../v10g/sportFirst';
import {initEquipmentMastery,buyArchiveCase,archiveTier} from '../bplus/archive';
import {enableExpandedLedgerOnFreshDelta} from '../incrementalV02/ledgerMigration';
import {canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch} from '../w19/deltaEngine';
import {resultCaseOpportunity,resultCaseCanonicalPreparation} from './resultCaseOpportunity';
import {preparationChoice} from './rematchPreparation';import {developmentMatchMode} from './developmentMatchReturn';
import {matchIntent} from './waveX2Model';

it('uses genuine current-profile Quick PP issuance, never projected or granted balance',()=>{
  let s=initEquipmentMastery(enableExpandedLedgerOnFreshDelta(createArchiveCareer(1796800400000,'sport-stable')));
  const observations=[];
  for(let i=0;i<8;i++){
    const old=s;
    s=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,canPlayChampion(s),'balanced'),'balanced'),'balanced');
    const last=s.last!;
    const reward={source:'canonical' as const,rival:last.match.opponentName,won:last.match.winner==='player_pair',champion:last.champion,
      scoreLabel:last.match.finalScore.gamesPlayer+'–'+last.match.finalScore.gamesOpponent,cashCents:last.cashCents,xp:0};
    const pp=(s.archive!.ppHalf-old.archive!.ppHalf)/2;
    const quote=resultCaseOpportunity(s,reward,{resultPP:pp});
    observations.push({seq:s.matchSeq,won:reward.won,champion:reward.champion,frontier:s.cleared,balance:s.archive!.ppHalf/2,pp,quote,
      next:matchIntent(s)?.rivalName,nextTitle:matchIntent(s)?.champion});
  }
  expect(observations[1]).toMatchObject({seq:2,won:true,quote:{tier:1,price:12,beforePP:7,availablePP:14},nextTitle:true});
  expect(observations[7]).toMatchObject({seq:8,won:false,champion:false,quote:{tier:2,price:24,gainPP:5,beforePP:20,availablePP:25},nextTitle:false});
  const rival=s.last!.match.opponentName;
  const intent=matchIntent(s,{kind:'ordinary',name:rival})!;
  const mode=developmentMatchMode(s,intent,{clubhouseV2:true,recovery:false})!;
  const snapshot=JSON.stringify(s);
  const last=s.last!;
  const reward={source:'canonical' as const,rival,won:false,champion:false,
    scoreLabel:last.match.finalScore.gamesPlayer+'–'+last.match.finalScore.gamesOpponent,cashCents:last.cashCents,xp:0};
  const prep=resultCaseCanonicalPreparation(s,reward,intent,'patient_defense','right')!;
  expect(preparationChoice(s,prep,true)).toEqual({kind:'ordinary',name:rival});
  expect(prep).toMatchObject({rival,plan:'patient_defense',champion:false,development:mode});
  if(mode==='live')expect(prep.side).toBe('right');
  const no=vi.fn();
  const html=renderToStaticMarkup(<LivingResult state={s} reward={reward} clubhouse explainRewardSource experience nextLive
    nextIntent={intent} t={en=>en} ru={false} busy={false} equipFailed={false} onReviewCase={no} onRematch={no}
    onEquip={no} onViewGear={no} onTrain={no} onNext={no} onHome={no}/>);
  expect(html).toContain('data-testid="result-review-case"');
  expect(html).toContain('data-testid="wx-reward-rematch"');
  expect(html).toContain('20 → 25 PP');
  expect(no).not.toHaveBeenCalled();
  expect(JSON.stringify(s)).toBe(snapshot);
  // Only the separate existing purchase action spends PP; the review itself did not.
  const bought=buyArchiveCase(s,archiveTier(s.cleared),{kind:'sport'},s.archive!.revision);
  expect(bought.archive!.cases.length).toBe(s.archive!.cases.length+1);
  expect(bought.archive!.cases.at(-1)).toMatchObject({kind:'sport',tier:2,seq:s.matchSeq});
  expect(bought.matchSeq).toBe(s.matchSeq);
  expect(bought.archive!.equipped).toEqual(s.archive!.equipped);
  expect(preparationChoice(bought,prep,true)).toEqual(preparationChoice(s,prep,true));
  expect(resultCaseOpportunity(bought,reward,{})).toBeUndefined();
  expect(buyArchiveCase(bought,archiveTier(s.cleared),{kind:'sport'},s.archive!.revision)).toBe(bought);
});
