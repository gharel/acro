// Chargement de la bibliothèque par tranches (spec 021) : chaque groupe est un fichier chargé à la demande.
import { useEffect, useState } from 'react';
import { Graphe, type DonneesGraphe } from '@/lib/graphe';
import { ajoutsGraphe, estPerso, prochainNumero, versEntree, type FigurePerso } from '@/lib/figuresPerso';
import { plat, type Cherchable } from '@/lib/texte';
import type { Entree, Groupe, Illustration, Picto, Terme } from './types';
import type { Pose } from '@/lib/pose';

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
    ...(e.numero ? { num: String(e.numero) } : {}),
  };
  parId.set(e.id, x);
  return x;
}

export function chargerGroupe(g: Groupe): Promise<EntreeIndexee[]> {
  if (!cache.has(g))
    cache.set(
      g,
      CHARGEURS[g]().then((m) => (m.default as Entree[]).map(indexer)),
    );
  return cache.get(g)!;
}

/** Figures personnelles (spec 003), lues à chaque appel : elles changent avec les données de la personne. */
let persosConnus: string[] = [];
export async function chargerFiguresPerso(): Promise<FigurePerso[]> {
  const { db } = await import('@/db/db');
  return db.figuresPerso.orderBy('modifie').reverse().toArray();
}
export async function chargerPersos(): Promise<EntreeIndexee[]> {
  const figures = await chargerFiguresPerso();
  // Figures créées avant les numéros : dans l’ordre de création, à la suite des numéros déjà pris.
  const sans = figures.filter((f) => !f.numero).sort((a, b) => a.cree - b.cree);
  if (sans.length) {
    const { db } = await import('@/db/db');
    let n = prochainNumero(figures);
    for (const f of sans) {
      f.numero = n++;
      await db.figuresPerso.update(f.id, { numero: f.numero });
    }
  }
  for (const k of persosConnus) parId.delete(k);
  persosConnus = figures.map((f) => f.id);
  return figures.map((f) => indexer(versEntree(f)));
}

export const chargerTout = () => Promise.all([...TOUS_GROUPES.map(chargerGroupe), chargerPersos()]).then((l) => l.flat());
export const entree = (id: string) => parId.get(id);

/** Groupe d’une entrée d’après son identifiant (préfixe), pour charger le bon fichier. */
export function groupeDeId(id: string): Groupe {
  if (id.startsWith('fig-')) return 'figures';
  if (id.startsWith('ex-')) return 'exercices';
  if (/^(role|forme|notion|pratique|massage)-/.test(id)) return 'bases';
  return 'mouvements';
}

export async function chargerEntree(id: string): Promise<EntreeIndexee | undefined> {
  if (estPerso(id)) await Promise.all([chargerGroupe('figures'), chargerPersos()]);
  else await chargerGroupe(groupeDeId(id));
  return parId.get(id);
}

let graphe: Promise<Graphe> | null = null;
export const chargerGraphe = () => (graphe ??= import('./gen/graphe.json').then((m) => new Graphe(m.default as DonneesGraphe)));

let pictos: Promise<Record<string, Picto>> | null = null;
export const chargerPictos = () => (pictos ??= import('./gen/pictos.json').then((m) => m.default as Record<string, Picto>));

let poses: Promise<Record<string, Pose>> | null = null;
/** Poses des figures (spec 006) : animation des transitions, éditeur, planche. */
export const chargerPoses = () => (poses ??= import('./gen/poses.json').then((m) => m.default as unknown as Record<string, Pose>));

let illustrations: Promise<Record<string, Illustration>> | null = null;
export const chargerIllustrations = () => (illustrations ??= import('./gen/illustrations.json').then((m) => m.default as Record<string, Illustration>));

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

/** Les figures personnelles suivent le groupe des figures, partout où il est chargé. */
export const useGroupes = (groupes: Groupe[]) =>
  useCharge(() => Promise.all([...groupes.map(chargerGroupe), ...(groupes.includes('figures') ? [chargerPersos()] : [])]).then((l) => l.flat()), [groupes.join()]);

/** Graphe de la bibliothèque, complété des passages des figures personnelles. */
export async function chargerGrapheComplet(): Promise<Graphe> {
  const [g, figures] = await Promise.all([chargerGraphe(), chargerFiguresPerso()]);
  if (!figures.length) return g;
  await chargerPersos();
  const a = ajoutsGraphe(figures, g.noeuds);
  return new Graphe({ noeuds: [...g.noeuds.values(), ...a.noeuds], passages: [...g.passages, ...a.passages] });
}
export const useGraphe = () => useCharge(chargerGrapheComplet);
export const usePictos = () => useCharge(chargerPictos);
export const usePoses = () => useCharge(chargerPoses);
export const useIllustrations = () => useCharge(chargerIllustrations);
export const useLexique = () => useCharge(chargerLexique);
