import { describe, expect, it } from 'vitest';
import { construire, miroir, poseValide, type Pose } from './pose';
import { contient, deplacerObjet, formesObjet, miroirObjet, nouvelObjet, objetValide, poignee, redimensionner, retournerObjet, tournerObjet, TYPES_OBJET, VUES, type Objet } from './objets';
import { changerVue } from './retouche';
import { cadre, contenuSvg, dessiner } from './corps';

const pose = (): Pose => ({
  sol: 104,
  personnes: [construire({ role: 'base', hanche: [60, 60], tronc: -90, k: 1, jambes: [{ a: 90, b: 90 }], bras: [{ a: 90, b: 90 }] })],
});
const tapis: Objet = { type: 'tapis', x: 10, y: 102, l: 100, h: 3 };

describe('équipements (spec 036)', () => {
  it('chaque type se dessine dans chaque vue', () => {
    for (const type of TYPES_OBJET)
      for (const vue of VUES) {
        const o = nouvelObjet(type, vue, [0, 0, 120], vue === 'dessus' ? undefined : 104);
        expect(objetValide(o), `${type} ${vue}`).toBe(true);
        const f = formesObjet(o, vue);
        expect(f.length, `${type} ${vue}`).toBeGreaterThan(0);
        for (const d of f) expect(d, `${type} ${vue}`).toMatch(/^M[-\d. L]+Z$/);
      }
  });
  it('un équipement posé sur le sol a le bas au sol', () => {
    const b = nouvelObjet('bloc', 'profil', [0, 0, 120], 104);
    expect(b.y + b.h).toBeCloseTo(104, 5);
  });
  it('déplacer, tourner, régler la taille, miroir', () => {
    expect(deplacerObjet(tapis, 5, -2)).toMatchObject({ x: 15, y: 100 });
    const t = tournerObjet(tapis, 15);
    expect(t.a).toBe(15);
    expect(tournerObjet(t, -15).a).toBeUndefined();
    expect(tournerObjet(tapis, 200).a).toBe(-160);
    const r = redimensionner(tapis, [60, 110]);
    expect(r).toMatchObject({ x: 10, y: 102, l: 50, h: 8 });
    expect(miroirObjet(tapis, 60).x).toBe(10);
    expect(miroirObjet({ ...tapis, a: 20 }, 60).a).toBe(-20);
  });
  it('la poignée d’un équipement tourné suit la rotation, la taille aussi', () => {
    const o = tournerObjet({ type: 'bloc', x: 0, y: 0, l: 20, h: 10 }, 90);
    const p = poignee(o);
    expect(p[0]).toBeCloseTo(5, 5);
    expect(p[1]).toBeCloseTo(15, 5);
    expect(contient(o, [10, 5])).toBe(true);
    expect(contient(o, [0, 0], 0)).toBe(false);
    const r = redimensionner(o, [p[0], p[1] + 10]);
    expect(r.l).toBeCloseTo(30, 5);
  });
  it('les poses refusent les équipements invalides, gardent les bons', () => {
    expect(poseValide({ ...pose(), objets: [tapis] })).toBe(true);
    expect(poseValide({ ...pose(), objets: [{ ...tapis, type: 'trampoline' }] })).toBe(false);
    expect(poseValide({ ...pose(), objets: [{ ...tapis, l: -1 }] })).toBe(false);
    expect(poseValide({ ...pose(), objets: Array(13).fill(tapis) })).toBe(false);
    expect(poseValide({ ...pose(), vue: 'arriere' })).toBe(false);
  });
  it('derrière ou devant les personnes, et dans le cadre', () => {
    const p = { ...pose(), objets: [tapis, { ...tapis, type: 'coussin' as const, devant: true }] };
    const svg = contenuSvg(dessiner(p), 'deux', 't');
    const corps = svg.indexOf('var(--schema-base)');
    expect(svg.indexOf('fill-opacity')).toBeLessThan(corps);
    expect(svg.lastIndexOf('fill-opacity')).toBeGreaterThan(corps);
    const [x, , c] = cadre([{ ...pose(), objets: [{ ...tapis, x: -40, l: 200 }] }]);
    expect(x).toBeLessThanOrEqual(-42);
    expect(c).toBeGreaterThanOrEqual(204);
    expect(miroir(p, 60).objets![0].x).toBe(10);
  });
});

describe('retourner un équipement (analyse UX des éditeurs)', () => {
  it('la chaise retournée a son dossier de l’autre côté, à la même place', () => {
    const chaise = nouvelObjet('chaise', 'profil', [0, 0, 120], 104);
    const r = retournerObjet(chaise);
    expect(r).toMatchObject({ x: chaise.x, y: chaise.y, retourne: true });
    const xs = (o: Objet) => formesObjet(o)[3].match(/-?[\d.]+/g)!.map(Number).filter((_, i) => i % 2 === 0);
    // Dossier à droite, puis à gauche.
    expect(Math.min(...xs(chaise))).toBeGreaterThan(chaise.x + chaise.l / 2);
    expect(Math.max(...xs(r))).toBeLessThan(chaise.x + chaise.l / 2);
    expect(retournerObjet(r)).toEqual(chaise);
    expect(objetValide(r)).toBe(true);
    expect(objetValide({ ...r, retourne: 'oui' })).toBe(false);
  });
  it('un équipement symétrique retourné garde sa forme, son inclinaison s’inverse', () => {
    expect(retournerObjet({ ...tapis, a: 20 })).toEqual({ ...tapis, a: -20 });
    expect(retournerObjet(tapis)).toEqual(tapis);
  });
  it('le miroir de toute la pose retourne aussi la chaise', () => {
    const p: Pose = { ...pose(), objets: [nouvelObjet('chaise', 'profil', [0, 0, 120], 104)] };
    expect(miroir(p).objets![0].retourne).toBe(true);
    expect(miroir(miroir(p)).objets![0].retourne).toBeUndefined();
  });
});

describe('vue du schéma (spec 036)', () => {
  it('profil → face → profil redonne la pose', () => {
    const p = pose();
    const f = changerVue(p, 'face');
    expect(f.vue).toBe('face');
    expect(f.personnes.every((q) => q.face)).toBe(true);
    expect(changerVue(f, 'profil')).toEqual(p);
  });
  it('de dessus, plus de sol ; de retour en profil, le sol revient', () => {
    const p = pose();
    const d = changerVue(p, 'dessus');
    expect(d.sol).toBeUndefined();
    expect(poseValide(d)).toBe(true);
    expect(changerVue(d, 'profil')).toEqual(p);
    const sansSol = changerVue({ ...d, solProfil: undefined }, 'profil');
    expect(sansSol.sol).toBeGreaterThan(90);
  });
});
