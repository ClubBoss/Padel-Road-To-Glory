import { expect,it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { preMatchReply } from './preMatchTalk';
import { RivalVoice } from './RivalVoice';

it('keeps the responder the real selected partner and the same recorded partner ordinal',()=>{
  const opener=[0,'Ready?'] as const;
  for(const mate of ['partner_mateo','partner_sofia','partner_lucas']){
    const replies=Array.from({length:12},(_,played)=>preMatchReply(mate,played,'Mia & Leo',opener));
    expect(replies.every(Boolean)).toBe(true);
    expect(new Set(replies.slice(0,6).map(r=>r?.text)).size).toBe(6);
    expect(replies.slice(0,6)).toEqual(replies.slice(6));
    expect(replies[0]?.name.toLowerCase()).toBe(mate.slice(8));
  }
  expect(preMatchReply('unknown',0,'Mia & Leo',opener)).toBeUndefined();
  expect(preMatchReply('partner_mateo',undefined,'Mia & Leo',opener)).toBeUndefined();
  expect(preMatchReply('partner_mateo',0,'Mia & Leo',[0,'This very long opening line cannot leave enough room for the actual response.'])).toBeUndefined();
});

it('renders a compact optional reply in the existing single strip without a button or invented portrait',()=>{
  const speech=[0,'Ready?'] as const;
  const reply=preMatchReply('partner_mateo',0,'Mia & Leo',speech);
  const html=renderToStaticMarkup(<RivalVoice name="Mia & Leo" speech={speech} reply={reply} testId="wx-rival-opening"/>);
  expect(html).toContain('Mateo');
  expect(html).toContain('wx-partner-reply');
  expect(html.match(/<p/g)).toHaveLength(1);
  expect(html).not.toContain('<button');
  const anonymous=renderToStaticMarkup(<RivalVoice name="Mia & Leo" speech={speech} gesture="nod" anonymous testId="wx-rival-opening"/>);
  expect(anonymous).not.toContain('<img');
  expect(anonymous).not.toContain('--rival-accent');
});
