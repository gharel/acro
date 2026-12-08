// Équipements des schémas (spec 036) : tapis, mur, bloc, chaise, sangle, coussin. Chacun est un rectangle (coin haut
// gauche x, y ; taille l × h ; rotation a autour du centre) dessiné selon la vue. Module sans dépendance.

export type TypeObjet = 'tapis' | 'mur' | 'bloc' | 'chaise' | 'sangle' | 'coussin';
export const TYPES_OBJET: TypeObjet[] = ['tapis', 'mur', 'bloc', 'chaise', 'sangle', 'coussin'];
export type Vue = 'profil' | 'face' | 'dessus';
export const VUES: Vue[] = ['profil', 'face', 'dessus'];

export interface Objet {
  type: TypeObjet;
  x: number;
  y: number;
  l: number;
  h: number;
  /** Rotation en degrés autour du centre. */
  a?: number;
  /** Dessiné au-dessus des personnes. */
  devant?: boolean;
  /** Retourné de gauche à droite (chaise : le dossier passe de l’autre côté). */
  retourne?: boolean;
}
type P = [number, number];

const f = (n: number) => +n.toFixed(2);
const arrondi = (n: number) => Math.round(n * 100) / 100;
const rad = (d: number) => (d * Math.PI) / 180;

/** Taille par défaut d’un équipement, selon la vue (unités des poses : un tronc mesure 26). */
export function tailleParDefaut(type: TypeObjet, vue: Vue): [number, number] {
  const dessus = vue === 'dessus';
  switch (type) {
    case 'tapis':
      return dessus ? [44, 96] : [96, 3];
    case 'mur':
      return dessus ? [96, 5] : [5, 96];
    case 'bloc':
      return dessus ? [14, 10] : vue === 'face' ? [10, 7] : [14, 7];
    case 'chaise':
      return dessus ? [22, 22] : [22, 42];
    case 'sangle':
      return [40, 1.6];
    case 'coussin':
      return dessus ? [26, 18] : [26, 8];
  }
}

/** Nouvel équipement, posé sur le sol (ou au centre en vue de dessus) au milieu du cadre [x, y, côté]. */
export function nouvelObjet(type: TypeObjet, vue: Vue, cadre: [number, number, number], sol?: number): Objet {
  const [l, h] = tailleParDefaut(type, vue);
  const cx = cadre[0] + cadre[2] / 2;
  if (vue === 'dessus' || sol === undefined) return { type, x: arrondi(cx - l / 2), y: arrondi(cadre[1] + cadre[2] / 2 - h / 2), l, h };
  if (type === 'mur') return { type, x: arrondi(cadre[0] + cadre[2] - l - 4), y: arrondi(sol - h), l, h };
  if (type === 'tapis') return { type, x: arrondi(cx - l / 2), y: arrondi(sol - h / 2), l, h };
  return { type, x: arrondi(cx - l / 2), y: arrondi(sol - h), l, h };
}

function versMonde(o: Objet, retourne = false) {
  const cx = o.x + o.l / 2,
    cy = o.y + o.h / 2;
  const c = Math.cos(rad(o.a ?? 0)),
    s = Math.sin(rad(o.a ?? 0));
  // Point local (0..l, 0..h) vers le repère de la pose ; retourné, la largeur se lit de droite à gauche.
  return (u: number, v: number): P => {
    const dx = o.x + (retourne ? o.l - u : u) - cx,
      dy = o.y + v - cy;
    return [cx + dx * c - dy * s, cy + dx * s + dy * c];
  };
}

/** Rectangle local (u, v, largeur, hauteur) en chemin SVG, dans le repère de la pose. */
function rect(m: (u: number, v: number) => P, u: number, v: number, l: number, h: number) {
  const p = [m(u, v), m(u + l, v), m(u + l, v + h), m(u, v + h)];
  return `M${p.map((q) => `${f(q[0])} ${f(q[1])}`).join('L')}Z`;
}

