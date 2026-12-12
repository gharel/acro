import '@fontsource-variable/inter';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { suivreTheme } from '@/lib/theme';
import { retirerLancement } from '@/lib/lancement';
import { App } from './App';

suivreTheme();
createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
setTimeout(retirerLancement, 10_000);
