// Corps en volume tracés à partir d’une pose (spec 006 et 022) : membres galbés (capsules effilées), pieds, mains,
// cou et tête. Rendus : « plein » (une couleur, la voltige détourée sur la base), « deux » (couleur par rôle),
// « trait » (contour encré sur aplat clair, impression) et « contact » (référence des illustrations, spec 030).
// Module sans dépendance (importé aussi par scripts/donnees.mjs sous Node) : imports relatifs seulement.
import { formesObjet } from './objets.ts';
import { ang, at, dirMain, dirPied, placer, PARTIE_COUCHE, type Couche, type Pose, type Pt, type Role } from './pose.ts';

const f = (n: number) => +n.toFixed(2);
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const rad = (d: number) => (d * Math.PI) / 180;

const cercle = (C: Pt, r: number) => `M${f(C[0] - r)} ${f(C[1])}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;

/** Capsule effilée entre deux cercles (tangentes extérieures). */
function capsule(A: Pt, ra: number, B: Pt, rb: number): string {
  const dx = B[0] - A[0],
    dy = B[1] - A[1],
    d = Math.hypot(dx, dy);
  if (d < 0.01) return cercle(A, Math.max(ra, rb));
  const phi = Math.atan2(dy, dx),
    al = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
  const p = (C: Pt, r: number, t: number): Pt => [C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)];
  const a1 = p(A, ra, phi + al),
    b1 = p(B, rb, phi + al),
    b2 = p(B, rb, phi - al),
    a2 = p(A, ra, phi - al);
  return `M${f(a1[0])} ${f(a1[1])}L${f(b1[0])} ${f(b1[1])}A${f(rb)} ${f(rb)} 0 0 0 ${f(b2[0])} ${f(b2[1])}L${f(a2[0])} ${f(a2[1])}A${f(ra)} ${f(ra)} 0 1 0 ${f(a1[0])} ${f(a1[1])}Z`;
}
function ellipse(C: Pt, rx: number, ry: number, a: number): string {
  const c = Math.cos(rad(a)),
    s = Math.sin(rad(a));
  const p1: Pt = [C[0] - rx * c, C[1] - rx * s],
    p2: Pt = [C[0] + rx * c, C[1] + rx * s];
  return `M${f(p1[0])} ${f(p1[1])}A${f(rx)} ${f(ry)} ${f(a)} 1 0 ${f(p2[0])} ${f(p2[1])}A${f(rx)} ${f(ry)} ${f(a)} 1 0 ${f(p1[0])} ${f(p1[1])}Z`;
}
const chaine = (pts: [Pt, number][]) => pts.slice(1).map((q, i) => capsule(pts[i][0], pts[i][1], q[0], q[1]));

/** Formes d’une personne, partie par partie (calques, spec 035). */
interface Habit {
  jambes: string[][];
  corps: string[];
  bras: string[][];
  tete: string[];
}

function habiller(p: Pose['personnes'][number]): Habit {
  const pts = placer(p);
  const k = p.k ?? 1;
  const jambes: string[][] = [];
  // Jambes : cuisse, mollet, pied.
  pts.pieds.forEach((F, i) => {
    const H = pts.hanches[i],
      K = pts.genoux[i];
    const formes: string[] = [];
    jambes.push(formes);
    formes.push(capsule(H, 5.4, K, 3.5));
    formes.push(...chaine([[K, 3.5], [lerp(K, F, 0.3), 3.9], [F, 2.1]]));
    const tibia = ang(K, F);
    const dir = dirPied(p, i, K, F);
    if (dir === null) formes.push(ellipse(at(F, tibia, 1.5), 2.6, 2.2, tibia));
    else formes.push(capsule(F, 2.3, at(F, dir, 6.2), 1.5));
  });
  const formes: string[] = [];
  // Tronc : bassin, taille, poitrine, épaules.
  // Le tronc passe par la taille (dos courbé, spec 033) ; droit, ces points sont ceux d’un seul segment.
  const H = pts.hanche,
    T = pts.taille,
    S = pts.epaules;
  formes.push(...chaine([[H, 6.2], [lerp(H, T, 0.84), 5.1], [lerp(T, S, 0.48), 6.4], [lerp(T, S, 0.88), 5.6]]));
  if (p.face) {
    const n = p.tronc + 90;
    formes.push(capsule(at(S, n, -6.2), 3.6, at(S, n, 6.2), 3.6), capsule(at(H, n, -3.6), 4.6, at(H, n, 3.6), 4.6));
  }
  // Bras : épaule, coude, poignet, main.
  const bras = pts.mains.map((M, i) => {
    const Sh = pts.epaulesMembres[i],
      E = pts.coudes[i];
    const d = dirMain(p, i, E, M);
    return [capsule(Sh, 3.3, E, 2.5), capsule(E, 2.5, M, 1.9), ellipse(at(M, d, 2.2), 2.7, 1.9, d)];
  });
  // Cou et tête.
  const dirTete = ang(S, pts.tete);
  const tete = p.face ? cercle(pts.tete, 5.9) : ellipse(pts.tete, 6.3, 5.5, dirTete);
  const cou = capsule(S, 2.6, at(S, dirTete, 6.5), 2.3);
  // De profil, un nez du côté du ventre dit dans quel sens regarde la personne (Star et Reverse Star, spec 031).
  // Tête tournée vers le dos (spec 035) : le nez passe de l’autre côté.
  const n = k * (p.regard ?? 1);
  const nez = p.face ? [] : [ellipse(at(pts.tete, dirTete + 90 * n + 14 * n, 5.3), 1.9, 1.4, dirTete + 90 * n)];
  return { jambes, corps: formes, bras, tete: [cou, tete, ...nez] };
}

export type Cadre = [number, number, number];

/** Cadre carré qui contient les poses (une seule, ou toutes les images d’une animation), sol compris. */
export function cadre(poses: Pose[]): Cadre {
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const pose of poses) {
    for (const p of pose.personnes) {
      const q = placer(p);
      for (const v of [q.hanche, q.epaules, q.tete, ...q.genoux, ...q.pieds, ...q.coudes, ...q.mains]) {
        x0 = Math.min(x0, v[0] - 9);
        y0 = Math.min(y0, v[1] - 9);
        x1 = Math.max(x1, v[0] + 9);
        y1 = Math.max(y1, v[1] + 9);
      }
    }
    if (pose.sol !== undefined) y1 = Math.max(y1, pose.sol + 3);
    // Équipements (spec 036) : leurs coins entrent dans le cadre.
    for (const o of pose.objets ?? [])
      for (const d of formesObjet(o, pose.vue))
        for (const m of d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)) {
          x0 = Math.min(x0, +m[1] - 2);
          y0 = Math.min(y0, +m[2] - 2);
          x1 = Math.max(x1, +m[1] + 2);
          y1 = Math.max(y1, +m[2] + 2);
        }
  }
  const w = x1 - x0,
    h = y1 - y0,
    c = Math.max(w, h, 104);
  return [f(x0 - (c - w) / 2), f(y0 - (c - h) / 2), f(c)];
}

export interface CoucheDessin {
  role: Role;
  formes: string[];
  /** Formes des couches du dessus, à détourer dans celle-ci (lisere vide). */
  dessus: string[];
}
export interface Dessin {
  cadre: Cadre;
  sol?: number;
  couches: CoucheDessin[];
  /** Équipements (spec 036), derrière ou devant les personnes. */
  objets?: { formes: string[]; devant: boolean }[];
}

/**
 * Ordre de dessin complet (spec 035) : chaque partie de chaque personne une fois, du dessous vers le dessus. Une
 * personne nommée par son indice dessine son corps, précédé de ses jambes et suivi de ses bras et de sa tête quand
 * ceux-ci ne sont pas placés ailleurs dans « couches » ; une personne absente de « couches » vient au-dessus.
 */
export function developperCalques(pose: Pose, couches: Couche[] | undefined = pose.couches): Couche[] {
  const ordre: Couche[] = [...(couches ?? [])];
  pose.personnes.forEach((_, i) => {
    if (!ordre.includes(i)) ordre.push(i);
  });
  const aPart = new Set<Couche>(ordre.filter((c) => typeof c === 'string'));
  const sortie: Couche[] = [];
  for (const c of ordre) {
    if (typeof c === 'string') {
      sortie.push(c);
      continue;
    }
    const p = pose.personnes[c];
    const sauf = (x: Couche) => !aPart.has(x);
    sortie.push(...p.jambes.map((_, j): Couche => `jambe${j as 0 | 1}:${c}`).filter(sauf), c, ...p.bras.map((_, j): Couche => `bras${j as 0 | 1}:${c}`).filter(sauf));
    if (sauf(`tete:${c}`)) sortie.push(`tete:${c}`);
  }
  return sortie;
}

/** Personne d’une couche. */
export const personneDe = (c: Couche) => (typeof c === 'number' ? c : Number(PARTIE_COUCHE.exec(c)![2]));

/** Formes de chaque couche, du dessous vers le dessus. contact : chaque personne entière, sans détourage. */
export function dessiner(pose: Pose, o: { cadre?: Cadre; contact?: boolean } = {}): Dessin {
  const hab = pose.personnes.map(habiller);
  const formesDe = (c: Couche): string[] => {
    if (typeof c === 'number') return hab[c].corps;
    const [, partie, n] = PARTIE_COUCHE.exec(c)!;
    const h = hab[Number(n)];
    if (partie === 'tete') return h.tete;
    return (partie.startsWith('bras') ? h.bras : h.jambes)[Number(partie.slice(-1))] ?? [];
  };
  // Une couche est détourée par les couches du dessus des autres personnes, jamais par ses propres parties.
  // contact : chaque personne entière, une couche chacune (références des illustrations).
  if (o.contact)
    return {
      cadre: o.cadre ?? cadre([pose]),
      ...(pose.sol !== undefined ? { sol: pose.sol } : {}),
      ...objetsDe(pose),
      couches: hab.map((h, i) => ({ role: pose.personnes[i].role, formes: [...h.jambes.flat(), ...h.corps, ...h.bras.flat(), ...h.tete], dessus: [] })),
    };
  const brutes = developperCalques(pose).map((c) => ({ qui: personneDe(c), formes: formesDe(c), role: pose.personnes[personneDe(c)].role }));
  // Une couche est détourée par les couches du dessus des autres personnes, jamais par ses propres parties ; des
  // parties voisines d’une même personne ne font qu’une couche (SVG plus léger, même dessin).
  const couches: CoucheDessin[] = [];
  brutes.forEach((b, n) => {
    if (n > 0 && brutes[n - 1].qui === b.qui) couches[couches.length - 1].formes.push(...b.formes);
    else couches.push({ role: b.role, formes: [...b.formes], dessus: brutes.slice(n + 1).filter((x) => x.qui !== b.qui).flatMap((x) => x.formes) });
  });
  return {
    cadre: o.cadre ?? cadre([pose]),
    ...(pose.sol !== undefined ? { sol: pose.sol } : {}),
    ...objetsDe(pose),
    couches,
  };
}

const objetsDe = (pose: Pose) => (pose.objets?.length ? { objets: pose.objets.map((o) => ({ formes: formesObjet(o, pose.vue), devant: !!o.devant })) } : {});

export type Style = 'plein' | 'deux' | 'trait';
export interface Palette {
  plein?: string;
  base?: string;
  voltige?: string;
  parade?: string;
  sol?: string;
  encre?: string;
  aplatBase?: string;
  aplatVoltige?: string;
  objet?: string;
}
export const PALETTE_SCHEMA: Palette = { plein: 'currentColor', base: 'var(--schema-base)', voltige: 'var(--schema-voltige)', parade: 'var(--schema-base)', sol: 'var(--schema-sol)', objet: 'var(--schema-sol)' };

/** Épaisseur du lisere vide qui détoure la couche du dessus. */
export const lisere = (style: Style) => (style === 'plein' ? 4.4 : 2.6);

/** SVG complet d’un dessin (pictogrammes écrits à la construction, impression, références des illustrations). */
export function versSvg(d: Dessin, style: Style, uid: string, pal: Palette = PALETTE_SCHEMA): string {
  const [vx, vy, c] = d.cadre;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(vx)} ${f(vy)} ${f(c)} ${f(c)}">${contenuSvg(d, style, uid, pal)}</svg>`;
}

