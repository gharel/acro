import { describe, expect, it } from 'vitest';
import type { EntreeIndexee } from '@/data';
import { filtrer, type Filtres } from './Bibliotheque';

const e = (id: string, type: string, numero?: number) => ({ id, type, en: id, fr: id, alias: [], numero, _c: { noms: [id], alias: [], texte: '' } }) as unknown as EntreeIndexee;
const f = (x: Partial<Filtres>): Filtres => ({ q: '', onglet: 'tout', famille: '', niveau: '', pratique: '', sansInversion: false, favoris: false, schema: false, decrites: false, tri: 'nom', ...x });
const ids = (l: EntreeIndexee[]) => l.map((x) => x.id);

describe('tri par numéro (spec 043)', () => {
  const tout = [e('zeta', 'figure', 120), e('alpha', 'figure', 13), e('sans', 'figure'), e('beta', 'figure', 12), e('perso-b', 'figure', 1), e('trans', 'transition', 2), e('forme', 'forme', 3)];
  it('range chaque type par numéro croissant, 12 avant 120, les entrées sans numéro à la fin', () => {
    expect(ids(filtrer(tout, f({ onglet: 'figure', tri: 'numero' }), new Set(), (x) => x.id))).toEqual(['beta', 'alpha', 'zeta', 'perso-b', 'sans']);
  });
  it('dans « Tout », garde l’ordre des types', () => {
    expect(ids(filtrer(tout, f({ tri: 'numero' }), new Set(), (x) => x.id))).toEqual(['beta', 'alpha', 'zeta', 'perso-b', 'sans', 'trans', 'forme']);
  });
  it('une recherche garde l’ordre de pertinence d’abord', () => {
    const l = [e('bird', 'figure', 50), e('front bird', 'figure', 14)];
    l[1]._c.noms = ['front bird'];
    expect(ids(filtrer(l, f({ onglet: 'figure', tri: 'numero', q: 'bird' }), new Set(), (x) => x.id))).toEqual(['bird', 'front bird']);
  });
});
