import { describe, expect, it } from 'vitest';
import { construire, placer, poseValide, type Personne } from './pose';
import { angleDe, borner, bornerDetail, bornerJointure, horsLimites, LIMITES, ramenerDansAmplitude } from './limites';
import { pivoter } from './retouche';
import { dessiner } from './corps';

// Debout, regard vers la droite (k = 1) : bras le long du corps, jambes droites.
const debout = (): Personne => construire({ role: 'base', hanche: [60, 80], tronc: -90, k: 1, jambes: [{ a: 90, b: 90 }], bras: [{ a: 90, b: 90 }] });

describe('amplitudes des articulations (spec 035)', () => {
  it('debout, tout est à zéro et dans les bornes', () => {
    const p = debout();
    expect(angleDe(p, 'hanche0')).toBeCloseTo(0, 1);
    expect(angleDe(p, 'genou0')).toBeCloseTo(0, 1);
    expect(angleDe(p, 'epaule1')).toBeCloseTo(0, 1);
    expect(angleDe(p, 'coude1')).toBeCloseTo(0, 1);
    expect(angleDe(p, 'cou')).toBeCloseTo(0, 1);
    expect(horsLimites(p)).toEqual([]);
  });
  it('les flexions se mesurent du côté du ventre', () => {
    const p = debout();
    // Cuisse vers l’avant (droite), tibia vers l’arrière (gauche) : hanche et genou fléchis à 90°.
    const assis: Personne = { ...p, jambes: [{ a: 0, b: 90 }, { a: 0, b: 90 }], bras: [{ a: 90, b: 0 }, { a: 90, b: 0 }] };
    expect(angleDe(assis, 'hanche0')).toBeCloseTo(90, 1);
    expect(angleDe(assis, 'genou0')).toBeCloseTo(90, 1);
    expect(angleDe(assis, 'coude0')).toBeCloseTo(90, 1);
    // Même pose regardant à gauche : mêmes angles.
    const gauche: Personne = { ...assis, k: -1, jambes: [{ a: 180, b: 90 }, { a: 180, b: 90 }], bras: [{ a: 90, b: 180 }, { a: 90, b: 180 }] };
    expect(angleDe(gauche, 'hanche1')).toBeCloseTo(90, 1);
    expect(angleDe(gauche, 'genou1')).toBeCloseTo(90, 1);
    expect(angleDe(gauche, 'coude1')).toBeCloseTo(90, 1);
  });
  it('bras tendus au-dessus de la tête : épaule à 180°, dans les bornes', () => {
    const p: Personne = { ...debout(), bras: [{ a: -90, b: -90 }, { a: -90, b: -90 }] };
    expect(angleDe(p, 'epaule0')).toBeCloseTo(180, 1);
    expect(horsLimites(p)).toEqual([]);
  });
  it('un genou plié vers l’avant est ramené à sa borne, le pied suit', () => {
    const p = debout();
    const genou = placer(p).genoux[0];
    const q = borner(p, pivoter(p, 'pied0', [genou[0] + 10, genou[1]]));
    expect(angleDe(q, 'genou0')).toBeCloseTo(LIMITES.genou[0], 1);
    expect(horsLimites(q)).toEqual([]);
  });
  it('un coude ne se plie pas au-delà de sa borne', () => {
    const p = debout();
    const coude = placer(p).coudes[0];
    const q = borner(p, pivoter(p, 'main0', [coude[0] - 2, coude[1] - 10]));
    expect(angleDe(q, 'coude0')!).toBeLessThanOrEqual(LIMITES.coude[1] + 0.01);
  });
  it('une jointure déjà hors bornes que le geste ne touche pas reste telle quelle', () => {
    const p: Personne = { ...debout(), bras: [{ a: 90, b: 150 }, { a: 90, b: 90 }] };
    expect(horsLimites(p).map((h) => h.j)).toEqual(['coude0']);
    const q = borner(p, pivoter(p, 'genou1', [80, 90]));
    expect(q.bras[0]).toEqual(p.bras[0]);
    expect(bornerJointure(p, 'coude0').bras[0].b).not.toBe(150);
  });
  it('vue de face : rien n’est mesuré', () => {
    expect(angleDe({ ...debout(), face: true }, 'genou0')).toBeNull();
  });
});

describe('tête tournée (spec 035)', () => {
  it('le nez passe de l’autre côté, la pose reste valide', () => {
    const p = debout();
    const avant = dessiner({ personnes: [p] }).couches[0].formes;
    const apres = dessiner({ personnes: [{ ...p, regard: -1 }] }).couches[0].formes;
    // Les deux dernières formes sont le nez et les cheveux (spec 038) : les deux changent de côté, le reste ne bouge pas.
    expect(apres.at(-1)).not.toBe(avant.at(-1));
    expect(apres.at(-2)).not.toBe(avant.at(-2));
    expect(apres.slice(0, -2)).toEqual(avant.slice(0, -2));
    expect(poseValide({ personnes: [{ ...p, regard: -1 }] })).toBe(true);
    expect(poseValide({ personnes: [{ ...p, regard: 2 }] })).toBe(false);
  });
});

describe('butées visibles (analyse UX des éditeurs)', () => {
  it('un geste arrêté par une borne dit quelle jointure a buté, à quel angle', () => {
    const p = debout();
    const genou = placer(p).genoux[0];
    const { personne, butees } = bornerDetail(p, pivoter(p, 'pied0', [genou[0] + 10, genou[1]]));
    expect(butees).toEqual([{ j: 'genou0', angle: LIMITES.genou[0] }]);
    expect(horsLimites(personne)).toEqual([]);
  });
  it('un geste dans les bornes ne signale rien', () => {
    const p = debout();
    const genou = placer(p).genoux[0];
    expect(bornerDetail(p, pivoter(p, 'pied0', [genou[0] - 10, genou[1] + 10])).butees).toEqual([]);
  });
  it('« Ramener dans l’amplitude » remet chaque jointure dans ses bornes', () => {
    const p: Personne = { ...debout(), bras: [{ a: 90, b: 150 }, { a: 90, b: 90 }], jambes: [{ a: 90, b: 30 }, { a: 90, b: 90 }] };
    expect(horsLimites(p).map((h) => h.j)).toEqual(['genou0', 'coude0']);
    const q = ramenerDansAmplitude(p);
    expect(horsLimites(q)).toEqual([]);
    expect(q.bras[1]).toEqual(p.bras[1]);
    expect(ramenerDansAmplitude(q)).toBe(q);
  });
});
