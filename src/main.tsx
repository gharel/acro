import '@fontsource-variable/inter';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { suivreTheme } from '@/lib/theme';
import { retirerLancement } from '@/lib/lancement';
import { demarrerMaj } from '@/lib/maj';
import { App } from './App';

suivreTheme();
if (import.meta.env.PROD) demarrerMaj({ url: `${import.meta.env.BASE_URL}sw.js`, cle: 'acro:maj' });
createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
setTimeout(retirerLancement, 10_000);
