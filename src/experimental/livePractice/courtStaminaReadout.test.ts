import { describe, expect, it } from 'vitest';
import { courtStaminaValues, syncCourtStaminaReadout } from './courtStaminaReadout';

describe('Premium court stamina presentation',()=>{
  it('keeps signed athletes and current percentage, including zero',()=>{
    expect(courtStaminaValues([{id:'alex',staminaV1:.763},{id:'mateo',staminaV1:0},{id:'mia',staminaV1:.485},{id:'leo'}],id=>({alex:'Elmar',mateo:'Mateo Vega',mia:'Nora',leo:'Sam'})[id])).toEqual([
      {id:'alex',name:'Elmar',percent:76},{id:'mateo',name:'Mateo Vega',percent:0},{id:'mia',name:'Nora',percent:49},{id:'leo',name:'Sam',percent:100},
    ]);
  });
  it('seeds remounted meters, updates true values and preserves all four actor cells',()=>{
    const mk=()=>({name:{textContent:''},value:{textContent:''},meter:{value:0,getAttribute(){return null;},setAttribute(){}}});
    const cells={alex:mk(),mateo:mk(),mia:mk(),leo:mk()};
    const output={dataset:{},querySelector(selector:string){ const id=selector.match(/data-stamina-actor="(\w+)"/)?.[1] as keyof typeof cells; const cell=cells[id]; return cell&&{querySelector(s:string){return s==='[data-stamina-name]'?cell.name:s==='[data-stamina-value]'?cell.value:cell.meter;}};}};
    const values=courtStaminaValues([{id:'alex',staminaV1:.75},{id:'mateo',staminaV1:.5},{id:'mia',staminaV1:.25},{id:'leo',staminaV1:0}],String);
    syncCourtStaminaReadout(output as unknown as HTMLOutputElement,values);
    expect(output.dataset).toHaveProperty('staminaReady','true');
    expect(Object.values(cells).map(c=>[c.name.textContent,c.value.textContent,c.meter.value])).toEqual([['alex','75%',75],['mateo','50%',50],['mia','25%',25],['leo','0%',0]]);
    syncCourtStaminaReadout(output as unknown as HTMLOutputElement,[{id:'alex',name:'Alex',percent:62}]);
    expect(cells.alex.value.textContent).toBe('62%'); expect(cells.alex.meter.value).toBe(62); expect(cells.leo.value.textContent).toBe('0%');
    syncCourtStaminaReadout(output as unknown as HTMLOutputElement,[{id:'mateo',name:'Mateo Vega',percent:50}],true);
    expect(cells.mateo.name.textContent).toBe('Mateo');
  });
});
