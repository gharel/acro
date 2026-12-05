// Poses des figures (spec 006, ADR 0002) : une personne est un bassin, l’angle du tronc et de la tête, et deux angles
// absolus par membre (0 = droite, 90 = bas, en degrés). Les longueurs des segments ne sont jamais stockées : la
// cinématique directe les conserve par construction, ce qui rend l’éditeur et l’animation sûrs.
// Module sans dépendance (importé aussi par scripts/donnees.mjs sous Node) : imports relatifs seulement.

export type Pt = [number, number];
export type Role = 'base' | 'voltige' | 'parade';
export type Pieds = 'flex' | 'pointe' | 'face' | number;
export interface Membre {
  a: number;
  b: number;
}
export interface Personne {
  role: Role;
  hanche: Pt;
  tronc: number;
  tete: number;
  jambes: Membre[];
  bras: Membre[];
  /** Vue de face : hanches et épaules écartées, pieds vus de face. */
  face?: boolean;
  /** Côté du ventre : +1 ou -1 (sens du pied fléchi ou pointé). */
  k?: 1 | -1;
  pieds?: Pieds;
}
export type Couche = number | `tete:${number}`;
export interface Pose {
  personnes: Personne[];
  /** Hauteur du sol, ou absent pour une figure sans sol. */
  sol?: number;
  /** Ordre de dessin, du dessous vers le dessus ; « tete:i » dessine à part la tête de la personne i. */
  couches?: Couche[];
}

export const L = { tronc: 26, cou: 11, cuisse: 19, tibia: 19, bras: 14, avantBras: 13 } as const;
const ECART_EPAULES = 6.2;
const ECART_HANCHES = 3.6;

const rad = (d: number) => (d * Math.PI) / 180;
export const at = (p: Pt, a: number, l: number): Pt => [p[0] + l * Math.cos(rad(a)), p[1] + l * Math.sin(rad(a))];
export const ang = (a: Pt, b: Pt) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
export const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const arrondi = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export interface Points {
  hanche: Pt;
  epaules: Pt;
  tete: Pt;
  hanches: Pt[];
  epaulesMembres: Pt[];
  genoux: Pt[];
  pieds: Pt[];
  coudes: Pt[];
  mains: Pt[];
}

/** Position de chaque articulation d’une personne. */
export function placer(p: Personne): Points {
  const hanche = p.hanche;
  const epaules = at(hanche, p.tronc, L.tronc);
  const tete = at(epaules, p.tete, L.cou);
  const n = p.tronc + 90;
  const cote = (i: number) => (i ? 1 : -1);
  const hanches = p.jambes.map((_, i) => (p.face ? at(hanche, n, cote(i) * ECART_HANCHES) : hanche));
  const epaulesMembres = p.bras.map((_, i) => (p.face ? at(epaules, n, cote(i) * ECART_EPAULES) : epaules));
  const genoux = p.jambes.map((j, i) => at(hanches[i], j.a, L.cuisse));
  const pieds = p.jambes.map((j, i) => at(genoux[i], j.b, L.tibia));
  const coudes = p.bras.map((b, i) => at(epaulesMembres[i], b.a, L.bras));
  const mains = p.bras.map((b, i) => at(coudes[i], b.b, L.avantBras));
  return { hanche, epaules, tete, hanches, epaulesMembres, genoux, pieds, coudes, mains };
}

/**
 * Cinématique inverse à deux segments : angles qui portent l’extrémité au plus près de la cible.
 * pli = +1 ou -1 choisit de quel côté plie l’articulation du milieu (genou, coude).
 */
export function atteindre(racine: Pt, cible: Pt, l1: number, l2: number, pli: number): Membre {
  const d = Math.max(0.0001, Math.min(dist(racine, cible), l1 + l2 - 0.0001));
  const th = Math.atan2(cible[1] - racine[1], cible[0] - racine[0]);
  const loin = dist(racine, cible) >= l1 + l2 - 0.0001;
  const al = loin ? 0 : Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const milieu = at(racine, ((th + Math.sign(pli || 1) * al) * 180) / Math.PI, l1);
  return { a: arrondi(ang(racine, milieu)), b: arrondi(loin ? ang(racine, cible) : ang(milieu, cible)) };
}

/** Côté dont plie un membre : signe du produit vectoriel (racine → milieu, milieu → bout). */
export function pliDe(racine: Pt, milieu: Pt, bout: Pt): 1 | -1 {
  const c = (milieu[0] - racine[0]) * (bout[1] - milieu[1]) - (milieu[1] - racine[1]) * (bout[0] - milieu[0]);
  return c < 0 ? 1 : -1;
}

