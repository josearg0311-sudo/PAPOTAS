import { PREVIEW } from './lib/storage-polyfill.ts';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { sync } from './lib/sync.ts';
import './styles.css';

if (!PREVIEW) sync.start();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
