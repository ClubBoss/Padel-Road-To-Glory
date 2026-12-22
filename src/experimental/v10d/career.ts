import type { DeltaState } from '../w19/deltaEngine';

export interface CareerWorld {
  version: 1;
  integrated?: true;
  functional?: { storyRead: number };
  finishImportedSeries?: true;
  importedSets: number;
  legacyTitleSeq?: number;
  series: { won: number; lost: number };
  lastSeries?: { frontier: number; won: number; lost: number; seq: number };
  rivals: Record<string, { played: number; won: number }>;
}
export const ELITE_CASE_CAP = 9;
export function initializeCareerWorld(s: DeltaState): DeltaState {
  return s.world ? s : { ...s, world: { version: 1, importedSets: s.matchSeq, ...(s.draft?.champion && s.cleared<4 ? {legacyTitleSeq:s.draft.seq} : {}), series: { won: 0, lost: 0 }, rivals: {} } };
}
export function usesTitleSeries(s: DeltaState): boolean {
  return Boolean(s.world && (!s.world.integrated || s.world.finishImportedSeries));
}
export function initializeIntegratedWorld(s: DeltaState): DeltaState {
  const next=initializeCareerWorld(s);
  const w=next.world!;
  if(w.integrated)return next;
  const pending=Boolean(w.series.won||w.series.lost||(next.draft?.champion&&next.cleared<4&&!w.legacyTitleSeq));
  return {...next,world:{...w,integrated:true,...(pending?{finishImportedSeries:true}: {})}};
}
export function initializeFunctionalWorld(s: DeltaState): DeltaState {
  const next=initializeIntegratedWorld(s);
  return next.world!.functional?next:{...next,world:{...next.world!,functional:{storyRead:0}}};
}
export function recordCareerWorld(s: DeltaState, rival: string, champion: boolean, won: boolean): CareerWorld | undefined {
  if (!s.world) return undefined;
  const previous = s.world.rivals[rival] ?? { played: 0, won: 0 };
  const world: CareerWorld = { ...s.world, rivals: { ...s.world.rivals, [rival]: { played: previous.played + 1, won: previous.won + Number(won) } } };
  if (!champion || s.cleared >= 4) return world;
  // Honor the rules of an already-started PR42 title challenge.
  if (world.legacyTitleSeq === s.matchSeq+1) {
    const {legacyTitleSeq: _legacy,...record}=world;
    return record;
  }
  if (!usesTitleSeries(s)) return {...world,lastSeries:undefined};
  const score = { won: world.series.won + Number(won), lost: world.series.lost + Number(!won) };
  const finished=score.won===2||score.lost===2;
  return { ...world, ...(finished ? {finishImportedSeries:undefined}:{}), series: score.won === 2 || score.lost === 2 ? { won: 0, lost: 0 } : score,
    lastSeries: { frontier: s.cleared, ...score, seq: s.matchSeq + 1 } };
}
export function careerPartnerEligible(s: DeltaState, id: string): boolean {
  if (!s.world) return s.cleared > 0;
  return id === s.athlete.selectedPartnerId || id === s.trialPartner ||
    Boolean(s.athlete.story.pairHistory?.[id]?.played) ||
    s.cleared >= (id === 'partner_lucas' ? 2 : 1);
}
const count = (n: unknown): n is number => Number.isSafeInteger(n) && Number(n) >= 0;
export function validCareerWorld(s: DeltaState, names: readonly string[],generated?:{played:number;won:number}): boolean {
  const w = s.world;
  if (w === undefined) return !generated;
  if (!w || w.version !== 1 || !s.development || !count(w.importedSets) || w.importedSets > s.matchSeq ||
      !w.series || ![w.series.won, w.series.lost].every(n => count(n) && n <= 1) ||
      ((w.series.won || w.series.lost) && (s.cleared >= 4 || s.localWins < 2)) ||
      !w.rivals || typeof w.rivals !== 'object' || Array.isArray(w.rivals)) return false;
  if (w.legacyTitleSeq !== undefined && (w.legacyTitleSeq !== w.importedSets+1 || w.legacyTitleSeq !== s.draft?.seq || !s.draft.champion || s.cleared>=4 || w.lastSeries || w.series.won || w.series.lost)) return false;
  if ((w.integrated!==undefined&&w.integrated!==true)||(w.finishImportedSeries!==undefined&&(w.finishImportedSeries!==true||!w.integrated||(!w.series.won&&!w.series.lost&&!(s.draft?.champion&&s.cleared<4))))) return false;
  if(w.integrated&&!w.finishImportedSeries&&(w.series.won||w.series.lost))return false;
  if(w.functional!==undefined&&(!w.integrated||!w.functional||!count(w.functional.storyRead)||w.functional.storyRead>1+Number(s.wins>0)+s.cleared+Number(s.cleared===4&&s.arenaMedals?.length===3)))return false;
  let played = 0, won = 0;
  for (const [name, row] of Object.entries(w.rivals)) {
    if (!names.includes(name) || !row || !count(row.played) || !count(row.won) || row.won > row.played || !row.played) return false;
    played += row.played; won += row.won;
  }
  played+=generated?.played??0;won+=generated?.won??0;
  if (played !== s.matchSeq - w.importedSets || won > s.wins || s.wins - won > w.importedSets) return false;
  const last = w.lastSeries;
  if (last && (!count(last.frontier) || last.frontier > 3 || last.frontier > s.cleared ||
      !count(last.seq) || last.seq <= w.importedSets || last.seq > s.matchSeq ||
      ![last.won, last.lost].every(n => count(n) && n <= 2) ||
      last.won + last.lost < 1 || last.won + last.lost > 3 ||
      (last.won === 2 ? last.frontier + 1 !== s.cleared : last.frontier !== s.cleared) ||
      (last.won < 2 && last.lost < 2 ? w.series.won !== last.won || w.series.lost !== last.lost : Boolean(w.series.won || w.series.lost)))) return false;
  return Boolean(last) || (!w.series.won && !w.series.lost);
}
export const CLUBS = [
  { id: 'backyard', name: ['The Backyard', 'Задний двор'], division: ['Municipal division', 'Муниципальный дивизион'], event: ['Backyard Shield', 'Щит Заднего двора'], philosophy: ['Every point matters.', 'Каждое очко важно.'], color: '#9ac4a1', unlock: ['Regional invitation · partner introductions', 'Региональный тур · новые напарники'] },
  { id: 'northglass', name: ['Northglass Club', 'Северное стекло'], division: ['Regional division', 'Региональный дивизион'], event: ['Northglass Open', 'Открытый турнир Северного стекла'], philosophy: ['Defend together, attack together.', 'Защищайтесь и атакуйте вместе.'], color: '#8cc8d8', unlock: ['Academy · Circuit case pool · Lucas', 'Академия · кейсы тура · Лукас'] },
  { id: 'saltline', name: ['Saltline Academy', 'Академия Солтлайн'], division: ['Coastal division', 'Прибрежный дивизион'], event: ['Coastal Masters', 'Прибрежный мастерс'], philosophy: ['Make the court feel wider.', 'Используйте весь корт.'], color: '#e9b577', unlock: ['Champions Arena invitation', 'Приглашение на Арену чемпионов'] },
  { id: 'crown', name: ['Crown Arena', 'Арена Короны'], division: ['Championship division', 'Чемпионский дивизион'], event: ['Crown Championship', 'Чемпионат Короны'], philosophy: ['Earn your name in lights.', 'Заслужите своё имя на табло.'], color: '#d6b8ec', unlock: ['Three cups · Styles and Mastery tours', 'Три кубка · тактический тур и тур мастерства'] },
] as const;
