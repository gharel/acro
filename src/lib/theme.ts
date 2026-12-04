// Thème commun aux outils de gharel.github.io : clé skazy-outils:theme (« light », « dark » ou rien = système),
// data-theme sur <html> pour un choix explicite, data-mode pour le mode résolu (variante dark: de Tailwind).
import { useSyncExternalStore } from 'react';

export type Theme = 'systeme' | 'light' | 'dark';
const CLE = 'skazy-outils:theme';
const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
const abonnes = new Set<() => void>();

export function lireTheme(): Theme {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) ?? 'null');
    return v === 'light' || v === 'dark' ? v : 'systeme';
  } catch {
    return 'systeme';
  }
}

export function modeSombre(): boolean {
  const t = lireTheme();
  return t === 'dark' || (t === 'systeme' && !!media?.matches);
}

export function appliquerTheme() {
  const t = lireTheme();
  const html = document.documentElement;
  if (t === 'systeme') delete html.dataset.theme;
  else html.dataset.theme = t;
  html.dataset.mode = modeSombre() ? 'dark' : 'light';
  const couleur = getComputedStyle(html).getPropertyValue('--theme-color').trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.setAttribute('content', couleur || (modeSombre() ? '#0a0a0a' : '#ffffff'));
    m.removeAttribute('media');
  });
  abonnes.forEach((f) => f());
}

export function changerTheme(t: Theme) {
  try {
    if (t === 'systeme') localStorage.removeItem(CLE);
    else localStorage.setItem(CLE, JSON.stringify(t));
  } catch {
    /* stockage refusé : le thème vaut pour cette visite */
  }
  appliquerTheme();
}

export function suivreTheme() {
  appliquerTheme();
  media?.addEventListener('change', appliquerTheme);
  window.addEventListener('storage', (e) => e.key === CLE && appliquerTheme());
  window.addEventListener('pageshow', appliquerTheme);
}

const abonner = (f: () => void) => {
  abonnes.add(f);
  return () => abonnes.delete(f);
};

export const useTheme = () => useSyncExternalStore(abonner, lireTheme, () => 'systeme' as Theme);
export const useModeSombre = () => useSyncExternalStore(abonner, modeSombre, () => false);
