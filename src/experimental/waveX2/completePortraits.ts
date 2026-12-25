import { faceArt } from '../careerWorld/careerArt';

/** Higher-fidelity original portraits remain opt-in on the isolated experience candidate. */
export function completePortraitsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  const search = new URLSearchParams(window.location.search);
  return search.get('experience') === '1' && search.get('complete') === '1';
}

export function elenaPortrait(): string {
  return completePortraitsEnabled() ? faceArt('Elena', '/assets/max-art/elena.webp') : '/assets/w08/elena-portrait.png';
}

/** Approved face shared by Nora's named story pin and the ordinary Nora & Sam lineup. */
export const COMPLETE_NORA_PORTRAIT = '/assets/max-art/nora.webp';
