import { ARENA_WIN_TOUR_TEST_BACKUP_KIND,ARENA_WIN_TOUR_TEST_FILE,arenaWinTourTestDb,arenaWinTourPayloadMatches,mantelSeenKey } from '../careerWorld/arenaWinTourTest';
import { EQUIPMENT_BALANCE_DB_SUFFIX,RARITY_POOL_DB_SUFFIX,RARITY_POOL_108_DB_SUFFIX,RARITY_POOL_TARGET_DB_SUFFIX,RARITY_POOL_INTEGER_DB_SUFFIX,RARITY_POOL_FOUR_AXES_DB_SUFFIX,RARITY_POOL_SMOOTH_DB_SUFFIX,RARITY_POOL_HIGH_COURT_DB_SUFFIX } from '../bplus/rarityPool';
import { RETURN_STREAK_DB_SUFFIX } from '../careerWorld/returnStreak';
import { ROAD_DB_SUFFIX } from '../longTerm/preCrownRoad';
import { RATING_TEST_DB_SUFFIX } from '../careerWorld/ratingTest';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { heroLookKey } from '../heroLook/heroLook';
import { athleteDisplayNameKey, athleteKitColorKey, readAthleteDisplayName } from '../waveX2/athleteDisplayName';
import { returnSnapshotKey } from '../waveX2/returnSummary';
import { ALPHA_TEST_BACKUP_KIND, ALPHA_TEST_FILE, isAlphaTest, isComparableWorldRatingTestDb,isSmoothComparableDb,SMOOTH_COMPARABLE_BACKUP_KIND,SMOOTH_COMPARABLE_FILE,isExplicitComparableDb,EXPLICIT_COMPARABLE_BACKUP_KIND,EXPLICIT_COMPARABLE_FILE,isFairComparableDb,FAIR_COMPARABLE_BACKUP_KIND,FAIR_COMPARABLE_FILE,COMPARABLE_WORLD_RATING_TEST_BACKUP_KIND,COMPARABLE_WORLD_RATING_TEST_FILE, isWorldRatingTestDb, isLongWorldRatingTestDb,worldRatingDbProfile,type WorldRatingProfile,LONG_WORLD_RATING_TEST_BACKUP_KIND,LONG_WORLD_RATING_TEST_FILE,WORLD_RATING_TEST_BACKUP_KIND, WORLD_RATING_TEST_FILE } from '../careerWorld/alphaTest';
import { careerNoteKey } from '../careerWorld/careerChoice';
import { alphaAcademyNote, parseAlphaAcademyNote } from '../careerWorld/alphaAcademyProgress';
import { LIVING_HOME_DB_SUFFIX } from '../livingHome/flag';
import type { CareerRow } from './authority';
import type { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, type CandidateSave } from './candidateSave';
import type { KnownCareer } from './reopenKnownCareer';

