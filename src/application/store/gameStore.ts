import { careerFans, nextSponsorOfferTerms, signSponsorship } from '../../core/progression/sponsorship';
import { DEVELOPMENT_PROGRAMS, startDevelopment, type DevelopmentProgramId } from '../../core/progression/developmentPrograms';
import { getRacketClassInfo, tuneRacket } from '../../core/progression/racketTuning';
import { ARENA_EXCHANGE, COASTAL_EXCHANGE } from '../../core/world/worldJourney';
import { partnerArt } from '../../game/assets/livingAthleteArt';
import { create } from 'zustand';
import { selectPersonalProject,type PersonalProjectId } from '../../core/progression/personalProjects';
import { startPreparationPlan, startQuickRecovery, type PreparationMode } from '../../core/progression/preparation';
import { signSeasonContract, type SeasonContractId } from '../../core/progression/seasonContracts';
import { chooseLifeEvent } from '../../core/story/lifeEvents';
import type { LifeEventId } from '../../core/types';
import { HOMES, homeId, moveHome, type MovingDestination } from '../../core/progression/housing';
import { athleteVisualProgress } from '../../core/progression/visualProgress';
import { startRoutine, type RoutineId } from '../../core/progression/routines';
import { soundFx } from '../../adapters/audio/soundFx';
import { SystemClock, type Clock } from '../../adapters/clock/clock';
import { recordDiagnostic } from '../../adapters/diagnostics/localDiagnostics';
import {
  BrowserSaveStorageAdapter,
  FutureSchemaError,
  SaveConflictError,
  type StorageAdapter,
} from '../../adapters/storage/saveStorage';
import { ACTIVITIES_CATALOG, ALL_SKILL_IDS, EQUIPMENT_CATALOG, PARTNERS_CATALOG, PERKS_CATALOG } from '../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../core/economy/ledger';
import { equipPerk, learnPerk, unequipPerk } from '../../core/builds/builds';
import {
  cancelDeliveryOrder,
  equipOwnedItem,
  orderEquipment,
} from '../../core/delivery/delivery';
import {
  isFeatureUnlocked,
  markFeatureSeen,
  setGuidanceSkipped,
  syncDiscoveryState,
  type NavTabId,
} from '../../core/discovery/discovery';
import {
  allocateAxisPoint,
  clearActivityQueue,
  createInitialAthleteState,
  enqueueActivity,
  processClockTick,
  recordCourtPreviewVisit,
  removeQueuedActivity,
  replaceQueuedActivity,
  selectPartner,
  setPreferredSide,
  startActivity,
  stopActiveActivity,
} from '../../core/engine';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { enterCup,playCup,withdrawCup,type CupReceipt,type CupTier } from '../../core/match/regionalCup';
import type { PracticeMatch } from '../../core/match/practiceMatch';
import { beginTacticalFixture, playLocalFixture, type FixtureId, type CareerMatchReceipt, type TacticalFixtureDraft } from '../../core/match/localLeague';
import type {
  AthleteState,
  BackgroundId,
  CourtSide,
  FeatureId,
  PrimaryAxisId,
} from '../../core/types';
import {
  gameBridge,
  type RoomCameraMode,
  type RoomHotspotId,
  type RoomSceneSnapshot,
} from '../../game/bridge/gameBridge';

export type ActiveTab = NavTabId;

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warn' | 'error';
}

export interface CareerCelebration {
  id: number;
  badge: string;
  title: string;
  detail: string;
  tone: 'gold' | 'emerald' | 'sky';
}

const TAB_SYNC_CHANNEL = 'padel_road_to_glory_tabs_v1';

interface GameStoreState {
  initialized: boolean;
  hasSavedCareer: boolean;
  activeTab: ActiveTab;
  nowMs: number;
  state: AthleteState;
  toasts: ToastMessage[];
  celebration: CareerCelebration | null;
  recoveredFromBackup: boolean;
  futureSchemaLocked: boolean;
  futureSchemaVersion: number | null;
  multiTabConflict: boolean;
  careerMatchSaving: boolean;
  storageNotice: string | null;
  selectedRoomHotspot: RoomHotspotId | null;
  roomCameraMode: RoomCameraMode;
  shopFocusItemId: string | null;

