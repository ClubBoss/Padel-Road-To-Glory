import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {RankedTacticsBrief} from './rankedTactics';
import {generatedWorldRoster} from './worldCourtProfile';
const t=(en:string)=>en,ru=(_:string,r:string)=>r;
it('explains actual expected opponent profiles and selected plan trade-off, without predicting victory',()=>{
 const power=generatedWorldRoster('1796800400000',23,'national',2)!.find(x=>x.style==='power')!;
 const html=renderToStaticMarkup(<RankedTacticsBrief rival={power.name} profile={power} plan="patient_defense" side="right" t={t}/>);
 expect(html).toContain('finishes overheads with smashes');expect(html).toContain('front court to cover');expect(html).toContain('partner receives');expect(html).not.toContain('guarantees');
});
it('uses existing named opponent tendencies and translated selected setup trade-offs, not automatic tactical choice',()=>{
 const html=renderToStaticMarkup(<RankedTacticsBrief rival="Nora & Sam" plan="net_pressure" side="left" t={ru}/>);
 expect(html).toContain('свеч');expect(html).toContain('пространства за спиной');expect(html).toContain('Вы принимаете');
});
