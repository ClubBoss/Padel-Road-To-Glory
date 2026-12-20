import { useCallback, useId, useRef, useState, useSyncExternalStore } from 'react';
import { ATHLETE_DISPLAY_NAME_MAX, readAthleteDisplayName, writeAthleteDisplayName } from './athleteDisplayName';
import type { T } from './waveX2Model';

const signal='padel-athlete-display-name';
const empty=()=>undefined;
export function useAthleteDisplayName(key?: string) {
  const current=useRef(key);
  current.current=key;
  const subscribe=useCallback((update:()=>void)=>{
    if (!key || typeof window==='undefined') return ()=>{};
    const storage=(event:StorageEvent)=>{if (event.key===key || event.key===null) update();};
    const local=(event:Event)=>{if ((event as CustomEvent<string>).detail===key) update();};
    window.addEventListener('storage',storage);
    window.addEventListener(signal,local);
    return ()=>{window.removeEventListener('storage',storage);window.removeEventListener(signal,local);};
  },[key]);
  const snapshot=useCallback(()=>readAthleteDisplayName(key),[key]);
  const value=useSyncExternalStore(subscribe,snapshot,empty);
  const save=async (expected: string|undefined, input: string) => {
    if (!key || !navigator.locks) return false;
    try {
      return await navigator.locks.request(key,()=>{
        if (current.current!==key || !writeAthleteDisplayName(key,expected,input)) return false;
        window.dispatchEvent(new CustomEvent(signal,{detail:key}));
        return true;
      });
    } catch { return false; }
  };
  return {value,save};
}

type EditorProps = ReturnType<typeof useAthleteDisplayName> & {fallback: string; t:T};
export function AthleteDisplayName({value,save,fallback,t}: EditorProps) {
  const input=useId();
  const [edit,setEdit]=useState<{expected?:string;draft:string}>();
  const [error,setError]=useState(false);
  const [pending,setPending]=useState(false);
  const editButton=useRef<HTMLButtonElement>(null);
  const close=()=>{setEdit(undefined);setError(false);requestAnimationFrame(()=>editButton.current?.focus());};
  return <section className="x2-card" data-testid="wx-athlete-display-name" aria-label={t('Athlete profile name','Имя в профиле атлета')}>
    <div className="x2-row">
      <span>{t('Profile name','Имя в профиле')}: <strong data-testid="wx-athlete-display-name-value" style={{overflowWrap:'anywhere'}}>{value ?? fallback}</strong></span>
      {!edit && <button ref={editButton} type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="wx-athlete-display-name-edit"
        onClick={()=>{setError(false);setEdit({expected:value,draft:value ?? fallback});}}>
        {t('Edit profile name','Изменить имя в профиле')}
      </button>}
    </div>
    {edit && <form className="x2-small" onSubmit={async event=>{
      event.preventDefault();
      if (pending) return;
      setPending(true);setError(false);
      const ok=await save(edit.expected,edit.draft);
      setPending(false);
      if (ok) close(); else setError(true);
    }}>
      <p>{t('Shown on Athlete and Home on this device. Court and replay names do not change.',
        'Отображается у Атлета и на главной на этом устройстве. Имя на корте и в повторах не меняется.')}</p>
      <label htmlFor={input}>{t('Profile name','Имя в профиле')}</label>
      <input id={input} autoFocus className="x2-btn" style={{minHeight:44,maxWidth:'100%'}} maxLength={ATHLETE_DISPLAY_NAME_MAX}
        data-testid="wx-athlete-display-name-input" value={edit.draft} disabled={pending}
        onChange={event=>setEdit({...edit,draft:event.target.value})} />
      <p>{t('Leave blank to use the original name.','Оставьте поле пустым, чтобы вернуть исходное имя.')}</p>
      <div className="x2-row">
        <button type="submit" className="x2-btn" style={{minHeight:44}} disabled={pending} data-testid="wx-athlete-display-name-save">{t('Save name','Сохранить имя')}</button>
        <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} disabled={pending} onClick={close}>{t('Cancel','Отмена')}</button>
      </div>
      {error && <p role="alert">{t('Name not saved. Reopen the editor before trying again.','Имя не сохранено. Откройте редактор заново и повторите попытку.')}</p>}
    </form>}
  </section>;
}
