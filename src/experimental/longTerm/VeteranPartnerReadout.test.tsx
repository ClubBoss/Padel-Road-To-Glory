import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {VeteranPartnerReadout} from './VeteranPartnerReadout';
const profile={v:1 as const,partnerId:'partner_mateo',played:129,wins:39,chemistry:100,baseAxes:{power:10,agility:6,control:6},axes:{power:15.5,agility:8.5,control:10}};
it('does not manufacture veteran form for an ineligible pair',()=>expect(renderToStaticMarkup(<VeteranPartnerReadout t={en=>en}/>)).toBe(''));
it('shows the frozen earned stats and distinguishes Quick in both languages',()=>{
 const en=renderToStaticMarkup(<VeteranPartnerReadout t={x=>x} profile={profile}/>);
 expect(en).toContain('15.5');expect(en).toContain('129 shared sets');expect(en).toContain('Quick unchanged');
 const ru=renderToStaticMarkup(<VeteranPartnerReadout t={(_,y)=>y} profile={profile} frozen/>);
 expect(ru).toContain('Сохранённая форма');expect(ru).toContain('побед: 39');expect(ru).toContain('Quick без изменений');
});