export type Articulation = 'hanche' | 'epaules' | 'tete' | `genou${0 | 1}` | `pied${0 | 1}` | `coude${0 | 1}` | `main${0 | 1}`;

/** Articulations qu’on peut déplacer dans l’éditeur, pour une personne. */
export function articulations(p: Personne): Articulation[] {
  const l: Articulation[] = ['hanche', 'epaules', 'tete'];
  p.jambes.forEach((_, i) => l.push(`genou${i as 0 | 1}`, `pied${i as 0 | 1}`));
  p.bras.forEach((_, i) => l.push(`coude${i as 0 | 1}`, `main${i as 0 | 1}`));
  return l;
}

export function pointDe(pts: Points, a: Articulation): Pt {
  if (a === 'hanche') return pts.hanche;
  if (a === 'epaules') return pts.epaules;
  if (a === 'tete') return pts.tete;
  const i = Number(a.slice(-1));
  if (a.startsWith('genou')) return pts.genoux[i];
  if (a.startsWith('pied')) return pts.pieds[i];
  if (a.startsWith('coude')) return pts.coudes[i];
  return pts.mains[i];
}

/**
 * Déplace une articulation vers un point, en gardant les longueurs : le bassin déplace toute la personne, les épaules
 * et la tête tournent, un genou ou un coude tourne le segment du haut (celui du bas suit), un pied ou une main passe
 * par la cinématique inverse en gardant le sens du pli.
 */
export function deplacer(p: Personne, a: Articulation, vers: Pt): Personne {
  const pts = placer(p);
  const q = structuredClone(p);
  if (a === 'hanche') {
    q.hanche = [arrondi(vers[0]), arrondi(vers[1])];
    return q;
  }
  if (a === 'epaules') {
    q.tronc = arrondi(ang(pts.hanche, vers));
    q.tete = arrondi(p.tete + (q.tronc - p.tronc));
    return q;
  }
  if (a === 'tete') {
    q.tete = arrondi(ang(pts.epaules, vers));
    return q;
  }
  const i = Number(a.slice(-1));
  const jambe = a.startsWith('genou') || a.startsWith('pied');
  const membres = jambe ? q.jambes : q.bras;
  const racine = jambe ? pts.hanches[i] : pts.epaulesMembres[i];
  const m = membres[i];
  if (a.startsWith('genou') || a.startsWith('coude')) {
    const nouvel = arrondi(ang(racine, vers));
    membres[i] = { a: nouvel, b: arrondi(m.b + (nouvel - m.a)) };
    return q;
  }
  const [l1, l2] = jambe ? [L.cuisse, L.tibia] : [L.bras, L.avantBras];
  const milieu = jambe ? pts.genoux[i] : pts.coudes[i];
  const bout = jambe ? pts.pieds[i] : pts.mains[i];
  membres[i] = atteindre(racine, vers, l1, l2, pliDe(racine, milieu, bout));
  return q;
}

/** Points d’accroche des autres personnes, pour l’aimantation (pieds sur hanches, mains dans mains…). */
export function accroches(pose: Pose, sauf: number): Pt[] {
  return pose.personnes.flatMap((p, i) => {
    if (i === sauf) return [];
    const pts = placer(p);
    return [pts.hanche, pts.epaules, ...pts.genoux, ...pts.pieds, ...pts.mains, ...pts.coudes];
  });
}

/** Point d’accroche le plus proche à moins de « rayon », ou null. */
export function aimanter(vers: Pt, points: Pt[], rayon = 4): Pt | null {
  let mieux: Pt | null = null;
  let d = rayon;
  for (const q of points) {
    const e = dist(vers, q);
    if (e <= d) {
      mieux = q;
      d = e;
    }
  }
  return mieux;
}

/** Miroir horizontal autour de x = cx. */
export function miroir(pose: Pose, cx = 60): Pose {
  const sym = (a: number) => arrondi(180 - a);
  return {
    ...pose,
    personnes: pose.personnes.map((p) => ({
      ...p,
      hanche: [arrondi(2 * cx - p.hanche[0]), p.hanche[1]],
      tronc: sym(p.tronc),
      tete: sym(p.tete),
      jambes: p.jambes.map((m) => ({ a: sym(m.a), b: sym(m.b) })),
      bras: p.bras.map((m) => ({ a: sym(m.a), b: sym(m.b) })),
      ...(p.k ? { k: (-p.k) as 1 | -1 } : {}),
      ...(typeof p.pieds === 'number' ? { pieds: sym(p.pieds) } : {}),
    })),
  };
}

