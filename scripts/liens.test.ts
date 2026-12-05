import { describe, expect, it } from 'vitest';
import { collecter, liensMorts, rapport, verdict, verifierTout } from './liens';

describe('contrôle des liens (spec 024)', () => {
  it('collecte les adresses uniques des sources et des vidéos, avec leurs entrées', () => {
    const m = collecter([
      { id: 'fig-a', sources: ['https://a.org/1', 'https://b.org/2'], video: 'https://v.org/x' },
      { id: 'fig-b', sources: ['https://a.org/1'] },
    ]);
    expect([...m.keys()].sort()).toEqual(['https://a.org/1', 'https://b.org/2', 'https://v.org/x']);
    expect(m.get('https://a.org/1')).toEqual(['fig-a', 'fig-b']);
  });

  it('lit aussi les sources écrites en objet { url } dans l’inventaire', () => {
    const m = collecter([{ id: 'fig-a', sources: [{ url: 'https://a.org/1' }, 'https://b.org/2', {}] }]);
    expect([...m.keys()].sort()).toEqual(['https://a.org/1', 'https://b.org/2']);
  });

  it('liste les seuls liens morts, triés et sans doublon, pour la mention « source à remplacer »', () => {
    expect(
      liensMorts([
        { url: 'https://z.org/disparu', statut: 404, entrees: ['fig-a'] },
        { url: 'https://a.org/robots', statut: 403, entrees: ['fig-b'] },
        { url: 'https://b.org/vivant', statut: 200, entrees: ['fig-c'] },
        { url: 'https://c.org/nom', statut: null, erreur: 'ENOTFOUND', entrees: ['fig-d'] },
      ]),
    ).toEqual(['https://c.org/nom', 'https://z.org/disparu']);
  });

  it('ne déclare mort que l’introuvable : un refus aux robots est à vérifier', () => {
    expect(verdict({ statut: 200 })).toBe('ok');
    expect(verdict({ statut: 301 })).toBe('ok');
    expect(verdict({ statut: 404 })).toBe('mort');
    expect(verdict({ statut: 410 })).toBe('mort');
    expect(verdict({ statut: null, erreur: 'ENOTFOUND' })).toBe('mort');
    expect(verdict({ statut: 403 })).toBe('a-verifier');
    expect(verdict({ statut: 429 })).toBe('a-verifier');
    expect(verdict({ statut: 503 })).toBe('a-verifier');
    expect(verdict({ statut: null, erreur: 'TimeoutError' })).toBe('a-verifier');
  });

  it('produit un rapport lisible, une section par verdict', async () => {
    const reponses: Record<string, { statut: number | null; erreur?: string }> = {
      'https://a.org/1': { statut: 200 },
      'https://a.org/2': { statut: 404 },
      'https://b.org/3': { statut: 403 },
    };
    const r = await verifierTout(
      collecter([
        { id: 'fig-a', sources: ['https://a.org/1', 'https://a.org/2'] },
        { id: 'fig-b', sources: ['https://b.org/3'] },
      ]),
      async (u) => reponses[u],
    );
    const md = rapport(r, '2026-12-07');
    expect(md).toContain('# Contrôle des liens du 2026-12-07');
    expect(md).toContain('3 liens vérifiés : 1 répondent, 1 morts, 1 à vérifier à la main.');
    expect(md).toMatch(/## Liens morts[\s\S]*\| https:\/\/a\.org\/2 \| 404 \| fig-a \|[\s\S]*## À vérifier/);
    expect(md).toMatch(/## À vérifier à la main[\s\S]*\| https:\/\/b\.org\/3 \| 403 \| fig-b \|/);
  });
});
