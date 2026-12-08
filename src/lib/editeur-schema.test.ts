// Code commun des éditeurs de schémas (copie de perso/socle/editeur-schema.ts).
import { describe, expect, it } from 'vitest';
import {
  decalage,
  defaireGeste,
  HISTORIQUE_MAX,
  historique,
  plusProche,
  poserEtat,
  refaireGeste,
  suiviButees,
  texteButee,
  validerGeste,
  vise,
  type Point,
} from './editeur-schema';

describe('éditeur de schémas : code commun', () => {
  it('historique : valider, défaire, refaire, 50 gestes au plus', () => {
    let h = historique(0);
    h = validerGeste(h, 0, 1);
    h = poserEtat(h, 2);
    h = validerGeste(h, 1, 2);
    expect(h).toEqual({ passe: [0, 1], present: 2, futur: [] });
    h = defaireGeste(h);
    expect(h).toEqual({ passe: [0], present: 1, futur: [2] });
    expect(refaireGeste(h)).toEqual({ passe: [0, 1], present: 2, futur: [] });
    expect(defaireGeste(historique(5))).toEqual(historique(5));
    expect(refaireGeste(historique(5))).toEqual(historique(5));
    // Un nouveau geste efface le futur.
    expect(validerGeste(h, 1, 9).futur).toEqual([]);
    let long = historique(0);
    for (let i = 1; i <= 80; i++) long = validerGeste(long, i - 1, i);
    expect(long.passe).toHaveLength(HISTORIQUE_MAX);
    expect(long.passe[0]).toBe(80 - HISTORIQUE_MAX);
  });

  it('point le plus proche dans la tolérance ; à égalité, le premier de la liste', () => {
    const points: [string, Point][] = [['a', [0, 0]], ['b', [10, 0]], ['c', [5, 0]]];
    expect(plusProche(points, [9, 0], 4)?.cle).toBe('b');
    expect(plusProche(points, [50, 0], 4)).toBeNull();
    // [2.5, 0] est à égale distance de a et de c : a, premier de la liste, gagne.
    expect(plusProche(points, [2.5, 0], 4)?.cle).toBe('a');
    expect(plusProche(points, [4, 3], 5)).toMatchObject({ cle: 'c', point: [5, 0] });
  });

  it('le point saisi ne saute pas sous le doigt', () => {
    const point: Point = [100, 50];
    const appui: Point = [110, 45];
    const d = decalage(point, appui);
    expect(vise(appui, d)).toEqual(point);
    expect(vise([120, 45], d)).toEqual([110, 50]);
  });

  it('butée annoncée une fois par jointure et par geste', () => {
    const b = suiviButees();
    expect(b.signaler('genou')).toBe(true);
    expect(b.signaler('genou')).toBe(false);
    expect(b.signaler('coude')).toBe(true);
    b.oublier();
    expect(b.signaler('coude')).toBe(true);
    expect(texteButee('genou proche', -4.6)).toBe('Amplitude atteinte : genou proche (−5°)');
  });
});
