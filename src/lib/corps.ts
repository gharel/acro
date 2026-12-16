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

/**
 * Teinte d’une forme (spec 038) : haut du corps, bas du corps (jambes et bassin) et cheveux, en camaïeu de la couleur
 * de la personne. Les illustrations confondaient parfois le nez avec un chignon : les cheveux, à l’opposé du nez, et
 * le bas du corps plus foncé disent où sont la tête, le dos et les jambes.
 */
export type Ton = 'haut' | 'bas' | 'cheveux' | 'peau';
interface Forme {
  d: string;
  t: Ton;
}
const ton =
  (t: Ton) =>
  (d: string): Forme => ({ d, t });

/** Formes d’une personne, partie par partie (calques, spec 035). */
interface Habit {
  jambes: Forme[][];
  corps: Forme[];
  bras: Forme[][];
  tete: Forme[];
}

/**
 * Cheveux : calotte qui couvre le haut et l’arrière de la tête, à l’opposé du nez. Repère local de la tête : u vers le
 * sommet (haut), v vers le nez (nez) ; angle 0 au sommet, 90 au nez, -90 à la nuque. La calotte va de l’angle de à a.
 */
function cheveux(C: Pt, rx: number, ry: number, haut: number, nez: number, de: number, a: number): string {
  const u = rad(haut),
    v = rad(nez);
  const pt = (deg: number, s: number): Pt => {
    const c = Math.cos(rad(deg)) * rx * s,
      w = Math.sin(rad(deg)) * ry * s;
    return [C[0] + c * Math.cos(u) + w * Math.cos(v), C[1] + c * Math.sin(u) + w * Math.sin(v)];
  };
  const pts: Pt[] = [];
  for (let d = de; d > a; d -= 10) pts.push(pt(d, 1.12));
  pts.push(pt(a, 1.12));
  // Retour par l’intérieur de la tête : la limite des cheveux passe un peu derrière le centre.
  pts.push(pt(a + 30, 0.55), pt((de + a) / 2, 0.25), pt(de - 25, 0.6));
  return `M${pts.map((q) => `${f(q[0])} ${f(q[1])}`).join('L')}Z`;
}

