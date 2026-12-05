// Graphe des positions et des passages (spec 007) : où aller depuis une figure, contrôle d’un
// enchaînement, plus court chemin et tirage (spec 010).
import { generateur } from './hasard';

export type TypePassage = 'transition' | 'pop' | 'whip' | 'suite' | 'perso';
export interface Noeud {
  k: string; // identifiant de figure, ou « p:nom à plat » pour une position sans fiche
  nom: string;
  fig?: string;
  /** Position sur la carte des figures (0 à 1000), calculée par scripts/donnees.mjs. */
  x?: number;
  y?: number;
}
export interface Passage {
  de: string;
  vers: string;
  type: TypePassage;
  ref: string; // entrée qui décrit le passage (transition, pop, whip, washing machine)
}
export interface DonneesGraphe {
  noeuds: Noeud[];
  passages: Passage[];
}

export class Graphe {
  readonly noeuds = new Map<string, Noeud>();
  readonly sortants = new Map<string, Passage[]>();
  readonly entrants = new Map<string, Passage[]>();
  readonly passages: Passage[];

  constructor(d: DonneesGraphe) {
    this.passages = d.passages;
    for (const n of d.noeuds) this.noeuds.set(n.k, n);
    for (const p of d.passages) {
      if (!this.sortants.has(p.de)) this.sortants.set(p.de, []);
      if (!this.entrants.has(p.vers)) this.entrants.set(p.vers, []);
      this.sortants.get(p.de)!.push(p);
      this.entrants.get(p.vers)!.push(p);
    }
  }

  depuis = (k: string) => this.sortants.get(k) ?? [];
  vers = (k: string) => this.entrants.get(k) ?? [];
  relies = (a: string, b: string) => this.depuis(a).some((p) => p.vers === b);

  /** Plus court chemin (en passages) de a à b, en ne passant que par les positions permises. */
  chemin(a: string, b: string, permis: (k: string) => boolean = () => true): string[] | null {
    if (a === b) return [a];
    const precedent = new Map<string, string>([[a, a]]);
    const file = [a];
    while (file.length) {
      const k = file.shift()!;
      for (const p of this.depuis(k)) {
        if (precedent.has(p.vers) || (p.vers !== b && !permis(p.vers))) continue;
        precedent.set(p.vers, k);
        if (p.vers === b) {
          const ch = [b];
          let c = b;
          while (c !== a) ch.unshift((c = precedent.get(c)!));
          return ch;
        }
        file.push(p.vers);
      }
    }
    return null;
  }

  /** Indices des étapes qui ne suivent pas une transition connue (l’étape i ne vient pas de i − 1). */
  trous(etapes: string[]): number[] {
    const t: number[] = [];
    for (let i = 1; i < etapes.length; i++) if (!this.relies(etapes[i - 1], etapes[i])) t.push(i);
    return t;
  }

  /** Positions qui ont au moins un passage sortant : points de départ possibles. */
  departs(permis: (k: string) => boolean = () => true): string[] {
    return [...this.sortants.keys()].filter(permis).sort();
  }

  /**
   * Tirage reproductible : marche au hasard de « longueur » étapes, chaque passage étant une transition connue.
   * Essaie plusieurs départs et garde la marche la plus longue (au plus « longueur »).
   */
  tirer(graine: number, longueur: number, permis: (k: string) => boolean = () => true, depart?: string): string[] {
    const hasard = generateur(graine);
    const departs = depart ? [depart] : this.departs(permis);
    if (!departs.length) return [];
    let meilleure: string[] = [];
    for (let essai = 0; essai < 40 && meilleure.length < longueur; essai++) {
      const marche = [departs[Math.floor(hasard() * departs.length)]];
      while (marche.length < longueur) {
        const ici = marche[marche.length - 1];
        const suivants = this.depuis(ici).filter((p) => permis(p.vers) && p.vers !== marche[marche.length - 2]);
        if (!suivants.length) break;
        marche.push(suivants[Math.floor(hasard() * suivants.length)].vers);
      }
      if (marche.length > meilleure.length) meilleure = marche;
    }
    return meilleure;
  }
}
