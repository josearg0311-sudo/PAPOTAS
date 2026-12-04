import { PREVIEW } from './lib/storage-polyfill.ts';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { sync } from './lib/sync.ts';
import { startArtifactSync } from './lib/artifactSync.ts';
import './styles.css';


if (!PREVIEW) {
  sync.report({ ready: true, backend: 'jsonbin' });
  sync.start();
} else {
  sync.report({ ready: false, backend: 'artifact', status: 'syncing' });
  startArtifactSync().then((ok) => {
    if (!ok) sync.report({ ready: true, backend: 'local', status: 'disconnected' });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
