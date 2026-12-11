// Équilibre des schémas (spec 039) : centre de gravité de chaque personne, appuis au sol et entre partenaires, et
// contrôle qu’une figure tient debout. Une figure statique ne tient que si le centre de gravité de ce qui est porté
// tombe à l’aplomb de ce qui le porte : celui de la voltige au-dessus (ou au-dessous, quand elle pend) de ses appuis sur
// la base, celui du groupe au-dessus des appuis au sol. Le dessin est en deux dimensions : seul l’axe horizontal compte.
// Module sans dépendance (importé aussi sous Node) : imports relatifs seulement.
import { at, dirMain, dirPied, dist, placer, type Personne, type Pose, type Pt } from './pose.ts';

/**
 * Masse relative des segments et position de leur centre depuis l’articulation du haut, d’après les tables
 * anthropométriques de Winter (Biomechanics and Motor Control of Human Movement, 4e éd., tableau 4.1).
 */
export const SEGMENTS = {
  tete: 0.081,
  tronc: 0.497,
  bras: { m: 0.028, c: 0.436 },
  avantBras: { m: 0.016, c: 0.43 },
  main: 0.006,
  cuisse: { m: 0.1, c: 0.433 },
  tibia: { m: 0.0465, c: 0.433 },
  pied: 0.0145,
} as const;

const entre = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Centre de gravité d’une personne (un membre absent du dessin compte comme son voisin). */
export function centreDeGravite(p: Personne): Pt {
  const q = placer(p);
  const S = SEGMENTS;
  let x = 0,
    y = 0,
    m = 0;
  const ajoute = (pt: Pt, masse: number) => {
    x += pt[0] * masse;
    y += pt[1] * masse;
    m += masse;
  };
  ajoute(q.tete, S.tete);
  // Tronc courbé : moitié de la masse sur chaque segment.
  ajoute(entre(q.hanche, q.taille, 0.5), S.tronc / 2);
  ajoute(entre(q.taille, q.epaules, 0.5), S.tronc / 2);
  const nj = q.genoux.length,
    nb = q.coudes.length;
  q.genoux.forEach((g, i) => {
    const f = 2 / nj;
    ajoute(entre(q.hanches[i], g, S.cuisse.c), S.cuisse.m * f);
    ajoute(entre(g, q.pieds[i], S.tibia.c), S.tibia.m * f);
    ajoute(entre(q.pieds[i], q.orteils[i], 0.5), S.pied * f);
  });
  q.coudes.forEach((c, i) => {
    const f = 2 / nb;
    ajoute(entre(q.epaulesMembres[i], c, S.bras.c), S.bras.m * f);
    ajoute(entre(c, q.mains[i], S.avantBras.c), S.avantBras.m * f);
    ajoute(entre(q.mains[i], q.doigts[i], 0.5), S.main * f);
  });
  return [x / m, y / m];
}

/** Centre de gravité de plusieurs personnes de même masse. */
export function centreDuGroupe(ps: Personne[]): Pt {
  const c = ps.map(centreDeGravite);
  return [c.reduce((s, p) => s + p[0], 0) / c.length, c.reduce((s, p) => s + p[1], 0) / c.length];
}

/** Volume d’une personne en capsules (rayons proches du rendu, src/lib/corps.ts). */
type Capsule = [Pt, Pt, number];
export function capsules(p: Personne): Capsule[] {
  const q = placer(p);
  const c: Capsule[] = [
    [q.hanche, q.hanche, 6.2],
    [q.hanche, q.taille, 5.2],
    [q.taille, q.epaules, 5.8],
    [q.epaules, q.tete, 2.4],
    [q.tete, q.tete, 5.8],
  ];
  q.genoux.forEach((g, i) => {
    const F = q.pieds[i];
    c.push([q.hanches[i], g, 4.4], [g, entre(g, F, 0.3), 3.8], [entre(g, F, 0.3), F, 2.6]);
    const d = dirPied(p, i, g, F);
    c.push(d === null ? [F, at(F, Math.atan2(F[1] - g[1], F[0] - g[0]) * (180 / Math.PI), 1.5), 2.3] : [F, q.orteils[i], 1.8]);
  });
  q.coudes.forEach((e, i) => {
    const d = dirMain(p, i, e, q.mains[i]);
    c.push([q.epaulesMembres[i], e, 2.9], [e, q.mains[i], 2.2], [at(q.mains[i], d, 2.2), at(q.mains[i], d, 2.2), 2.2]);
  });
  return c;
}

/** Points de la surface du corps, un par unité le long de chaque capsule, avec leur rayon. */
function echantillons(p: Personne): [Pt, number][] {
  return capsules(p).flatMap(([a, b, r]) => {
    const n = Math.max(1, Math.ceil(dist(a, b)));
    return [...Array(n + 1).keys()].map((i): [Pt, number] => [entre(a, b, i / n), r]);
  });
}

function distPointSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return dist(p, [a[0] + t * dx, a[1] + t * dy]);
}

