import type { frozenCourtPartner } from './frozenCourtBrief';

export function FrozenCourtPausePortrait({ partner }: { partner: ReturnType<typeof frozenCourtPartner> }) {
  if (!partner) return null;
  return <img className="clubhouse-pause-partner" data-testid="frozen-court-partner"
    src={partner.src} alt={partner.name} width={30} height={30} />;
}
