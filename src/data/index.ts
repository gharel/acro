// Chargement de la bibliothèque par tranches (spec 021) : chaque groupe est un fichier chargé à la demande.
import { useEffect, useState } from 'react';
import { Graphe, type DonneesGraphe } from '@/lib/graphe';
import { plat, type Cherchable } from '@/lib/texte';
import type { Entree, Groupe, Illustration, Picto, Terme } from './types';

export * from './types';

const CHARGEURS: Record<Groupe, () => Promise<{ default: unknown }>> = {
  figures: () => import('./gen/figures.json'),
  mouvements: () => import('./gen/mouvements.json'),
  exercices: () => import('./gen/exercices.json'),
  bases: () => import('./gen/bases.json'),
};
export const TOUS_GROUPES: Groupe[] = ['bases', 'figures', 'mouvements', 'exercices'];

export interface EntreeIndexee extends Entree {
  _c: Cherchable;
}

const cache = new Map<Groupe, Promise<EntreeIndexee[]>>();
const parId = new Map<string, EntreeIndexee>();

function indexer(e: Entree): EntreeIndexee {
  const x = e as EntreeIndexee;
  x._c = {
    noms: [plat(e.en), plat(e.fr)].filter(Boolean),
    alias: e.alias.map(plat),
    texte: plat([e.description.fr, e.description.en, e.famille, e.prise, ...(e.suite ?? []), e.de, e.vers].join(' ')),
  };
  parId.set(e.id, x);
  return x;
}

export function chargerGroupe(g: Groupe): Promise<EntreeIndexee[]> {
  if (!cache.has(g)) cache.set(g, CHARGEURS[g]().then((m) => (m.default as Entree[]).map(indexer)));
  return cache.get(g)!;
}

export const chargerTout = () => Promise.all(TOUS_GROUPES.map(chargerGroupe)).then((l) => l.flat());
export const entree = (id: string) => parId.get(id);

/** Groupe d’une entrée d’après son identifiant (préfixe), pour charger le bon fichier. */
export function groupeDeId(id: string): Groupe {
  if (id.startsWith('fig-')) return 'figures';
  if (id.startsWith('ex-')) return 'exercices';
  if (/^(role|forme|notion|pratique|massage)-/.test(id)) return 'bases';
  return 'mouvements';
}

export async function chargerEntree(id: string): Promise<EntreeIndexee | undefined> {
  await chargerGroupe(groupeDeId(id));
  return parId.get(id);
}

let graphe: Promise<Graphe> | null = null;
export const chargerGraphe = () => (graphe ??= import('./gen/graphe.json').then((m) => new Graphe(m.default as DonneesGraphe)));

let pictos: Promise<Record<string, Picto>> | null = null;
export const chargerPictos = () => (pictos ??= import('./gen/pictos.json').then((m) => m.default as Record<string, Picto>));

let illustrations: Promise<Record<string, Illustration>> | null = null;
export const chargerIllustrations = () =>
  (illustrations ??= import('./gen/illustrations.json').then((m) => m.default as Record<string, Illustration>));

let lexique: Promise<Terme[]> | null = null;
export const chargerLexique = () => (lexique ??= import('./gen/lexique.json').then((m) => m.default as Terme[]));

/** Hook générique : valeur d’une promesse, null tant qu’elle n’est pas résolue. */
export function useCharge<T>(charger: () => Promise<T>, deps: unknown[] = []): T | null {
  const [v, setV] = useState<T | null>(null);
  useEffect(() => {
    let actif = true;
    charger().then((r) => actif && setV(() => r));
    return () => {
      actif = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return v;
}

export const useGroupes = (groupes: Groupe[]) =>
  useCharge(() => Promise.all(groupes.map(chargerGroupe)).then((l) => l.flat()), [groupes.join()]);
export const useGraphe = () => useCharge(chargerGraphe);
export const usePictos = () => useCharge(chargerPictos);
export const useIllustrations = () => useCharge(chargerIllustrations);
export const useLexique = () => useCharge(chargerLexique);
