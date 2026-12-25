import { ChevronDown } from 'lucide-react';
import { useCallback, useId, useRef, useState, useSyncExternalStore } from 'react';
import { ATHLETE_DISPLAY_NAME_MAX, ATHLETE_KIT_COLORS, readAthleteDisplayName, writeAthleteDisplayName, readAthleteKitColor, writeAthleteKitColor } from './athleteDisplayName';
import { AthleteKitAccent } from './AthleteKitAccent';
import type { T } from './waveX2Model';
import { HeroFace } from '../heroLook/HeroFace';
import { LookSwatches } from '../heroLook/HeroLookPicker';
import { PAINTED, type HeroLook } from '../heroLook/heroLook';

const signal='padel-athlete-display-name';
const empty=()=>undefined;
function useAthletePresentation<V extends string>(key:string|undefined, read:(key?:string)=>V|undefined,
  write:(key:string,expected:V|undefined,input:string)=>boolean) {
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
  const snapshot=useCallback(()=>read(key),[key,read]);
  const value=useSyncExternalStore(subscribe,snapshot,empty);
  const save=async (expected: V|undefined, input: string) => {
    if (!key || !navigator.locks) return false;
    try {
      return await navigator.locks.request(key,()=>{
        if (current.current!==key || !write(key,expected,input)) return false;
        window.dispatchEvent(new CustomEvent(signal,{detail:key}));
        return true;
      });
    } catch { return false; }
  };
  return {value,save};
}

export function useAthleteDisplayName(key?:string) {
  return useAthletePresentation(key,readAthleteDisplayName,writeAthleteDisplayName);
}

export function useAthleteKitColor(key?:string) {
  return useAthletePresentation(key,readAthleteKitColor,writeAthleteKitColor);
}

type EditorProps = ReturnType<typeof useAthleteDisplayName> & {fallback: string; t:T; compact?:boolean; kit?:ReturnType<typeof useAthleteKitColor>; look?:{value?:HeroLook;choose:(look:HeroLook)=>boolean}};
export function AthleteDisplayName({value,save,fallback,t,kit,look,compact=false}: EditorProps) {
  const input=useId();
  const [edit,setEdit]=useState<{expected?:string;draft:string}>();
  const [error,setError]=useState(false);
  const [pending,setPending]=useState(false);
  const [kitPending,setKitPending]=useState(false);
  const [kitError,setKitError]=useState(false);
  const editButton=useRef<HTMLButtonElement>(null);
  const close=()=>{setEdit(undefined);setError(false);requestAnimationFrame(()=>editButton.current?.focus());};
  const Surface = compact ? 'details' : 'section';
  const label = <span>{t('Profile name','Имя в профиле')}: <strong data-testid="wx-athlete-display-name-value" style={{overflowWrap:'anywhere'}}>{value ?? fallback}</strong></span>;
  return <Surface className={compact ? "x2-card ad-profile-drawer" : "x2-card"} data-testid="wx-athlete-display-name" aria-label={t('Athlete profile name','Имя в профиле атлета')}>
    {compact && <summary className="ad-ledger-summary">
      {label}
      <span className="ad-ledger-chips">
        {kit && <span className="ad-ledger-chip"><AthleteKitAccent color={kit.value ?? 'original'} t={t} showOriginal /></span>}
        <ChevronDown className="ad-ledger-chevron" size={15} aria-hidden="true" />
      </span>
    </summary>}
    <div className="ad-profile-body">
    {look && <div className="hl-profile" data-testid="wx-athlete-look"><HeroFace width={96} height={96} />
      <LookSwatches look={look.value ?? PAINTED} onPick={look.choose} /></div>}
    <div className="x2-row">
      {!compact && label}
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
      <p>{t('Your personal name stays on this device. Saved results and replays keep their original names.',
        'Имя хранится на этом устройстве. В записях матчей и повторах имена не меняются.')}</p>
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
    {kit && <fieldset className="x2-athlete-kit-colors" data-testid="wx-athlete-kit-colors">
      <legend>{t('Kit accent','Цвет экипировки')}</legend>
      <p className="x2-small">{t('Appearance only. No changes to your gear or attributes.',
        'Только внешний вид. Экипировка и характеристики не меняются.')}</p>
      <div className="x2-row">
        {ATHLETE_KIT_COLORS.map(color=><button key={color} type="button" className="x2-btn is-quiet"
          style={{minHeight:44}} data-testid={`wx-athlete-kit-${color}`} aria-pressed={(kit.value ?? 'original') === color}
          disabled={kitPending} onClick={async ()=>{
            if (kitPending || (kit.value ?? 'original') === color) return;
            setKitPending(true);setKitError(false);
            const ok=await kit.save(kit.value,color);
            setKitPending(false);setKitError(!ok);
          }}><AthleteKitAccent color={color} t={t} showOriginal /></button>)}
      </div>
      {kitError && <p role="alert">{t('Color not saved. Try again.', 'Цвет не сохранён. Повторите попытку.')}</p>}
    </fieldset>}
    </div>
  </Surface>;
}
