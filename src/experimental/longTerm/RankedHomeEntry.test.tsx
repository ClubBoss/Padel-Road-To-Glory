import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {RankedHomeEntry} from './RankedHomeEntry';
const no=()=>{},t=(en:string)=>en,ru=(_:string,r:string)=>r;
it('only advertises the highest available event; locked National and World are not actions',()=>{
 const markup=renderToStaticMarkup(<RankedHomeEntry disabled={false} t={t} onBrowse={no} entries={[
  {tier:'league',available:true,start:no},{tier:'regional',available:true,start:no},{tier:'national',available:false,start:no},{tier:'world',available:false,start:no}]}/>);
 expect(markup).toContain('Enter Regional Cup');expect(markup).toContain('All events');expect(markup).not.toContain('ranked-national-start');expect(markup).not.toContain('ranked-world-start');expect(markup).not.toContain('ranked-league-start');expect(markup).toContain('Not ranked yet');
});
it('busy and unavailable states do not bypass admission, browsing remains possible, RU supported',()=>{
 const empty=renderToStaticMarkup(<RankedHomeEntry disabled={false} t={ru} onBrowse={no} entries={[]}/>);expect(empty).toContain('Все события');expect(empty).not.toContain('ranked-home-primary');
 const busy=renderToStaticMarkup(<RankedHomeEntry disabled t={ru} onBrowse={no} entries={[{tier:'world',available:true,start:no}]}/>);expect(busy).toContain('Мировой чемпионат');expect(busy).toMatch(/ranked-world-start" disabled=""/);
});
it('keeps direct Enter while optionally offering a non-enrollment kit review route',()=>{
 const entries=[{tier:'league' as const,available:true,start:no}];
 const html=renderToStaticMarkup(<RankedHomeEntry disabled={false} t={t} onBrowse={no} entries={entries} onReviewGear={no}/>);
 expect(html).toContain('ranked-league-start');expect(html).toContain('ranked-home-review-gear');
 expect(html).toContain('Review kit before entry');
 expect(renderToStaticMarkup(<RankedHomeEntry disabled={false} t={t} onBrowse={no} entries={entries}/>)).not.toContain('ranked-home-review-gear');
});
