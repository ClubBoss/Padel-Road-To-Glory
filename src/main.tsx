import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Keep the proven PR77 variant and its save namespace when launching from root.
const entryUrl = new URL(window.location.href);
if (entryUrl.pathname === '/' && !entryUrl.searchParams.has('sportfirst')) {
  entryUrl.searchParams.set('sportfirst', 'bplus-sport-hybrid-art');
  window.history.replaceState(window.history.state, '', entryUrl);
}

createRoot(document.getElementById('root')!).render(<App />);
