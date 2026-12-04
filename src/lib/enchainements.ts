// Enchaînements (spec 010) : création, copie, libellés des étapes.
import { db, type Enchainement, type Etape } from '@/db/db';
import { entree } from '@/data';
import type { Graphe } from './graphe';

/** Durée de chaque position d’une washing machine jouée telle quelle (secondes). */
export const DUREE_MACHINE = 8;

export const nouvelId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

export async function creer(nom: string, etapes: Etape[], graine?: number): Promise<string> {
  const id = nouvelId();
  const maintenant = Date.now();
  const e: Enchainement = { id, nom, etapes, etiquettes: [], cree: maintenant, modifie: maintenant, joue: 0, ...(graine ? { graine } : {}) };
  await db.enchainements.put(e);
  return id;
}

/** Nom affichable d’une étape : l’entrée de la bibliothèque, sinon la position du graphe. */
export function libelleEtape(cle: string, nom: (e: { en: string; fr: string | null }) => string, graphe?: Graphe | null): string {
  const e = entree(cle);
  if (e) return nom(e);
  const n = graphe?.noeuds.get(cle);
  if (n?.fig) {
    const f = entree(n.fig);
    if (f) return nom(f);
  }
  return n?.nom ?? cle.replace(/^p:/, '');
}

/** Identifiant de fiche d’une étape, s’il y en a une. */
export function ficheEtape(cle: string, graphe?: Graphe | null): string | null {
  if (entree(cle)) return cle;
  return graphe?.noeuds.get(cle)?.fig ?? null;
}

export function dureeTexte(s: number, langue: 'fr' | 'en') {
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  if (langue === 'fr') return m ? `${m}\u00a0min${r ? `\u00a0${String(r).padStart(2, '0')}\u00a0s` : ''}` : `${r}\u00a0s`;
  return m ? `${m} min${r ? ` ${String(r).padStart(2, '0')} s` : ''}` : `${r} s`;
}
