import { AthleteProgressPortrait } from '../components/AthleteProgressPortrait';
import { Check, Compass, Dumbbell, Flame, Plus, Sparkles, Wind } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../application/store/gameStore';
import {
  ALL_SKILL_IDS,
  EQUIPMENT_CATALOG,
  PERKS_CATALOG,
  getSkillXpThreshold,
} from '../../content/catalogs/gameCatalog';
import { t } from '../../content/locales/en';
import { getLoadoutCapacityUsed, isPerkUnlocked } from '../../core/builds/builds';
import type { PrimaryAxisId } from '../../core/types';
import { getEquipmentThumbnailUrl } from '../../game/assets/spriteCatalog';
import { ArchetypeBadge } from '../components/ArchetypeBadge';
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
    desc: 'Overhead smashes, heavy viboras, and net finishing pressure.',
  },
  {
    id: 'agility',
    color: '#62BF94',
    Icon: Wind,
    desc: 'Split-step speed, wide coverage, and back-glass recovery.',
  },
  {
    id: 'control',
    color: '#7AB8EC',
    Icon: Compass,
    desc: 'Patient bandejas, deep lobs, chiquitas, and clean sweet-spot touch.',
  },
];

export function CharacterScreen() {
  const state = useGameStore((s) => s.state);
  const cmdAllocateAxis = useGameStore((s) => s.cmdAllocateAxis);
  const cmdEquipPerk = useGameStore((s) => s.cmdEquipPerk);
  const cmdUnequipPerk = useGameStore((s) => s.cmdUnequipPerk);
  const cmdEquipOwnedItem = useGameStore((s) => s.cmdEquipOwnedItem);

  const [subTab, setSubTab] = useState<AthleteSubTab>('stats');
  const [axisHelp, setAxisHelp] = useState(false);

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
        className="grid grid-cols-3 gap-1.5 bg-[#191624] p-1 rounded-xl border border-[#FFE8C8]/10"
      >
        {(
          [
            ['stats', 'Axes & Skills'],
            ['perks', `Perks (${capUsed}/${state.loadout.maxCapacity})`],
            ['kit', `My Kit (${ownedItems.length})`],
          ] as [AthleteSubTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            onClick={() => setSubTab(id)}
            className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
              subTab === id
                ? 'bg-[#E8A449] text-[#14131A]'
                : 'text-[#B5ABA0] hover:text-[#F5EFE6]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'stats' && (
        <>
          {/* Permanent Primary Axes (Power, Agility, Control) */}
          <section className="rounded-2xl bg-[#1C1929] border border-[#FFE8C8]/12 p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#F5EFE6]">
                  Primary Axes (Permanent)
                </h2>
                <p className="text-[11px] text-[#A89E94]">
                  Permanent abilities
                </p>
              </div>
              {state.unspentAxisPoints > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E8A449] shrink-0">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{state.unspentAxisPoints} Pt</span>
                </span>
              )}
            </div>

            <button type="button" aria-expanded={axisHelp} onClick={() => setAxisHelp(v => !v)} className="min-h-[44px] text-left text-xs text-[#E8A449] font-semibold">{axisHelp ? "Hide attribute guide" : "What do attributes do?"}</button>
            <div className="flex flex-col gap-2">
              {AXES_META.map(({ id, color, Icon, desc }) => {
                const val = state.axes[id];
                return (
                  <div
                    key={id}
                    data-testid={`axis-row-${id}`}
                    className="rounded-xl bg-[#13111B] border border-[#FFE8C8]/8 p-3 flex items-center justify-between gap-3"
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
                      <div className="mt-2 h-2 rounded-full bg-[#29243C]" role="meter" aria-label={id + " progress toward 20"} aria-valuemin={0} aria-valuemax={20} aria-valuenow={Math.min(20,val)}><div className="h-full rounded-full" style={{ width: Math.min(100,val*5) + "%", backgroundColor: color }}/></div>
                      {axisHelp && <p className="text-xs text-[#C6BCB0] leading-snug mt-1">{desc}</p>}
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
          <details className="rounded-2xl bg-[#1C1929] border border-[#FFE8C8]/12 p-3.5 flex flex-col gap-2.5" data-testid="athlete-skills-details">
            <summary className="min-h-[44px] cursor-pointer flex items-center gap-1.5">
              <Dumbbell className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#F5EFE6]">
                Technique &amp; Physical Skills
              </h2>
              <span className="ml-auto text-xs text-[#B5ABA0]">{ALL_SKILL_IDS.length} skills</span>
            </summary>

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
                    <div className="h-1.5 w-full rounded-full bg-[#262336] overflow-hidden">
                      <div className="h-full bg-[#62BF94]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
        </>
      )}

      {subTab === 'perks' && (
        <section className="flex flex-col gap-2.5">
          <div className="rounded-xl bg-[#191624] border border-[#FFE8C8]/10 px-3 py-2.5 flex items-center justify-between text-xs">
            <span className="text-[#C6BCB0]">Contextual Match Perk Capacity</span>
            <span className="font-mono-nums font-bold text-[#E8A449]">
              {capUsed} / {state.loadout.maxCapacity} used
            </span>
          </div>

          {Object.values(PERKS_CATALOG).map((perk) => {
            const equipped = state.loadout.equippedPerkIds.includes(perk.id);
            const unlock = isPerkUnlocked(state, perk.id);
            return (
              <div
                key={perk.id}
                className={`rounded-2xl p-3 border flex flex-col gap-1.5 ${
                  equipped
                    ? 'bg-[#221E33] border-[#E8A449]/50'
                    : 'bg-[#181524] border-[#FFE8C8]/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F5EFE6]">{perk.name}</div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <ArchetypeBadge archetype={perk.archetype} compact />
                      <span className="text-[11px] font-mono-nums text-[#9A9086]">
                        Cap {perk.capacityCost} · CD {perk.cooldownPoints} pts
                      </span>
                    </div>
                  </div>
                  {equipped ? (
                    <button
                      type="button"
                      onClick={() => cmdUnequipPerk(perk.id)}
                      className="min-h-[38px] px-3 rounded-xl border border-[#FFE8C8]/16 text-xs font-semibold text-[#E37A74] shrink-0"
                    >
                      Unequip
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!unlock.unlocked}
                      onClick={() => cmdEquipPerk(perk.id)}
                      className="min-h-[38px] px-3 rounded-xl bg-[#29243C] hover:bg-[#E8A449] hover:text-[#14131A] disabled:opacity-45 text-xs font-bold text-[#F5EFE6] shrink-0"
                    >
                      Equip
                    </button>
                  )}
                </div>

                <p className="text-xs text-[#D4C9BC] leading-snug">{perk.effectSummary}</p>
                <p className="text-[11px] text-[#9A9086] leading-snug">
                  <strong className="text-[#E8A449]">Trigger:</strong> {perk.triggerContext}
                </p>
                <p className="text-[11px] text-[#9A9086] leading-snug">
                  <strong className="text-[#E37A74]">Trade-off:</strong> {perk.tradeoffSummary}
                </p>
                {!unlock.unlocked && unlock.reason && (
                  <p className="text-[11px] text-[#E37A74]">{unlock.reason}</p>
                )}
              </div>
            );
          })}
        </section>
      )}

      {subTab === 'kit' && (
        <section className="flex flex-col gap-2">
          <p className="text-xs text-[#B5ABA0] px-0.5">
            Swap owned rackets and room items freely. Each racket balances Power, Control,
            Maneuverability, and arm comfort differently.
          </p>
          {ownedItems.map((item) => {
            const isEquipped = state.equippedItems[item.slot] === item.id;
            const thumbUrl = getEquipmentThumbnailUrl(item.spriteKey);
            return (
              <div
                key={item.id}
                className={`rounded-2xl p-3 border flex items-center justify-between gap-2.5 ${
                  isEquipped
                    ? 'bg-[#221E33] border-[#E8A449]/50'
                    : 'bg-[#181524] border-[#FFE8C8]/10'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.racketSpecs ? (
                    <RacketThumbnail style={item.racketSpecs.visualStyle} size={44} />
                  ) : thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={item.name}
                      className="w-11 h-11 rounded-xl bg-[#13111B] object-contain p-1 shrink-0 [image-rendering:pixelated]"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F5EFE6] truncate">{item.name}</div>
                    <div className="text-[11px] text-[#B5ABA0] truncate">{item.effectSummary}</div>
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
                    className="min-h-[40px] px-3 rounded-xl bg-[#29243C] hover:bg-[#E8A449] hover:text-[#14131A] text-xs font-bold text-[#F5EFE6] shrink-0"
                  >
                    Equip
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
