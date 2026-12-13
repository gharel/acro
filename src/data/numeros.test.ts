import { describe, expect, it } from 'vitest';
import figures from './gen/figures.json';
import bases from './gen/bases.json';
import type { Entree } from './types';

describe('numéros des formes et des figures (spec 041)', () => {
  const toutes = [...(figures as Entree[]), ...(bases as Entree[])].filter((e) => e.type === 'figure' || e.type === 'forme');
  it('chaque forme et chaque figure a un numéro, sans doublon', () => {
    const n = toutes.map((e) => e.numero);
    expect(n.every((x) => Number.isInteger(x) && x! > 0)).toBe(true);
    expect(new Set(n).size).toBe(n.length);
  });
  it('les formes viennent en premier', () => {
    const formes = toutes.filter((e) => e.type === 'forme').map((e) => e.numero!);
    const figs = toutes.filter((e) => e.type === 'figure').map((e) => e.numero!);
    expect(Math.max(...formes)).toBeLessThan(Math.min(...figs));
  });
});
