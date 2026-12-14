// Retouche des schémas (spec 035) : pivoter un membre autour de son articulation, tourner une personne entière,
// réordonner les calques (personnes et parties). Module sans dépendance d’interface.
import { developperCalques, personneDe, profondeur } from "./corps.ts";
import type { Vue } from "./objets.ts";
import {
  ang,
  deplacer,
  garderBouts,
  placer,
  type Articulation,
  type Couche,
  type Personne,
  type Pose,
  type Pt,
} from "./pose.ts";

export { developperCalques, personneDe };

const arrondi = (n: number) => Math.round(n * 100) / 100;

/**
 * Pivote un segment autour de son articulation, qui reste fixe : genou et coude tournent le segment du haut (le bas
 * suit), pied et main tournent le segment du bas seul, les épaules tournent le haut du corps avec les bras, la tête
 * tourne autour des épaules ; le bassin déplace la personne, la taille courbe le dos (comme dans l’éditeur, spec 006).
 */
export function pivoter(p: Personne, a: Articulation, vers: Pt): Personne {
  // Mêmes gestes que l’éditeur de la spec 006 (deplacer garde déjà l’angle propre des pieds et des mains).
  if (
    a === "hanche" ||
    a === "taille" ||
    a === "tete" ||
    /^(genou|coude|orteils|doigts)/.test(a)
  )
    return deplacer(p, a, vers);
  return garderBouts(p, pivoterSeul(p, a, vers));
}

function pivoterSeul(p: Personne, a: Articulation, vers: Pt): Personne {
  const pts = placer(p);
  const q = structuredClone(p);
  if (a === "epaules") {
    const d = ang(pts.hanche, vers) - p.tronc;
    q.tronc = arrondi(p.tronc + d);
    q.tete = arrondi(p.tete + d);
    q.bras = p.bras.map((m) => ({
      ...m,
      a: arrondi(m.a + d),
      b: arrondi(m.b + d),
    }));
    return q;
  }
  const i = Number(a.slice(-1));
  if (a.startsWith("pied"))
    q.jambes[i] = { ...q.jambes[i], b: arrondi(ang(pts.genoux[i], vers)) };
  else q.bras[i] = { ...q.bras[i], b: arrondi(ang(pts.coudes[i], vers)) };
  return q;
}

/** Tourne toute la personne de « degres » autour du bassin. */
export function tournerPersonne(p: Personne, degres: number): Personne {
  const r = (x: number) => arrondi(x + degres);
  return {
    ...p,
    tronc: r(p.tronc),
    tete: r(p.tete),
    jambes: p.jambes.map((m) => ({
      a: r(m.a),
      b: r(m.b),
      ...(m.c !== undefined ? { c: r(m.c) } : {}),
    })),
    bras: p.bras.map((m) => ({
      a: r(m.a),
      b: r(m.b),
      ...(m.c !== undefined ? { c: r(m.c) } : {}),
    })),
    ...(typeof p.pieds === "number" ? { pieds: r(p.pieds) } : {}),
  };
}

const memes = (x: Couche[], y: Couche[]) =>
  x.length === y.length && x.every((c, i) => c === y[i]);

/**
 * Plus courte liste « couches » qui redonne l’ordre complet : les parties à leur place naturelle (autour de leur
 * corps) sont retirées ; l’ordre par défaut donne undefined.
 */
export function compacterCalques(
  pose: Pose,
  complet: Couche[],
): Couche[] | undefined {
  // Ordre par profondeur (spec 041) : seul l’ordre des personnes est gardé.
  const gens = complet.filter((c): c is number => typeof c === "number");
  if (memes(profondeur(pose, gens), complet))
    return memes(gens, pose.personnes.map((_, i) => i)) ? undefined : gens;
  let l = [...complet];
  // Retraits répétés jusqu’à ce qu’aucun ne passe (l’ordre des retraits compte : jambe 2 avant jambe 1).
  for (let change = true; change;) {
    change = false;
    for (const c of [...l].reverse()) {
      if (typeof c === "number") continue;
      const essai = l.filter((x) => x !== c);
      if (memes(developperCalques(pose, essai), complet)) {
        l = essai;
        change = true;
      }
    }
  }
  return memes(
    l,
    pose.personnes.map((_, i) => i),
  )
    ? undefined
    : l;
}

/** Échange une couche avec sa voisine du dessus (sens +1) ou du dessous (sens -1). */
export function monterPartie(
  complet: Couche[],
  i: number,
  sens: 1 | -1,
): Couche[] {
  const j = i + sens;
  if (i < 0 || j < 0 || j >= complet.length) return complet;
  const l = [...complet];
  [l[i], l[j]] = [l[j], l[i]];
  return l;
}

/** Passe toutes les couches d’une personne au-dessus (sens +1) ou au-dessous (sens -1) de la personne voisine. */
export function monterPersonne(
  complet: Couche[],
  qui: number,
  sens: 1 | -1,
  pose?: Pose,
): Couche[] {
  const corps = complet.indexOf(qui);
  const gens = complet.filter((c): c is number => typeof c === "number");
  // Ordre par profondeur (spec 041) : la personne change de rang, ses membres suivent la règle.
  if (pose && memes(profondeur(pose, gens), complet)) {
    const i = gens.indexOf(qui), j = i + sens;
    if (j < 0 || j >= gens.length) return complet;
    [gens[i], gens[j]] = [gens[j], gens[i]];
    return profondeur(pose, gens);
  }
  // Personnes classées par la place de leur corps.
  const ordre = complet.filter((c): c is number => typeof c === "number");
  const voisine = ordre[ordre.indexOf(qui) + sens];
  if (corps < 0 || voisine === undefined) return complet;
  const bloc = complet.filter((c) => personneDe(c) === qui);
  const reste = complet.filter((c) => personneDe(c) !== qui);
  const places = reste
    .map((c, n) => (personneDe(c) === voisine ? n : -1))
    .filter((n) => n >= 0);
  const ou = sens === 1 ? places[places.length - 1] + 1 : places[0];
  return [...reste.slice(0, ou), ...bloc, ...reste.slice(ou)];
}

/** Sol par défaut quand on revient d’une vue de dessus : sous le point le plus bas des personnes. */
function solSous(pose: Pose): number {
  let y = -Infinity;
  for (const p of pose.personnes) {
    const q = placer(p);
    for (const v of [
      q.hanche,
      q.epaules,
      q.tete,
      ...q.genoux,
      ...q.pieds,
      ...q.coudes,
      ...q.mains,
    ])
      y = Math.max(y, v[1]);
  }
  return arrondi(y + 4);
}

/**
 * Redessine la pose dans une autre vue (spec 036), à partir des mêmes angles : de face et de dessus, épaules et
 * hanches s’écartent (personnes « face ») ; de dessus, plus de sol. Point de départ, à ajuster à la main.
 */
export function changerVue(pose: Pose, vue: Vue): Pose {
  const q: Pose = {
    ...pose,
    personnes: pose.personnes.map((p) => {
      const r: Personne = { ...p };
      if (vue === "profil") delete r.face;
      else r.face = true;
      return r;
    }),
  };
  if (vue === "profil") delete q.vue;
  else q.vue = vue;
  if (vue === "dessus") {
    if (q.sol !== undefined) q.solProfil = q.sol;
    delete q.sol;
  } else if (q.sol === undefined) {
    q.sol = q.solProfil ?? solSous(q);
  }
  if (vue !== "dessus") delete q.solProfil;
  return q;
}