/** A career as a file the player keeps: the save byte for byte as this phone stores it, and the small notes the phone keeps beside it. */
const KIND = 'padel-career';
const SKILL_KIND='padel-skill-web-test-career-v1';
const INTEGRATION_KIND='padel-athlete-integration-test-career-v1';
const isIntegration=(db:string)=>db.endsWith('_athlete_integration_test_v1'+EQUIPMENT_BALANCE_DB_SUFFIX);
/** The Unified Alpha TEST carries the gear, skill, win-only, rating and road marks together, under its own kind. */
const isSkillWeb=(db:string)=>isAlphaTest(db)||isIntegration(db)||db.endsWith('_skill_web_test_v1');
function matchesSkillWeb(db:string,career:string){try{return Object.hasOwn(JSON.parse(JSON.parse(career).payload).rpg??{},'skillWebV1')===isSkillWeb(db);}catch{return false;}}
const RETURN_KIND = 'padel-return-test-career';
const ROAD_KIND = 'padel-pre-crown-road-test-career-v2';
const isRoadTest = (db:string)=>isAlphaTest(db)||db.endsWith(ROAD_DB_SUFFIX);
const RATING_KIND = 'padel-rating-test-career';
const RARITY_KIND='padel-rarity-test-career';
const RARITY_KIND_V2='padel-rarity-test-career-v2';
const RARITY_KIND_V3='padel-rarity-test-career-v3';
const RARITY_KIND_V7='padel-rarity-test-career-v7';
const RARITY_KIND_V6='padel-rarity-test-career-v6';
const RARITY_KIND_V5='padel-rarity-test-career-v5';
const RARITY_KIND_V4='padel-rarity-test-career-v4';
const BALANCE_KIND='padel-equipment-balance-test-career-v1';
const isRarity=(db:string)=>isAlphaTest(db)||db.endsWith(EQUIPMENT_BALANCE_DB_SUFFIX)?8:db.endsWith(RARITY_POOL_HIGH_COURT_DB_SUFFIX)?7:db.endsWith(RARITY_POOL_SMOOTH_DB_SUFFIX)?6:db.endsWith(RARITY_POOL_FOUR_AXES_DB_SUFFIX)?5:db.endsWith(RARITY_POOL_INTEGER_DB_SUFFIX)?4:db.endsWith(RARITY_POOL_TARGET_DB_SUFFIX)?3:db.endsWith(RARITY_POOL_108_DB_SUFFIX)?2:db.endsWith(RARITY_POOL_DB_SUFFIX)?1:0;
function matchesRarity(db:string,career:string){
  try{
    const payload=JSON.parse(JSON.parse(career).payload),delta=JSON.parse(JSON.parse(payload.delta).payload),a=delta.archive;
    const enrolled=payload.rarityPoolEnrolledV1===1,hasEnrollment=Object.hasOwn(payload,'rarityPoolEnrolledV1'),test=isRarity(db);
    return test===8?!hasEnrollment&&a?.rarityPoolV1===7&&a?.equipmentBalanceV1===1:!Object.hasOwn(a??{},'equipmentBalanceV1')&&(test?!hasEnrollment&&a?.rarityPoolV1===test:enrolled&&!isTrial(db)&&!isReturnStreak(db)?a?.rarityPoolV1===7:!hasEnrollment&&!Object.hasOwn(a??{},'rarityPoolV1'));
  }catch{return false;}
}
const isRatingTest = (db:string)=>isAlphaTest(db)||db.endsWith(RATING_TEST_DB_SUFFIX);
/** A rated ledger belongs to the rating TEST alone; no other profile takes it, and that profile takes nothing without it. */
function matchesRating(db:string,career:string) {
  try { const payload=JSON.parse(JSON.parse(career).payload), delta=JSON.parse(JSON.parse(payload.delta).payload); return Object.hasOwn(payload,'ratingV1')===isRatingTest(db)&&(payload.ratingV1?.v===4)===isAlphaTest(db)&&(payload.ratingV1?.law==='world-ladder')===isWorldRatingTestDb(db)&&(payload.ratingV1?.law==='world-long-ladder')===isLongWorldRatingTestDb(db)&&(payload.ratingV1?.law==='world-comparable-elo')===isComparableWorldRatingTestDb(db)&&delta.archive?.comparableEconomyV1?.v===(isFairComparableDb(db)?3:isExplicitComparableDb(db)?2:isSmoothComparableDb(db)?1:undefined)&&Object.hasOwn(delta,'roadV1')===isRoadTest(db); }
  catch { return false; }
}
/** The W61 win-only law is carried by its own TEST and by the rating TEST. */
const winTourLaw = (db:string)=>arenaWinTourTestDb(db)||isRatingTest(db);
const fileKind=(db:string)=>isFairComparableDb(db)?FAIR_COMPARABLE_BACKUP_KIND:isExplicitComparableDb(db)?EXPLICIT_COMPARABLE_BACKUP_KIND:isSmoothComparableDb(db)?SMOOTH_COMPARABLE_BACKUP_KIND:isComparableWorldRatingTestDb(db)?COMPARABLE_WORLD_RATING_TEST_BACKUP_KIND:isLongWorldRatingTestDb(db)?LONG_WORLD_RATING_TEST_BACKUP_KIND:isWorldRatingTestDb(db)?WORLD_RATING_TEST_BACKUP_KIND:isAlphaTest(db)?ALPHA_TEST_BACKUP_KIND:isRoadTest(db)?ROAD_KIND:isRatingTest(db)?RATING_KIND:arenaWinTourTestDb(db)?ARENA_WIN_TOUR_TEST_BACKUP_KIND:isIntegration(db)?INTEGRATION_KIND:isSkillWeb(db)?SKILL_KIND:isRarity(db)===8?BALANCE_KIND:isRarity(db)===7?RARITY_KIND_V7:isRarity(db)===6?RARITY_KIND_V6:isRarity(db)===5?RARITY_KIND_V5:isRarity(db)===4?RARITY_KIND_V4:isRarity(db)===3?RARITY_KIND_V3:isRarity(db)===2?RARITY_KIND_V2:isRarity(db)?RARITY_KIND:isReturnStreak(db)?RETURN_KIND:KIND;
/** About fifty times a long career. A bigger file is not one of ours, and reading it could hang the phone. */
export const FILE_LIMIT = 10_000_000;
const NOTE_LIMIT = 20_000;
type Notes = Readonly<Record<string, string>>;
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

