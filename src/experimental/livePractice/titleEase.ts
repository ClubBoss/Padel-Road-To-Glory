/**
 * Career World TEST, title ease 1: the title pair of the second club plays a little below its card. Measured, that title was won less often
 * than the third and the fourth by every kind of hand. Chosen by the owner, 25 Dec 2026. Only that title set changes. A set without the mark
 * plays as before, and a change of the number needs a new mark. Measured: docs/title-ease-1.md.
 */
export type TitleEaseMark = { readonly titleEaseV1?: 1 };
export const hasTitleEaseMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'titleEaseV1'));

/** Levels taken from the title pair of the second club, on top of `RIVAL_EASE`. */
const EASE = 2;
export const titleEase = (setup: TitleEaseMark & Readonly<{ frontierIndex: number; champion: boolean; courtLawV1?: 1 | 2; arenaEvent?: unknown }>): number =>
  setup.titleEaseV1 === 1 && setup.champion && setup.frontierIndex === 1 && setup.courtLawV1 !== 2 && !setup.arenaEvent ? EASE : 0;
