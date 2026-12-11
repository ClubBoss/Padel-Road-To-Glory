// TEST FIXTURE ONLY: synthetic receipts to verify Legendary presentation. Not a game state; never shipped (outside src/).
import { createRoot } from 'react-dom/client';
import '../../src/index.css';
import '../../src/experimental/premiumCareer/premium.css';
import { RewardStage } from '../../src/experimental/premiumCareer/RewardStage';
const state = { archive: { equipped: { racket: '1:racket:common' } } } as never;
const mk = (id: string, duplicate = false) => ({ kind: 'sport', seq: 1, tier: Number(id[0]), draws: [{ id, duplicate }], ppHalf: -24, cashCents: 200 }) as never;
const t = (en: string) => en;
createRoot(document.getElementById('root')!).render(<div style={{ display: 'grid', gap: 12, padding: 12, maxWidth: 393 }}>
  <p style={{ color: '#e8a449', margin: 0 }}>SPECIMEN · synthetic fixture</p>
  <RewardStage receipt={mk('3:racket:legendary')} state={state} t={t} />
  <RewardStage receipt={mk('4:shoes:epic')} state={state} t={t} />
</div>);
