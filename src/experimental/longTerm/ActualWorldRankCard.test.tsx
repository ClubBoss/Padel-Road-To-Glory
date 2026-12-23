import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ActualWorldRankCard,type ActualWorldRankView} from './ActualWorldRankCard';
const t=(en:string)=>en,ru=(_:string,translated:string)=>translated;
const npcs=Array.from({length:12},(_,i)=>({id:'npc-'+i,name:'Pair '+(i+1),points:500-i*20,npcSimulated:true}));
const player={id:'you',name:'You',points:173,npcSimulated:false};
const view:ActualWorldRankView={test:true,rank:13,points:173,bestRank:11,cyclesAtOne:0,ranking:[...npcs,player],
 seasonRank:8,seasonStandings:[...npcs.slice(0,7),player,...npcs.slice(7)],season:2,seasonCycle:2,cycles:22,last:{format:'mini',ordinal:21,seq:305,placement:'place-2-shared',points:40}};
it('unranked player does not get a simulated starter rank or false title',()=>{
 const html=renderToStaticMarkup(<ActualWorldRankCard t={t} you="Alex"/>);
 expect(html).toContain('Unranked');expect(html).toContain('Only completed competitions earn points.');
 expect(html).not.toContain('actual-world-placement');expect(html).not.toContain('actual-world-rank-last');
 expect(html).toContain('real Live set');expect(html).toContain('Not a real-world ranking.');
});
it('uses verified player rank/points and renders only top eight plus own row; NPC simulations explicit',()=>{
 const html=renderToStaticMarkup(<ActualWorldRankCard t={t} view={view} you="Alex"/>);
 expect(html).toContain('#13');expect(html).toContain('173');expect(html).toContain('Best place #11');
 expect(html).toContain('League · shared 2nd place');expect(html).toContain('+40 competition points');
 expect(html).toContain('Your competition results are played. Other pairs are simulated.');
 expect(html).toContain('actual-rank-npc');expect(html).toContain('Alex');expect(html).not.toContain('Pair 12');
 expect(html).not.toContain('World champion');expect(html).toContain('Rank gives no extra reward or automatic entry.');
});
it('season reset is neutral and RU cup results remain qualified as actual local competition',()=>{
 const html=renderToStaticMarkup(<ActualWorldRankCard t={ru} you="Алекс" view={{...view,seasonRank:null,seasonCycle:0,cyclesAtOne:2,last:{format:'cup',ordinal:1,seq:300,placement:'runner-up',points:60}}}/>);
 expect(html).toContain('Без рейтинга');expect(html).toContain('В этом сезоне пока нет завершённых событий.');
 expect(html).toContain('Финалист кубка');expect(html).toContain('циклов на #1: 2');
 expect(html).toContain('Локальная таблица TEST. Не реальный мировой рейтинг.');
 expect(html).not.toContain('Чемпион мира');
});
it('uses actual Regional Cup receipt designation in last competition without claiming world title',()=>{
 const html=renderToStaticMarkup(<ActualWorldRankCard t={t} you="Alex" view={{...view,last:{format:'cup',tier:'regional',ordinal:4,seq:310,placement:'champion',points:140}}}/>);
 expect(html).toContain('Regional Cup champion');expect(html).toContain('+140 competition points');
 expect(html).not.toContain('World champion');
});
it('shows national/world competition result tier rather than generic projected title',()=>{
 const national=renderToStaticMarkup(<ActualWorldRankCard t={ru} you="Алекс" view={{...view,last:{format:'cup',tier:'national',ordinal:5,seq:320,placement:'champion',points:240}}}/>);
 expect(national).toContain('Чемпион национального кубка');expect(national).toContain('+240 очков соревнований');
 const world=renderToStaticMarkup(<ActualWorldRankCard t={t} you="Alex" view={{...view,last:{format:'cup',tier:'world',ordinal:6,seq:325,placement:'runner-up',points:300}}}/>);
 expect(world).toContain('World Championship finalist');expect(world).not.toContain('World Championship winner');
});
it('names earned equipped duplicate progress without promising the next chest and exposes voluntary gear review',()=>{
 const html=renderToStaticMarkup(<ActualWorldRankCard t={t} view={view} you="Alex" kit={{items:[{slot:'racket',id:'4:racket:common',level:2,copies:2,toNext:1}],next:{slot:'racket',id:'4:racket:common',level:2,copies:2,toNext:1},maxed:0,bench:[{id:'4:jersey:common',level:3}]}} onGear={()=>{}}/>);
 expect(html).toContain('Next equipped upgrade');expect(html).toContain('1 matching duplicate');expect(html).toContain('Chest drops are random');expect(html).toContain('Upgraded stored gear');expect(html).toContain('Review gear');expect(html).not.toContain('Guaranteed next');
});
it('omits redundant caveats only when the surrounding competition owns the shared note',()=>{
 const html=renderToStaticMarkup(<ActualWorldRankCard t={t} view={view} you="Alex" sharedNote/>);
 expect(html).not.toContain('ranked-league-note');expect(html).not.toContain('Rank gives no extra reward or automatic entry.');
 expect(html).toContain('actual-rank-npc');expect(html).toContain('Next: complete another World League event or eligible Knockout Cup.');
});
