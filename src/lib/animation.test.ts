import { describe, expect, it } from 'vitest';
import poses from '../../docs/inventaire/poses.json';
import { adoucir, angle, animable, apparier, images, interpoler } from './animation';
import { arrondirPose, dist, L, placer, type Pose, type Pt } from './pose';

const toutes = poses as unknown as Record<string, Pose>;
const p = (id: string) => toutes[id];

describe('animation des transitions (spec 006)', () => {
  it('interpole un angle par le plus court chemin', () => {
    expect(angle(170, -170, 0.5)).toBeCloseTo(180, 5);
    expect(angle(-170, 170, 0.5)).toBeCloseTo(-180, 5);
    expect(angle(10, 30, 0.25)).toBeCloseTo(15, 5);
  });

  it('associe les personnes par rôle, et refuse ce qui ne se fond pas (profil et face, nombre différent)', () => {
    expect(apparier(p('fig-front-bird'), p('fig-throne'))).toEqual([0, 1]);
    // Shoulder sit : la voltige est créée avant la base.
    expect(apparier(p('fig-two-high'), p('fig-shoulder-sit'))).toEqual([1, 0]);
    expect(animable(p('fig-front-bird'), p('fig-two-high'))).toBe(false);
    expect(animable(p('fig-front-bird'), p('forme-tuck'))).toBe(false);
    expect(animable(undefined, p('fig-throne'))).toBe(false);
  });

  it('part exactement de la pose de départ et arrive exactement à celle d’arrivée', () => {
    const a = p('fig-front-bird');
    const b = p('fig-folded-leaf');
    expect(arrondirPose(interpoler(a, b, 0))).toEqual(arrondirPose(a));
    const fin = arrondirPose(interpoler(a, b, 1));
    expect(fin.personnes.map((x) => x.role)).toEqual(b.personnes.map((x) => x.role));
    expect(fin.personnes).toEqual(arrondirPose(b).personnes);
  });

  it('joue de bout en bout sans saut, longueurs justes à chaque image, pour toutes les paires animables', () => {
    // Comparaisons à la main plutôt qu’un expect par point : plus de 10 000 paires depuis le lot 4.
    const ids = Object.keys(toutes);
    let paires = 0;
    let pire = { saut: 0, paire: '' };
    let tronc = 0;
    for (const x of ids)
      for (const y of ids) {
        if (x === y || !animable(p(x), p(y))) continue;
        paires++;
        const film = images(p(x), p(y), 60);
        for (let k = 1; k < film.length; k++) {
          film[k].personnes.forEach((pers, i) => {
            const avant = placer(film[k - 1].personnes[i]);
            const ici = placer(pers);
            // Aucune articulation ne bondit d’une image à la suivante.
            const couples: [Pt, Pt][] = [
              [avant.hanche, ici.hanche],
              [avant.tete, ici.tete],
              ...avant.pieds.map((q, j): [Pt, Pt] => [q, ici.pieds[j]]),
              ...avant.mains.map((q, j): [Pt, Pt] => [q, ici.mains[j]]),
            ];
            for (const [m, n] of couples) if (dist(m, n) > pire.saut) pire = { saut: dist(m, n), paire: `${x} → ${y}` };
            tronc = Math.max(tronc, Math.abs(dist(ici.hanche, ici.taille) + dist(ici.taille, ici.epaules) - L.tronc * (pers.raccourci ?? 1)));
          });
        }
      }
    expect(paires).toBeGreaterThan(10);
    // Au plus 8 unités (moins d’un quinzième du cadre) d’une image à la suivante, sur 60 images.
    expect(pire.saut, pire.paire).toBeLessThan(8);
    expect(tronc).toBeLessThan(0.01);
  }, 60_000);

  it('adoucit le départ et l’arrivée', () => {
    expect(adoucir(0)).toBe(0);
    expect(adoucir(1)).toBe(1);
    expect(adoucir(0.1)).toBeLessThan(0.1);
    expect(adoucir(0.5)).toBeCloseTo(0.5, 5);
  });
});
