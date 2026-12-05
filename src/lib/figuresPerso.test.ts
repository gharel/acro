import { describe, expect, it } from 'vitest';
import { decompressFromEncodedURIComponent } from 'lz-string';
import { ajoutsGraphe, decoderFigure, encoderFigure, SchemaFigurePerso, versEntree, type FigurePerso } from './figuresPerso';
import type { Noeud } from './graphe';

const figure = (x: Partial<FigurePerso> = {}): FigurePerso =>
  SchemaFigurePerso.parse({
    id: 'perso-abc',
    fr: 'Ma chaise',
    description: 'La voltige s’assoit sur les pieds de la base.',
    consignes: { base: 'Jambes verticales\nTalons au-dessus des hanches', parade: 'Près des épaules' },
    prerequis: ['fig-front-bird'],
    vientDe: ['fig-front-bird'],
    vaVers: ['fig-throne', 'p:inconnue'],
    cree: 1,
    modifie: 2,
    ...x,
  });

describe('figures personnelles', () => {
  it('exige un nom, en français ou en anglais', () => {
    expect(SchemaFigurePerso.safeParse({ id: 'perso-x', cree: 0, modifie: 0 }).success).toBe(false);
    expect(SchemaFigurePerso.safeParse({ id: 'perso-x', en: 'My chair', cree: 0, modifie: 0 }).success).toBe(true);
    expect(SchemaFigurePerso.safeParse({ id: 'fig-x', en: 'My chair', cree: 0, modifie: 0 }).success).toBe(false);
    expect(SchemaFigurePerso.safeParse({ id: 'perso-x', en: 'A', sources: ['javascript:alert(1)'], cree: 0, modifie: 0 }).success).toBe(false);
  });

  it('devient une entrée de la bibliothèque, consignes rangées par rôle', () => {
    const e = versEntree(figure());
    expect(e).toMatchObject({ id: 'perso-abc', type: 'figure', fr: 'Ma chaise', en: 'Ma chaise', statut: 'decrite', prerequisIds: ['fig-front-bird'] });
    expect(e.perso).toEqual({ base: ['Jambes verticales', 'Talons au-dessus des hanches'], voltige: [], parade: ['Près des épaules'] });
    expect(versEntree(figure({ fr: undefined, en: 'My chair' }))).toMatchObject({ en: 'My chair', fr: null });
  });

  it('ajoute ses passages au graphe et se place près de ses voisins sur la carte', () => {
    const noeuds = new Map<string, Noeud>([
      ['fig-front-bird', { k: 'fig-front-bird', nom: 'Bird', fig: 'fig-front-bird', x: 100, y: 100 }],
      ['fig-throne', { k: 'fig-throne', nom: 'Throne', fig: 'fig-throne', x: 200, y: 100 }],
    ]);
    const { noeuds: n, passages } = ajoutsGraphe([figure()], noeuds);
    expect(passages).toEqual([
      { de: 'fig-front-bird', vers: 'perso-abc', type: 'perso', ref: 'perso-abc' },
      { de: 'perso-abc', vers: 'fig-throne', type: 'perso', ref: 'perso-abc' },
    ]);
    expect(n[0]).toMatchObject({ k: 'perso-abc', fig: 'perso-abc', x: 164, y: 114 });
    expect(ajoutsGraphe([figure({ vientDe: [], vaVers: [] })], noeuds).noeuds[0].x).toBeUndefined();
  });

  it('se partage par un lien qui ne porte que la figure', () => {
    const code = encoderFigure(figure());
    const brut = decompressFromEncodedURIComponent(code)!;
    expect(brut).not.toMatch(/perso-abc|"cree"|"modifie"/);
    const recue = decoderFigure(code)!;
    expect(recue).toMatchObject({ fr: 'Ma chaise', consignes: { parade: 'Près des épaules' }, vaVers: ['fig-throne', 'p:inconnue'] });
    expect(decoderFigure('nimporte-quoi')).toBeNull();
    expect(decoderFigure(encoderFigure(figure()).slice(0, 10))).toBeNull();
  });
});