const fini = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
const finiPt = (p: unknown) => Array.isArray(p) && p.length === 2 && fini(p[0]) && fini(p[1]);
const membreValide = (m: unknown) => !!m && typeof m === 'object' && fini((m as Membre).a) && fini((m as Membre).b);

/** Vérifie une pose (données saisies, importées ou reçues par lien) : rien de manquant, aucune valeur invalide. */
export function poseValide(x: unknown): x is Pose {
  if (!x || typeof x !== 'object') return false;
  const p = x as Pose;
  if (!Array.isArray(p.personnes) || p.personnes.length < 1 || p.personnes.length > 5) return false;
  if (p.sol !== undefined && !fini(p.sol)) return false;
  for (const q of p.personnes) {
    if (!q || !['base', 'voltige', 'parade'].includes(q.role)) return false;
    if (!finiPt(q.hanche) || Math.abs(q.hanche[0]) > 1000 || Math.abs(q.hanche[1]) > 1000) return false;
    if (!fini(q.tronc) || !fini(q.tete)) return false;
    if (!Array.isArray(q.jambes) || q.jambes.length > 2 || !q.jambes.every(membreValide)) return false;
    if (!Array.isArray(q.bras) || q.bras.length > 2 || !q.bras.every(membreValide)) return false;
    if (q.k !== undefined && q.k !== 1 && q.k !== -1) return false;
    if (q.pieds !== undefined && !['flex', 'pointe', 'face'].includes(q.pieds as string) && !fini(q.pieds)) return false;
  }
  if (p.couches !== undefined) {
    if (!Array.isArray(p.couches)) return false;
    for (const c of p.couches) {
      const i = typeof c === 'number' ? c : /^tete:\d+$/.test(c) ? Number(c.slice(5)) : -1;
      if (!Number.isInteger(i) || i < 0 || i >= p.personnes.length) return false;
    }
  }
  return true;
}

/** Arrondit une pose pour la stocker ou la partager (deux décimales). */
export function arrondirPose(pose: Pose): Pose {
  return {
    ...pose,
    ...(pose.sol !== undefined ? { sol: arrondi(pose.sol) } : {}),
    personnes: pose.personnes.map((p) => ({
      ...p,
      hanche: [arrondi(p.hanche[0]), arrondi(p.hanche[1])],
      tronc: arrondi(p.tronc),
      tete: arrondi(p.tete),
      jambes: p.jambes.map((m) => ({ a: arrondi(m.a), b: arrondi(m.b) })),
      bras: p.bras.map((m) => ({ a: arrondi(m.a), b: arrondi(m.b) })),
    })),
  };
}

// --- Saisie des poses (scripts de la bibliothèque) : un membre se donne par ses angles ou par le point qu’il atteint.
export type MembreSaisi = Membre | { vers: Pt; pli?: number };
export interface PersonneSaisie extends Omit<Personne, 'jambes' | 'bras' | 'tronc' | 'tete' | 'hanche'> {
  hanche?: Pt;
  /** Épaules à la place du bassin : le bassin est déduit du tronc. */
  epaules?: Pt;
  tronc: number;
  tete?: number;
  jambes: MembreSaisi[];
  bras: MembreSaisi[];
}

/** Résout une personne saisie : bassin, puis chaque membre par ses angles ou par cinématique inverse. */
export function construire(s: PersonneSaisie): Personne {
  const hanche: Pt = s.hanche ?? at(s.epaules!, s.tronc + 180, L.tronc);
  const base: Personne = { ...s, hanche, tete: s.tete ?? s.tronc, jambes: [], bras: [] };
  delete (base as Partial<PersonneSaisie>).epaules;
  const jambes = s.jambes.length === 1 ? [s.jambes[0], s.jambes[0]] : s.jambes;
  const bras = s.bras.length === 1 ? [s.bras[0], s.bras[0]] : s.bras;
  // Racines (écartées en vue de face) d’une personne provisoire aux bons nombres de membres.
  const prov = placer({ ...base, jambes: jambes.map(() => ({ a: 90, b: 90 })), bras: bras.map(() => ({ a: 90, b: 90 })) });
  base.jambes = jambes.map((m, i) => ('vers' in m ? atteindre(prov.hanches[i], m.vers, L.cuisse, L.tibia, m.pli ?? 1) : { a: m.a, b: m.b }));
  base.bras = bras.map((m, i) => ('vers' in m ? atteindre(prov.epaulesMembres[i], m.vers, L.bras, L.avantBras, m.pli ?? 1) : { a: m.a, b: m.b }));
  return base;
}