/** Contenu d’un dessin (masques, sol, corps), à placer dans un <svg> ou un <g> dont le cadre est d.cadre. */
export function contenuSvg(d: Dessin, style: Style, uid: string, pal: Palette = PALETTE_SCHEMA): string {
  const [vx, vy, c] = d.cadre;
  const coul = { plein: 'currentColor', base: '#5e2a4f', voltige: '#c45a9f', parade: '#5e2a4f', sol: '#5e2a4f', encre: '#1c1917', aplatBase: '#f3dcea', aplatVoltige: '#ffffff', objet: '#b8b4b0', ...pal };
  const st = (prop: string, v: string) => `style="${prop}:${v}"`;
  const sol =
    d.sol !== undefined
      ? `<path d="M${f(vx + 4)} ${f(d.sol)}H${f(vx + c - 4)}" ${st('stroke', style === 'trait' ? coul.encre : style === 'plein' ? coul.plein : coul.sol)} stroke-width="${style === 'trait' ? 1.6 : 2.4}" stroke-linecap="round"/>`
      : '';
  let defs = '',
    corps = '';
  if (style === 'trait') {
    corps = d.couches
      .map(({ formes, role }) => {
        const aplat = role === 'voltige' ? coul.aplatVoltige : coul.aplatBase;
        return `<g ${st('fill', coul.encre)} stroke="${coul.encre}" stroke-width="3.2" stroke-linejoin="round">${formes.map((x) => `<path d="${x}"/>`).join('')}</g><g ${st('fill', aplat)}>${formes.map((x) => `<path d="${x}"/>`).join('')}</g>`;
      })
      .join('');
  } else {
    d.couches.forEach(({ formes, role, dessus }, n) => {
      let attr = '';
      if (dessus.length) {
        defs += `<mask id="${uid}-${n}" maskUnits="userSpaceOnUse" x="${f(vx)}" y="${f(vy)}" width="${f(c)}" height="${f(c)}"><rect x="${f(vx)}" y="${f(vy)}" width="${f(c)}" height="${f(c)}" fill="#fff"/><g fill="#000" stroke="#000" stroke-width="${lisere(style)}" stroke-linejoin="round">${dessus.map((x) => `<path d="${x}"/>`).join('')}</g></mask>`;
        attr = ` mask="url(#${uid}-${n})"`;
      }
      corps += `<g${attr} ${st('fill', style === 'plein' ? coul.plein : coul[role])}>${formes.map((x) => `<path d="${x}"/>`).join('')}</g>`;
    });
  }
  const objets = (devant: boolean) =>
    (d.objets ?? [])
      .filter((o) => o.devant === devant)
      .map(({ formes }) =>
        style === 'trait'
          ? `<g ${st('fill', '#f5f5f4')} stroke="${coul.encre}" stroke-width="1" stroke-linejoin="round">${formes.map((x) => `<path d="${x}"/>`).join('')}</g>`
          : `<g ${st('fill', style === 'plein' ? coul.plein : coul.objet)} fill-opacity="${style === 'plein' ? 0.3 : 0.55}" stroke-linejoin="round">${formes.map((x) => `<path d="${x}"/>`).join('')}</g>`,
      )
      .join('');
  return `<defs>${defs}</defs>${sol}${objets(false)}${corps}${objets(true)}`;
}