  boot: (clock?: Clock, storage?: StorageAdapter) => Promise<void>;
  tick: () => void;
  setActiveTab: (tab: ActiveTab) => void;
  openShopFocused: (itemId?: string) => void;
  clearShopFocus: () => void;
  setSelectedRoomHotspot: (hotspot: RoomHotspotId | null) => void;
  cmdSetRoomCameraMode: (mode: RoomCameraMode) => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: number) => void;
  pushCelebration: (badge: string, title: string, detail: string, tone?: CareerCelebration['tone']) => void;
  dismissCelebration: () => void;

  cmdStartCareer: (bg: BackgroundId, athleteName: string) => void;
  cmdContinueCareer: () => void;
  cmdStartActivity: (activityId: string) => void;
  cmdStartRoutine: (id: RoutineId) => void;
  cmdMoveHome: (destination: MovingDestination) => Promise<boolean>;
  cmdSelectPersonalProject: (id:PersonalProjectId|null) => void;
  cmdSignSeasonContract: (id: SeasonContractId) => void;
  cmdStartPreparation: (mode: PreparationMode) => void;
  cmdStartQuickRecovery: () => void;
  cmdChooseLifeEvent: (eventId: LifeEventId, choiceId: string) => void;
  cmdStopActivity: () => void;
  cmdQueueActivity: (activityId: string) => void;
  cmdReplaceQueuedActivity: (slotIndex: number, activityId: string) => void;
  cmdRemoveQueuedActivity: (queueItemId: string) => void;
  cmdClearActivityQueue: () => void;
  cmdOrderEquipment: (itemId: string) => void;
  cmdCancelDelivery: (orderId: string) => void;
  cmdEquipOwnedItem: (itemId: string) => void;
  cmdTuneRacket: (racketId: string) => void;
  cmdAllocateAxis: (axis: PrimaryAxisId) => void;
  cmdLearnPerk: (perkId: string) => void;
  cmdEquipPerk: (perkId: string) => void;
  cmdUnequipPerk: (perkId: string) => void;
  cmdSelectPartner: (partnerId: string) => void;
  cmdSetPreferredSide: (side: CourtSide) => void;
  cmdRecordCourtPreviewVisit: () => void;
  cmdEnterCup: (tier?:CupTier) => void;
  cmdWithdrawCup: () => void;
  cmdPlayCup: (season:number,round:number,plan:MatchPlan) => Promise<CupReceipt|null>;
  cmdBeginTacticalFixture: (plan: MatchPlan) => Promise<TacticalFixtureDraft | null>;
  cmdPlayCareerMatch: (fixtureId: FixtureId, ordinal: number, plan?: MatchPlan, change?: { tactic: MatchPlan; preview: PracticeMatch }) => Promise<CareerMatchReceipt | null>;
  cmdSetGuidanceSkipped: (skipped: boolean) => void;
  cmdMarkFeatureSeen: (feature: FeatureId) => void;
  cmdMarkCoachIntroSeen: () => void;
  cmdDismissOfflineSummary: () => void;
  cmdStartDevelopment: (id: DevelopmentProgramId) => void;
  cmdCancelDevelopment: () => void;
  cmdSignSponsorship: () => void;
  cmdDismissStoppedQueueNotice: () => void;
  cmdToggleMute: () => void;
  cmdToggleReducedMotion: () => void;
  cmdToggleTextScale: () => void;
  cmdResetSave: () => Promise<void>;
  cmdImportSaveJson: (json: string) => Promise<boolean>;
  exportSaveJson: () => string;
  reloadFromStorage: () => Promise<void>;
}

let activeClock: Clock = new SystemClock();
let activeStorage: StorageAdapter = new BrowserSaveStorageAdapter();
let tickIntervalId: number | null = null;
let saveDebounceId: number | null = null;
let tabChannel: BroadcastChannel | null = null;
let toastSeq = 1;
let celebrationSeq = 1;
let celebrationTimerId: number | null = null;

function detectSkillLevelUp(prev: AthleteState, next: AthleteState): { label: string; level: number } | null {
  for (const id of ALL_SKILL_IDS) {
    if (next.skills[id].level > prev.skills[id].level) {
      return { label: id.replaceAll('_', ' '), level: next.skills[id].level };
    }
  }
  return null;
}

function buildRoomSnapshot(
  state: AthleteState,
  nowMs: number,
  cameraMode: RoomCameraMode,
): RoomSceneSnapshot {
  const activeAct = state.activeActivity
    ? ACTIVITIES_CATALOG[state.activeActivity.activityId]
    : null;
  const racketItem = EQUIPMENT_CATALOG[state.equippedItems.racket];
  const bedItem = EQUIPMENT_CATALOG[state.equippedItems.bed];
  const gearItem = EQUIPMENT_CATALOG[state.equippedItems.training_gear];
  const deskItem = EQUIPMENT_CATALOG[state.equippedItems.desk];
  const decorItem = EQUIPMENT_CATALOG[state.equippedItems.decor];

  const hasActiveDelivery = state.deliveries.some(
    (d) => d.status === 'ordered' || d.status === 'in_transit',
  );

  const visual = athleteVisualProgress(state);
  const isOffHome = Boolean(activeAct && activeAct.location !== 'home');
  const effectiveCamera: RoomCameraMode = isOffHome ? cameraMode : 'my_room';

  const activityId = activeAct?.id;
  const activePartner = PARTNERS_CATALOG[state.selectedPartnerId];
  const scenePartner = activityId === COASTAL_EXCHANGE ? 'mara'
    : activityId === ARENA_EXCHANGE ? 'rafi'
    : activityId === 'train_pair_overheads' ? 'mateo'
    : activityId === 'train_pair_coverage' ? 'sofia'
    : activityId === 'train_pair_placement' ? 'lucas'
    : activityId === 'train_bandeja_clinic' ? 'elena'
    : activePartner && (activityId === 'train_partner_session' || activityId === 'rest_club_social')
      ? partnerArt(activePartner.name)
      : null;

  return {
    racketStyle: racketItem?.racketSpecs?.visualStyle ?? 'starter',
    racketName: racketItem?.name ?? 'Club Loaner',
    bedTier: (bedItem?.tier ?? 1) >= 2 ? 2 : 1,
    trainingGearTier: (gearItem?.tier ?? 1) >= 2 ? 2 : 1,
    deskTier: (deskItem?.tier ?? 1) >= 2 ? 2 : 1,
    decorSprite: decorItem?.spriteKey ?? 'decor_t1',
    home: homeId(state),
    regionalTitles: (state.story.cup?.titles ?? 0) - (state.story.cup?.eliteTitles ?? 0),
    eliteTitles: state.story.cup?.eliteTitles ?? 0,
    activeCategory: activeAct?.category ?? null,
    activeLocation: activeAct?.location ?? 'home',
    activeActivityId: activeAct?.id ?? null,
    activeLabel: activeAct?.shortLabel ?? null,
    scenePartner,
    hasActiveDelivery,
    reducedMotion: state.settings.reducedMotion,
    cameraMode: effectiveCamera,
    clockHour: new Date(nowMs).getHours(),
    kitStage: visual.kitStage,
    careerMedals: visual.medals,
    careerSeasons: visual.completedSeasons,
    leaguePlayed: state.league.totalPlayed,
  };
}

