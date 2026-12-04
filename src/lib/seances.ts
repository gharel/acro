// Séances types (spec 028) et échauffement court (spec 025), construits à partir de la bibliothèque.
import type { Entree } from '@/data/types';
import type { Etape } from '@/db/db';
import { generateur } from './hasard';

export type TypeSeance = 'solaire' | 'lunaire' | 'mixte' | 'echauffement';
export const TYPES_SEANCE: TypeSeance[] = ['solaire', 'lunaire', 'mixte'];

const melanger = <T,>(l: T[], hasard: () => number) => l.map((x) => [hasard(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const decrites = (l: Entree[]) => l.filter((e) => e.statut === 'decrite');

export function echauffement(tout: Entree[], graine: number): Etape[] {
  const hasard = generateur(graine);
  const ex = decrites(tout.filter((e) => e.type === 'exercice' && !e.inversion));
  return ['Poignets', 'Épaules', 'Hanches', 'Gainage', 'Colonne'].flatMap((f) => {
    const l = melanger(ex.filter((e) => e.famille === f), hasard);
    return l.length ? [{ cle: l[0].id, duree: 40 }] : [];
  });
}

function partieSolaire(tout: Entree[], hasard: () => number, avecCalme: boolean): Etape[] {
  const figures = decrites(tout.filter((e) => e.type === 'figure' && e.pratique !== 'lunaire' && !e.inversion && (e.niveau?.n ?? 9) <= 2));
  const avecPicto = melanger(figures.filter((e) => e.picto), hasard);
  const autres = melanger(figures.filter((e) => !e.picto), hasard);
  const choix = [...avecPicto, ...autres].slice(0, 5);
  const machine = melanger(tout.filter((e) => e.type === 'machine' && (e.suite?.length ?? 0) >= 3 && (e.niveau?.n ?? 9) <= 3), hasard)[0];
  const calme = tout.find((e) => e.id === 'massage-final-rest-savasana');
  return [
    ...echauffement(tout, Math.floor(hasard() * 1e6)).slice(0, 3),
    ...choix.map((e) => ({ cle: e.id, duree: 30 })),
    ...(machine ? [{ cle: machine.id, duree: 90 }] : []),
    ...(avecCalme && calme ? [{ cle: calme.id, duree: 60 }] : []),
  ];
}

function partieLunaire(tout: Entree[], hasard: () => number): Etape[] {
  const respiration = tout.find((e) => e.id === 'notion-breath');
  const vols = melanger(decrites(tout.filter((e) => e.type === 'figure' && e.famille === 'Vol thérapeutique' && (e.niveau?.n ?? 9) <= 3)), hasard).slice(0, 4);
  const massages = melanger(tout.filter((e) => e.type === 'massage' && e.famille === 'Technique' && !e.inversion && e.id !== 'massage-final-rest-savasana'), hasard).slice(0, 3);
  const repos = tout.find((e) => e.id === 'massage-final-rest-savasana');
  return [
    ...(respiration ? [{ cle: respiration.id, duree: 60 }] : []),
    ...vols.map((e) => ({ cle: e.id, duree: 60 })),
    ...massages.map((e) => ({ cle: e.id, duree: 90 })),
    ...(repos ? [{ cle: repos.id, duree: 120 }] : []),
  ];
}

export function seance(type: TypeSeance, tout: Entree[], graine: number): Etape[] {
  const hasard = generateur(graine);
  if (type === 'echauffement') return echauffement(tout, graine);
  if (type === 'solaire') return partieSolaire(tout, hasard, true);
  if (type === 'lunaire') return partieLunaire(tout, hasard);
  return [...partieSolaire(tout, hasard, false), ...partieLunaire(tout, hasard)];
}