function habiller(p: Pose['personnes'][number]): Habit {
  const pts = placer(p);
  const k = p.k ?? 1;
  const jambes: Forme[][] = [];
  // Jambes : cuisse, mollet, pied.
  pts.pieds.forEach((F, i) => {
    const H = pts.hanches[i],
      K = pts.genoux[i];
    const formes: string[] = [];
    formes.push(capsule(H, 5.4, K, 3.5));
    formes.push(...chaine([[K, 3.5], [lerp(K, F, 0.3), 3.9], [F, 2.1]]));
    const tibia = ang(K, F);
    const dir = dirPied(p, i, K, F);
    if (dir === null) formes.push(ellipse(at(F, tibia, 1.5), 2.6, 2.2, tibia));
    else formes.push(capsule(F, 2.3, at(F, dir, 6.2), 1.5));
    jambes.push(formes.map(ton('bas')));
  });
  const formes: Forme[] = [];
  // Tronc : bassin, taille, poitrine, épaules.
  // Le tronc passe par la taille (dos courbé, spec 033) ; droit, ces points sont ceux d’un seul segment.
  const H = pts.hanche,
    T = pts.taille,
    S = pts.epaules;
  // Le bassin (premier segment) est du bas du corps.
  const tronc = chaine([[H, 6.2], [lerp(H, T, 0.84), 5.1], [lerp(T, S, 0.48), 6.4], [lerp(T, S, 0.88), 5.6]]);
  formes.push(...tronc.map((d, i) => ton(i === 0 ? 'bas' : 'haut')(d)));
  if (p.face) {
    const n = p.tronc + 90;
    formes.push(ton('haut')(capsule(at(S, n, -6.2), 3.6, at(S, n, 6.2), 3.6)), ton('bas')(capsule(at(H, n, -3.6), 4.6, at(H, n, 3.6), 4.6)));
  }
  // Bras : épaule, coude, poignet, main.
  const bras = pts.mains.map((M, i) => {
    const Sh = pts.epaulesMembres[i],
      E = pts.coudes[i];
    const d = dirMain(p, i, E, M);
    return [...[capsule(Sh, 3.3, E, 2.5), capsule(E, 2.5, M, 1.9)].map(ton('haut')), ton('peau')(ellipse(at(M, d, 2.2), 2.7, 1.9, d))];
  });
  // Cou et tête.
  const dirTete = ang(S, pts.tete);
  const tete = p.face ? cercle(pts.tete, 5.9) : ellipse(pts.tete, 6.3, 5.5, dirTete);
  const cou = capsule(S, 2.6, at(S, dirTete, 6.5), 2.3);
  // De profil, un nez du côté du ventre dit dans quel sens regarde la personne (Star et Reverse Star, spec 031).
  // Tête tournée vers le dos (spec 035) : le nez passe de l’autre côté.
  const n = k * (p.regard ?? 1);
  const nez = p.face ? [] : [ellipse(at(pts.tete, dirTete + 90 * n + 14 * n, 5.3), 1.9, 1.4, dirTete + 90 * n)];
  // Cheveux à l’opposé du nez ; de face, une calotte sur le sommet.
  // De face et tournée vers le dos (regard -1) : vue de dos ou du sommet du crâne, la tête n’est que cheveux.
  const meche = p.face && p.regard === -1 ? cercle(pts.tete, 6) : p.face ? cheveux(pts.tete, 5.9, 5.9, dirTete, dirTete + 90, 75, -75) : cheveux(pts.tete, 6.3, 5.5, dirTete, dirTete + 90 * n, 40, -150);
  return { jambes, corps: formes, bras, tete: [...[cou, tete, ...nez].map(ton('peau')), ton('cheveux')(meche)] };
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
  /** Teinte de chaque forme (spec 038), dans l’ordre de formes. */
  tons: Ton[];
  /** Formes des couches du dessus, à détourer dans celle-ci (lisere vide). */
  dessus: string[];
  /** Membre du fond (spec 041) : un peu plus sombre. */
  fond?: boolean;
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
  // Profondeur (spec 041) : sans partie placée à la main, les membres du fond de chacun passent sous les troncs et
  // les têtes, les membres de devant au-dessus, dans l’ordre inverse des personnes.
  if (!ordre.some((c) => typeof c === 'string')) return profondeur(pose, ordre as number[]);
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

/** Vue de profil d’une personne : un membre devant (indice 0), un au fond (indice 1). */
const deProfil = (pose: Pose, i: number) => (pose.vue ?? 'profil') === 'profil' && !pose.personnes[i].face;

/** Ordre par profondeur : membres du fond, troncs et têtes, membres de devant. */
export function profondeur(pose: Pose, personnes: number[]): Couche[] {
  const membres = (c: number, j: 0 | 1): Couche[] => {
    const p = pose.personnes[c];
    return [...(p.jambes[j] ? [`jambe${j}:${c}` as Couche] : []), ...(p.bras[j] ? [`bras${j}:${c}` as Couche] : [])];
  };
  const fond = personnes.filter((c) => deProfil(pose, c)).flatMap((c) => membres(c, 1));
  const milieu = personnes.flatMap((c): Couche[] =>
    deProfil(pose, c)
      ? [c, `tete:${c}`]
      : [...pose.personnes[c].jambes.map((_, j): Couche => `jambe${j as 0 | 1}:${c}`), c, ...pose.personnes[c].bras.map((_, j): Couche => `bras${j as 0 | 1}:${c}`), `tete:${c}`],
  );
  const devant = [...personnes].reverse().filter((c) => deProfil(pose, c)).flatMap((c) => membres(c, 0));
  return [...fond, ...milieu, ...devant];
}

/** Membre du fond d’une personne de profil, dessiné un peu plus sombre. */
export const auFond = (pose: Pose, c: Couche) => typeof c === 'string' && /^(bras|jambe)1:/.test(c) && deProfil(pose, personneDe(c));

/** Personne d’une couche. */
export const personneDe = (c: Couche) => (typeof c === 'number' ? c : Number(PARTIE_COUCHE.exec(c)![2]));

/** Formes de chaque couche, du dessous vers le dessus. contact : chaque personne entière, sans détourage. */
export function dessiner(pose: Pose, o: { cadre?: Cadre; contact?: boolean } = {}): Dessin {
  const hab = pose.personnes.map(habiller);
  const formesDe = (c: Couche): Forme[] => {
    if (typeof c === 'number') return hab[c].corps;
    const [, partie, n] = PARTIE_COUCHE.exec(c)!;
    const h = hab[Number(n)];
    if (partie === 'tete') return h.tete;
    return (partie.startsWith('bras') ? h.bras : h.jambes)[Number(partie.slice(-1))] ?? [];
  };
  const brutes = developperCalques(pose).map((c) => ({ qui: personneDe(c), formes: formesDe(c), role: pose.personnes[personneDe(c)].role, fond: auFond(pose, c) }));
  // contact : même ordre par profondeur (spec 041), sans détourage (références des illustrations).
  if (o.contact)
    return {
      cadre: o.cadre ?? cadre([pose]),
      ...(pose.sol !== undefined ? { sol: pose.sol } : {}),
      ...objetsDe(pose),
      couches: brutes.map((b) => ({ role: b.role, formes: b.formes.map((x) => x.d), tons: b.formes.map((x) => x.t), dessus: [], ...(b.fond ? { fond: true } : {}) })),
    };
  // Une couche est détourée par les couches du dessus des autres personnes, jamais par ses propres parties ; des
  // parties voisines d’une même personne ne font qu’une couche (SVG plus léger, même dessin).
  const couches: CoucheDessin[] = [];
  brutes.forEach((b, n) => {
    if (n > 0 && brutes[n - 1].qui === b.qui && brutes[n - 1].fond === b.fond) {
      couches[couches.length - 1].formes.push(...b.formes.map((x) => x.d));
      couches[couches.length - 1].tons.push(...b.formes.map((x) => x.t));
    } else
      couches.push({
        role: b.role,
        formes: b.formes.map((x) => x.d),
        tons: b.formes.map((x) => x.t),
        ...(b.fond ? { fond: true } : {}),
        dessus: brutes
          .slice(n + 1)
          .filter((x) => x.qui !== b.qui)
          .flatMap((x) => x.formes.map((y) => y.d)),
      });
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
  /** Camaïeu (spec 038) : bas du corps et cheveux de chaque rôle ; à défaut, la couleur du rôle. */
  baseBas?: string;
  baseCheveux?: string;
  voltigeBas?: string;
  voltigeCheveux?: string;
  /** Peau du visage et du cou (références des illustrations) ; à défaut, la couleur du rôle. */
  peau?: string;
}
export const PALETTE_SCHEMA: Palette = {
  plein: 'currentColor',
  base: 'var(--schema-base)',
  voltige: 'var(--schema-voltige)',
  parade: 'var(--schema-base)',
  sol: 'var(--schema-sol)',
  objet: 'var(--schema-sol)',
  baseBas: 'var(--schema-base-bas)',
  baseCheveux: 'var(--schema-base-cheveux)',
  voltigeBas: 'var(--schema-voltige-bas)',
  voltigeCheveux: 'var(--schema-voltige-cheveux)',
};

/** Couleur d’une forme en rendu « deux » : rôle, puis teinte du camaïeu. */
function teinte(coul: Required<Palette>, role: Role, t: Ton): string {
  const r = role === 'voltige' ? 'voltige' : 'base';
  if (t === 'bas') return coul[`${r}Bas`] || coul[role];
  if (t === 'cheveux') return coul[`${r}Cheveux`] || coul[role];
  if (t === 'peau') return coul.peau || coul[role];
  return coul[role];
}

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
  const coul: Required<Palette> = {
    plein: 'currentColor',
    base: '#5e2a4f',
    voltige: '#c45a9f',
    parade: '#5e2a4f',
    sol: '#5e2a4f',
    encre: '#1c1917',
    aplatBase: '#f3dcea',
    aplatVoltige: '#ffffff',
    objet: '#b8b4b0',
    baseBas: '',
    baseCheveux: '',
    voltigeBas: '',
    voltigeCheveux: '',
    peau: '',
    ...pal,
  };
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
    d.couches.forEach(({ formes, tons, role, dessus, fond }, n) => {
      let attr = fond && style !== 'plein' ? ' style="filter:brightness(0.78)"' : '';
      if (dessus.length) {
        defs += `<mask id="${uid}-${n}" maskUnits="userSpaceOnUse" x="${f(vx)}" y="${f(vy)}" width="${f(c)}" height="${f(c)}"><rect x="${f(vx)}" y="${f(vy)}" width="${f(c)}" height="${f(c)}" fill="#fff"/><g fill="#000" stroke="#000" stroke-width="${lisere(style)}" stroke-linejoin="round">${dessus.map((x) => `<path d="${x}"/>`).join('')}</g></mask>`;
        attr += ` mask="url(#${uid}-${n})"`;
      }
      if (style === 'plein') corps += `<g${attr} ${st('fill', coul.plein)}>${formes.map((x) => `<path d="${x}"/>`).join('')}</g>`;
      else {
        // Une teinte par forme, dans l’ordre des formes : les suites de même teinte font un seul groupe.
        let dedans = '',
          courant = '';
        formes.forEach((x, i) => {
          const c = teinte(coul, role, tons[i] ?? 'haut');
          if (c !== courant) {
            dedans += `${courant ? '</g>' : ''}<g ${st('fill', c)}>`;
            courant = c;
          }
          dedans += `<path d="${x}"/>`;
        });
        corps += `<g${attr}>${dedans}${courant ? '</g>' : ''}</g>`;
      }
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
