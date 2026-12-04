// Jam (spec 014) : appariement des présents en groupes de deux ou trois (base, voltige, parade), en respectant
// les rôles possibles de chacun, en équilibrant les rôles au fil des tours et en évitant de répéter un duo.
import { generateur } from './hasard';

export type RoleJam = 'base' | 'voltige' | 'parade';
export const ROLES_JAM: RoleJam[] = ['base', 'voltige', 'parade'];
export interface Present {
  surnom: string;
  roles: RoleJam[];
}
export interface GroupeJam {
  base: string;
  voltige: string;
  parade?: string;
}
type Comptes = Map<string, Record<RoleJam, number>>;

export const cleDuo = (a: string, b: string) => [a, b].sort((x, y) => x.localeCompare(y)).join('|');
export const duosDuGroupe = (g: GroupeJam) => [cleDuo(g.base, g.voltige), ...(g.parade ? [cleDuo(g.base, g.parade), cleDuo(g.voltige, g.parade)] : [])];

/** Nombre de groupes de trois : un si l’effectif est impair, davantage s’il le faut pour placer les parades seules. */
function nombreTrios(presents: Present[]): number {
  const n = presents.length;
  const paradesSeules = presents.filter((p) => p.roles.length === 1 && p.roles[0] === 'parade').length;
  let t = n % 2;
  while (t < paradesSeules && 3 * (t + 2) <= n) t += 2;
  return t;
}

/** Coût d’un rôle pour une personne : interdit s’il n’est pas dans ses rôles, sinon d’autant plus cher qu’elle l’a déjà tenu. */
function coutRole(p: Present, r: RoleJam, comptes: Comptes): number {
  if (!p.roles.includes(r)) return 1000;
  const c = comptes.get(p.surnom);
  return c ? c[r] * 3 : 0;
}

/**
 * Un tour d’appariement. Recherche au hasard reproductible (graine) : on garde l’arrangement de moindre coût
 * (rôle impossible ≫ duo déjà formé ≫ rôle déjà souvent tenu).
 */
export function apparier(presents: Present[], deja: Map<string, number>, comptes: Comptes, graine: number): GroupeJam[] {
  if (presents.length < 2) return [];
  const hasard = generateur(graine);
  const trios = nombreTrios(presents);
  let meilleur: GroupeJam[] = [];
  let meilleurCout = Infinity;
  const essais = Math.min(4000, 200 * presents.length);
  for (let e = 0; e < essais && meilleurCout > 0; e++) {
    const ordre = [...presents];
    for (let i = ordre.length - 1; i > 0; i--) {
      const j = Math.floor(hasard() * (i + 1));
      [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
    }
    const groupes: GroupeJam[] = [];
    let cout = 0;
    let i = 0;
    for (let g = 0; i < ordre.length; g++) {
      const taille = g < trios ? 3 : 2;
      const membres = ordre.slice(i, i + taille);
      i += taille;
      if (membres.length < 2) break;
      // Meilleure répartition des rôles dans le groupe (toutes les permutations : 2 ou 6).
      const perms =
        taille === 3
          ? [
              [0, 1, 2],
              [0, 2, 1],
              [1, 0, 2],
              [1, 2, 0],
              [2, 0, 1],
              [2, 1, 0],
            ]
          : [
              [0, 1],
              [1, 0],
            ];
      let mieux: { g: GroupeJam; c: number } | null = null;
      for (const p of perms) {
        const [b, v, pa] = p.map((k) => membres[k]);
        let c = coutRole(b, 'base', comptes) + coutRole(v, 'voltige', comptes) + (pa ? coutRole(pa, 'parade', comptes) : 0);
        const gr: GroupeJam = { base: b.surnom, voltige: v.surnom, ...(pa ? { parade: pa.surnom } : {}) };
        c += duosDuGroupe(gr).reduce((s, d) => s + (deja.get(d) ?? 0) * 100, 0);
        if (!mieux || c < mieux.c) mieux = { g: gr, c };
      }
      groupes.push(mieux!.g);
      cout += mieux!.c;
    }
    if (cout < meilleurCout) {
      meilleurCout = cout;
      meilleur = groupes;
    }
  }
  return meilleur;
}

/** Les tours d’une jam, préparés d’avance : chaque tour tient compte des duos et des rôles des tours précédents. */
export function planJam(presents: Present[], tours: number, graine: number): GroupeJam[][] {
  const deja = new Map<string, number>();
  const comptes: Comptes = new Map(presents.map((p) => [p.surnom, { base: 0, voltige: 0, parade: 0 }]));
  const plan: GroupeJam[][] = [];
  for (let t = 0; t < tours; t++) {
    const g = apparier(presents, deja, comptes, graine + t * 7919);
    for (const x of g) {
      for (const d of duosDuGroupe(x)) deja.set(d, (deja.get(d) ?? 0) + 1);
      comptes.get(x.base)!.base++;
      comptes.get(x.voltige)!.voltige++;
      if (x.parade) comptes.get(x.parade)!.parade++;
    }
    plan.push(g);
  }
  return plan;
}
