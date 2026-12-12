import { Dumbbell, Film, Shirt } from 'lucide-react';

type Props = {
  t: (en: string, ru: string) => string; trainBadge: string; gearBadge: string; reviewBadge: string;
  onTrain: () => void; onGear: () => void; onReview: () => void;
};
/** Same three destinations as before, with a live status so the player sees what is worth doing without opening anything. */
export function QuickActions({ t, trainBadge, gearBadge, reviewBadge, onTrain, onGear, onReview }: Props) {
  const tiles = [
    { Icon: Dumbbell, label: t('Train', 'Тренировка'), badge: trainBadge, on: onTrain },
    { Icon: Shirt, label: t('Gear', 'Экипировка'), badge: gearBadge, on: onGear },
    { Icon: Film, label: t('Review', 'Разбор'), badge: reviewBadge, on: onReview },
  ];
  return <div className="pc-quick" data-testid="premium-quick-actions">
    {tiles.map(({ Icon, label, badge, on }) => <button key={label} type="button" className="pc-quick-tile" onClick={on}>
      <Icon size={22} aria-hidden="true" /><strong>{label}</strong><small>{badge}</small>
    </button>)}
  </div>;
}
