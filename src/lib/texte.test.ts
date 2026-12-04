import { describe, expect, it } from 'vitest';
import { distance, plat, rang, type Cherchable } from './texte';

const etoile: Cherchable = { noms: [plat('Star'), plat('Étoile')], alias: [], texte: plat('Inversion en grand écart') };
const trone: Cherchable = { noms: [plat('Throne')], alias: [plat('Trône')], texte: '' };

describe('plat', () => {
  it('retire accents, casse et ponctuation', () => {
    expect(plat('Étoile')).toBe('etoile');
    expect(plat('L’oiseau  libre !')).toBe('l oiseau libre');
    expect(plat(null)).toBe('');
  });
});

describe('distance', () => {
  it('compte les transpositions comme une seule faute', () => {
    expect(distance('etoile', 'eotile')).toBe(1);
    expect(distance('etoile', 'etoille')).toBe(1);
    expect(distance('star', 'throne', 2)).toBe(3);
  });
});

describe('rang', () => {
  it('trouve Étoile ou Star quelle que soit la graphie (spec 004)', () => {
    for (const q of ['etoile', 'Étoile', 'Star', 'star', 'étoille']) expect(rang(etoile, plat(q))).not.toBeNull();
  });
  it('classe le nom exact avant le début de nom, l’alias et la faute de frappe', () => {
    expect(rang(etoile, 'star')).toBe(0);
    expect(rang(etoile, 'sta')).toBe(1);
    expect(rang(trone, 'trone')).toBe(3);
    expect(rang(etoile, 'etoille')).toBe(6);
  });
  it('cherche aussi dans le texte', () => {
    expect(rang(etoile, 'grand ecart')).toBe(5);
  });
  it('ne renvoie rien pour une requête sans rapport', () => {
    expect(rang(etoile, 'washing')).toBeNull();
  });
});
