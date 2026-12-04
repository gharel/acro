import { describe, expect, it } from 'vitest';
import { compressToEncodedURIComponent } from 'lz-string';
import { decoder, encoder } from './partage';

describe('partage par lien (spec 010)', () => {
  const etapes = [
    { cle: 'fig-front-bird', duree: 20 },
    { cle: 'transition-front-bird-to-star', duree: 0 },
    { cle: 'fig-star', duree: 15 },
  ];

  it('fait l’aller-retour sans perte', () => {
    expect(decoder(encoder('Mon enchaînement « test »', etapes))).toEqual({ nom: 'Mon enchaînement « test »', etapes });
  });

  it('ne met que le nom et les étapes dans le lien (spec 002)', () => {
    const code = encoder('Séance', etapes);
    const brut = decoder(code)!;
    expect(Object.keys(brut).sort()).toEqual(['etapes', 'nom']);
    for (const e of brut.etapes) expect(Object.keys(e).sort()).toEqual(['cle', 'duree']);
  });

  it('refuse un lien abîmé ou hors schéma', () => {
    expect(decoder('n’importe quoi')).toBeNull();
    expect(decoder('')).toBeNull();
    expect(decoder(compressToEncodedURIComponent(JSON.stringify({ v: 1, n: 'x', e: [] })))).toBeNull();
    expect(decoder(compressToEncodedURIComponent(JSON.stringify({ v: 2, n: 'x', e: [['a', 1]] })))).toBeNull();
    expect(decoder(compressToEncodedURIComponent(JSON.stringify({ v: 1, n: 'x', e: [['a', -5]] })))).toBeNull();
  });
});
