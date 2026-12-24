/** Read-only presentation of an existing preference that the current court
 * cannot use. The caller supplies the actual court eligibility gates; this
 * helper does not widen them, persist settings or alter the control law. */
export function courtPreferenceNotice(
  eligibleCareer: boolean,
  preferred: { aimOnLeft: boolean; highContrast: boolean },
  allowed: { aimLayout: boolean; contrast: boolean },
  t: (en: string, ru: string) => string,
): string | undefined {
  if (!eligibleCareer) return;
  const fixedAim = preferred.aimOnLeft && !allowed.aimLayout;
  const fixedContrast = preferred.highContrast && !allowed.contrast;
  if (fixedAim && fixedContrast) return t(
    'Fixed here: move left · aim right · standard contrast. Preferences kept.',
    'Здесь ход слева, прицел справа · обычный контраст. Настройки сохранены.');
  if (fixedAim) return t('Fixed controls: move left · aim right. Your preference is kept.',
    'Здесь ход слева, прицел справа. Настройка сохранена.');
  if (fixedContrast) return t('Standard contrast here. Your preference is kept.',
    'Здесь обычный контраст. Настройка сохранена.');
}
