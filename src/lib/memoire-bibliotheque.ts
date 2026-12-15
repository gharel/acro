/** Mémoire de la bibliothèque pour la session : filtres, nombre de cartes chargées et défilement, retrouvés au retour d’une fiche. */
export interface MemoireBibliotheque {
  params: string;
  y: number;
  montres: number;
}

const CLE = 'acro:bibliotheque';

export function lireMemoire(): MemoireBibliotheque | null {
  try {
    const m = JSON.parse(sessionStorage.getItem(CLE) ?? 'null') as MemoireBibliotheque | null;
    return m && typeof m.params === 'string' && typeof m.y === 'number' && typeof m.montres === 'number' ? m : null;
  } catch {
    return null;
  }
}

export function ecrireMemoire(m: MemoireBibliotheque) {
  try {
    sessionStorage.setItem(CLE, JSON.stringify(m));
  } catch {
    /* stockage plein ou refusé */
  }
}

/** Lien vers la bibliothèque avec les derniers filtres, depuis un autre écran. */
export function lienBibliotheque(pathname: string): string {
  if (pathname === '/bibliotheque') return '/bibliotheque';
  const m = lireMemoire();
  return m?.params ? `/bibliotheque?${m.params}` : '/bibliotheque';
}
