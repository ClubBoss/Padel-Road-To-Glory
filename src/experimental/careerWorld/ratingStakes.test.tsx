import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { freshAlphaRating, ledgerStep, recordForfeit } from '../liveSettlement/ratingLedger';
import { RatingProvider, RatingStakes, RatingResult, RatingChip, ForfeitConfirm, ForfeitResult, careerRatingStakesVisible, type RatingView } from './ratingView';

const show = (stakes?: RatingView['stakes']) => renderToStaticMarkup(
  <RatingProvider value={{ ledger: {} as RatingView['ledger'], stakes, disabled: false, askForfeit: () => {} }}><RatingStakes/></RatingProvider>);

it('says before the set what this pair is worth, and nothing where the pair does not matter', () => {
  expect(show({ win: 5, loss: -2 }).replace(/<[^>]+>/g, '')).toBe('Rating: win +5 · loss −2');
  expect(show({ win: 8, loss: 0 }).replace(/<[^>]+>/g, '')).toBe('Rating: win +8 · loss ±0');
  expect(show()).toBe(''); expect(renderToStaticMarkup(<RatingStakes/>)).toBe('');
});

const alpha = {v:4,profile:'unified-alpha-test',career:'fixture',rating:160,log:[]} as const;
const legacy = {v:2,profile:'unified-rating-test',career:'fixture',rating:160,log:[]} as const;
const matchEntry = {t:'match',seq:32,matchId:'earned',kind:'club',rival:'Marta & Pia',won:true,change:4,rating:160,road:null} as const;
const crownEntry = {...matchEntry,kind:'title',road:{kind:'title',edition:4,round:2}} as const;
it('only suppresses Alpha stakes after the Crown; older rating profiles keep their own presentation',()=>{
  expect(careerRatingStakesVisible(alpha,3)).toBe(true);
  expect(careerRatingStakesVisible(alpha,4)).toBe(false);
  expect(careerRatingStakesVisible(legacy,4)).toBe(true);
});
const setView=(entry: RatingView['ledger']['log'][number],progressionRelevant:boolean) => {
  const ledger={...alpha,log:[entry]} as RatingView['ledger'];
  return renderToStaticMarkup(<RatingProvider value={{ledger,progressionRelevant,stakes:{win:4,loss:-2},disabled:false,askForfeit:()=>{}}}>
    <RatingStakes/><RatingResult seq={entry.seq}/><RatingChip/>
  </RatingProvider>);
};
it('retains the actual historical rating, not a post-Crown payoff; the final Championship receipt still counts',()=>{
  const post=setView(matchEntry,false);
  expect(post).not.toContain('rating-stakes');
  expect(post).not.toContain('rating-result');
  expect(post).toContain('Career rating');
  expect(post).toContain('160');
  for (const kind of ['club','league','cup','tour'] as const) {
    expect(setView({...matchEntry,kind},false)).not.toContain('rating-result');
  }
  expect(setView(crownEntry,false)).toContain('rating-result');
  expect(setView(matchEntry,true)).toContain('rating-stakes');
  expect(setView(matchEntry,true)).toContain('rating-result');
});

it('continues to disclose and record the actual forfeit consequence even after the Crown',()=>{
  const open={reservation:9,seq:1,kind:'club',rival:'Marta & Pia',setup:'abcdef12',event:null,foe:30,road:null} as const;
  const ledger={...freshAlphaRating('fixture','hybrid','ladder'),rating:160,open};
  const after=ledgerStep(ledger,'forfeit',open.foe);
  const receipt=recordForfeit(ledger,open.reservation)!;
  expect(after.change).toBeLessThan(0);
  expect(receipt.log.at(-1)).toMatchObject({t:'forfeit',rating:after.rating,change:after.change});
  expect(recordForfeit(receipt,open.reservation)).toBeNull();
  const confirm=renderToStaticMarkup(<ForfeitConfirm ledger={ledger} onKeep={()=>{}} onForfeit={async()=>{}}/>);
  expect(confirm).toContain('rating-forfeit-cost');
  expect(confirm).toContain('160');
  expect(confirm).toContain(String(after.rating));
  expect(renderToStaticMarkup(<ForfeitResult done={{rating:after.rating,change:after.change,rival:'Marta & Pia'}} onClose={()=>{}}/>)).toContain(String(after.rating));
});


it('labels the actual signed zero/zero comparable-round as unranked without mislabelling protected newcomer losses',()=>{
  const ledger=freshAlphaRating('fixture','world-comparable-elo','ladder');
  const render=(stakes:RatingView['stakes'])=>renderToStaticMarkup(<RatingProvider value={{ledger,stakes,disabled:false,askForfeit:()=>{}}}><RatingStakes/></RatingProvider>);
  expect(render({win:0,loss:0,reference:500})).toContain('Unranked · no rating');
  expect(render({win:8,loss:0,reference:0})).toContain('Newcomer protected');
  expect(render({win:8,loss:0,reference:0})).not.toContain('Unranked');
  expect(render({win:8,loss:-8,reference:0})).not.toContain('Newcomer protected');
});
