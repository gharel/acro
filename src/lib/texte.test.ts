import { describe, expect, it } from 'vitest';
import { distance, plat, rang, variantes, type Cherchable } from './texte';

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
    expect(rang(trone, 'trone')).toBe(0);
    expect(rang(etoile, 'etoille')).toBe(6);
  });
  it('cherche aussi dans le texte', () => {
    expect(rang(etoile, 'grand ecart')).toBe(5);
  });
  it('ne renvoie rien pour une requête sans rapport', () => {
    expect(rang(etoile, 'washing')).toBeNull();
  });
});

describe('recherche bilingue', () => {
  const oiseau: Cherchable = { noms: [plat('Front Bird'), plat('Oiseau')], alias: [plat('Bird'), plat('Front Plank')], texte: '' };
  const birdOnHands: Cherchable = { noms: [plat('Bird on Hands')], alias: [], texte: '' };
  const backBird: Cherchable = { noms: [plat('Back Bird')], alias: [], texte: '' };
  it('« bird » met Oiseau en tête : alias exact, rang 0', () => {
    expect(rang(oiseau, 'bird')).toBe(0);
    expect(rang(birdOnHands, 'bird')).toBe(1);
    expect(rang(backBird, 'bird')).toBe(2);
  });
  it('un mot français trouve le nom anglais, et l’inverse', () => {
    expect(rang(birdOnHands, 'oiseau')).toBe(1);
    expect(rang(birdOnHands, plat('oiseau sur les mains'))).not.toBeNull();
    expect(rang({ noms: [plat('Trône')], alias: [], texte: '' }, 'throne')).toBe(0);
    expect(rang({ noms: [plat('Reverse Star')], alias: [], texte: '' }, plat('étoile inversée'))).not.toBeNull();
  });
  it('traduit les expressions de plusieurs mots avant les mots seuls', () => {
    expect(variantes(plat('chauve-souris'))).toContain('bat');
    expect(variantes('handstand')).toContain('poirier');
  });
});

describe('recherche par numéro (spec 041)', () => {
  const douze: Cherchable = { noms: ['front bird'], alias: [], texte: 'oiseau 12 pieds', num: '12' };
  const autre: Cherchable = { noms: ['figure 12'], alias: [], texte: '', num: '120' };
  it('un numéro seul trouve la figure qui le porte, et elle seule', () => {
    for (const q of ['12', 'n 12', 'no 12', 'n12']) {
      expect(rang(douze, q)).toBe(0);
      expect(rang(autre, q)).toBeNull();
    }
  });
});
