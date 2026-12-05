import { AthleteProgressPortrait } from '../components/AthleteProgressPortrait';
import { Check, Compass, Dumbbell, Flame, Plus, Sparkles, Wind, Wrench } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../application/store/gameStore';
import {
  ALL_SKILL_IDS,
  EQUIPMENT_CATALOG,
  getSkillXpThreshold,
} from '../../content/catalogs/gameCatalog';
import { t } from '../../content/locales/en';
import { getLoadoutCapacityUsed } from '../../core/builds/builds';
import { formatCashCents } from '../../core/economy/ledger';
import {
  canTuneRacket,
  getRacketClassInfo,
  getRacketTuningLevel,
  racketMaxTuningLevel,
} from '../../core/progression/racketTuning';
import { TechniquePaths } from '../components/TechniquePaths';
import type { PrimaryAxisId } from '../../core/types';
import { getEquipmentThumbnailUrl } from '../../game/assets/spriteCatalog';
import { RacketThumbnail } from '../components/RacketThumbnail';

type AthleteSubTab = 'stats' | 'perks' | 'kit';

const AXES_META: {
  id: PrimaryAxisId;
  color: string;
  Icon: typeof Flame;
  desc: string;
}[] = [
  {
    id: 'power',
    color: '#E37A74',
    Icon: Flame,
    desc: 'Hit harder and finish attacking points.',
  },
  {
    id: 'agility',
    color: '#62BF94',
    Icon: Wind,
    desc: 'Move faster and recover difficult balls.',
  },
  {
    id: 'control',
    color: '#7AB8EC',
    Icon: Compass,
    desc: 'Place the ball accurately and control the pace.',
  },
];

