import type {Aim,Gesture,ServeSpec} from './simulation';

/** Explicit, loopback-only, unsaved short-set laboratory. Never admit a career
 * setup, saved profile, protected competition or remote host. */
export function manualServicePracticeEnabled(url: URL): boolean {
  return ['localhost','127.0.0.1'].includes(url.hostname) && url.pathname === '/practice/live' &&
    url.searchParams.getAll('manualServiceTest').length === 1 && url.searchParams.get('manualServiceTest') === '1' &&
    [...url.searchParams.keys()].every(key=>['manualServiceTest','proof','lang'].includes(key));
}
export const manualServicePracticeHref=(locale:'en'|'ru'='en')=>'/practice/live?manualServiceTest=1&lang='+locale;

/** Right-stick x in actual court direction; constrain the nominal aim to the
 * legally required diagonal box, not a sign-insensitive absolute value. The
 * same execution scatter and floor contact law still decide faults. */
export function manualServiceTarget(spec:ServeSpec,aim:Aim,power:number): {x:number;z:number;flight:number;gesture:Gesture} {
  const sign=spec.deuce?1:-1;
  const first=spec.attempt===1;
  const x=-sign*2.5+Math.max(-1,Math.min(1,aim.x))*1.7;
  const gesture=aim.y<=-.45?'pressure':aim.y>=.45?'finesse':'placed';
  const depth=(first?6.3:5.9)+(gesture==='pressure'?.55:gesture==='finesse'?-.7:0);
  const flight=(first?.66-.04*power:.9)+(gesture==='pressure'?-.08:gesture==='finesse'?.12:0);
  return {x,z:-depth,flight,gesture};
}
