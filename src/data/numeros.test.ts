import { describe, expect, it } from 'vitest';
import figures from './gen/figures.json';
import bases from './gen/bases.json';
import mouvements from './gen/mouvements.json';
import exercices from './gen/exercices.json';
import type { Entree } from './types';
import { prochainNumero } from '@/lib/figuresPerso';

const toutes = [...(figures as Entree[]), ...(bases as Entree[]), ...(mouvements as Entree[]), ...(exercices as Entree[])];
// Une série par type ; les formes partagent celle des figures (spec 041).
const serie = (e: Entree) => (e.type === 'forme' ? 'figure' : e.type);

describe('numéros d’identification (spec 041, tous les types)', () => {
  it('chaque entrée a un numéro entier positif', () => {
    expect(toutes.filter((e) => !Number.isInteger(e.numero) || e.numero! < 1).map((e) => e.id)).toEqual([]);
  });
  it('les numéros sont uniques dans leur série', () => {
    const vus = new Set<string>();
    const doublons = toutes.filter((e) => {
      const k = `${serie(e)}:${e.numero}`;
      const dejaVu = vus.has(k);
      vus.add(k);
      return dejaVu;
    });
    expect(doublons.map((e) => e.id)).toEqual([]);
  });
  it('les formes viennent en premier', () => {
    const formes = toutes.filter((e) => e.type === 'forme').map((e) => e.numero!);
    const figs = toutes.filter((e) => e.type === 'figure').map((e) => e.numero!);
    expect(Math.max(...formes)).toBeLessThan(Math.min(...figs));
  });
  it('une figure personnelle reçoit le plus grand numéro + 1', () => {
    expect(prochainNumero([])).toBe(1);
    expect(prochainNumero([{ numero: 3 }, {}, { numero: 7 }])).toBe(8);
  });
});
