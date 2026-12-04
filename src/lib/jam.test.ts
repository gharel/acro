import { describe, expect, it } from 'vitest';
import { apparier, cleDuo, duosDuGroupe, planJam, type Present } from './jam';
import { etat, phases } from './minuteur';

const tous = (noms: string[]): Present[] => noms.map((surnom) => ({ surnom, roles: ['base', 'voltige', 'parade'] }));

describe('jam (spec 014)', () => {
  it('effectif pair : des duos base et voltige, chacun une seule fois', () => {
    const g = apparier(tous(['A', 'B', 'C', 'D', 'E', 'F']), new Map(), new Map(), 1);
    expect(g).toHaveLength(3);
    expect(g.every((x) => !x.parade)).toBe(true);
    expect(g.flatMap((x) => [x.base, x.voltige]).sort()).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
  });

  it('effectif impair : un groupe de trois avec une parade', () => {
    const g = apparier(tous(['A', 'B', 'C', 'D', 'E']), new Map(), new Map(), 2);
    expect(g).toHaveLength(2);
    expect(g.filter((x) => x.parade)).toHaveLength(1);
    expect(g.flatMap((x) => [x.base, x.voltige, x.parade ?? []].flat()).sort()).toEqual(['A', 'B', 'C', 'D', 'E']);
  });

  it('respecte les rôles possibles de chacun', () => {
    const presents: Present[] = [
      { surnom: 'Base1', roles: ['base'] },
      { surnom: 'Base2', roles: ['base'] },
      { surnom: 'Vol1', roles: ['voltige'] },
      { surnom: 'Vol2', roles: ['voltige'] },
      { surnom: 'Par', roles: ['parade'] },
    ];
    for (let graine = 1; graine < 20; graine++) {
      const g = apparier(presents, new Map(), new Map(), graine);
      for (const x of g) {
        expect(x.base.startsWith('Base')).toBe(true);
        expect(x.voltige.startsWith('Vol')).toBe(true);
        if (x.parade) expect(x.parade).toBe('Par');
      }
    }
  });

  it('pas de duo répété avant épuisement : 6 présents sur 3 tours, 8 sur 4 tours', () => {
    for (const noms of [
      ['A', 'B', 'C', 'D', 'E', 'F'],
      ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    ]) {
      const tours = planJam(tous(noms), noms.length / 2, 7);
      const vus = new Set<string>();
      for (const t of tours)
        for (const g of t)
          for (const d of duosDuGroupe(g)) {
            expect(vus.has(d), `duo répété ${d}`).toBe(false);
            vus.add(d);
          }
    }
  });

  it('équilibre base et voltige au fil des tours pour qui peut tout faire', () => {
    const noms = ['A', 'B', 'C', 'D'];
    const tours = planJam(tous(noms), 4, 3);
    for (const n of noms) {
      const bases = tours.flat().filter((g) => g.base === n).length;
      expect(bases, `${n} en base`).toBeGreaterThanOrEqual(1);
      expect(bases, `${n} en base`).toBeLessThanOrEqual(3);
    }
  });

  it('cleDuo ne dépend pas de l’ordre', () => {
    expect(cleDuo('Lou', 'Sam')).toBe(cleDuo('Sam', 'Lou'));
  });

  it('rotations : l’horloge simulée passe d’un tour au suivant', () => {
    // Tours de 3 min avec 30 s de changement : à 3 min 10 s, on change de partenaire ; à 3 min 31 s, tour 2.
    const ph = phases({ travail: 180, repos: 30, tours: 4 });
    expect(ph[etat(ph, 5_000 + 190_000).index].type).toBe('repos');
    expect(ph[etat(ph, 5_000 + 211_000).index].tour).toBe(2);
  });
});
