import { createRoot } from 'react-dom/client';
import './index.css';

/** Entry of `vite build --mode release`: Career World and nothing else. Development keeps `main.tsx`. */
const root = createRoot(document.getElementById('root')!);
void import('./experimental/liveSettlement/UnifiedCareer')
  .then(({ UnifiedCareer }) => root.render(<UnifiedCareer playtest />))
  .catch(() => {
    const ru = document.documentElement.lang === 'ru';
    root.render(<main className="min-h-dvh grid content-center justify-items-center gap-4 p-5 text-center">
      <h1 className="text-xl font-bold">{ru ? 'Игра не загрузилась' : 'The game did not load'}</h1>
      <p role="alert">{ru ? 'Проверьте связь. Карьера сохранена.' : 'Check the connection. Your career is saved.'}</p>
      <button type="button" className="min-h-12 rounded-xl bg-amber-300 px-6 font-bold text-slate-950" onClick={() => window.location.reload()}>{ru ? 'Ещё раз' : 'Try again'}</button>
    </main>);
  });
