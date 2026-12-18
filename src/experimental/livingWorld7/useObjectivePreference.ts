import { useCallback, useMemo, useState } from 'react';
import { resetObjectiveIfCurrent } from './objectivePreference';

type Preference<T> = {
  read: (namespace: string)=>T | undefined;
  write: (namespace: string, value: T | undefined)=>void;
};

export function useObjectivePreference<T>(namespace: string | undefined, career: number, storage: Preference<T>) {
  const initial = useMemo(() => namespace ? {namespace, career, value:storage.read(namespace)} : undefined,
    [namespace,career,storage]);
  const [changed, setChanged] = useState<{namespace:string; career:number; value:T | undefined}>();
  const value = !namespace ? undefined
    : changed?.namespace === namespace && changed.career === career ? changed.value : initial?.value;

  const write = useCallback((next: T | undefined) => {
    if (!namespace) return;
    setChanged({namespace,career,value:next});
    storage.write(namespace,next);
  }, [namespace,career,storage]);
  const expire = useCallback((stale: T) => {
    if (!namespace) return;
    setChanged({namespace,career,value:undefined});
    resetObjectiveIfCurrent(stale,()=>storage.read(namespace),()=>storage.write(namespace,undefined));
  }, [namespace,career,storage]);

  return {value,write,expire};
}
