import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { captureLocalePreparation, localePreparationNamespace, unmodifiedLocaleClick, validLocalePreparation } from './localePreparation';

const at = 1_700_000_000_000;
const state = { ...createArchiveCareer(at, 'sport-stable'), matchSeq: 1 };
const rival = { kind: 'ordinary', name: 'Mia & Leo' } as const;
const loopback = ['http:', '', '127.0.0.1:5197'].join('/');
const en = new URL('/playtest?lang=en&staminaCareer1=1&careerMastery1=1', loopback).href;
const ru = new URL('/playtest?careerMastery1=1&staminaCareer1=1&lang=ru', loopback).href;
const click = { button: 0, defaultPrevented: false, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false };

describe('same-tab ordinary locale preparation', () => {
  it('keys only an actual opposite-language transition within the same route and isolated profile', () => {
    expect(localePreparationNamespace('career', en, ru)).toBe('career:locale-switch:ru');
    expect(localePreparationNamespace('career', ru, en.replace('lang=en&', ''))).toBe('career:locale-switch:en');
    for (const wrong of [en, ru.replace('careerMastery1=1', 'careerMastery1=0'), ru.replace('5197', '5198'), ru.replace('/playtest', '/arena'), ru + '&lang=en']) {
      expect(localePreparationNamespace('career', en, wrong)).toBeUndefined();
    }
  });

  it('leaves modified clicks and untouched defaults alone', () => {
    expect(unmodifiedLocaleClick(click)).toBe(true);
    for (const key of ['defaultPrevented','altKey','ctrlKey','metaKey','shiftKey'] as const) {
      expect(unmodifiedLocaleClick({ ...click, [key]: true })).toBe(false);
    }
    expect(unmodifiedLocaleClick({ ...click, button: 1 })).toBe(false);
    expect(captureLocalePreparation(state, undefined, 'patient_defense', 'left')).toBeUndefined();
  });

  it('retains edited controls on the actual ordinary default without claiming protected or untouched defaults', () => {
    const edited = captureLocalePreparation(state, undefined, 'patient_defense', 'left', true);
    expect(edited).toMatchObject({rival: 'Nora & Sam', plan: 'patient_defense', side: 'left', development: 'live'});
    expect(validLocalePreparation(state, edited)).toEqual(edited);
    expect(captureLocalePreparation(state, undefined, 'net_pressure', undefined, true))
      .toMatchObject({rival: 'Nora & Sam', plan: 'net_pressure'});
    expect(captureLocalePreparation(state, undefined, 'balanced', 'right', true))
      .toMatchObject({rival: 'Nora & Sam', plan: 'balanced', side: 'right'});
    expect(captureLocalePreparation(state, undefined, 'balanced', undefined, true)).toBeUndefined();
    expect(captureLocalePreparation(state, rival, 'patient_defense', 'left', true)?.rival).toBe(rival.name);
    expect(captureLocalePreparation(state, { kind: 'title' }, 'patient_defense', 'left', true)).toBeUndefined();
    expect(captureLocalePreparation({...state, localWins: 2}, undefined, 'patient_defense', 'left', true)).toBeUndefined();
    expect(captureLocalePreparation(prepareDeltaMatch(state, false, 'balanced'), undefined, 'patient_defense', 'left', true)).toBeUndefined();
  });

  it('retains only the explicitly chosen timely ordinary Live pair/plan/side', () => {
    const saved = captureLocalePreparation(state, rival, 'patient_defense', 'left');
    expect(saved).toMatchObject({rival: rival.name, development: 'live', plan: 'patient_defense', side: 'left'});
    expect(validLocalePreparation(state, saved)).toEqual(saved);
    expect(captureLocalePreparation(state, { kind: 'title' }, 'patient_defense', 'left')).toBeUndefined();
    expect(captureLocalePreparation(state, { kind: 'ordinary', name: 'Unavailable' }, 'patient_defense', 'left')).toBeUndefined();
    const draft = prepareDeltaMatch(state, false, 'balanced');
    expect(draft.draft).toBeTruthy();
    expect(captureLocalePreparation(draft, rival, 'patient_defense', 'left')).toBeUndefined();
    expect(validLocalePreparation(draft, saved)).toBeUndefined();
    expect(validLocalePreparation({ ...state, matchSeq: 2 }, saved)).toBeUndefined();
    expect(validLocalePreparation(state, { ...saved!, development: 'quick' })).toBeUndefined();
    expect(validLocalePreparation(state, { ...saved!, champion: true })).toBeUndefined();
  });
});