export type CareerCopy = Readonly<{ career: string; notes: Notes; savedAt: number; build: string }>;
export type CareerFileProblem = 'foreign' | 'damaged' | 'version' | /** A whole copy, but of the other career on this phone. */ 'main' | 'living';
/** What the player sees before anything is replaced. */
export type CareerGlance = Readonly<{ name: string; sets: number; titles: number; cashCents: number; savedAt: number }>;
export type FoundCareer = Readonly<{ copy: CareerCopy; id: number; glance: CareerGlance }>;

const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/** The two careers of one phone never take each other's copies. */
/** The isolated Weekly Return TEST is not an ordinary or Living copy. */
function weeklyTestCopy(career: string): boolean {
  try { const payload=JSON.parse(JSON.parse(career).payload); return record(payload.inc?.world) && Object.hasOwn(payload.inc.world,'weeklyReturnV1'); } catch { return false; }
}
const isReturnStreak = (db:string)=>db.endsWith(RETURN_STREAK_DB_SUFFIX);
function matchesReturnStreak(db:string,career:string) {
  try {
    const payload=JSON.parse(JSON.parse(career).payload), world=payload.inc?.world;
    const hasStreak=record(world)&&Object.hasOwn(world,'returnStreakV1'), enrolled=record(world)&&world.returnStreakEnrolledV1===1;
    // Only an actual enrolled ordinary career may use the ordinary file kind with
    // streak data; separate TEST copies still require the distinct TEST file kind.
    return isReturnStreak(db) ? hasStreak&&!enrolled : (!hasStreak&&!enrolled)||(hasStreak&&enrolled);
  }
  catch {return false;}
}
const isTrial = (db: string) => db.endsWith(LIVING_HOME_DB_SUFFIX);
export const MAIN_FILE = 'padel-career', TRIAL_FILE = 'padel-living-home';
const OWN_NOTES = [...['sealed_cases', 'home_cards', 'side', 'shot_stars'].map(name => `padel_rtg_career_world_${name}_v1`), 'padel_rtg_living_delivery_v1'];
/** Notes that belong to one career: its name, look and kit colour, builds, unopened cases, cards met, side, practice stars, delivery box. Settings of the phone stay with the phone. */
function noteOf(db: string, id: number, key: string, value: string): boolean {
  if (key === alphaAcademyNote(worldRatingDbProfile(db))) return isAlphaTest(db) && Boolean(parseAlphaAcademyNote(id, value));
  if ([athleteDisplayNameKey(db, id), athleteKitColorKey(db, id), heroLookKey(db, id), `${db}:career-build-v1:${id}`, `${db}:match-builds-v1:${id}`, mantelSeenKey(id,arenaWinTourTestDb(db),isRatingTest(db),isRoadTest(db),isAlphaTest(db),worldRatingDbProfile(db))].includes(key)) return true;
  if (!OWN_NOTES.some(name => key === careerNoteKey(name, isTrial(db),isRarity(db),isSkillWeb(db),arenaWinTourTestDb(db),isRatingTest(db),isRoadTest(db),isAlphaTest(db),worldRatingDbProfile(db)))) return false;
  try { return String((JSON.parse(value) as { id?: unknown } | null)?.id) === String(id); } catch { return false; }
}
export function readNotes(db: string, id: number, store: Store): Notes {
  const notes: Record<string, string> = {};
  try {
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i), value = key === null ? null : store.getItem(key);
      if (key !== null && value !== null && value.length <= NOTE_LIMIT && noteOf(db, id, key, value)) notes[key] = value;
    }
  } catch { /* Every note has a default; the career itself is in the save. */ }
  return notes;
}
/** The restored career's notes take the place of what this phone remembers of it; the "while you were away" card starts afresh. */
export function writeNotes(db: string, id: number, notes: Notes, store: Store): void {
  try {
    for (const key of [...Object.keys(readNotes(db, id, store)), returnSnapshotKey(String(id),'seen',arenaWinTourTestDb(db),isRatingTest(db),isRoadTest(db),isAlphaTest(db),worldRatingDbProfile(db)), returnSnapshotKey(String(id), 'session',arenaWinTourTestDb(db),isRatingTest(db),isRoadTest(db),isAlphaTest(db),worldRatingDbProfile(db))]) store.removeItem(key);
    for (const [key, value] of Object.entries(notes)) if (noteOf(db, id, key, value)) store.setItem(key, value);
  } catch { /* Same as above. */ }
}

