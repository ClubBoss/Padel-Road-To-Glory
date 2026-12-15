import type { Root } from 'react-dom/client';
import { isPinnedCompletionRoute } from './offlineRoute';
import { isProductNext } from './experienceQuickWins';

const chain = ['finish','beta','living','integrity','legacies','convergence','closure','experience','quickwins','premium2','complete','grand','floors','wave1','continuous'];

export function recoverNextRouteBoot(root: Root, entry: URL, route: 'career' | 'cup', error: unknown) {
  const nextPreview = ['/playtest','/playtest/','/convergence/cup'].includes(entry.pathname) &&
    isProductNext(chain.every(flag => entry.searchParams.get(flag) === '1'), entry.searchParams);
  if (!nextPreview && !isPinnedCompletionRoute(entry)) throw error;
  const ru = entry.searchParams.get('lang') === 'ru';
  const title = route === 'career'
    ? (ru ? 'Карьера не загрузилась' : 'Career did not load')
    : (ru ? 'Кубок не загрузился' : 'Cup did not load');
  const retry = route === 'career'
    ? (ru ? 'Перезагрузить карьеру' : 'Reload career')
    : (ru ? 'Перезагрузить кубок' : 'Reload Cup');
  document.documentElement.lang = ru ? 'ru' : 'en';
  root.render(<main className="min-h-dvh bg-slate-950 p-5 text-white">
    <section className="mx-auto grid max-w-md gap-4">
      <h1 className="text-xl font-bold">{title}</h1>
      <p role="alert">{ru ? 'Попробуйте загрузить эту же страницу ещё раз. Этот экран не меняет сохранение.' : 'Try loading this same page again. This screen does not change your save.'}</p>
      <button type="button" className="min-h-11 rounded-lg bg-amber-300 px-4 py-2 text-slate-950 focus-visible:outline focus-visible:outline-offset-2" onClick={() => location.reload()}>{retry}</button>
    </section>
  </main>);
}
