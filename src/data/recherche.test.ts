// Recherche sur les vraies données : français et anglais donnent les mêmes figures en tête.
import { describe, expect, it } from 'vitest';
import figures from './gen/figures.json';
import { plat, rang, type Cherchable } from '@/lib/texte';

type E = { id: string; en: string; fr?: string; alias: string[] };
const l = (figures as E[]).map((e) => ({ id: e.id, c: { noms: [plat(e.en), plat(e.fr)].filter(Boolean), alias: e.alias.map(plat), texte: '' } as Cherchable }));
const tete = (q: string, n = 5) =>
  l
    .map((x) => ({ id: x.id, r: rang(x.c, plat(q)) }))
    .filter((x) => x.r !== null)
    .sort((a, b) => a.r! - b.r! || a.id.localeCompare(b.id))
    .slice(0, n)
    .map((x) => x.id);

describe('recherche bilingue sur la bibliothèque', () => {
  it('« bird » et « oiseau » mettent Oiseau dans les premiers résultats', () => {
    expect(tete('bird')).toContain('fig-front-bird');
    expect(tete('oiseau')).toContain('fig-front-bird');
  });
  it('« throne » trouve Trône, « oiseau sur les mains » trouve Bird on Hands', () => {
    expect(tete('throne', 1)).toEqual(['fig-throne']);
    expect(tete('oiseau sur les mains')).toContain('fig-bird-on-hands');
    expect(tete('étoile inversée')).toContain('fig-reverse-star');
  });
});
