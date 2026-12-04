import { Compass, Flame, Wind } from 'lucide-react';
import { t } from '../../content/locales/en';
import type { ArchetypeId } from '../../core/types';

const ARCHETYPE_STYLES: Record<
  ArchetypeId,
  { color: string; Icon: typeof Flame }
> = {
  power_attacker: { color: '#E37A74', Icon: Flame },
  mobile_defender: { color: '#62BF94', Icon: Wind },
  technical_controller: { color: '#7AB8EC', Icon: Compass },
};

export function ArchetypeBadge({
  archetype,
  compact = false,
}: {
  archetype: ArchetypeId;
  compact?: boolean;
}) {
  const { color, Icon } = ARCHETYPE_STYLES[archetype];
  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold ${
        compact ? 'text-[11px]' : 'text-xs'
      }`}
      style={{ color }}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{t(`archetype.${archetype}`)}</span>
    </span>
  );
}
