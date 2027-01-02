import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it,vi} from 'vitest';
import {RatedWorldMatch,selectedRatedPair,ratedAlternatives,type RatedWorldView,type RatedWorldPair} from './RatedWorldMatch';
import {AlphaRatingGate} from './AlphaJourneyProgress';
import {titleGates} from '../liveSettlement/ratingLaws';

const pair=(id:string,style:RatedWorldPair['style'],win:number):RatedWorldPair=>({id,name:'Pair '+id,style,reference:1200,cardAxes:{power:1,agility:1,control:1},cohort:'open',stakes:{win,loss:-6}});
const view:RatedWorldView={stage:'open',available:true,pairs:[pair('first','power',8),pair('zero','agility',0),pair('third','control',6),pair('fourth','power',4),pair('extra','control',7)],recommendedId:'first'};
describe('Long-rating world opponent presentation',()=>{
  it('selects only admitted IDs, uses authority recommendation, and does not expose any pair when blocked',()=>{
    expect(selectedRatedPair(view,'zero')?.id).toBe('zero');
    expect(selectedRatedPair(view,'foreign')?.id).toBe('first');
    expect(selectedRatedPair({...view,available:false},'zero')).toBeUndefined();
    expect(selectedRatedPair({...view,recommendedId:'foreign'})).toBeUndefined();
    expect(ratedAlternatives(view,'zero').map(p=>p.id)).toContain('first');
    expect(ratedAlternatives(view,'zero').map(p=>p.id)).not.toContain('zero');
    expect(ratedAlternatives(view,'zero').length).toBeLessThanOrEqual(4);
    expect(ratedAlternatives({...view,available:false},'zero')).toEqual([]);
  });
  it('uses selected pair and exact authority stakes, displays zero honestly, one primary CTA, no invented portraits',()=>{
    const select=vi.fn(),play=vi.fn(),other=vi.fn();
    const html=(compact=false)=>renderToStaticMarkup(<RatedWorldMatch view={view} pair={view.pairs[1]!} rating={1300} plan="balanced" onSelect={select} onPlay={play} onOther={other} disabled={false} compact={compact}/>);
    expect(html()).toContain('Pair zero');expect(html()).toContain('Selected');
    expect(html()).toContain('Win +0 · Loss −6');expect(html()).toContain('No rating for a win');
    expect(html()).toContain('Pair reference');expect(html()).toContain('1200');
    expect(html().match(/data-testid="rated-world-play"/g)).toHaveLength(1);
    expect(html()).toContain('Choose another pair');expect(html()).not.toContain('<img');
    expect(html(true)).not.toContain('Choose another pair');
    expect(html(true)).toContain('Prepare match');
    expect(renderToStaticMarkup(<RatedWorldMatch view={{...view,available:false}} pair={view.pairs[1]!} rating={1300} plan="balanced" onPlay={play} disabled={false}/>)).toBe('');
    expect(select).not.toHaveBeenCalled();expect(play).not.toHaveBeenCalled();
  });
  it('reads law-specific pre-Arena threshold and leaves old Alpha gate unchanged',()=>{
    const old=titleGates(undefined)[0]!,need=titleGates('world-long-ladder')[0]!;
    expect(need).not.toBe(old);
    const render=(law?:'world-long-ladder')=>renderToStaticMarkup(<AlphaRatingGate chapter={0} rating={old} law={law}/>);
    expect(render()).toContain('Championship unlocked');
    expect(render('world-long-ladder')).toContain('Championship locked');
    expect(render('world-long-ladder')).toContain('Rating '+old+' / '+need);
  });
});


describe('Comparable-rating local and world presentation',()=>{
  const peer=(id:string,reference:number,comparable:boolean,win=8,loss=0)=>({...pair(id,'power',win),reference,comparable,stakes:{win,loss}});
  const near=peer('near',0,true), far=peer('far',500,false,0,0), next=peer('next',60,true,9,0), third=peer('third',80,true,10,0);
  const local:RatedWorldView={law:'world-comparable-elo',stage:'local',clubIndex:0,available:true,pairs:[far,near,next,third],recommendedId:'near'};
  it('shows authority-selected local peers before optional unranked, truthful protected and unranked stakes',()=>{
    expect(ratedAlternatives(local,'near').map(p=>p.id)).toEqual(['next','third','far']);
    const render=(p:RatedWorldPair)=>renderToStaticMarkup(<RatedWorldMatch view={local} pair={p} rating={0} qualification={{have:0,need:titleGates('world-comparable-elo')[0]!}} plan="balanced" onSelect={()=>{}} onPlay={()=>{}} disabled={false}/>);
    expect(render(near)).toContain('Championship');
    expect(render(near)).toContain('Newcomer protected');
    expect(render(near)).toContain('Win +8 · Loss 0');
    expect(render(far)).toContain('Unranked · no rating');
    expect(render(far)).not.toContain('Newcomer protected');
    expect(render(near).match(/data-testid="rated-world-play"/g)).toHaveLength(1);
    expect(selectedRatedPair({...local,available:false},'near')).toBeUndefined();
    expect(selectedRatedPair({...local,recommendedId:undefined},undefined)).toBeUndefined();
  });
  it('shows earned championship qualification even after a loss below the gate, not a second rating',()=>{
    const gate=titleGates('world-comparable-elo')[0]!;
    const html=renderToStaticMarkup(<AlphaRatingGate chapter={0} rating={gate-10} qualificationRating={gate} law="world-comparable-elo"/>);
    expect(html).toContain('Championship unlocked');
    expect(html).toContain('Best qualification rating '+gate+' / '+gate);
    expect(html).toContain('Rating '+(gate-10));
  });
});
