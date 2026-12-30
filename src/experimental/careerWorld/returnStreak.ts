import { weekOf } from './daily';

export const RETURN_STREAK_DB_SUFFIX = '_return_streak_test_v1';
export const RETURN_STREAK_MARK = 'returnStreakTest';
export function returnStreakTest(query?:URLSearchParams) {
  try { const q=query??new URLSearchParams(location.search); return q.getAll(RETURN_STREAK_MARK).length===1&&q.get(RETURN_STREAK_MARK)==='1'; } catch {return false;}
}
export type ReturnLoss = Readonly<{ rival: string; day: number; seq: number }>;
export type ReturnStreak = Readonly<{
  v:1; lastSeq:number; lastDay?:number; streak:number; best:number; forgivenWeek?:number; loss?:ReturnLoss;
}>;
const int=(x:unknown,min=0,max=Number.MAX_SAFE_INTEGER):x is number => typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max;
export const freshReturnStreak=():ReturnStreak=>({v:1,lastSeq:0,streak:0,best:0});
/** A missed date can bridge exactly one absent day, once in its own calendar week.
 * It never earns a day, and a longer gap breaks the current run without touching best. */
function carried(s:ReturnStreak,day:number) {
  if(s.lastDay===undefined) return false;
  const gap=day-s.lastDay;
  return gap<=1 || gap===2&&s.forgivenWeek!==weekOf(day-1);
}
export function visibleReturnStreak(s:ReturnStreak,day:number) {
  return carried(s,day)?s.streak:0;
}
/** Called only by atomic verified-live settlement. Reload, viewing, clock ticks, quick receipts and duplicate claims never call this. */
export function recordReturnDay(s:ReturnStreak,day:number,seq:number,fact:{rival:string;won:boolean}):ReturnStreak {
  if(!int(day)||!int(seq,1)||seq<=s.lastSeq) return s;
  const {loss: _oldLoss,...rest}=s;
  if(s.lastDay!==undefined&&day<s.lastDay) return {...rest,lastSeq:seq};
  const newDay=s.lastDay===undefined||day>s.lastDay;
  const continued=carried(s,day);
  const streak=newDay?(continued?s.streak+1:1):s.streak;
  const forgivenWeek=newDay&&continued&&s.lastDay!==undefined&&day-s.lastDay===2?weekOf(day-1):s.forgivenWeek;
  return {...rest,v:1,lastSeq:seq,lastDay:day,streak,best:Math.max(s.best,streak),
    ...(forgivenWeek!==undefined?{forgivenWeek}:{}),
    ...(!fact.won?{loss:{rival:fact.rival,day,seq}}:{})};
}
export function nextDayLoss(s:ReturnStreak,day:number):ReturnLoss|undefined {
  return s.loss&&s.loss.day+1===day&&s.loss.seq===s.lastSeq?s.loss:undefined;
}
export function validReturnStreak(raw:unknown,seq:number):raw is ReturnStreak {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;
  const s=raw as ReturnStreak;
  if(s.v!==1||!int(s.lastSeq,0,seq)||!int(s.streak,0,s.lastSeq)||!int(s.best,s.streak,s.lastSeq))return false;
  if(!s.lastSeq)return s.streak===0&&s.best===0&&s.lastDay===undefined&&s.forgivenWeek===undefined&&s.loss===undefined;
  if(!int(s.lastDay)||!s.streak||!s.best||s.forgivenWeek!==undefined&&!int(s.forgivenWeek,0,weekOf(s.lastDay)))return false;
  return s.loss===undefined||Boolean(s.loss&&typeof s.loss.rival==='string'&&s.loss.rival.length>0&&s.loss.rival.length<=80&&s.loss.seq===s.lastSeq&&s.loss.day===s.lastDay);
}
