// Poses des figures (spec 006, ADR 0002) : une personne est un bassin, l’angle du tronc et de la tête, et deux angles
// absolus par membre (0 = droite, 90 = bas, en degrés). Les longueurs des segments ne sont jamais stockées : la
// cinématique directe les conserve par construction, ce qui rend l’éditeur et l’animation sûrs.
// Module sans dépendance (importé aussi par scripts/donnees.mjs sous Node) : imports relatifs seulement.

import { miroirObjet, objetValide, VUES, type Objet, type Vue } from './objets.ts';

export type Pt = [number, number];
export type Role = 'base' | 'voltige' | 'parade';
export type Pieds = 'flex' | 'pointe' | 'face' | number;
export interface Membre {
  a: number;
  b: number;
  /** Angle absolu du pied (depuis la cheville) ou de la main (depuis le poignet), spec 035 ; absent : déduit du tibia ou de l’avant-bras. */
  c?: number;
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
  /** Tête tournée (spec 035) : -1 regarde vers le dos, absent ou 1 vers le ventre. */
  regard?: 1 | -1;
  /** Tronc et cou raccourcis (0,15 à 1), pour un corps couché vu depuis sa tête : le tronc fuit vers le fond. */
  raccourci?: number;
  /** Courbure du dos en degrés (spec 033) : positive cambrée, négative dos rond, absente ou 0 droit. Le tronc se plie en deux segments égaux. */
  dos?: number;
}
/** Partie d’une personne qu’on peut dessiner à part (spec 035) ; jambe0, bras0 : premier membre. */
export type Partie = 'tete' | 'jambe0' | 'jambe1' | 'bras0' | 'bras1';
export type Couche = number | `${Partie}:${number}`;
export const PARTIE_COUCHE = /^(tete|jambe[01]|bras[01]):(\d+)$/;
export interface Pose {
  personnes: Personne[];
  /** Hauteur du sol, ou absent pour une figure sans sol. */
  sol?: number;
  /** Ordre de dessin, du dessous vers le dessus ; « tete:i », « bras0:i »… dessinent à part une partie de la personne i. */
  couches?: Couche[];
  /** Vue du schéma (spec 036) : profil par défaut. */
  vue?: Vue;
  /** Équipements (spec 036) : tapis, mur, bloc, chaise, sangle, coussin. */
  objets?: Objet[];
  /** Sol de la vue de profil, gardé pendant la vue de dessus (spec 036). */
  solProfil?: number;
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
  /** Milieu du dos, où le tronc se plie. */
  taille: Pt;
  epaules: Pt;
  tete: Pt;
  hanches: Pt[];
  epaulesMembres: Pt[];
  genoux: Pt[];
  pieds: Pt[];
  coudes: Pt[];
  mains: Pt[];
  /** Pointe de chaque pied et bout de chaque main (spec 035). */
  orteils: Pt[];
  doigts: Pt[];
}

/** Direction du pied i (depuis la cheville), ou null pour un pied vu de face sans angle propre. */
export function dirPied(p: Personne, i: number, genou: Pt, cheville: Pt): number | null {
  const c = p.jambes[i]?.c;
  if (c !== undefined) return c;
  const tibia = ang(genou, cheville);
  const k = p.k ?? 1;
  if (typeof p.pieds === 'number') return p.pieds;
  if (p.pieds === 'flex') return tibia - 90 * k;
  if (p.pieds === 'face') return null;
  return tibia - 22 * k;
}

/** Direction de la main i (depuis le poignet). */
export const dirMain = (p: Personne, i: number, coude: Pt, poignet: Pt) => p.bras[i]?.c ?? ang(coude, poignet);

