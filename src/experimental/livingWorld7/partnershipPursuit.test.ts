import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld } from '../v10d/career';
import { matchIntent } from '../waveX2/waveX2Model';
import { availablePartnershipTargets, partnershipPursuit, startPartnershipPursuit } from './partnershipPursuit';

const fresh = initializeFunctionalWorld(createArchiveCareer(1000, 'sport-stable'));
const coastal = {...fresh, cleared:2};
const early = {...fresh, cleared:1};
const pick = (state: typeof fresh) => matchIntent(state, {kind:'ordinary', name:state.cleared === 0 ? 'Mia & Leo' : state.cleared === 2 ? 'Marcos & Elena' : 'Rafa & Bea'});
const withWins = (state: typeof fresh, id: string, wins: number, played = wins) => ({...state,
  athlete:{...state.athlete,story:{...state.athlete.story,pairHistory:{...state.athlete.story.pairHistory,[id]:{wins,played,sessions:0}}}}});

describe('optional partnership pursuit', () => {
  it('offers only the regular pair before unlocked partner changes, and never claims a former rival', () => {
    expect(availablePartnershipTargets(fresh).map(p=>p.id)).toEqual(['partner_mateo']);
    expect(availablePartnershipTargets(early).map(p=>p.id)).toEqual(expect.arrayContaining(['partner_mateo','partner_sofia']));
    expect(availablePartnershipTargets(early).map(p=>p.id)).not.toContain('partner_lucas');
    expect(availablePartnershipTargets(coastal).map(p=>p.id)).toContain('partner_lucas');
    const goal = startPartnershipPursuit(fresh,'career-a','partner_mateo')!;
    expect(partnershipPursuit(fresh,'career-a',goal,pick(fresh))).toMatchObject({
      progress:0, needed:1, action:{kind:'setup',rival:'Mia & Leo'},
    });
  });
  it('pursues a different named eligible partner without switching or redirecting from a set with a different effective partner', () => {
    const goal = startPartnershipPursuit(coastal,'career-a','partner_lucas')!;
    expect(partnershipPursuit(coastal,'career-a',goal,pick(coastal))).toMatchObject({action:{kind:'roster'}});
    const trial = {...coastal,trialPartner:'partner_lucas'};
    expect(partnershipPursuit(trial,'career-a',goal,pick(trial))).toMatchObject({action:{kind:'setup',rival:'Marcos & Elena'}});
    expect(partnershipPursuit({...trial,localWins:2},'career-a',goal,matchIntent({...trial,localWins:2},{kind:'title'}))?.action).toBeUndefined();
  });
  it('a loss never counts; a named pair’s actual wins carry across clubs, with a separate longer next objective', () => {
    const goal = startPartnershipPursuit(fresh,'career-a','partner_mateo')!;
    expect(partnershipPursuit(withWins(early,'partner_mateo',0,1),'career-a',goal)?.progress).toBe(0);
    const earned = withWins(early,'partner_mateo',1,2);
    expect(partnershipPursuit(earned,'career-a',goal)).toMatchObject({progress:1,complete:true});
    const longer = startPartnershipPursuit(earned,'career-a','partner_mateo')!;
    expect(longer).toMatchObject({needed:3});
    expect(partnershipPursuit(withWins(coastal,'partner_mateo',3,4),'career-a',longer)).toMatchObject({progress:3,complete:true});
    expect(partnershipPursuit(earned,'other-career',goal)).toBeUndefined();
    expect(partnershipPursuit({...earned,athlete:{...earned.athlete,createdAtMs:9999}},'career-a',goal)).toBeUndefined();
  });
  it('does not offer preparation with a draft, active tour, missing authority or unverified input', () => {
    const goal = startPartnershipPursuit(fresh,'career-a','partner_mateo')!;
    const intent = pick(fresh)!;
    expect(partnershipPursuit(fresh,'career-a',goal,{...intent,live:false})?.action).toBeUndefined();
    expect(partnershipPursuit(fresh,'career-a',goal,{...intent,rivalName:'Invented Pair'})?.action).toBeUndefined();
    expect(partnershipPursuit({...fresh,draft:{rivalName:intent.rivalName} as NonNullable<typeof fresh.draft>},'career-a',goal,intent)?.action).toBeUndefined();
    expect(partnershipPursuit({...fresh,tour:{active:{}} as NonNullable<typeof fresh.tour>},'career-a',goal,intent)?.action).toBeUndefined();
  });
});