export function CharacterScreen() {
  const state = useGameStore((s) => s.state);
  const cmdAllocateAxis = useGameStore((s) => s.cmdAllocateAxis);
  const cmdEquipOwnedItem = useGameStore((s) => s.cmdEquipOwnedItem);
  const cmdTuneRacket = useGameStore((s) => s.cmdTuneRacket);

  const [subTab, setSubTab] = useState<AthleteSubTab>('stats');

  const capUsed = getLoadoutCapacityUsed(state);
  const ownedItems = state.ownedItemIds
    .map((id) => EQUIPMENT_CATALOG[id])
    .filter((i): i is NonNullable<typeof i> => Boolean(i));

  return (
    <div className="px-3 pt-3 pb-5 flex flex-col gap-3">
      <AthleteProgressPortrait state={state}/>
      {/* Sub-Navigation */}
      <div
        role="tablist"
        aria-label="Athlete profile sections"
        className="grid grid-cols-3 gap-1.5 padel-panel p-1 rounded-xl border"
      >
        {(
          [
            ['stats', 'Stats'],
            ['perks', `Techniques (${capUsed}/${state.loadout.maxCapacity})`],
            ['kit', `My Kit (${ownedItems.length})`],
          ] as [AthleteSubTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            onClick={() => setSubTab(id)}
            className="min-h-[44px] rounded-lg padel-control text-xs font-bold transition-colors"
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'stats' && (
        <>
          {/* Permanent Primary Axes (Power, Agility, Control) */}
          <section className="rounded-xl border padel-panel p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#F5EFE6]">
                  Attributes
                </h2>
              </div>
              {state.unspentAxisPoints > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E8A449] shrink-0">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{state.unspentAxisPoints} Pt</span>
                </span>
              )}
            </div>

            <p className="text-xs text-[#C6BCB0]">Three attributes shape your style. Spend points where you want to improve.</p>
            <div className="flex flex-col gap-2">
              {AXES_META.map(({ id, color, Icon, desc }) => {
                const val = state.axes[id];
                return (
                  <div
                    key={id}
                    data-testid={`axis-row-${id}`}
                    className="rounded-lg padel-inset border p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <Icon className="w-4 h-4 shrink-0" style={{ color }} aria-hidden="true" />
                        <span className="text-xs font-bold text-[#F5EFE6]">
                          {t(`axis.${id}`)}
                        </span>
                        <span className="font-mono-nums text-sm font-extrabold text-[#F5EFE6] ml-1">
                          {val}
                        </span>
                      </div>
                      <p data-testid={`axis-benefit-${id}`} className="text-xs text-[#C6BCB0] leading-snug mt-1">{desc}</p>
                    </div>

                    {state.unspentAxisPoints > 0 && (
                      <button
                        type="button"
                        data-testid={`alloc-axis-${id}`}
                        onClick={() => cmdAllocateAxis(id)}
                        className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#E8A449] hover:bg-[#F2B560] text-[#14131A] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>1</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* 6 Permanent Padel Skills */}
          <details open className="rounded-xl border padel-panel p-3.5 flex flex-col gap-2.5" data-testid="athlete-skills-details">
            <summary className="min-h-[44px] cursor-pointer flex items-center gap-1.5">
              <Dumbbell className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#F5EFE6]">
                Training progress
              </h2>
              <span className="ml-auto text-xs text-[#62BF94] font-semibold">Grows from play</span>
            </summary>

            <p className="text-xs text-[#C6BCB0] mb-2">These skills grow through practice and play. No extra points to spend.</p>
            <div className="flex flex-col gap-2.5">
              {ALL_SKILL_IDS.map((skillId) => {
                const prog = state.skills[skillId];
                const threshold = getSkillXpThreshold(prog.level);
                const pct = Math.min(100, Math.round((prog.xp / Math.max(1, threshold)) * 100));
                return (
                  <div key={skillId} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F5EFE6]">
                        {t(`skill.${skillId}`)}
                      </span>
                      <span className="font-mono-nums text-[#B5ABA0]">
                        Lv {prog.level} · {prog.xp}/{threshold} XP
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#101C22] overflow-hidden">
                      <div className="h-full bg-[#62BF94]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
        </>
      )}

      {subTab === 'perks' && <TechniquePaths />}

      {subTab === 'kit' && (
        <section className="flex flex-col gap-2">
          <p className="text-xs text-[var(--padel-muted)] px-0.5">
            Swap owned rackets and room items freely. Each racket balances Power, Control,
            Maneuverability, and arm comfort differently.
          </p>
          {ownedItems.map((item) => {
            const isEquipped = state.equippedItems[item.slot] === item.id;
            const thumbUrl = getEquipmentThumbnailUrl(item.spriteKey);
            const isRacket = Boolean(item.racketSpecs);
            const lv = isRacket ? getRacketTuningLevel(state, item.id) : 0;
            const maxLv = isRacket ? racketMaxTuningLevel(item.id) : 0;
            const cls = isRacket ? getRacketClassInfo(item.id, lv) : null;
            const tuneCheck = isRacket ? canTuneRacket(state, item.id) : null;
            return (
              <div
                key={item.id}
                className={`rounded-xl p-3 border flex flex-col gap-2 ${
                  isEquipped
                    ? 'padel-panel border-[var(--padel-sand)]/65'
                    : 'padel-panel'
                }`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.racketSpecs ? (
                      <RacketThumbnail style={item.racketSpecs.visualStyle} size={44} />
                    ) : thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={item.name}
                        className="w-11 h-11 rounded-xl padel-inset border object-contain p-1 shrink-0 [image-rendering:pixelated]"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--padel-paper)] truncate">{item.name}</div>
                      <div className="text-[11px] text-[var(--padel-muted)] truncate">
                        {cls ? `${cls.label} · Lv ${lv}/${maxLv}` : item.effectSummary}
                      </div>
                    </div>
                  </div>
                  {isEquipped ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#62BF94] shrink-0">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Equipped</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => cmdEquipOwnedItem(item.id)}
                      className="min-h-[44px] px-3 rounded-xl padel-control text-xs font-bold shrink-0"
                    >
                      Equip
                    </button>
                  )}
                </div>
                {isRacket && tuneCheck && tuneCheck.costCents !== null && (
                  <button
                    type="button"
                    disabled={!tuneCheck.allowed}
                    onClick={() => cmdTuneRacket(item.id)}
                    className="min-h-[44px] w-full rounded-xl padel-control hover:border-[var(--padel-sand)] disabled:opacity-45 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Wrench className="w-3.5 h-3.5 text-[#E8A449] shrink-0" aria-hidden="true" />
                    <span>
                      Tune to Lv {lv + 1} · {formatCashCents(tuneCheck.costCents)}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
