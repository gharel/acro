// Amplitudes des articulations (spec 035) : angle de chaque segment par rapport à son parent, mesuré du côté du ventre
// (k), et bornes d’un corps souple de pratiquant (larges : grands écarts, ponts, bras tendus au-dessus de la tête).
// Flexion positive : genou et coude pliés, hanche et épaule vers l’avant, tête penchée vers le ventre.
import { ang, dirMain, dirPied, placer, type Membre, type Personne } from './pose.ts';

export type Jointure = `hanche${0 | 1}` | `genou${0 | 1}` | `cheville${0 | 1}` | `epaule${0 | 1}` | `coude${0 | 1}` | `poignet${0 | 1}` | 'cou';

/** Bornes en degrés [min, max]. Cheville : angle entre tibia et pied (90 : pied fléchi, petit : pointé). */
export const LIMITES = {
  hanche: [-100, 175],
  genou: [-5, 165],
  cheville: [10, 115],
  epaule: [-80, 200],
  coude: [-10, 160],
  poignet: [-95, 95],
  cou: [-75, 65],
} as const satisfies Record<string, readonly [number, number]>;

const norm = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;
const arrondi = (n: number) => Math.round(n * 100) / 100;
const genre = (j: Jointure) => j.replace(/\d$/, '') as keyof typeof LIMITES;

interface Axes {
  /** Direction « vers le bas » du bas du dos (bassin) et du haut du dos (épaules). */
  bas: number;
  haut: number;
  /** Direction du haut du dos, du bassin vers les épaules. */
  dos: number;
}
function axes(p: Personne): Axes {
  const q = placer(p);
  const dos = ang(q.taille, q.epaules);
  return { bas: ang(q.taille, q.hanche), haut: dos + 180, dos };
}

/** Angle d’une jointure (flexion positive), ou null quand il n’est pas réglé (pied ou main sans angle propre). */
export function angleDe(p: Personne, j: Jointure): number | null {
  // Vue de face : les membres s’écartent sur le côté, ces angles ne se mesurent pas.
  if (p.face) return null;
  const k = p.k ?? 1;
  const ax = axes(p);
  const i = Number(j.slice(-1));
  const a360 = (f: number, min: number) => (f < min ? f + 360 : f);
  switch (genre(j)) {
    case 'hanche':
      return p.jambes[i] ? -k * norm(p.jambes[i].a - ax.bas) : null;
    case 'genou':
      return p.jambes[i] ? a360(k * norm(p.jambes[i].b - p.jambes[i].a), -90) : null;
    case 'cheville': {
      const m = p.jambes[i];
      if (!m || m.c === undefined) return null;
      const q = placer(p);
      return k * norm(ang(q.genoux[i], q.pieds[i]) - dirPied(p, i, q.genoux[i], q.pieds[i])!);
    }
    case 'epaule':
      return p.bras[i] ? a360(-k * norm(p.bras[i].a - ax.haut), LIMITES.epaule[0]) : null;
    case 'coude':
      return p.bras[i] ? a360(-k * norm(p.bras[i].b - p.bras[i].a), -90) : null;
    case 'poignet': {
      const m = p.bras[i];
      if (!m || m.c === undefined) return null;
      const q = placer(p);
      return norm(dirMain(p, i, q.coudes[i], q.mains[i]) - m.b);
    }
    case 'cou':
      return k * norm(p.tete - ax.dos);
  }
}

export const JOINTURES = (p: Personne): Jointure[] => [
  ...p.jambes.flatMap((_, i) => [`hanche${i}`, `genou${i}`, `cheville${i}`] as Jointure[]),
  ...p.bras.flatMap((_, i) => [`epaule${i}`, `coude${i}`, `poignet${i}`] as Jointure[]),
  'cou',
];

/** Jointures hors de leurs bornes, avec leur angle. */
export function horsLimites(p: Personne): { j: Jointure; angle: number }[] {
  return JOINTURES(p).flatMap((j) => {
    const v = angleDe(p, j);
    if (v === null) return [];
    const [min, max] = LIMITES[genre(j)];
    return v < min - 0.5 || v > max + 0.5 ? [{ j, angle: Math.round(v) }] : [];
  });
}

/** Tourne un membre à partir d’un de ses segments : la suite (et l’angle propre du bout) suit. */
function tournerMembre(m: Membre, depuis: 'a' | 'b' | 'c', d: number): Membre {
  const r = { ...m };
  if (depuis === 'a') r.a = arrondi(m.a + d);
  if (depuis !== 'c') r.b = arrondi(m.b + d);
  if (m.c !== undefined) r.c = arrondi(m.c + d);
  return r;
}

/** Ramène une jointure dans ses bornes ; les segments qui en dépendent suivent. */
export function bornerJointure(p: Personne, j: Jointure): Personne {
  const v = angleDe(p, j);
  if (v === null) return p;
  const [min, max] = LIMITES[genre(j)];
  const cible = Math.min(max, Math.max(min, v));
  if (Math.abs(cible - v) < 0.01) return p;
  const k = p.k ?? 1;
  const i = Number(j.slice(-1));
  const ecart = cible - v;
  const q = structuredClone(p);
  switch (genre(j)) {
    case 'hanche':
      q.jambes[i] = tournerMembre(p.jambes[i], 'a', -k * ecart);
      break;
    case 'genou':
      q.jambes[i] = tournerMembre(p.jambes[i], 'b', k * ecart);
      break;
    case 'cheville':
      q.jambes[i] = tournerMembre(p.jambes[i], 'c', -k * ecart);
      break;
    case 'epaule':
      q.bras[i] = tournerMembre(p.bras[i], 'a', -k * ecart);
      break;
    case 'coude':
      q.bras[i] = tournerMembre(p.bras[i], 'b', -k * ecart);
      break;
    case 'poignet':
      q.bras[i] = tournerMembre(p.bras[i], 'c', ecart);
      break;
    case 'cou':
      q.tete = arrondi(p.tete + k * ecart);
      break;
  }
  return q;
}

/** Jointure ramenée dans ses bornes par un geste, avec l’angle atteint (la borne, arrondie). */
export interface Butee {
  j: Jointure;
  angle: number;
}

/**
 * Bornes appliquées après un geste de l’éditeur : seules les jointures que le geste a changées sont ramenées dans
 * leurs bornes, du tronc vers les extrémités (une pose de la bibliothèque déjà hors bornes ne saute pas ailleurs).
 * Rend aussi les butées, pour dire au geste où il s’est arrêté.
 */
export function bornerDetail(avant: Personne, apres: Personne): { personne: Personne; butees: Butee[] } {
  let q = apres;
  const butees: Butee[] = [];
  for (const j of JOINTURES(apres)) {
    const v0 = angleDe(avant, j);
    const v1 = angleDe(q, j);
    if (v1 === null || (v0 !== null && Math.abs(norm(v1 - v0)) < 0.01)) continue;
    const r = bornerJointure(q, j);
    if (r !== q) butees.push({ j, angle: Math.round(angleDe(r, j) ?? v1) });
    q = r;
  }
  return { personne: q, butees };
}

export const borner = (avant: Personne, apres: Personne): Personne => bornerDetail(avant, apres).personne;

/** « Ramener dans l’amplitude » : chaque jointure au-delà de ses bornes y revient, les segments qui en dépendent suivent. */
export function ramenerDansAmplitude(p: Personne): Personne {
  return horsLimites(p).reduce((q, h) => bornerJointure(q, h.j), p);
}
