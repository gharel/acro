import { describe, expect, it } from 'vitest';
import { debutPhase, dureeTotale, etat, phases } from './minuteur';

describe('minuteur d’intervalles', () => {
  const ph = phases({ travail: 30, repos: 15, tours: 3, exercices: ['a', 'b'] });

  it('préparation, puis travail et repos, sans repos après le dernier tour', () => {
    expect(ph.map((p) => `${p.type}:${p.duree}`)).toEqual(['preparation:5', 'travail:30', 'repos:15', 'travail:30', 'repos:15', 'travail:30']);
    expect(dureeTotale(ph)).toBe(125);
  });

  it('les exercices tournent et le repos annonce le suivant', () => {
    expect(ph.filter((p) => p.type === 'travail').map((p) => p.exercice)).toEqual(['a', 'b', 'a']);
    expect(ph.filter((p) => p.type === 'repos').map((p) => p.exercice)).toEqual(['b', 'a']);
    expect(ph[0].exercice).toBe('a');
  });

  it('état exact sur l’horloge simulée, y compris après une longue veille', () => {
    expect(etat(ph, 0)).toEqual({ index: 0, restantMs: 5000, fini: false });
    expect(etat(ph, 4999).index).toBe(0);
    expect(etat(ph, 5000)).toEqual({ index: 1, restantMs: 30000, fini: false });
    expect(etat(ph, 36_000)).toEqual({ index: 2, restantMs: 14_000, fini: false });
    expect(etat(ph, 124_999).index).toBe(5);
    expect(etat(ph, 125_000).fini).toBe(true);
    expect(etat(ph, 3_600_000).fini).toBe(true);
  });

  it('passer à la phase suivante revient à sauter à son début', () => {
    expect(etat(ph, debutPhase(ph, 3))).toEqual({ index: 3, restantMs: 30000, fini: false });
  });

  it('valeurs bornées et repos nul sans phase de repos', () => {
    const p = phases({ travail: 1, repos: 0, tours: 200, preparation: 0 });
    expect(p).toHaveLength(50);
    expect(p.every((x) => x.type === 'travail' && x.duree === 5)).toBe(true);
  });
});
