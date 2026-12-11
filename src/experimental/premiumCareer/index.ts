/** Premium Career Experience challenger. Feature-local; opt-in with `?premium=1`. See docs/premium-career-experience.md */
export const isPremiumCareer = (search: string) => new URLSearchParams(search).get('premium') === '1';
export { PremiumHeader } from './PremiumHeader';
export { PremiumObjective } from './PremiumObjective';
export { GrowthPanel } from './GrowthPanel';
export { RewardStage } from './RewardStage';
export { AmbitionGallery } from './AmbitionGallery';
export { QuickActions } from './QuickActions';
export { IdentityStrip } from './IdentityStrip';
export { ReturnCard } from './ReturnCard';
