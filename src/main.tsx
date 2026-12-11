import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Launch the integrated native match challenger at root; PR77 (?sportfirst=bplus-sport-hybrid-art)
// and PR76 (?sportfirst=bplus-sport-athlete-identity) remain preserved under their exact routes & save keys.
const entryUrl = new URL(window.location.href);
if (entryUrl.pathname === '/' && !entryUrl.searchParams.has('sportfirst')) {
  entryUrl.searchParams.set('sportfirst', 'bplus-sport-integrated-match');
  window.history.replaceState(window.history.state, '', entryUrl);
}

createRoot(document.getElementById('root')!).render(<App />);