/** Position de chaque articulation d’une personne. */
export function placer(p: Personne): Points {
  const hanche = p.hanche;
  const demi = ((p.k ?? 1) * (p.dos ?? 0)) / 2;
  const r = p.raccourci ?? 1;
  const taille = at(hanche, p.tronc + demi, (r * L.tronc) / 2);
  const epaules = at(taille, p.tronc - demi, (r * L.tronc) / 2);
  const tete = at(epaules, p.tete, r * L.cou);
  const n = p.tronc + 90;
  const cote = (i: number) => (i ? 1 : -1);
  const hanches = p.jambes.map((_, i) => (p.face ? at(hanche, n, cote(i) * ECART_HANCHES) : hanche));
  const epaulesMembres = p.bras.map((_, i) => (p.face ? at(epaules, n, cote(i) * ECART_EPAULES) : epaules));
  const genoux = p.jambes.map((j, i) => at(hanches[i], j.a, L.cuisse));
  const pieds = p.jambes.map((j, i) => at(genoux[i], j.b, L.tibia));
  const coudes = p.bras.map((b, i) => at(epaulesMembres[i], b.a, L.bras));
  const mains = p.bras.map((b, i) => at(coudes[i], b.b, L.avantBras));
  const orteils = pieds.map((F, i) => {
    const d = dirPied(p, i, genoux[i], F);
    return d === null ? at(F, ang(genoux[i], F), 3) : at(F, d, 6.2);
  });
  const doigts = mains.map((M, i) => at(M, dirMain(p, i, coudes[i], M), 4.6));
  return { hanche, taille, epaules, tete, hanches, epaulesMembres, genoux, pieds, coudes, mains, orteils, doigts };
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

export type Articulation =
  | 'hanche'
  | 'taille'
  | 'epaules'
  | 'tete'
  | `genou${0 | 1}`
  | `pied${0 | 1}`
  | `orteils${0 | 1}`
  | `coude${0 | 1}`
  | `main${0 | 1}`
  | `doigts${0 | 1}`;

/** Articulations qu’on peut déplacer dans l’éditeur, pour une personne. */
export function articulations(p: Personne): Articulation[] {
  const l: Articulation[] = ['hanche', 'taille', 'epaules', 'tete'];
  p.jambes.forEach((_, i) => l.push(`genou${i as 0 | 1}`, `pied${i as 0 | 1}`, `orteils${i as 0 | 1}`));
  p.bras.forEach((_, i) => l.push(`coude${i as 0 | 1}`, `main${i as 0 | 1}`, `doigts${i as 0 | 1}`));
  return l;
}

export function pointDe(pts: Points, a: Articulation): Pt {
  if (a === 'hanche') return pts.hanche;
  if (a === 'taille') return pts.taille;
  if (a === 'epaules') return pts.epaules;
  if (a === 'tete') return pts.tete;
  const i = Number(a.slice(-1));
  if (a.startsWith('genou')) return pts.genoux[i];
  if (a.startsWith('pied')) return pts.pieds[i];
  if (a.startsWith('coude')) return pts.coudes[i];
  if (a.startsWith('orteils')) return pts.orteils[i];
  if (a.startsWith('doigts')) return pts.doigts[i];
  return pts.mains[i];
}

/**
 * Déplace une articulation vers un point, en gardant les longueurs : le bassin déplace toute la personne, les épaules
 * et la tête tournent, un genou ou un coude tourne le segment du haut (celui du bas suit), un pied ou une main passe
 * par la cinématique inverse en gardant le sens du pli.
 */
export function deplacer(p: Personne, a: Articulation, vers: Pt): Personne {
  return garderBouts(p, deplacerSeul(p, a, vers));
}

/** Un pied ou une main qui a son angle propre tourne avec son tibia ou son avant-bras. */
export function garderBouts(avant: Personne, apres: Personne): Personne {
  const suivre = (m: Membre, i: number, liste: Membre[]) => (m.c === undefined || !liste[i] ? m : { ...m, c: arrondi(m.c + (m.b - liste[i].b)) });
  return { ...apres, jambes: apres.jambes.map((m, i) => suivre(m, i, avant.jambes)), bras: apres.bras.map((m, i) => suivre(m, i, avant.bras)) };
}

function deplacerSeul(p: Personne, a: Articulation, vers: Pt): Personne {
  const pts = placer(p);
  const q = structuredClone(p);
  if (a === 'hanche') {
    q.hanche = [arrondi(vers[0]), arrondi(vers[1])];
    return q;
  }
  if (a === 'taille') {
    // Le bas du dos suit le point : la courbure est le double de l’écart entre ce segment et l’axe du tronc.
    const ecart = ((((ang(pts.hanche, vers) - p.tronc) % 360) + 540) % 360) - 180;
    const dos = Math.max(-120, Math.min(120, 2 * (p.k ?? 1) * ecart));
    q.dos = arrondi(dos);
    if (!q.dos) delete q.dos;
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
  if (a.startsWith('orteils')) {
    q.jambes[i] = { ...q.jambes[i], c: arrondi(ang(pts.pieds[i], vers)) };
    return q;
  }
  if (a.startsWith('doigts')) {
    q.bras[i] = { ...q.bras[i], c: arrondi(ang(pts.mains[i], vers)) };
    return q;
  }
  const jambe = a.startsWith('genou') || a.startsWith('pied');
  const membres = jambe ? q.jambes : q.bras;
  const racine = jambe ? pts.hanches[i] : pts.epaulesMembres[i];
  const m = membres[i];
  if (a.startsWith('genou') || a.startsWith('coude')) {
    const nouvel = arrondi(ang(racine, vers));
    membres[i] = { ...m, a: nouvel, b: arrondi(m.b + (nouvel - m.a)) };
    return q;
  }
  const [l1, l2] = jambe ? [L.cuisse, L.tibia] : [L.bras, L.avantBras];
  const milieu = jambe ? pts.genoux[i] : pts.coudes[i];
  const bout = jambe ? pts.pieds[i] : pts.mains[i];
  membres[i] = { ...atteindre(racine, vers, l1, l2, pliDe(racine, milieu, bout)), ...(m.c !== undefined ? { c: m.c } : {}) };
  return q;
}

/** Points d’accroche des autres personnes, pour l’aimantation (pieds sur hanches, mains dans mains…). */
export function accroches(pose: Pose, sauf: number): Pt[] {
  return pose.personnes.flatMap((p, i) => {
    if (i === sauf) return [];
    const pts = placer(p);
    return [pts.hanche, pts.taille, pts.epaules, ...pts.genoux, ...pts.pieds, ...pts.mains, ...pts.coudes];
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

/** Schéma de départ d’une figure ou d’une forme sans schéma : la base allongée, jambes vers le haut, la voltige debout à côté. */
export function poseParDefaut(): Pose {
  return {
    sol: 104,
    personnes: [
      { role: 'base', hanche: [56, 94], tronc: 180, tete: 180, k: 1, pieds: 'flex', jambes: [{ a: -90, b: -90 }, { a: -90, b: -90 }], bras: [{ a: 0, b: 0 }, { a: 0, b: 0 }] },
      { role: 'voltige', hanche: [92, 66], tronc: -90, tete: -90, k: -1, pieds: 180, jambes: [{ a: 90, b: 90 }, { a: 90, b: 90 }], bras: [{ a: 90, b: 90 }, { a: 90, b: 90 }] },
    ],
  };
}

/** Bouton « Défaut » de l’éditeur : chaque personne debout, de profil, côte à côte sur le sol ; les équipements restent. */
export function poseDebout(pose: Pose): Pose {
  const sol = pose.solProfil ?? pose.sol ?? 104;
  const x0 = 60 - ((pose.personnes.length - 1) * 28) / 2;
  const personnes = pose.personnes.map(
    (p, i): Personne => ({
      role: p.role,
      hanche: [x0 + i * 28, sol - L.cuisse - L.tibia],
      tronc: -90,
      tete: -90,
      k: 1,
      pieds: 0,
      jambes: [{ a: 90, b: 90 }, { a: 90, b: 90 }],
      bras: [{ a: 90, b: 90 }, { a: 90, b: 90 }],
    }),
  );
  const r: Pose = { ...pose, sol, personnes };
  delete r.couches;
  delete r.vue;
  delete r.solProfil;
  return r;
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
      jambes: p.jambes.map((m) => ({ a: sym(m.a), b: sym(m.b), ...(m.c !== undefined ? { c: sym(m.c) } : {}) })),
      bras: p.bras.map((m) => ({ a: sym(m.a), b: sym(m.b), ...(m.c !== undefined ? { c: sym(m.c) } : {}) })),
      ...(p.k ? { k: (-p.k) as 1 | -1 } : {}),
      ...(typeof p.pieds === 'number' ? { pieds: sym(p.pieds) } : {}),
    })),
    ...(pose.objets ? { objets: pose.objets.map((o) => miroirObjet(o, cx)) } : {}),
  };
}

const fini = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
const finiPt = (p: unknown) => Array.isArray(p) && p.length === 2 && fini(p[0]) && fini(p[1]);
const membreValide = (m: unknown) => !!m && typeof m === 'object' && fini((m as Membre).a) && fini((m as Membre).b) && ((m as Membre).c === undefined || fini((m as Membre).c));

/** Vérifie une pose (données saisies, importées ou reçues par lien) : rien de manquant, aucune valeur invalide. */
export function poseValide(x: unknown): x is Pose {
  if (!x || typeof x !== 'object') return false;
  const p = x as Pose;
  if (!Array.isArray(p.personnes) || p.personnes.length < 1 || p.personnes.length > 5) return false;
  if (p.sol !== undefined && !fini(p.sol)) return false;
  if (p.vue !== undefined && !VUES.includes(p.vue)) return false;
  if (p.solProfil !== undefined && !fini(p.solProfil)) return false;
  if (p.objets !== undefined && (!Array.isArray(p.objets) || p.objets.length > 12 || !p.objets.every(objetValide))) return false;
  for (const q of p.personnes) {
    if (!q || !['base', 'voltige', 'parade'].includes(q.role)) return false;
    if (!finiPt(q.hanche) || Math.abs(q.hanche[0]) > 1000 || Math.abs(q.hanche[1]) > 1000) return false;
    if (!fini(q.tronc) || !fini(q.tete)) return false;
    if (!Array.isArray(q.jambes) || q.jambes.length > 2 || !q.jambes.every(membreValide)) return false;
    if (!Array.isArray(q.bras) || q.bras.length > 2 || !q.bras.every(membreValide)) return false;
    if (q.k !== undefined && q.k !== 1 && q.k !== -1) return false;
    if (q.regard !== undefined && q.regard !== 1 && q.regard !== -1) return false;
    if (q.pieds !== undefined && !['flex', 'pointe', 'face'].includes(q.pieds as string) && !fini(q.pieds)) return false;
    if (q.dos !== undefined && (!fini(q.dos) || Math.abs(q.dos) > 120)) return false;
    if (q.raccourci !== undefined && (!fini(q.raccourci) || q.raccourci < 0.15 || q.raccourci > 1)) return false;
  }
  if (p.couches !== undefined) {
    if (!Array.isArray(p.couches)) return false;
    for (const c of p.couches) {
      const m = typeof c === 'string' ? PARTIE_COUCHE.exec(c) : null;
      const i = typeof c === 'number' ? c : m ? Number(m[2]) : -1;
      if (!Number.isInteger(i) || i < 0 || i >= p.personnes.length) return false;
      if (m && m[1] !== 'tete') {
        const membres = m[1].startsWith('bras') ? p.personnes[i].bras : p.personnes[i].jambes;
        if (Number(m[1].slice(-1)) >= membres.length) return false;
      }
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
      jambes: p.jambes.map((m) => ({ a: arrondi(m.a), b: arrondi(m.b), ...(m.c !== undefined ? { c: arrondi(m.c) } : {}) })),
      bras: p.bras.map((m) => ({ a: arrondi(m.a), b: arrondi(m.b), ...(m.c !== undefined ? { c: arrondi(m.c) } : {}) })),
      ...(p.dos ? { dos: arrondi(p.dos) } : {}),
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

// --- Contacts (spec 031) : un appui doit toucher. Chaque personne est une suite de segments épais (rayons proches
// de ceux du rendu, src/lib/corps.ts) ; l’écart entre deux personnes est la plus petite distance entre leurs surfaces.
type Segment = [Pt, Pt, number];

function segmentsDe(p: Personne): Segment[] {
  const q = placer(p);
  const s: Segment[] = [[q.hanche, q.taille, 5.6], [q.taille, q.epaules, 5.6], [q.epaules, q.tete, 5.5]];
  q.genoux.forEach((g, i) => s.push([q.hanches[i], g, 4.4], [g, q.pieds[i], 2.8]));
  q.coudes.forEach((c, i) => s.push([q.epaulesMembres[i], c, 2.9], [c, q.mains[i], 2.2]));
  return s;
}

function distPointSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return dist(p, [a[0] + t * dx, a[1] + t * dy]);
}

function croisent(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}

const distSegments = (a: Pt, b: Pt, c: Pt, d: Pt) =>
  croisent(a, b, c, d) ? 0 : Math.min(distPointSegment(a, c, d), distPointSegment(b, c, d), distPointSegment(c, a, b), distPointSegment(d, a, b));

/** Plus petit écart entre les surfaces de deux personnes (négatif quand elles se recouvrent). */
export function ecartEntre(x: Personne, y: Personne): number {
  let m = Infinity;
  for (const [a, b, r] of segmentsDe(x)) for (const [c, d, s] of segmentsDe(y)) m = Math.min(m, distSegments(a, b, c, d) - r - s);
  return m;
}

/** Personnes qui ne touchent personne (écart au-delà du seuil) : une pose à deux ou plus doit former un seul groupe. */
export function isolees(pose: Pose, seuil = 1.5): number[] {
  const n = pose.personnes.length;
  if (n < 2) return [];
  const vu = new Set([0]);
  const pile = [0];
  while (pile.length) {
    const i = pile.pop()!;
    for (let j = 0; j < n; j++)
      if (!vu.has(j) && ecartEntre(pose.personnes[i], pose.personnes[j]) <= seuil) {
        vu.add(j);
        pile.push(j);
      }
  }
  return [...Array(n).keys()].filter((i) => !vu.has(i));
}

/** Écart moyen entre les articulations de deux poses (mêmes personnes dans le même ordre), ou Infinity si elles ne se comparent pas. */
export function ecartPoses(x: Pose, y: Pose): number {
  if (x.personnes.length !== y.personnes.length) return Infinity;
  let somme = 0,
    n = 0;
  x.personnes.forEach((p, i) => {
    const q = y.personnes[i];
    if (p.role !== q.role || p.jambes.length !== q.jambes.length || p.bras.length !== q.bras.length) {
      somme = Infinity;
      return;
    }
    const a = placer(p),
      b = placer(q);
    const pa = [a.hanche, a.epaules, a.tete, ...a.genoux, ...a.pieds, ...a.coudes, ...a.mains];
    const pb = [b.hanche, b.epaules, b.tete, ...b.genoux, ...b.pieds, ...b.coudes, ...b.mains];
    pa.forEach((pt, k) => {
      somme += dist(pt, pb[k]);
      n++;
    });
  });
  return n ? somme / n : Infinity;
}

// --- Contacts par partie du corps (spec 034) : quelle partie de la base touche quelle partie de la voltige, d’après le
// schéma. Chaque personne est découpée en zones nommées comme les prises de la bibliothèque (« pieds », « hanches »…).
type Zone = [string, Pt, Pt, number];
const entre = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function zonesDe(p: Personne): Zone[] {
  const q = placer(p);
  const z: Zone[] = [
    ['hanches', q.hanche, entre(q.hanche, q.taille, 0.6), 5.8],
    ['dos', entre(q.hanche, q.taille, 0.6), entre(q.taille, q.epaules, 0.6), 5.4],
    ['épaules', entre(q.taille, q.epaules, 0.6), q.epaules, 5.8],
    ['tête', q.epaules, q.tete, 5.5],
  ];
  q.genoux.forEach((g, i) => {
    const pied = q.pieds[i];
    z.push(['cuisses', q.hanches[i], entre(q.hanches[i], g, 0.8), 4.6], ['genoux', entre(q.hanches[i], g, 0.8), entre(g, pied, 0.2), 3.8]);
    z.push(['tibias', entre(g, pied, 0.2), entre(g, pied, 0.85), 3.2], ['pieds', entre(g, pied, 0.85), at(pied, ang(g, pied), 3), 2.8]);
  });
  q.coudes.forEach((c, i) => {
    const main = q.mains[i];
    z.push(['bras', q.epaulesMembres[i], entre(q.epaulesMembres[i], c, 0.8), 3], ['coudes', entre(q.epaulesMembres[i], c, 0.8), entre(c, main, 0.2), 2.6]);
    z.push(['avant-bras', entre(c, main, 0.2), entre(c, main, 0.75), 2.3], ['mains', entre(c, main, 0.75), at(main, ang(c, main), 3.5), 2.4]);
  });
  return z;
}

/** Contacts « partie de la base-partie de la voltige » d’une pose (écart des surfaces sous le seuil), triés, sans doublon. */
export function contacts(pose: Pose, seuil = 1.5): string[] {
  const vus = new Set<string>();
  const bases = pose.personnes.filter((p) => p.role === 'base').map(zonesDe);
  const voltiges = pose.personnes.filter((p) => p.role === 'voltige').map(zonesDe);
  for (const b of bases)
    for (const v of voltiges)
      for (const [nb, a1, a2, r1] of b) for (const [nv, b1, b2, r2] of v) if (distSegments(a1, a2, b1, b2) - r1 - r2 <= seuil) vus.add(`${nb}-${nv}`);
  return [...vus].sort((x, y) => x.localeCompare(y, 'fr'));
}
