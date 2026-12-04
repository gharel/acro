import { describe, expect, it } from 'vitest';
import { Graphe, type DonneesGraphe } from './graphe';
import donnees from '@/data/gen/graphe.json';

const petit: DonneesGraphe = {
  noeuds: ['a', 'b', 'c', 'd', 'e'].map((k) => ({ k, nom: k.toUpperCase() })),
  passages: [
    { de: 'a', vers: 'b', type: 'transition', ref: 't1' },
    { de: 'b', vers: 'c', type: 'transition', ref: 't2' },
    { de: 'c', vers: 'd', type: 'pop', ref: 'p1' },
    { de: 'a', vers: 'c', type: 'whip', ref: 'w1' },
  ],
};

describe('Graphe', () => {
  const g = new Graphe(petit);

  it('liste les passages sortants et entrants', () => {
    expect(g.depuis('a').map((p) => p.vers).sort()).toEqual(['b', 'c']);
    expect(g.vers('c').map((p) => p.de).sort()).toEqual(['a', 'b']);
    expect(g.relies('a', 'b')).toBe(true);
    expect(g.relies('b', 'a')).toBe(false);
  });

  it('trouve le plus court chemin', () => {
    expect(g.chemin('a', 'd')).toEqual(['a', 'c', 'd']);
    expect(g.chemin('a', 'd', (k) => k !== 'c')).toBeNull();
    expect(g.chemin('d', 'a')).toBeNull();
  });

  it('signale les passages sans transition connue', () => {
    expect(g.trous(['a', 'b', 'c'])).toEqual([]);
    expect(g.trous(['a', 'b', 'e', 'c'])).toEqual([2, 3]);
  });

  it('tire le même enchaînement pour la même graine', () => {
    const vrai = new Graphe(donnees as DonneesGraphe);
    const t1 = vrai.tirer(4242, 5);
    expect(t1.length).toBeGreaterThan(1);
    expect(vrai.tirer(4242, 5)).toEqual(t1);
    expect(vrai.trous(t1)).toEqual([]);
  });

  it('respecte le filtre des positions permises', () => {
    const vrai = new Graphe(donnees as DonneesGraphe);
    const permis = (k: string) => !k.includes('throne');
    for (let s = 1; s < 20; s++) expect(vrai.tirer(s, 4, permis).some((k) => k.includes('throne'))).toBe(false);
  });
});