export const fileText = (copy: CareerCopy, streakTest=false, rarityTest=0,skillWeb=false,lawTest=false,ratingTest=false,road=false,alpha=false,world:WorldRatingProfile=false): string => JSON.stringify({ kind: world==='comparable-fair'?FAIR_COMPARABLE_BACKUP_KIND:world==='comparable-explicit'?EXPLICIT_COMPARABLE_BACKUP_KIND:world==='comparable-smooth'?SMOOTH_COMPARABLE_BACKUP_KIND:world==='comparable'?COMPARABLE_WORLD_RATING_TEST_BACKUP_KIND:world==='long'?LONG_WORLD_RATING_TEST_BACKUP_KIND:world?WORLD_RATING_TEST_BACKUP_KIND:alpha?ALPHA_TEST_BACKUP_KIND:road?ROAD_KIND:ratingTest?RATING_KIND:lawTest?ARENA_WIN_TOUR_TEST_BACKUP_KIND:skillWeb&&rarityTest===8?INTEGRATION_KIND:skillWeb?SKILL_KIND:rarityTest===8?BALANCE_KIND:rarityTest===7?RARITY_KIND_V7:rarityTest===6?RARITY_KIND_V6:rarityTest===5?RARITY_KIND_V5:rarityTest===4?RARITY_KIND_V4:rarityTest===3?RARITY_KIND_V3:rarityTest===2?RARITY_KIND_V2:rarityTest?RARITY_KIND:streakTest?RETURN_KIND:KIND, v: 1, ...copy });
export function fileName(at: number, trial = false, streakTest = false,rarityTest=0,skillWeb=false,lawTest=false,ratingTest=false,road=false,alpha=false,world:WorldRatingProfile=false): string {
  const d = new Date(at), two = (n: number) => String(n).padStart(2, '0');
  return `${world==='comparable-fair'?FAIR_COMPARABLE_FILE:world==='comparable-explicit'?EXPLICIT_COMPARABLE_FILE:world==='comparable-smooth'?SMOOTH_COMPARABLE_FILE:world==='comparable'?COMPARABLE_WORLD_RATING_TEST_FILE:world==='long'?LONG_WORLD_RATING_TEST_FILE:world?WORLD_RATING_TEST_FILE:alpha?ALPHA_TEST_FILE:road?'padel-pre-crown-test':ratingTest?'padel-rating-test':lawTest?ARENA_WIN_TOUR_TEST_FILE:skillWeb&&rarityTest===8?'padel-athlete-integration-test-v1':skillWeb?'padel-skill-web-test-v1':rarityTest===8?'padel-equipment-balance-test-v1':rarityTest===7?'padel-rarity-test-v7':rarityTest===6?'padel-rarity-test-v6':rarityTest===5?'padel-rarity-test-v5':rarityTest===4?'padel-rarity-test-v4':rarityTest===3?'padel-rarity-test-v3':rarityTest===2?'padel-rarity-test-v2':rarityTest?'padel-rarity-test':streakTest ? 'padel-return-test' : trial ? TRIAL_FILE : MAIN_FILE}-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
}

/** `decode` is the running game's own strict reader, so a file can bring in nothing that a save could not. */
export function readCareerFile(db: string, text: string, decode: (career: string) => CandidateSave | null): FoundCareer | { problem: CareerFileProblem } {
  let file: unknown;
  // Cut short or changed on the way, but still recognisable by its first bytes.
  try { file = JSON.parse(text); } catch { return { problem: text.slice(0, 64).includes(fileKind(db)) ? 'damaged' : 'foreign' }; }
  if (!record(file) || file.kind !== (fileKind(db))) return { problem: 'foreign' };
  if (file.v !== 1) return { problem: 'version' };
  if (typeof file.career !== 'string' || !whole(file.career)) return { problem: 'damaged' };
  // A trial career carries the home block without the mark of a new ordinary one; both are readable through every layer of the save.
  if (weeklyTestCopy(file.career) || !matchesReturnStreak(db,file.career)||!matchesRarity(db,file.career)||!arenaWinTourPayloadMatches(file.career,winTourLaw(db))||!matchesRating(db,file.career)||!matchesSkillWeb(db,file.career)) return { problem: 'version' };
  const living = file.career.includes('livingV1') && !file.career.includes('livingEnrolledV1');
  if (living !== isTrial(db)) return { problem: living ? 'living' : 'main' };
  const save = decode(file.career);
  if (!save) return { problem: 'version' };
  const { athlete, matchSeq, cleared } = save.delta, id = athlete.createdAtMs;
  const notes = Object.fromEntries(Object.entries(record(file.notes) ? file.notes : {})
    .filter((note): note is [string, string] => typeof note[1] === 'string' && note[1].length <= NOTE_LIMIT && noteOf(db, id, note[0], note[1])));
  const savedAt = typeof file.savedAt === 'number' && Number.isFinite(file.savedAt) ? file.savedAt : 0;
  return {
    copy: { career: file.career, notes, savedAt, build: typeof file.build === 'string' ? file.build.slice(0, 40) : '' }, id,
    glance: { name: readAthleteDisplayName(athleteDisplayNameKey(db, id), { getItem: key => notes[key] ?? null }) ?? athlete.athleteName,
      sets: matchSeq, titles: cleared, cashCents: athlete.economy.cashCents, savedAt },
  };
}
function whole(career: string): boolean {
  try { const { payload, checksum } = JSON.parse(career) as Record<string, unknown>; return typeof payload === 'string' && computeChecksum(payload) === checksum; }
  catch { return false; }
}

/** What Settings and the recovery screen can do with the career. Nothing here writes until `restore`. */
export interface CareerFiles {
  /** These are the files of the Living Home trial. */
  readonly trial: boolean;
  /** These are the files of the unified rating TEST. */
  readonly rated?: boolean;
  /** These are the files of the Unified Alpha TEST. */
  readonly alpha?: boolean;
  /** The career as it is saved now. */
  save(): Promise<{ name: string; text: string }>;
  read(text: string): FoundCareer | { problem: CareerFileProblem };
  /** The career that a restore would replace; undefined when none is readable. */
  now(): Promise<CareerGlance | undefined>;
  /** The career that the last restore replaced. */
  before(): Promise<FoundCareer | undefined>;
  /** On success the page reloads into the restored career. False: nothing was changed. */
  restore(found: FoundCareer): Promise<boolean>;
}

/** Its place in the career's own database, so one transaction both keeps the old career and writes the new one. */
export const KEPT_CAREER = 'before-restore';
/** A save this version cannot read, set aside by a restore: one place per distinct save, so nothing is written over it. */
export const UNREADABLE_CAREER = 'unreadable-career';
type Career = Pick<CandidateCareer, 'readStored' | 'readForeign' | 'restore'>;
export function careerFiles(career: Career, db: string, build: string, onRestored: (known: KnownCareer, apply: () => void) => void, storage: () => Store = () => localStorage): CareerFiles {
  const read = (text: string) => readCareerFile(db, text, payload => career.readForeign(payload));
  const store = (): Store | undefined => { try { return storage(); } catch { return undefined; } };
  /** An unreadable save is copied too: a later version of the game may be able to read it. */
  const pack = (row: CareerRow, at: number) => {
    // Unreadable bytes cannot authenticate an athlete identity. Preserve their
    // exact payload without exporting another career's local notes.
    const id = career.readForeign(row.payload)?.delta.athlete.createdAtMs, notes = store();
    return fileText({ career: row.payload, notes: id !== undefined && notes ? readNotes(db, id, notes) : {}, savedAt: at, build },isReturnStreak(db),isRarity(db),isSkillWeb(db),arenaWinTourTestDb(db),isRatingTest(db),isRoadTest(db),isAlphaTest(db),worldRatingDbProfile(db));
  };
  const found = (text: string | undefined) => { const it = text === undefined ? undefined : read(text); return it && !('problem' in it) ? it : undefined; };
  return {
    read, trial: isTrial(db), ...(isRatingTest(db) ? { rated: true } : {}), ...(isAlphaTest(db) ? { alpha: true } : {}),
    async save() {
      const row = await career.readStored(), at = Date.now();
      if (!row) throw new Error('no career');
      return { name: fileName(at, isTrial(db), isReturnStreak(db),isRarity(db),isSkillWeb(db),arenaWinTourTestDb(db),isRatingTest(db),isRoadTest(db),isAlphaTest(db),worldRatingDbProfile(db)), text: pack(row, at) };
    },
    async now() { const row = await career.readStored(); return row && found(pack(row, Date.now()))?.glance; },
    async before() { return found((await career.readStored(KEPT_CAREER))?.payload); },
    async restore({ copy, id }) {
      try {
        if (weeklyTestCopy(copy.career) || !matchesReturnStreak(db,copy.career)||!matchesRarity(db,copy.career)||!arenaWinTourPayloadMatches(copy.career,winTourLaw(db))||!matchesRating(db,copy.career)||!matchesSkillWeb(db,copy.career)||(isSkillWeb(db)&&!career.readForeign(copy.career))) return false;
        // Another tab may write between the read and the replacement; nothing is lost, the newer row is read and kept instead.
        for (let i = 0; i < 3; i += 1) {
          const row = await career.readStored(), text = row && pack(row, Date.now());
          // A started rated set is not undone by an older copy: it is finished or forfeited first.
          if (row && career.readForeign(row.payload)?.ratingV1?.open) return false;
          // An unreadable save never takes the undo place. Its active revision is
          // fenced by the same atomic restore and advances on every replacement,
          // so even distinct strings with the same 32-bit checksum keep separate rows.
          // A career without a single set is not worth the undo place either.
          const keep = !row || text === undefined ? undefined
            : !career.readForeign(row.payload) ? { careerId: `${UNREADABLE_CAREER}-${row.rev}-${computeChecksum(row.payload)}`, payload: text }
              : found(text)?.glance.sets !== 0 ? { careerId: KEPT_CAREER, payload: text } : undefined;
          const result = await career.restore(row?.rev ?? null, copy.career, keep);
          if (!result.ok) continue;
          const known = { row: { careerId: CANDIDATE_SLOT, rev: result.rev, payload: copy.career }, save: { identity: String(id) } };
          onRestored(known, () => { const notes = store(); if (notes) writeNotes(db, id, copy.notes, notes); });
          return true;
        }
      } catch { /* The transaction is all or nothing: the career stays as it was. */ }
      return false;
    },
  };
}
