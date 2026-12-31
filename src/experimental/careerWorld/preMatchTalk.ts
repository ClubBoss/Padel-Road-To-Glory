import type { PairSpeech } from './rivalPresentation';
import { voiceSlot } from './voiceRotation';

const PARTNER_REPLIES = {
  partner_mateo: {name:'Mateo',lines:['Ready!','Deal.','Let’s go!','I’m in!','With you!','First ball!']},
  partner_sofia: {name:'Sofia',lines:['I’m ready.','Straight to it.','No speech.','Let’s play.','We’re set.','First point.']},
  partner_lucas: {name:'Lucas',lines:['Fresh page.','Ready to start.','Pencil ready.','New entry.','One point first.','New score.']},
} as const;

/** A tiny two-turn exchange inside the existing rival strip, never a new
 * row or a required step. Only use when the caller has a known encounter.
 * The partner ID and previous played count come from actual team selection. */
export function preMatchReply(partnerId:string, played:number|undefined, rival:string, speech:PairSpeech) {
  if (!Object.hasOwn(PARTNER_REPLIES,partnerId) || !Number.isSafeInteger(played) || played!<0) return;
  const entry=PARTNER_REPLIES[partnerId as keyof typeof PARTNER_REPLIES];
  const text=voiceSlot(entry.lines,played!+1), speaker=rival.split(' & ')[speech[0]];
  // Leave long/unknown encounters to the original single speaker. The same
  // strip and wrap behavior remain, with no added controls or fixed height.
  if(!text || !speaker || speaker.length+speech[1].length+entry.name.length+text.length+7>44)return;
  return {name:entry.name,text};
}