/** Points où une personne touche une autre (écart des surfaces sous le seuil). */
export function pointsDAppui(p: Personne, autres: Personne[], seuil = 1.5): Pt[] {
  const caps = autres.flatMap(capsules);
  return echantillons(p)
    .filter(([pt, r]) => caps.some(([a, b, s]) => distPointSegment(pt, a, b) - r - s <= seuil))
    .map(([pt]) => pt);
}

/** Abscisses où une personne touche une autre. */
export const appuisSur = (p: Personne, autres: Personne[], seuil = 1.5): number[] => pointsDAppui(p, autres, seuil).map((pt) => pt[0]);

/** Abscisses où une personne touche le sol. */
export function appuisAuSol(p: Personne, sol: number, seuil = 1.5): number[] {
  return echantillons(p)
    .filter(([pt, r]) => pt[1] + r >= sol - seuil)
    .map(([pt]) => pt[0]);
}

/** Point le plus bas du corps (y croît vers le bas). */
export const plusBas = (p: Personne) => Math.max(...echantillons(p).map(([pt, r]) => pt[1] + r));

export interface Defaut {
  personne: number;
  /** « enfonce » : sous le sol ; « flotte » : seule au-dessus du sol ; « bascule » : centre hors des appuis. */
  type: 'enfonce' | 'flotte' | 'bascule';
  /** Enfoncement, hauteur ou distance du centre aux appuis, en unités du dessin (un tronc = 26). */
  ecart: number;
}

/**
 * Défauts d’équilibre d’une pose de profil ou de face (la vue de dessus n’a pas de pesanteur).
 * - Personne qui passe sous le sol, ou qui flotte sans toucher personne ni le sol.
 * - Voltige dont le centre de gravité sort de ses appuis (sur les autres et au sol) de plus de « tolerance ».
 * - Groupe (sans la parade) dont le centre de gravité sort de ses appuis au sol.
 */
export function defautsEquilibre(pose: Pose, tolerance = 3): Defaut[] {
  if (pose.vue === 'dessus') return [];
  const d: Defaut[] = [];
  const ps = pose.personnes;
  const hors = (x: number, xs: number[]) => (xs.length ? Math.max(0, Math.min(...xs) - x, x - Math.max(...xs)) : Infinity);
  ps.forEach((p, i) => {
    const autres = ps.filter((_, j) => j !== i);
    const surAutres = appuisSur(p, autres);
    const sol = pose.sol !== undefined ? appuisAuSol(p, pose.sol) : [];
    if (pose.sol !== undefined) {
      const bas = plusBas(p);
      if (bas > pose.sol + 1.5) d.push({ personne: i, type: 'enfonce', ecart: +(bas - pose.sol).toFixed(1) });
      if (!sol.length && !surAutres.length) d.push({ personne: i, type: 'flotte', ecart: +(pose.sol - bas).toFixed(1) });
    }
    if (p.role === 'voltige') {
      const e = hors(centreDeGravite(p)[0], [...surAutres, ...sol]);
      if (e > tolerance) d.push({ personne: i, type: 'bascule', ecart: +e.toFixed(1) });
    }
  });
  if (pose.sol !== undefined) {
    const groupe = ps.map((p, i) => [p, i] as const).filter(([p]) => p.role !== 'parade');
    const sol = groupe.flatMap(([p]) => appuisAuSol(p, pose.sol!));
    const e = hors(centreDuGroupe(groupe.map(([p]) => p))[0], sol);
    if (e > tolerance) d.push({ personne: -1, type: 'bascule', ecart: +e.toFixed(1) });
  }
  return d;
}

/**
 * Pose chaque personne qui est au sol (point le plus bas à moins de « portee » du sol) exactement sur le sol, sans
 * la laisser flotter ni s’enfoncer ; ce qu’elle porte (les personnes qui ne touchent pas le sol) bouge avec elle.
 */
export function poserAuSol(pose: Pose, portee = 8): Pose {
  if (pose.sol === undefined || pose.vue === 'dessus') return pose;
  const sol = pose.sol;
  const ps = pose.personnes;
  const bas = ps.map(plusBas);
  const auSol = ps.map((_, i) => bas[i] >= sol - portee);
  const dy: (number | null)[] = ps.map((_, i) => (auSol[i] ? sol - bas[i] : null));
  // Personnes portées : le décalage moyen de celles qui les portent, de proche en proche.
  for (let tour = 0; tour < ps.length; tour++)
    ps.forEach((p, i) => {
      if (dy[i] !== null) return;
      const porteurs = ps.map((_, j) => j).filter((j) => j !== i && dy[j] !== null && appuisSur(p, [ps[j]]).length);
      if (porteurs.length) dy[i] = porteurs.reduce((s, j) => s + dy[j]!, 0) / porteurs.length;
    });
  const r = (n: number) => Math.round(n * 100) / 100;
  return {
    ...pose,
    personnes: ps.map((p, i) => (Math.abs(dy[i] ?? 0) < 0.3 ? p : { ...p, hanche: [p.hanche[0], r(p.hanche[1] + dy[i]!)] as Pt })),
  };
}
