import type { ArchiveCase, ArchiveProgress } from './archive';

export const BASE_RACKET_V1 = '1:racket:common' as const;
export const CONTROL_RACKET_V1 = '1:racket:common:control-v1' as const;
/** Integrated RPG candidate only: the mirrored equal-budget model of the same awarded family. */
export const POWER_RACKET_V1 = '1:racket:common:power-v1' as const;
export type LiveRacketVariantV1 = typeof CONTROL_RACKET_V1 | typeof POWER_RACKET_V1;
export type RacketModelChoiceV1 = typeof BASE_RACKET_V1 | LiveRacketVariantV1;
export const isLiveRacketVariantV1 = (value: unknown, integrated: boolean): value is LiveRacketVariantV1 =>
  value === CONTROL_RACKET_V1 || (integrated && value === POWER_RACKET_V1);
export const racketModelsV1 = (integrated: boolean): readonly RacketModelChoiceV1[] =>
  integrated ? [BASE_RACKET_V1, CONTROL_RACKET_V1, POWER_RACKET_V1] : [BASE_RACKET_V1, CONTROL_RACKET_V1];
export type RacketReviewV1 = Readonly<{ caseIndex:number; seq:number; matchId:string }>;
export type RacketChoiceV1 = RacketReviewV1 & Readonly<{ version:1; selected?:RacketModelChoiceV1 }>;

/** Redistribution in exact hundredths of one stat. The existing catalog/Quick
 * budget for this awarded family remains unchanged. */
const DELTA = Object.freeze({power:-20,agility:0,control:20});
const POWER_DELTA = Object.freeze({power:20,agility:0,control:-20});
export const racketVariantDelta = (model: LiveRacketVariantV1 = CONTROL_RACKET_V1) => model === POWER_RACKET_V1 ? POWER_DELTA : DELTA;

export const hasRacketChoiceV1 = (value:unknown):boolean =>
  Boolean(value && typeof value === 'object' && Object.hasOwn(value,'racketChoiceV1'));
export const hasLiveRacketVariantV1 = (value:unknown):boolean =>
  Boolean(value && typeof value === 'object' && Object.hasOwn(value,'racketVariantV1'));

export function racketChoiceEnabled(path:string, host:string, query:URLSearchParams):boolean {
  return path === '/playtest' && (host === 'localhost' || host === '127.0.0.1') &&
    query.getAll('racketChoice1').length === 1 && query.get('racketChoice1') === '1';
}

function matchingReceipt(receipt:ArchiveCase|undefined, seq:number):boolean {
  return Boolean(receipt?.kind === 'earned' && receipt.tier === 1 && receipt.seq === seq &&
    (receipt.milestone === 'milestone:first-win' || receipt.milestone === 'win:0:2') &&
    receipt.draws?.length === 1 && receipt.draws[0]?.id === BASE_RACKET_V1 && receipt.draws[0]?.duplicate === false);
}

export function readRacketChoiceV1(raw:unknown, archive:ArchiveProgress):RacketChoiceV1|undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || archive.mode !== 'sport-stable') return;
  const r = raw as RacketChoiceV1;
  const chosen = Object.hasOwn(r,'selected');
  if (Object.keys(r).length !== (chosen ? 5 : 4) ||
      !['version','caseIndex','seq','matchId'].every(key=>Object.hasOwn(r,key)) ||
      r.version !== 1 || !Number.isSafeInteger(r.caseIndex) || r.caseIndex < 0 ||
      !Number.isSafeInteger(r.seq) || r.seq < 1 || typeof r.matchId !== 'string' || !/^[a-f0-9]{14}$/.test(r.matchId) ||
      (chosen && r.selected !== BASE_RACKET_V1 && r.selected !== CONTROL_RACKET_V1 && r.selected !== POWER_RACKET_V1) ||
      !archive.owned.includes(BASE_RACKET_V1) || !matchingReceipt(archive.cases[r.caseIndex],r.seq)) return;
  return r;
}

/** Only the successful ordinary Live settlement may call this, with the real
 * committed before/after ledgers. One base-family award, one permanent choice. */
export function awardRacketChoiceV1(before:ArchiveProgress, after:ArchiveProgress, seq:number, matchId:string):ArchiveProgress {
  if (before.mode !== 'sport-stable' || after.mode !== 'sport-stable' || hasRacketChoiceV1(before) ||
      hasRacketChoiceV1(after) || before.owned.includes(BASE_RACKET_V1) || after.cases.length !== before.cases.length+1) return after;
  const offer = {version:1 as const,caseIndex:before.cases.length,seq,matchId};
  return readRacketChoiceV1(offer,after) ? {...after,racketChoiceV1:offer} : after;
}

export function chooseRacketV1(archive:ArchiveProgress, reviewed:RacketReviewV1,
  selection: {model:RacketModelChoiceV1; revision:number}, integrated = false):ArchiveProgress {
  const offer = readRacketChoiceV1(archive.racketChoiceV1,archive);
  if (!offer || offer.selected !== undefined || !reviewed || offer.caseIndex !== reviewed.caseIndex ||
      offer.seq !== reviewed.seq || offer.matchId !== reviewed.matchId || selection.revision !== archive.revision ||
      !racketModelsV1(integrated).includes(selection.model)) return archive;
  return {...archive, revision:archive.revision+1, racketChoiceV1:{...offer,selected:selection.model}};
}
