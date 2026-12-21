type Profile = 'stamina' | 'career-mastery' | 'a633';
type Problem = 'stale' | 'unavailable';
type Translation = (en: string, ru: string) => string;

declare const __PADEL_BUILD_ID__: string;

/** Information about the build and route only, never the save, URL, device, or browser storage. */
export function CareerRecoverySupport({ t, problem, profile, build = __PADEL_BUILD_ID__, onReopen }: {
  t: Translation;
  problem: Problem;
  profile: Profile;
  build?: string;
  onReopen: () => void;
}) {
  const mismatch = problem === 'stale';
  const profileLabel = profile === 'a633' ? 'A633 (Unified Stamina)'
    : profile === 'career-mastery' ? 'Career Mastery (Unified Stamina)' : 'Unified Stamina';
  return <section className="space-y-3" aria-labelledby="career-recovery-title">
    <h1 id="career-recovery-title" className="text-lg font-semibold">{t('Career not opened', 'Карьера не открылась')}</h1>
    <p role="alert">{mismatch
      ? t('The saved career does not match this session.', 'Сохранённая карьера не совпадает с текущей сессией.')
      : t('This career could not be read or verified.', 'Не удалось прочитать или проверить эту карьеру.')}</p>
    <p>{t('Keep this tab open and try reopening. Do not clear browser data.',
      'Оставьте эту вкладку открытой и попробуйте открыть карьеру заново. Не очищайте данные браузера.')}</p>
    <button type="button" className="min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold padel-control" onClick={onReopen}>
      {t('Reopen career', 'Открыть карьеру заново')}
    </button>
    <details className="text-sm">
      <summary className="min-h-[44px] py-3">{t('Support details', 'Сведения для поддержки')}</summary>
      <p>{t('If reopening still fails, share only the details below. Do not send your save.',
        'Если карьера снова не откроется, передайте только сведения ниже. Не отправляйте сохранение.')}</p>
      <dl className="mt-2 space-y-1">
        <div><dt>{t('Build', 'Сборка')}</dt><dd className="break-all"><code>{/^[0-9a-f]{40}$/.test(build)
          ? build : t('Unpinned build', 'Не закреплена')}</code></dd></div>
        <div><dt>{t('Profile', 'Профиль')}</dt><dd>{profileLabel}</dd></div>
        <div><dt>{t('Recovery code', 'Код восстановления')}</dt><dd><code>{mismatch ? 'CAREER-MISMATCH' : 'CAREER-UNREADABLE'}</code></dd></div>
      </dl>
    </details>
  </section>;
}
