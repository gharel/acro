import { describe, expect, it } from 'vitest';
import { aRevoir, cleJour, debutJour, estSue, nouvelleCarte, reviser, serieJours } from './repetition';

const T0 = new Date(2026, 11, 5, 9, 30).getTime();
const jours = (t: number) => Math.round((debutJour(t) - debutJour(T0)) / 86_400_000);

describe('répétition espacée', () => {
  it('une carte sue s’éloigne : 1, 3 puis environ 8 jours', () => {
    let c = nouvelleCarte('x', T0);
    c = reviser(c, 2, T0);
    expect(jours(c.prochaine)).toBe(1);
    c = reviser(c, 2, c.prochaine);
    expect(c.intervalle).toBe(3);
    c = reviser(c, 2, c.prochaine);
    expect(c.intervalle).toBeGreaterThanOrEqual(7);
    expect(estSue(c)).toBe(true);
    expect(c.justes).toBe(3);
  });

  it('une carte ratée revient le jour même et repart de zéro', () => {
    let c = nouvelleCarte('x', T0);
    c = reviser(reviser(reviser(c, 2, T0), 2, T0), 2, T0);
    const avant = c.facilite;
    c = reviser(c, 0, T0);
    expect(c.repetitions).toBe(0);
    expect(c.intervalle).toBe(0);
    expect(c.prochaine - T0).toBe(10 * 60_000);
    expect(c.facilite).toBeLessThan(avant);
    expect(aRevoir([c], T0)).toHaveLength(1);
  });

  it('une réponse hésitante revient plus tôt qu’une réponse sue', () => {
    const base = reviser(reviser(nouvelleCarte('x', T0), 2, T0), 2, T0);
    expect(reviser(base, 1, T0).intervalle).toBeLessThan(reviser(base, 2, T0).intervalle);
  });

  it('la facilité reste entre 1,3 et 3', () => {
    let c = nouvelleCarte('x', T0);
    for (let i = 0; i < 30; i++) c = reviser(c, 0, T0);
    expect(c.facilite).toBe(1.3);
    for (let i = 0; i < 40; i++) c = reviser(c, 2, T0);
    expect(c.facilite).toBe(3);
  });

  it('à revoir : échéances du jour, les plus anciennes d’abord', () => {
    const a = { ...nouvelleCarte('a', T0), prochaine: T0 - 5 };
    const b = { ...nouvelleCarte('b', T0), prochaine: T0 - 50 };
    const demain = { ...nouvelleCarte('c', T0), prochaine: debutJour(T0) + 86_400_000 + 1 };
    expect(aRevoir([a, b, demain], T0).map((c) => c.id)).toEqual(['b', 'a']);
  });

  it('série de jours : compte jusqu’à hier si rien aujourd’hui', () => {
    const j = (n: number) => cleJour(T0 - n * 86_400_000);
    expect(serieJours([j(0), j(1), j(2)], T0)).toBe(3);
    expect(serieJours([j(1), j(2)], T0)).toBe(2);
    expect(serieJours([j(2), j(3)], T0)).toBe(0);
    expect(serieJours([], T0)).toBe(0);
  });
});
