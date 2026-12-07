import { functionalChapters,readStoryChapter } from './story';
import type { DeltaState } from '../w19/deltaEngine';
export function FunctionalStory({state,russian,active,action}:{state:DeltaState;russian:boolean;active:boolean;action:(fn:(s:DeltaState)=>DeltaState)=>void}){
 const chapters=functionalChapters(state),read=state.world!.functional!.storyRead;
 const t=(en:string,ru:string)=>russian?ru:en;
 return <section data-testid="v10f-story" className="rounded-xl padel-inset p-3">
  <details><summary className="min-h-[44px] py-2 font-bold cursor-pointer">{t('Career journal','Дневник карьеры')} · {read}/{chapters.length}{read<chapters.length?' · '+t('New chapter','Новая глава'):''}</summary>
  {chapters.map((c,i)=><details key={c.title} data-testid={'v10f-chapter-'+i} className="border-t border-black/10 py-1">
   <summary className="min-h-[44px] py-2 font-semibold cursor-pointer">{i+1}. {t(c.title,c.ruTitle)}{i<read?' ✓':''}</summary>
   <p className="text-sm leading-relaxed">{t(c.text,c.ruText)}</p>
   {i>=read&&<button type="button" data-testid={i===read?'v10f-read':'v10f-read-through-'+i} disabled={!active||Boolean(state.draft)} className="min-h-[44px] padel-control rounded-lg px-3 mt-2" onClick={()=>action(s=>readStoryChapter(s,i))}>{i===read?t('Mark read','Прочитано'):t('Mark through this chapter','Отметить главы до этой')}</button>}
  </details>)}
  </details>
 </section>;
}
