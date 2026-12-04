import { describe, expect, it } from 'vitest';
import { bouclerAB, IPS, imageVoisine, presqueSature, tailleLisible, trierMedias } from './medias';

describe('médias personnels (spec 015)', () => {
  it('taille lisible en français et en anglais', () => {
    expect(tailleLisible(900, 'fr')).toBe('900 o');
    expect(tailleLisible(1536, 'en')).toBe('1.5 KB');
    expect(tailleLisible(12.34 * 1024 * 1024, 'fr')).toBe('12,3 Mo');
    expect(tailleLisible(2.5 * 1024 ** 3, 'en')).toBe('2.5 GB');
  });

  it('boucle A-B à l’image près : revient à A dès qu’on atteint B', () => {
    const a = 1.2;
    const b = 2.4;
    expect(bouclerAB(2.0, a, b)).toBe(2.0);
    expect(bouclerAB(2.4, a, b)).toBe(a);
    // Une image avant B (1/30 s), on continue ; à B moins un demi-écart d’image, on boucle déjà.
    expect(bouclerAB(b - 1 / IPS, a, b)).toBe(b - 1 / IPS);
    expect(bouclerAB(b - 0.4 / IPS, a, b)).toBe(a);
    // Avant A (on a reculé à la main) : on laisse faire. Boucle incomplète : aucun effet.
    expect(bouclerAB(0.5, a, b)).toBe(0.5);
    expect(bouclerAB(3, a, null)).toBe(3);
    expect(bouclerAB(3, b, a)).toBe(3);
  });

  it('image par image : une image de 1/30 s, sans sortir de la vidéo', () => {
    expect(imageVoisine(1, 1, 10)).toBeCloseTo(1 + 1 / IPS);
    expect(imageVoisine(1, -1, 10)).toBeCloseTo(1 - 1 / IPS);
    expect(imageVoisine(0.01, -1, 10)).toBe(0);
    expect(imageVoisine(9.99, 1, 10)).toBe(10);
  });

  it('avertit quand le stockage approche de la limite du navigateur', () => {
    expect(presqueSature(81, 100)).toBe(true);
    expect(presqueSature(50, 100)).toBe(false);
    expect(presqueSature(10, 0)).toBe(false);
  });

  it('la référence d’abord, puis les plus récents', () => {
    const l = trierMedias([
      { id: 'a', date: 1 },
      { id: 'b', date: 3 },
      { id: 'c', date: 2, reference: true },
    ]);
    expect(l.map((x) => x.id)).toEqual(['c', 'b', 'a']);
  });
});
