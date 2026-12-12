import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Preserve the authoritative working-main route and save namespace (`bplus-sport-hybrid-art`) at root;
// isolated experimental saves (`?sportfirst=bplus-sport-integrated-match`) remain independently recoverable.
const entryUrl = new URL(window.location.href);
const disposableCareer = entryUrl.pathname === '/' && entryUrl.searchParams.get('liveCareer') === '1';
const uxChallenger = entryUrl.pathname === '/' && (entryUrl.searchParams.get('uxChallenger') === 'world-first' || entryUrl.searchParams.get('uxChallenger') === 'sport-first');
if (entryUrl.pathname === '/' && !disposableCareer && !uxChallenger && !entryUrl.searchParams.has('sportfirst')) {
  entryUrl.searchParams.set('sportfirst', 'bplus-sport-hybrid-art');
  if (!entryUrl.searchParams.has('premium')) entryUrl.searchParams.set('premium', '1');
  window.history.replaceState(window.history.state, '', entryUrl);
}

const root = createRoot(document.getElementById('root')!);
if (uxChallenger) {
  void import('./experimental/uxChallenger/UxChallengerApp').then(({ UxChallengerApp }) => root.render(<UxChallengerApp />));
} else if (disposableCareer) {
  void import('./experimental/liveSettlement/DisposableCareer').then(({ DisposableCareer }) => root.render(<DisposableCareer />));
} else if (entryUrl.pathname === '/practice/live' || entryUrl.pathname === '/practice/live/') {
  void import('./experimental/livePractice/LivePractice').then(({ LivePractice }) => root.render(<LivePractice />));
} else {
  root.render(<App />);
}
