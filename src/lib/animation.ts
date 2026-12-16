// Animation d’une transition (spec 006) : interpolation des angles entre la pose de départ et celle d’arrivée.
// Les longueurs restent justes à chaque image (cinématique directe) ; les contacts, eux, peuvent glisser pendant le
// mouvement : une animation non relue est toujours marquée « indicative ».
import type { Couche, Membre, Personne, Pose } from './pose.ts';

/** Pour chaque personne du départ, l’indice de la même personne à l’arrivée (même rôle, dans l’ordre), ou null. */
export function apparier(a: Pose, b: Pose): number[] | null {
  // Une vue ne se fond pas dans une autre (profil, face, dessus).
  if (a.personnes.length !== b.personnes.length || (a.vue ?? 'profil') !== (b.vue ?? 'profil')) return null;
  const pris = new Set<number>();
  const paires: number[] = [];
  for (const p of a.personnes) {
    const j = b.personnes.findIndex((q, k) => !pris.has(k) && q.role === p.role);
    if (j < 0) return null;
    const q = b.personnes[j];
    // Vue de face et vue de profil ne se fondent pas l’une dans l’autre ; les membres doivent se correspondre.
    if (!!p.face !== !!q.face || (p.raccourci ?? 1) !== (q.raccourci ?? 1) || p.jambes.length !== q.jambes.length || p.bras.length !== q.bras.length) return null;
    pris.add(j);
    paires.push(j);
  }
  return paires;
}

export const animable = (a?: Pose | null, b?: Pose | null) => !!a && !!b && apparier(a, b) !== null;

const lin = (x: number, y: number, t: number) => x + (y - x) * t;
/** Interpolation d’un angle par le plus court chemin. */
export const angle = (x: number, y: number, t: number) => x + ((((y - x + 540) % 360) + 360) % 360 - 180) * t;
/** Départ et arrivée en douceur. */
export const adoucir = (t: number) => t * t * (3 - 2 * t);

/** Angles d’un membre ; l’angle propre du pied ou de la main seulement quand les deux poses en ont un. */
const membre = (m: Membre, n: Membre, t: number): Membre => ({
  a: angle(m.a, n.a, t),
  b: angle(m.b, n.b, t),
  ...(m.c !== undefined && n.c !== undefined ? { c: angle(m.c, n.c, t) } : {}),
});

function personne(p: Personne, q: Personne, t: number): Personne {
  // Aux deux bouts, les poses elles-mêmes (un angle de 128° et de -232° se dessinent pareil, mais pas pour l’égalité).
  if (t <= 0) return p;
  if (t >= 1) return q;
  const fin = t >= 0.5 ? q : p;
  return {
    ...fin,
    hanche: [lin(p.hanche[0], q.hanche[0], t), lin(p.hanche[1], q.hanche[1], t)],
    tronc: angle(p.tronc, q.tronc, t),
    tete: angle(p.tete, q.tete, t),
    jambes: p.jambes.map((m, i) => membre(m, q.jambes[i], t)),
    bras: p.bras.map((m, i) => membre(m, q.bras[i], t)),
    ...(typeof p.pieds === 'number' && typeof q.pieds === 'number' ? { pieds: angle(p.pieds, q.pieds, t) } : {}),
    ...(p.dos || q.dos ? { dos: lin(p.dos ?? 0, q.dos ?? 0, t) } : {}),
  };
}

/** Pose à l’instant t (0 : départ, 1 : arrivée), dans l’ordre des personnes du départ. */
export function interpoler(a: Pose, b: Pose, t: number): Pose {
  const paires = apparier(a, b);
  if (!paires) return t < 0.5 ? a : b;
  const personnes = a.personnes.map((p, i) => personne(p, b.personnes[paires[i]], t));
  // Ordre de dessin : celui du départ jusqu’à mi-chemin, puis celui de l’arrivée (indices ramenés à l’ordre du départ).
  const versDepart = new Map(paires.map((j, i) => [j, i]));
  const couchesB = b.couches?.map((c): Couche => (typeof c === 'number' ? versDepart.get(c)! : (c.replace(/\d+$/, (n) => String(versDepart.get(Number(n))!)) as Couche)));
  const couches = t < 0.5 ? a.couches : couchesB;
  const sol = a.sol !== undefined && b.sol !== undefined ? lin(a.sol, b.sol, t) : (t < 0.5 ? a : b).sol;
  // Vue et équipements (spec 036) : ceux du départ jusqu’à mi-chemin, puis ceux de l’arrivée.
  const { vue, objets } = t < 0.5 ? a : b;
  return { personnes, ...(sol !== undefined ? { sol } : {}), ...(couches ? { couches } : {}), ...(vue ? { vue } : {}), ...(objets ? { objets } : {}) };
}

/** Images régulières d’une animation (tests, cadre commun). */
export const images = (a: Pose, b: Pose, n: number) => Array.from({ length: n + 1 }, (_, i) => interpoler(a, b, adoucir(i / n)));