function publishRoomSnapshot(
  state: AthleteState,
  nowMs: number,
  cameraMode: RoomCameraMode,
): void {
  gameBridge.publishRoomSnapshot(buildRoomSnapshot(state, nowMs, cameraMode));
}

function scheduleSave(
  get: () => GameStoreState,
  set: (partial: Partial<GameStoreState>) => void,
  immediate = false,
): void {
  if (saveDebounceId !== null) {
    window.clearTimeout(saveDebounceId);
    saveDebounceId = null;
  }

  const doSave = async () => {
    const store = get();
    if (store.futureSchemaLocked || store.multiTabConflict || store.careerMatchSaving) return;
    try {
      const res = await activeStorage.save(store.state, activeClock.now());
      if (res.saved) {
        set({
          state: { ...get().state, saveRevision: res.revision },
          hasSavedCareer: get().state.careerStarted,
        });
        tabChannel?.postMessage({ type: 'save_updated', revision: res.revision });
      }
    } catch (err) {
      if (err instanceof FutureSchemaError) {
        recordDiagnostic('save_future_schema', err.message, activeClock.now());
        set({
          futureSchemaLocked: true,
          futureSchemaVersion: err.foundVersion,
          storageNotice: err.message,
        });
      } else if (err instanceof SaveConflictError) {
        recordDiagnostic('save_conflict', err.message, activeClock.now());
        set({
          multiTabConflict: true,
          storageNotice: err.message,
        });
      }
    }
  };

  if (immediate || typeof window === 'undefined') {
    void doSave();
  } else {
    saveDebounceId = window.setTimeout(() => {
      saveDebounceId = null;
      void doSave();
    }, 350);
  }
}

function isWriteLocked(get: () => GameStoreState): boolean {
  const s = get();
  if (s.careerMatchSaving) return true;
  if (s.futureSchemaLocked || s.multiTabConflict) {
    s.pushToast(
      s.storageNotice ?? 'Save is currently in read-only safety mode. Reload to continue.',
      'warn',
    );
    return true;
  }
  return false;
}

async function persistCareerChange<R>(get:()=>GameStoreState,set:(partial:Partial<GameStoreState>)=>void,res:{state:AthleteState;receipt:R},nowMs:number):Promise<R|null>{
    set({ careerMatchSaving: true });
    if (saveDebounceId !== null && typeof window !== 'undefined') {
      window.clearTimeout(saveDebounceId); saveDebounceId = null;
    }
    try {
      const saved = await activeStorage.save(res.state, nowMs);
      if (!saved.saved) throw new Error('Save not committed');
      const next = { ...res.state, saveRevision: saved.revision };
      set({ state: next, nowMs, careerMatchSaving: false, hasSavedCareer: true });
      publishRoomSnapshot(next, nowMs, get().roomCameraMode);
      tabChannel?.postMessage({ type: 'save_updated', revision: saved.revision });
      return res.receipt;
    } catch (err) {
      // A partially persisted write is possible; never reveal or retry until a verified reload.
      set({ careerMatchSaving: false, multiTabConflict: true,
        storageNotice: err instanceof Error ? err.message : 'Career save uncertain. Reload before continuing.' });
      return null;
    }
 }

