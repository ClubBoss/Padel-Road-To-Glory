import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { careerVariant } from '../v8c/variant';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { PrefixObservations, summarizePrefix, planDescription } from './SportingContext';
const t=(en:string,_ru:string)=>en;
describe('B+ final UX presentation-only challenger',()=>{
  it('isolates only routing, namespace and presentation flag from PR57',()=>{
    const {key:controlKey,languageHref:controlLanguage,finalUx:controlFlag,...control}=careerVariant('?sportfirst=bplus-sport-collection-accessibility');
    const {key,languageHref,finalUx,...candidate}=careerVariant('?sportfirst=bplus-sport-final-ux');
    expect(candidate).toEqual(control);expect(controlFlag).toBe(false);expect(finalUx).toBe(true);expect(key).not.toBe(controlKey);
    expect(languageHref(false)).toBe('/delta?sportfirst=bplus-sport-final-ux&lang=ru');expect(languageHref(true)).toBe('/delta?sportfirst=bplus-sport-final-ux');
    expect(controlLanguage(false)).toContain('collection-accessibility');
  });
  it('reports no observations before points have been completed',()=>{
    expect(summarizePrefix([])).toEqual({points:0,covered:0,player:{netGains:0,glassReturns:0},rival:{netGains:0,glassReturns:0}});
    expect(renderToStaticMarkup(<PrefixObservations events={[]} t={t}/>)).not.toContain('net gains');
  });
  it('counts only the provided completed event prefix, not future points',()=>{
    const match=prepareDeltaMatch(createArchiveCareer(1796800400000,'sport-stable'),false,'balanced').draft!.choices.balanced;
    const firstTwo=match.events.findIndex(e=>e.scoreAfter.gamesPlayer+e.scoreAfter.gamesOpponent===2)+1;
    expect(firstTwo).toBeGreaterThan(0);
    const prefix=match.events.slice(0,firstTwo),summary=summarizePrefix(prefix);
    expect(summary.points).toBe(prefix.length);
    expect(summary.covered).toBe(prefix.filter(e=>e.causalExchange?.net).length);
    for(const actor of ['player_pair','opponent_pair'] as const){
      const steps=prefix.flatMap(e=>e.causalExchange?.net?.steps??[]).filter(s=>s.actor===actor);
      const observed=actor==='player_pair'?summary.player:summary.rival;
      expect(observed.netGains).toBe(steps.filter(s=>!s.terminal&&s.before.net!==actor&&s.after.net===actor).length);
      expect(observed.glassReturns).toBe(steps.filter(s=>s.action==='glass_return'&&s.roll.success).length);
    }
    expect(summarizePrefix(match.events).points).toBeGreaterThan(summary.points);
  });
  it('describes different plan intentions rather than asserting a winner',()=>{
    const texts=(['balanced','net_pressure','patient_defense'] as const).map(p=>planDescription(p,t));
    expect(new Set(texts).size).toBe(3);for(const text of texts)expect(text).not.toMatch(/guarantee|always|win rate|best plan/i);
  });
});
