import { renderToStaticMarkup } from 'react-dom/server';
import { expect,it } from 'vitest';
import { BOUNCE } from '../livePractice/ground';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import { GroundStrip, GROUNDS, GROUND_PLAY, GROUND_NAME } from './GroundStrip';
import { groundOf } from './grounds';

it('describes the actual marked court response and uses four distinct existing matchday artworks',()=>{
 const images=GROUNDS.map(ground=>duetMatchdayBackdrop(ground,true));
 expect(new Set(images).size).toBe(4);
 for (const ground of GROUNDS) {
   const {lift,grip,glass}=BOUNCE[ground];
   const phrase=GROUND_PLAY[ground];
   expect(phrase).toContain(grip<1?'slower turf':grip>1?'quicker turf':'usual pace');
   expect(phrase).toContain(glass>1?'Fast glass':lift<1?'Lower bounce':lift>1?'Higher bounce':'Even bounce');
   const html=renderToStaticMarkup(<GroundStrip ground={ground} rival="Bruno & Alba" />);
   expect(html).toContain(GROUND_NAME[ground]);
   expect(html).toContain(phrase);
   expect(html).toContain(images[ground]);
   expect(html).toContain('cw-ground-won');
   expect(html).not.toMatch(/more errors|long rallies|short points|\bplan\b/i);
 }
});

it('does not invent early-club sporting differences before the existing ground law applies',()=>{
 for(const cleared of [0,1,2,3]){
  expect(groundOf({cleared,matchSeq:0},{revisit:cleared})).toBeUndefined();
 }
});