/** Formes d’un équipement (chemins SVG), selon la vue. */
export function formesObjet(o: Objet, vue: Vue = 'profil'): string[] {
  const m = versMonde(o, !!o.retourne);
  const { l, h } = o;
  if (o.type === 'chaise') {
    if (vue === 'dessus') return [rect(m, 0, 0, l, h), rect(m, 0, 0, l, h * 0.16)];
    const assise = h * 0.48;
    const pied = Math.max(1.4, l * 0.08);
    const formes = [rect(m, 0, assise, l, Math.max(2, h * 0.07)), rect(m, 0, assise, pied, h - assise), rect(m, l - pied, assise, pied, h - assise)];
    // De profil, le dossier monte au fond de l’assise ; de face, il est derrière l’assise, sur toute la largeur.
    formes.push(vue === 'face' ? rect(m, pied, 0, l - 2 * pied, assise * 0.9) : rect(m, l - pied * 1.2, 0, pied * 1.2, assise));
    return formes;
  }
  if (o.type === 'coussin') {
    // Pilule : bouts arrondis par deux demi-ellipses approchées en polygone.
    const r = Math.min(l, h) / 2;
    const pts: P[] = [];
    for (let k = 0; k <= 8; k++) pts.push(m(r - r * Math.sin((k * Math.PI) / 8), r - r * Math.cos((k * Math.PI) / 8)));
    for (let k = 0; k <= 8; k++) pts.push(m(l - r + r * Math.sin((k * Math.PI) / 8), h - r + r * Math.cos((k * Math.PI) / 8)));
    return [`M${pts.map((q) => `${f(q[0])} ${f(q[1])}`).join('L')}Z`];
  }
  return [rect(m, 0, 0, l, h)];
}

/** Vrai quand le point est sur l’équipement (avec une marge pour le doigt). */
export function contient(o: Objet, pt: P, marge = 2): boolean {
  const cx = o.x + o.l / 2,
    cy = o.y + o.h / 2;
  const c = Math.cos(rad(-(o.a ?? 0))),
    s = Math.sin(rad(-(o.a ?? 0)));
  const dx = pt[0] - cx,
    dy = pt[1] - cy;
  const u = dx * c - dy * s,
    v = dx * s + dy * c;
  return Math.abs(u) <= o.l / 2 + marge && Math.abs(v) <= o.h / 2 + marge;
}

/** Poignée de taille : coin bas droit. */
export const poignee = (o: Objet): P => versMonde(o)(o.l, o.h);

export const deplacerObjet = (o: Objet, dx: number, dy: number): Objet => ({ ...o, x: arrondi(o.x + dx), y: arrondi(o.y + dy) });

/** Taille réglée par la poignée : le coin haut gauche (avant rotation) reste en place. */
export function redimensionner(o: Objet, vers: P): Objet {
  const c = Math.cos(rad(-(o.a ?? 0))),
    s = Math.sin(rad(-(o.a ?? 0)));
  const coin = versMonde(o)(0, 0);
  const dx = vers[0] - coin[0],
    dy = vers[1] - coin[1];
  const l = Math.max(1.5, Math.min(300, dx * c - dy * s));
  const h = Math.max(1.5, Math.min(300, dx * s + dy * c));
  // Le centre se déplace avec la taille ; on recale x, y pour que le coin reste où il était.
  const q = { ...o, l: arrondi(l), h: arrondi(h) };
  const nouveauCoin = versMonde(q)(0, 0);
  return { ...q, x: arrondi(q.x + coin[0] - nouveauCoin[0]), y: arrondi(q.y + coin[1] - nouveauCoin[1]) };
}

export function tournerObjet(o: Objet, degres: number): Objet {
  const a = ((((o.a ?? 0) + degres) % 360) + 360) % 360;
  const q: Objet = { ...o, a: arrondi(a > 180 ? a - 360 : a) };
  if (!q.a) delete q.a;
  return q;
}

/** Équipement qui n’est pas symétrique de profil : son miroir le retourne (le dossier de la chaise change de côté). */
export const asymetrique = (type: TypeObjet) => type === 'chaise';

export function miroirObjet(o: Objet, cx: number): Objet {
  const q = { ...o, x: arrondi(2 * cx - o.x - o.l) };
  if (o.a) q.a = arrondi(-o.a);
  if (asymetrique(o.type)) {
    if (o.retourne) delete q.retourne;
    else q.retourne = true;
  }
  return q;
}

/** « Retourner » un équipement sur place : miroir autour de son centre (inclinaison inversée, dossier de l’autre côté). */
export const retournerObjet = (o: Objet): Objet => miroirObjet(o, o.x + o.l / 2);

const fini = (n: unknown) => typeof n === 'number' && Number.isFinite(n);

export function objetValide(x: unknown): x is Objet {
  if (!x || typeof x !== 'object') return false;
  const o = x as Objet;
  return (
    TYPES_OBJET.includes(o.type) &&
    fini(o.x) &&
    fini(o.y) &&
    Math.abs(o.x) <= 1000 &&
    Math.abs(o.y) <= 1000 &&
    fini(o.l) &&
    fini(o.h) &&
    o.l > 0 &&
    o.h > 0 &&
    o.l <= 400 &&
    o.h <= 400 &&
    (o.a === undefined || fini(o.a)) &&
    (o.devant === undefined || typeof o.devant === 'boolean') &&
    (o.retourne === undefined || typeof o.retourne === 'boolean')
  );
}
