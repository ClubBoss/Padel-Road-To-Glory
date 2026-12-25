import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

const ru = () => document.documentElement.lang === 'ru';
function Failed({ title }: { title: readonly [string, string] }) {
  return <main className="min-h-dvh grid content-center justify-items-center gap-4 p-5 text-center">
    <h1 className="text-xl font-bold">{title[ru() ? 1 : 0]}</h1>
    <p role="alert">{ru() ? 'Проверьте связь. Карьера сохранена.' : 'Check the connection. Your career is saved.'}</p>
    <button type="button" className="min-h-12 rounded-xl bg-amber-300 px-6 font-bold text-slate-950" onClick={() => window.location.reload()}>{ru() ? 'Ещё раз' : 'Try again'}</button>
  </main>;
}
/** A screen that cannot load or draw (lost connection, an old tab after an update) offers a way back instead of an empty page. */
export class Rescue extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Failed title={['This screen did not open', 'Экран не открылся']} /> : this.props.children; }
}

/** Entry of `vite build --mode release`: Career World and nothing else. Development keeps `main.tsx`. */
const root = createRoot(document.getElementById('root')!);
void import('./experimental/liveSettlement/UnifiedCareer')
  .then(({ UnifiedCareer }) => root.render(<Rescue><UnifiedCareer playtest /></Rescue>))
  .catch(() => root.render(<Failed title={['The game did not load', 'Игра не загрузилась']} />));
