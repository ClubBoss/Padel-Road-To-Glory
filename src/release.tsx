import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { onTrial, openCareer } from './experimental/careerWorld/careerChoice';
import { applyComfort } from './experimental/careerWorld/comfort';
import './index.css';

applyComfort(); // Before the first screen, so that the player's text size and calm motion never jump in.

const ru = () => document.documentElement.lang === 'ru';
function Failed({ title }: { title: readonly [string, string] }) {
  return <main className="min-h-dvh grid content-center justify-items-center gap-4 p-5 text-center">
    <h1 className="text-xl font-bold">{title[ru() ? 1 : 0]}</h1>
    <p role="alert">{ru() ? 'Проверьте связь. Карьера сохранена.' : 'Check the connection. Your career is saved.'}</p>
    <button type="button" className="min-h-12 rounded-xl bg-amber-300 px-6 font-bold text-slate-950" onClick={() => window.location.reload()}>{ru() ? 'Ещё раз' : 'Try again'}</button>
    {/* The icon opens the trial again, so there has to be a way out of it here too. */}
    {onTrial() && <button type="button" className="min-h-12 px-4 underline" onClick={() => openCareer(false)}>Back to your main career</button>}
  </main>;
}
/** A screen that cannot load or draw (lost connection, an old tab after an update) offers a way back instead of an empty page. */
export class Rescue extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Failed title={['This screen did not open', 'Экран не открылся']} /> : this.props.children; }
}

/** A newer build that was saved during an earlier visit starts now, before anything is on screen. Never holds the game for long. */
async function newerBuild(): Promise<void> {
  const workers = navigator.serviceWorker as ServiceWorkerContainer | undefined;
  const waiting = (await workers?.getRegistration().catch(() => undefined))?.waiting;
  if (!workers || !waiting) return;
  await new Promise<void>(stay => {
    const timer = setTimeout(done, 2500);
    function done() { clearTimeout(timer); workers!.removeEventListener('controllerchange', reload); workers!.removeEventListener('message', done); stay(); }
    function reload() { clearTimeout(timer); window.location.reload(); }
    workers.addEventListener('controllerchange', reload);
    workers.addEventListener('message', done);
    workers.startMessages();
    waiting.postMessage('padel-switch');
  });
}

/** Entry of `vite build --mode release`: Career World and nothing else. Development keeps `main.tsx`. */
const root = createRoot(document.getElementById('root')!);
void Promise.all([import('./experimental/liveSettlement/UnifiedCareer'), newerBuild()])
  .then(([{ UnifiedCareer }]) => root.render(<Rescue><UnifiedCareer playtest /></Rescue>))
  .catch(() => root.render(<Failed title={['The game did not load', 'Игра не загрузилась']} />));

/** Keeps a copy of the game on the phone, so that it opens and plays without a connection (scripts/release-worker.js). */
async function keepOffline() {
  const { serviceWorker, connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (!serviceWorker) return;
  await serviceWorker.register('/sw.js', { updateViaCache: 'none' });
  const ready = await serviceWorker.ready;
  // What is already on screen was fetched before the copy existed: keep it too, so it is there without a connection.
  const keep = () => ready.active?.postMessage({ keep: performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname) });
  keep();
  setTimeout(keep, 15_000);
  // The remaining art waits: the first minutes belong to the player's own connection.
  if (!connection?.saveData) setTimeout(() => ready.active?.postMessage('padel-fill'), 15_000);
}
// After the first screen and the court have had the line to themselves. A refusal (private window, full phone) only means "online".
setTimeout(() => void keepOffline().catch(() => undefined), 5000);
