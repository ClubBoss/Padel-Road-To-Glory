import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Preserve the authoritative working-main route and save namespace (`bplus-sport-hybrid-art`) at root;
// isolated experimental saves (`?sportfirst=bplus-sport-integrated-match`) remain independently recoverable.
const entryUrl = new URL(window.location.href);
if (entryUrl.pathname === '/' && !entryUrl.searchParams.has('sportfirst')) {
  entryUrl.searchParams.set('sportfirst', 'bplus-sport-hybrid-art');
  window.history.replaceState(window.history.state, '', entryUrl);
}

createRoot(document.getElementById('root')!).render(<App />);
