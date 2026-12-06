import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { ArtLabApp } from './ArtLabApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ArtLabApp isStandalone />
  </StrictMode>,
);