export const useGameStore = create<GameStoreState>((set, get) => ({
  initialized: false,
  hasSavedCareer: false,
  activeTab: 'home',
  nowMs: Date.now(),
  state: createInitialAthleteState('cafe_runner', Date.now()),
  toasts: [],
  celebration: null,
  recoveredFromBackup: false,
  futureSchemaLocked: false,
  futureSchemaVersion: null,
  multiTabConflict: false,
  careerMatchSaving: false,
  storageNotice: null,
  selectedRoomHotspot: null,
  roomCameraMode: 'my_room',
  shopFocusItemId: null,

  pushToast: (text, tone = 'info') => {
    const id = toastSeq++;
    set((s) => ({ toasts: [...s.toasts.slice(-1), { id, text, tone }] }));
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, 2800);
    }
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  pushCelebration: (badge, title, detail, tone = 'gold') => {
    const id = celebrationSeq++;
    if (celebrationTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(celebrationTimerId);
      celebrationTimerId = null;
    }
    set({ celebration: { id, badge, title, detail, tone } });
    if (typeof window !== 'undefined') {
      celebrationTimerId = window.setTimeout(() => {
        set((s) => (s.celebration?.id === id ? { celebration: null } : s));
        celebrationTimerId = null;
      }, 4600);
    }
  },

  dismissCelebration: () => {
    if (celebrationTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(celebrationTimerId);
      celebrationTimerId = null;
    }
    set({ celebration: null });
  },

  boot: async (clock, storage) => {
    if (clock) activeClock = clock;
    if (storage) activeStorage = storage;

    const nowMs = activeClock.now();
    const loaded = await activeStorage.load();

    if (loaded.futureSchemaVersion) {
      recordDiagnostic('save_future_schema', loaded.error ?? 'future schema', nowMs);
      const fallback = createInitialAthleteState('cafe_runner', nowMs);
      set({
        initialized: true,
        nowMs,
        state: fallback,
        futureSchemaLocked: true,
        futureSchemaVersion: loaded.futureSchemaVersion,
        storageNotice: loaded.error ?? 'Save uses a newer schema version.',
      });
      return;
    }

    let nextState = loaded.state ?? createInitialAthleteState('cafe_runner', nowMs);
    if (loaded.state) {
      nextState = processClockTick(nextState, nowMs, {
        recordOfflineSummaryIfSignificant: true,
      });
      if (loaded.recoveredFromBackup) {
        recordDiagnostic('save_recovered', 'Recovered Padel save from backup', nowMs);
      }
    }

    // Support deterministic ?autostart=1 URL param for automated visual verification
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    if (autostart && !nextState.careerStarted) {
      nextState = { ...nextState, careerStarted: true };
    }

    soundFx.setMuted(nextState.settings.muted);

    // Cross-tab writer coordination on isolated channel
    if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined' && !tabChannel) {
      tabChannel = new BroadcastChannel(TAB_SYNC_CHANNEL);
      tabChannel.onmessage = (ev) => {
        if (ev.data?.type === 'save_updated') {
          const remoteRev = Number(ev.data.revision ?? 0);
          if (remoteRev > get().state.saveRevision) {
            set({
              multiTabConflict: true,
              storageNotice:
                'Another tab saved newer Padel progress. Reload to sync safely without overwriting.',
            });
          }
        }
      };
    }

    set({
      initialized: true,
      hasSavedCareer: Boolean(loaded.state && loaded.state.careerStarted),
      nowMs,
      state: nextState,
      recoveredFromBackup: loaded.recoveredFromBackup,
      futureSchemaLocked: false,
      futureSchemaVersion: null,
      multiTabConflict: false,
      storageNotice: loaded.recoveredFromBackup
        ? 'Primary save was corrupted; automatically restored your last verified backup.'
        : null,
    });

    recordDiagnostic('app_boot', `booted careerStarted=${nextState.careerStarted}`, nowMs);
    publishRoomSnapshot(nextState, nowMs, get().roomCameraMode);

    if (tickIntervalId === null && typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => {
        if (saveDebounceId !== null) { window.clearTimeout(saveDebounceId); saveDebounceId = null; }
        void activeStorage.releaseWriterLease?.();
      });
      tickIntervalId = window.setInterval(() => {
        get().tick();
      }, 500);
    }
  },

  tick: () => {
    const store = get();
    if (!store.initialized || store.careerMatchSaving) return;
    const nowMs = activeClock.now();
    const prev = store.state;
    const prevOwnedCount = prev.ownedItemIds.length;
    const prevReceiptId = prev.lastActivityReceipt?.receiptId ?? null;
    const prevUnlockedCount = prev.discovery.unlockedIds.length;

    const next = processClockTick(prev, nowMs);
    const changed = next !== prev;

    // Reset camera mode smoothly back to My Room when off-home activity finishes
    const activeAct = next.activeActivity ? ACTIVITIES_CATALOG[next.activeActivity.activityId] : null;
    const nextCam: RoomCameraMode =
      activeAct && activeAct.location !== 'home' ? store.roomCameraMode : 'my_room';

    set({ nowMs, state: next, roomCameraMode: nextCam });

    if (changed) {
      publishRoomSnapshot(next, nowMs, nextCam);

      if (next.lastActivityReceipt && next.lastActivityReceipt.receiptId !== prevReceiptId) {
        const r = next.lastActivityReceipt;
        soundFx.playTone(r.cashEarnedCents > 0 ? 'coin' : 'chime');
        recordDiagnostic('activity_completed', `${r.activityId} units=${r.completedUnits}/${r.totalUnits}`, nowMs);
        const nextNote = r.queuedNextActivityName ? ` · Started ${r.queuedNextActivityName}` : '';
        store.pushToast(`Finished ${r.activityName}${nextNote}`, 'success');
      }

      if (next.careerLevel > prev.careerLevel) {
        soundFx.playTone('level_up');
        store.pushCelebration(
          'Level Up',
          `Athlete Lv ${next.careerLevel}`,
          `+1 Attribute Point ready in Athlete profile.`,
          'gold',
        );
      } else {
        const skillUp = detectSkillLevelUp(prev, next);
        if (skillUp) {
          soundFx.playTone('level_up');
          store.pushCelebration(
            'Skill Improved',
            `${skillUp.label.charAt(0).toUpperCase() + skillUp.label.slice(1)} Lv ${skillUp.level}`,
            'Permanent match consistency boosted.',
            'emerald',
          );
        }
      }

      if (next.lastDevelopment && next.lastDevelopment !== prev.lastDevelopment) {
        const prog = DEVELOPMENT_PROGRAMS[next.lastDevelopment.id];
        soundFx.playTone('unlock');
        store.pushCelebration(
          'Coaching Complete',
          prog.name,
          `+${next.lastDevelopment.xp} ${prog.skill.replaceAll('_', ' ')} XP credited.`,
          'sky',
        );
      }

      if (next.ownedItemIds.length > prevOwnedCount) {
        const newestId = next.ownedItemIds[next.ownedItemIds.length - 1]!;
        const item = EQUIPMENT_CATALOG[newestId];
        soundFx.playTone('unlock');
        recordDiagnostic('delivery_installed', newestId, nowMs);
        store.pushCelebration(
          'Gear Delivered',
          item?.name ?? newestId,
          item?.effectSummary ?? 'Ready and active in your room.',
          'gold',
        );
      }

      if (next.discovery.unlockedIds.length > prevUnlockedCount) {
        recordDiagnostic('feature_unlocked', `total=${next.discovery.unlockedIds.length}`, nowMs);
      }

      // Commit meaningful activity/delivery completions promptly, rather than waiting for the routine debounce.
      scheduleSave(get, set, Boolean(next.lastActivityReceipt && next.lastActivityReceipt.receiptId !== prevReceiptId) || next.ownedItemIds.length > prevOwnedCount || next.lastDevelopment !== prev.lastDevelopment || next.sponsorship !== prev.sponsorship);
    }
  },

  setActiveTab: (tab) => {
    soundFx.playTone('tap');
    set({ activeTab: tab });
    if (tab === 'court') {
      get().cmdRecordCourtPreviewVisit();
    }
  },

  openShopFocused: (itemId) => {
    soundFx.playTone('tap');
    set({ activeTab: 'town', shopFocusItemId: itemId ?? null });
  },

  clearShopFocus: () => set({ shopFocusItemId: null }),

  setSelectedRoomHotspot: (hotspot) => {
    if (hotspot) soundFx.playTone('tap');
    set({ selectedRoomHotspot: hotspot });
  },

  cmdSetRoomCameraMode: (mode) => {
    // Strictly view-only — never mutates AthleteState or triggers a save
    soundFx.playTone('tap');
    set({ roomCameraMode: mode });
    publishRoomSnapshot(get().state, get().nowMs, mode);
  },

  cmdStartCareer: (bg, athleteName) => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const fresh = createInitialAthleteState(bg, nowMs, athleteName);
    const started: AthleteState = {
      ...fresh,
      careerStarted: true,
      discovery: syncDiscoveryState(fresh),
    };
    soundFx.playTone('chime');
    recordDiagnostic('career_started', `bg=${bg}`, nowMs);
    set({
      state: started,
      nowMs,
      hasSavedCareer: true,
      activeTab: 'home',
      roomCameraMode: 'my_room',
    });
    publishRoomSnapshot(started, nowMs, 'my_room');
    scheduleSave(get, set, true);
  },

  cmdContinueCareer: () => {
    if (get().careerMatchSaving) return;
    soundFx.playTone('tap');
    const st = get().state;
    if (!st.careerStarted) {
      set({ state: { ...st, careerStarted: true } });
    }
    publishRoomSnapshot(get().state, get().nowMs, get().roomCameraMode);
  },

  cmdStartPreparation: (mode) => {
    if(isWriteLocked(get))return;
    const nowMs=activeClock.now();
    const result=startPreparationPlan(get().state,mode,nowMs);
    if(result.error){get().pushToast(result.error,'warn');return;}
    set({state:result.state,nowMs,roomCameraMode:'my_room'});
    publishRoomSnapshot(result.state,nowMs,'my_room');
    scheduleSave(get,set,true);
    get().pushToast('Preparation scheduled. You can edit or stop it.','info');
  },

  cmdStartQuickRecovery: () => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const result = startQuickRecovery(get().state, nowMs);
    if (result.error || !result.plan) {
      get().pushToast(result.error ?? 'Already feeling fresh.', 'info');
      return;
    }
    soundFx.playTone('chime');
    set({ state: result.state, nowMs, roomCameraMode: 'my_room' });
    publishRoomSnapshot(result.state, nowMs, 'my_room');
    scheduleSave(get, set, true);
    get().pushToast(
      `Freshening up (${result.plan.seconds}s · Free) — ready for court soon.`,
      'success',
    );
  },

  cmdSelectPersonalProject: (id) => {
    if(isWriteLocked(get))return;
    const next=selectPersonalProject(get().state,id);
    if(next!==get().state){set({state:next});scheduleSave(get,set,true);}
  },

  cmdSignSeasonContract: (id) => {
    if(isWriteLocked(get))return;
    const res=signSeasonContract(get().state,id);
    if(res.error){get().pushToast(res.error,'warn');return;}
    set({state:res.state});
    scheduleSave(get,set,true);
    get().pushToast('Season contract signed. Payment depends on completion.','info');
  },

  cmdChooseLifeEvent: (eventId, choiceId) => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const res = chooseLifeEvent(get().state, eventId, choiceId, nowMs);
    if (res.error) { get().pushToast(res.error, 'warn'); return; }
    set({state: res.state, nowMs, roomCameraMode: 'my_room'});
    publishRoomSnapshot(res.state, nowMs, 'my_room');
    get().pushToast(choiceId === 'pass' ? 'Choose your own plan.' : 'Plan started. Rewards follow normal activity completion.', 'info');
    scheduleSave(get, set, true);
  },

  cmdMoveHome: async (destination) => {
    if (isWriteLocked(get)) return false;
    const nowMs = activeClock.now();
    const result = moveHome(processClockTick(get().state, nowMs), destination);
    if (!result.home) {
      if (result.error) get().pushToast(result.error, 'warn');
      return false;
    }
    const saved = await persistCareerChange(get, set, { state: result.state, receipt: result.home }, nowMs);
    if (!saved) return false;
    soundFx.playTone('victory');
    get().pushCelebration('Home Upgraded', HOMES[saved].name, 'New living space unlocked with upgraded atmosphere.', 'gold');
    return true;
  },

  cmdStartRoutine: (id) => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const res = startRoutine(get().state, id, nowMs);
    if (res.error) { get().pushToast(res.error, 'warn'); return; }
    set({ state: res.state, nowMs, roomCameraMode: 'my_room' });
    publishRoomSnapshot(res.state, nowMs, 'my_room');
    get().pushToast('Routine scheduled. You can edit or stop the queue.', 'info');
    scheduleSave(get, set, true);
  },

  cmdStartActivity: (activityId) => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const res = startActivity(get().state, activityId, nowMs);
    if (res.error) {
      soundFx.playTone('error');
      get().pushToast(res.error, 'warn');
      return;
    }
    const act = ACTIVITIES_CATALOG[activityId];
    const cameraMode = act && act.location !== 'home' ? 'follow_athlete' : 'my_room';
    soundFx.playTone('tap');
    recordDiagnostic('activity_started', activityId, nowMs);
    set({ state: res.state, nowMs, roomCameraMode: cameraMode });
    publishRoomSnapshot(res.state, nowMs, cameraMode);
    get().pushToast(`Started ${act?.name ?? activityId}`, 'info');
    scheduleSave(get, set);
  },

  cmdStopActivity: () => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const res = stopActiveActivity(get().state, nowMs);
    soundFx.playTone('tap');
    set({ state: res.state, nowMs, roomCameraMode: 'my_room' });
    publishRoomSnapshot(res.state, nowMs, 'my_room');
    if (res.receipt) {
      get().pushToast(
        `Stopped ${res.receipt.activityName} (${res.receipt.completedUnits}/${res.receipt.totalUnits} credited)`,
        'info',
      );
    }
    scheduleSave(get, set, true);
  },

  cmdQueueActivity: (activityId) => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const res = enqueueActivity(get().state, activityId, nowMs);
    if (res.error) {
      soundFx.playTone('error');
      get().pushToast(res.error, 'warn');
      return;
    }
    const act = ACTIVITIES_CATALOG[activityId];
    soundFx.playTone('tap');
    set({ state: res.state, nowMs });
    publishRoomSnapshot(res.state, nowMs, get().roomCameraMode);
    get().pushToast(
      res.state.activeActivity?.activityId === activityId && res.state.activityQueue.length === 0
        ? `Started ${act?.name ?? activityId}`
        : `Queued ${act?.name ?? activityId} up next`,
      'info',
    );
    scheduleSave(get, set);
  },

  cmdReplaceQueuedActivity: (slotIndex, activityId) => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const res = replaceQueuedActivity(get().state, slotIndex, activityId, nowMs);
    if (res.error) {
      soundFx.playTone('error');
      get().pushToast(res.error, 'warn');
      return;
    }
    soundFx.playTone('tap');
    set({ state: res.state, nowMs });
    get().pushToast(`Updated queue slot ${slotIndex + 1}`, 'info');
    scheduleSave(get, set);
  },

  cmdRemoveQueuedActivity: (queueItemId) => {
    if (isWriteLocked(get)) return;
    soundFx.playTone('tap');
    const next = removeQueuedActivity(get().state, queueItemId);
    set({ state: next });
    scheduleSave(get, set);
  },

  cmdClearActivityQueue: () => {
    if (isWriteLocked(get)) return;
    soundFx.playTone('tap');
    const next = clearActivityQueue(get().state);
    set({ state: next });
    scheduleSave(get, set);
  },

  cmdOrderEquipment: (itemId) => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const res = orderEquipment(get().state, itemId, nowMs, true);
    if (res.error) {
      soundFx.playTone('error');
      get().pushToast(res.error, 'warn');
      return;
    }
    const item = EQUIPMENT_CATALOG[itemId];
    const synced: AthleteState = {
      ...res.state,
      discovery: syncDiscoveryState(res.state),
    };
    soundFx.playTone('coin');
    recordDiagnostic('delivery_ordered', itemId, nowMs);
    set({ state: synced, nowMs });
    publishRoomSnapshot(synced, nowMs, get().roomCameraMode);
    get().pushToast(
      `Ordered ${item?.name ?? itemId} (${item?.deliveryDurationSec ?? 12}s delivery)`,
      'success',
    );
    scheduleSave(get, set, true);
  },

  cmdCancelDelivery: (orderId) => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const res = cancelDeliveryOrder(get().state, orderId, nowMs);
    if (res.error) {
      soundFx.playTone('error');
      get().pushToast(res.error, 'warn');
      return;
    }
    soundFx.playTone('coin');
    set({ state: res.state, nowMs });
    publishRoomSnapshot(res.state, nowMs, get().roomCameraMode);
    get().pushToast('Order cancelled and fully refunded.', 'info');
    scheduleSave(get, set, true);
  },

  cmdEquipOwnedItem: (itemId) => {
    if (isWriteLocked(get)) return;
    const res = equipOwnedItem(get().state, itemId);
    if (res.error) {
      soundFx.playTone('error');
      get().pushToast(res.error, 'warn');
      return;
    }
    const item = EQUIPMENT_CATALOG[itemId];
    soundFx.playTone('racket');
    set({ state: res.state });
    publishRoomSnapshot(res.state, get().nowMs, get().roomCameraMode);
    get().pushToast(`Equipped ${item?.name ?? itemId}`, 'success');
    scheduleSave(get, set);
  },

  cmdTuneRacket: (racketId) => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const res = tuneRacket(processClockTick(get().state, nowMs), racketId);
    if (res.error || !res.newLevel) {
      soundFx.playTone('error');
      get().pushToast(res.error ?? 'Cannot tune racket right now.', 'warn');
      return;
    }
    const item = EQUIPMENT_CATALOG[racketId];
    const info = getRacketClassInfo(racketId, res.newLevel);
    set({ state: res.state, nowMs });
    publishRoomSnapshot(res.state, nowMs, get().roomCameraMode);
    if (res.milestoneUnlocked) {
      soundFx.playTone('victory');
      get().pushCelebration(
        info.label,
        `${item?.name ?? racketId} · Lv ${res.newLevel}`,
        info.traitSummary,
        'gold',
      );
    } else {
      soundFx.playTone('coin');
      get().pushToast(
        `Tuned ${item?.name ?? racketId} to Lv ${res.newLevel} (${formatCashCents(res.costCents ?? 0)})`,
        'success',
      );
    }
    scheduleSave(get, set, true);
  },

  cmdAllocateAxis: (axis) => {
    if (isWriteLocked(get)) return;
    const res = allocateAxisPoint(get().state, axis);
    if (res.error) {
      soundFx.playTone('error');
      get().pushToast(res.error, 'warn');
      return;
    }
    soundFx.playTone('chime');
    set({ state: res.state });
    publishRoomSnapshot(res.state, get().nowMs, get().roomCameraMode);
    get().pushToast(`+1 Permanent ${axis.charAt(0).toUpperCase() + axis.slice(1)}`, 'success');
    scheduleSave(get, set);
  },

  cmdLearnPerk: (perkId) => {
    if (isWriteLocked(get)) return;
    const before = get().state;
    const res = learnPerk(before, perkId);
    if (res.error) { get().pushToast(res.error, 'warn'); return; }
    if (res.state === before) return;
    soundFx.playTone('unlock');
    set({ state: res.state });
    scheduleSave(get, set);
    const perkName = PERKS_CATALOG[perkId]?.name ?? 'New technique';
    get().pushCelebration('Technique Learned', perkName, 'Equip it in your active match loadout.', 'sky');
  },

  cmdEquipPerk: (perkId) => {
    if (isWriteLocked(get)) return;
    const res = equipPerk(get().state, perkId);
    if (res.error) {
      soundFx.playTone('error');
      get().pushToast(res.error, 'warn');
      return;
    }
    soundFx.playTone('tap');
    set({ state: res.state });
    scheduleSave(get, set);
  },

  cmdUnequipPerk: (perkId) => {
    if (isWriteLocked(get)) return;
    const res = unequipPerk(get().state, perkId);
    if (res.error) {
      soundFx.playTone('error');
      get().pushToast(res.error, 'warn');
      return;
    }
    soundFx.playTone('tap');
    set({ state: res.state });
    scheduleSave(get, set);
  },

  cmdSelectPartner: (partnerId) => {
    if (isWriteLocked(get)) return;
    const res = selectPartner(get().state, partnerId);
    if (res.error) {
      soundFx.playTone('error');
      get().pushToast(res.error, 'warn');
      return;
    }
    const partner = PARTNERS_CATALOG[partnerId];
    soundFx.playTone('chime');
    recordDiagnostic('partner_selected', partnerId, activeClock.now());
    set({ state: res.state });
    publishRoomSnapshot(res.state, get().nowMs, get().roomCameraMode);
    get().pushToast(`Paired with ${partner?.name ?? partnerId}`, 'success');
    scheduleSave(get, set);
  },

  cmdSetPreferredSide: (side) => {
    if (isWriteLocked(get)) return;
    soundFx.playTone('tap');
    const next = setPreferredSide(get().state, side);
    set({ state: next });
    publishRoomSnapshot(next, get().nowMs, get().roomCameraMode);
    scheduleSave(get, set);
  },

  cmdEnterCup: (tier) => {
    if(isWriteLocked(get))return;
    const r=enterCup(get().state,tier);
    if(r.error){get().pushToast(r.error,'warn');return;}
    set({state:r.state});scheduleSave(get,set,true);
  },

  cmdWithdrawCup: () => {
    if(isWriteLocked(get))return;
    set({state:withdrawCup(get().state)});scheduleSave(get,set,true);
  },

  cmdPlayCup: async (season,round,plan) => {
    if(isWriteLocked(get))return null;
    const before = get().state;
    const nowMs=activeClock.now(),res=playCup(processClockTick(before,nowMs),season,round,nowMs,plan);
    if(!res.receipt){get().pushToast(res.error??'Cup round unavailable.','warn');return null;}
    const committed = await persistCareerChange(get,set,{state:res.state,receipt:res.receipt},nowMs);
    if (committed) {
      const fanDelta = careerFans(res.state) - careerFans(before);
      if (committed.match.winner === 'player_pair') {
        get().pushCelebration(
          'Cup Victory',
          `${formatCashCents(committed.cashCents)} · +${committed.xp} XP`,
          fanDelta > 0 ? `+${fanDelta} new fans cheering your cup run!` : 'Advanced in the cup bracket!',
          'gold',
        );
      }
    }
    return committed;
  },

  cmdBeginTacticalFixture: async plan => {
    if (isWriteLocked(get)) return null;
    const nowMs = activeClock.now();
    const state = processClockTick(get().state, nowMs);
    const result = beginTacticalFixture(state, plan);
    if (!result.draft) { get().pushToast(result.error ?? 'Fixture unavailable.', 'warn'); return null; }
    if (state.tacticalFixture) return result.draft;
    return persistCareerChange(get, set, { state: result.state, receipt: result.draft }, nowMs);
  },

  cmdPlayCareerMatch: async (fixtureId,ordinal,plan,change) => {
    if(isWriteLocked(get))return null;
    const before = get().state;
    const nowMs=activeClock.now(),res=playLocalFixture(processClockTick(before,nowMs),fixtureId,nowMs,ordinal,plan,change);
    if(!res.receipt){get().pushToast(res.error??'Fixture unavailable.','warn');return null;}
    const committed = await persistCareerChange(get,set,{state:res.state,receipt:res.receipt},nowMs);
    if (committed) {
      const fanDelta = careerFans(res.state) - careerFans(before);
      const skillUp = detectSkillLevelUp(before, res.state);
      if (res.state.careerLevel > before.careerLevel) {
        soundFx.playTone('level_up');
        get().pushCelebration('Level Up', `Athlete Lv ${res.state.careerLevel}`, '+1 Attribute Point earned from match play!', 'gold');
      } else if (committed.match.winner === 'player_pair') {
        get().pushCelebration(
          'League Win',
          `${formatCashCents(committed.cashCents)} · Rating +${committed.ratingDelta}`,
          fanDelta > 0
            ? `+${fanDelta} fans gained${skillUp ? ` · ${skillUp.label} Lv ${skillUp.level}` : ''}`
            : skillUp
              ? `${skillUp.label} reached Lv ${skillUp.level}!`
              : `+${committed.xp} career XP logged.`,
          'emerald',
        );
      } else if (skillUp) {
        soundFx.playTone('level_up');
        get().pushCelebration('Skill Improved', `${skillUp.label} Lv ${skillUp.level}`, 'Match play sharpened your game.', 'sky');
      }
    }
    return committed;
  },

  cmdRecordCourtPreviewVisit: () => {
    if (isWriteLocked(get)) return;
    const next = recordCourtPreviewVisit(get().state);
    recordDiagnostic('court_preview_opened', `partner=${next.selectedPartnerId}`, activeClock.now());
    set({ state: next });
    publishRoomSnapshot(next, get().nowMs, get().roomCameraMode);
    scheduleSave(get, set);
  },

  cmdSetGuidanceSkipped: (skipped) => {
    if (isWriteLocked(get)) return;
    soundFx.playTone('tap');
    const next = setGuidanceSkipped(get().state, skipped);
    set({ state: next });
    get().pushToast(
      skipped ? 'All tabs unlocked immediately.' : 'Guided discovery resumed.',
      'info',
    );
    scheduleSave(get, set, true);
  },

  cmdMarkFeatureSeen: (feature) => {
    if (get().careerMatchSaving) return;
    const next = markFeatureSeen(get().state, feature);
    if (next !== get().state) {
      set({ state: next });
      scheduleSave(get, set);
    }
  },

  cmdMarkCoachIntroSeen: () => {
    if (get().careerMatchSaving) return;
    if (get().state.story.coachIntroSeen) return;
    set((s) => ({
      state: { ...s.state, story: { ...s.state.story, coachIntroSeen: true } },
    }));
    scheduleSave(get, set);
  },

  cmdStartDevelopment: (id) => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const before = get().state;
    const state = startDevelopment(processClockTick(before, nowMs), id, nowMs);
    set({ state, nowMs });
    scheduleSave(get, set, true);
    if (state.developmentRun && state.developmentRun !== before.developmentRun) {
      soundFx.playTone('chime');
      get().pushToast(`Coaching review started · ${DEVELOPMENT_PROGRAMS[id].name}`, 'success');
    }
  },

  cmdSignSponsorship: () => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const before = get().state;
    const offer = nextSponsorOfferTerms(before);
    const state = signSponsorship(processClockTick(before, nowMs), nowMs);
    set({ state, nowMs });
    scheduleSave(get, set, true);
    if (state.sponsorship && state.sponsorship !== before.sponsorship) {
      soundFx.playTone('sponsor');
      get().pushCelebration(
        'Sponsor Signed',
        `${offer.tierLabel} Active`,
        `${offer.installments} × ${formatCashCents(offer.installmentCents)} arriving every ${offer.intervalMs / 3_600_000}h.`,
        'gold',
      );
    }
  },

  cmdCancelDevelopment: () => {
    if (isWriteLocked(get)) return;
    const nowMs = activeClock.now();
    const state = processClockTick(get().state, nowMs);
    set({ state: { ...state, developmentRun: undefined }, nowMs });
    scheduleSave(get, set, true);
  },

  cmdDismissOfflineSummary: () => {
    if (get().careerMatchSaving) return;
    set((s) => ({ state: { ...s.state, offlineSummary: null } }));
    scheduleSave(get, set);
  },

  cmdDismissStoppedQueueNotice: () => {
    if (get().careerMatchSaving) return;
    set((s) => ({ state: { ...s.state, stoppedQueueNotice: null } }));
    scheduleSave(get, set);
  },

  cmdToggleMute: () => {
    if (get().careerMatchSaving) return;
    const nextMuted = !get().state.settings.muted;
    soundFx.setMuted(nextMuted);
    set((s) => ({
      state: { ...s.state, settings: { ...s.state.settings, muted: nextMuted } },
    }));
    scheduleSave(get, set);
  },

  cmdToggleReducedMotion: () => {
    if (get().careerMatchSaving) return;
    const nextRm = !get().state.settings.reducedMotion;
    const nextState: AthleteState = {
      ...get().state,
      settings: { ...get().state.settings, reducedMotion: nextRm },
    };
    set({ state: nextState });
    publishRoomSnapshot(nextState, get().nowMs, get().roomCameraMode);
    scheduleSave(get, set);
  },

  cmdToggleTextScale: () => {
    if (get().careerMatchSaving) return;
    const nextScale = get().state.settings.textScale === 'normal' ? 'large' : 'normal';
    set((s) => ({
      state: { ...s.state, settings: { ...s.state.settings, textScale: nextScale } },
    }));
    scheduleSave(get, set);
  },

  cmdResetSave: async () => {
    if (get().careerMatchSaving) return;
    await activeStorage.clear();
    const nowMs = activeClock.now();
    const fresh = createInitialAthleteState('cafe_runner', nowMs);
    set({
      state: fresh,
      nowMs,
      hasSavedCareer: false,
      activeTab: 'home',
      roomCameraMode: 'my_room',
      futureSchemaLocked: false,
      futureSchemaVersion: null,
      multiTabConflict: false,
      storageNotice: null,
    });
    publishRoomSnapshot(fresh, nowMs, 'my_room');
    get().pushToast('Local Padel save reset cleanly.', 'info');
  },

  cmdImportSaveJson: async (json) => {
    if (get().careerMatchSaving) return false;
    const res = activeStorage.importJson(json);
    if (!res.state) {
      get().pushToast(res.error ?? 'Could not import save JSON.', 'error');
      return false;
    }
    const nowMs = activeClock.now();
    const ticked = processClockTick(res.state, nowMs);
    set({
      state: ticked,
      nowMs,
      hasSavedCareer: ticked.careerStarted,
      futureSchemaLocked: false,
      multiTabConflict: false,
      storageNotice: null,
      activeTab: isFeatureUnlocked(ticked, 'room_home') ? 'home' : 'home',
    });
    publishRoomSnapshot(ticked, nowMs, 'my_room');
    scheduleSave(get, set, true);
    get().pushToast('Save imported and verified.', 'success');
    return true;
  },

  exportSaveJson: () => activeStorage.exportJson(get().state, activeClock.now()),

  reloadFromStorage: async () => {
    if (get().careerMatchSaving) return;
    await get().boot(activeClock, activeStorage);
  },
}));
