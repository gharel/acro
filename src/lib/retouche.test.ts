import { describe, expect, it } from 'vitest';
import poses from '../../docs/inventaire/poses.json';
import { construire, dist, L, placer, poseValide, type Personne, type Pose } from './pose';
import { compacterCalques, developperCalques, monterPartie, monterPersonne, pivoter, tournerPersonne } from './retouche';
import { dessiner } from './corps';

const toutes = poses as unknown as Record<string, Pose>;
const base = (): Personne => construire({ role: 'base', hanche: [60, 94], tronc: 180, jambes: [{ a: -90, b: -90 }], bras: [{ vers: [25, 70], pli: 1 }] });
const voltige = (): Personne => construire({ role: 'voltige', hanche: [60, 60], tronc: 0, jambes: [{ a: 180, b: 180 }], bras: [{ a: 90, b: 90 }] });
const duo = (): Pose => ({ sol: 104, personnes: [base(), voltige()] });
const proche = (a: number[], b: number[]) => expect(dist(a as [number, number], b as [number, number])).toBeLessThan(0.05);

function longueursJustes(p: Personne) {
  const q = placer(p);
  q.genoux.forEach((g, i) => {
    expect(dist(q.hanches[i], g)).toBeCloseTo(L.cuisse, 1);
    expect(dist(g, q.pieds[i])).toBeCloseTo(L.tibia, 1);
  });
  q.coudes.forEach((c, i) => {
    expect(dist(q.epaulesMembres[i], c)).toBeCloseTo(L.bras, 1);
    expect(dist(c, q.mains[i])).toBeCloseTo(L.avantBras, 1);
  });
}

describe('pivoter les membres (spec 035)', () => {
  it('un pied tourne le tibia autour du genou, qui ne bouge pas', () => {
    const p = base();
    const avant = placer(p);
    const q = pivoter(p, 'pied0', [avant.genoux[0][0] + 10, avant.genoux[0][1]]);
    const apres = placer(q);
    proche(apres.genoux[0], avant.genoux[0]);
    expect(q.jambes[0].b).toBeCloseTo(0, 1);
    expect(q.jambes[0].a).toBe(p.jambes[0].a);
    longueursJustes(q);
  });
  it('un genou tourne la cuisse autour de la hanche et le tibia suit', () => {
    const p = base();
    const q = pivoter(p, 'genou1', [80, 94]);
    expect(q.jambes[1].a).toBeCloseTo(0, 1);
    expect(q.jambes[1].b - q.jambes[1].a).toBeCloseTo(p.jambes[1].b - p.jambes[1].a, 1);
    proche(placer(q).hanche, placer(p).hanche);
    longueursJustes(q);
  });
  it('une main tourne l’avant-bras autour du coude', () => {
    const p = base();
    const c = placer(p).coudes[0];
    const q = pivoter(p, 'main0', [c[0], c[1] - 5]);
    proche(placer(q).coudes[0], c);
    expect(q.bras[0].b).toBeCloseTo(-90, 1);
    longueursJustes(q);
  });
  it('les épaules tournent le haut du corps avec les bras, les jambes restent', () => {
    const p = base();
    const q = pivoter(p, 'epaules', [90, 94]);
    const d = q.tronc - p.tronc;
    expect(Math.abs(d)).toBeGreaterThan(1);
    expect(q.tete).toBeCloseTo(p.tete + d, 1);
    expect(q.bras[0].a).toBeCloseTo(p.bras[0].a + d, 1);
    expect(q.jambes).toEqual(p.jambes);
  });
  it('le bassin déplace toute la personne', () => {
    const q = pivoter(base(), 'hanche', [70, 90]);
    expect(q.hanche).toEqual([70, 90]);
  });
});

describe('pieds et mains (spec 035)', () => {
  it('chaque personne de chaque pose a deux jambes, deux bras, deux pieds et deux mains', () => {
    for (const [id, pose] of Object.entries(toutes))
      for (const p of pose.personnes) {
        expect(p.jambes, id).toHaveLength(2);
        expect(p.bras, id).toHaveLength(2);
        const q = placer(p);
        expect(q.orteils, id).toHaveLength(2);
        expect(q.doigts, id).toHaveLength(2);
      }
  });
  it('la pointe d’un pied tourne le pied autour de la cheville, un seul pied à la fois', () => {
    const p = base();
    const avant = placer(p);
    const q = pivoter(p, 'orteils0', [avant.pieds[0][0], avant.pieds[0][1] - 10]);
    expect(q.jambes[0].c).toBeCloseTo(-90, 1);
    expect(q.jambes[1].c).toBeUndefined();
    proche(placer(q).pieds[0], avant.pieds[0]);
    expect(dist(placer(q).pieds[0], placer(q).orteils[0])).toBeCloseTo(6.2, 1);
  });
  it('le bout d’une main tourne la main autour du poignet', () => {
    const p = base();
    const m = placer(p).mains[1];
    const q = pivoter(p, 'doigts1', [m[0] + 10, m[1]]);
    expect(q.bras[1].c).toBeCloseTo(0, 1);
    proche(placer(q).mains[1], m);
  });
  it('un pied réglé suit son tibia quand la jambe pivote', () => {
    const p = pivoter(base(), 'orteils0', [0, 0]);
    const c = p.jambes[0].c!;
    const q = pivoter(p, 'pied0', [placer(p).genoux[0][0] + 10, placer(p).genoux[0][1]]);
    expect(q.jambes[0].c! - c).toBeCloseTo(q.jambes[0].b - p.jambes[0].b, 1);
  });
});

describe('tourner une personne (spec 035)', () => {
  it('tous les angles tournent autour du bassin, qui reste fixe', () => {
    const p = base();
    const q = tournerPersonne(p, 15);
    expect(q.hanche).toEqual(p.hanche);
    expect(q.tronc).toBeCloseTo(p.tronc + 15, 2);
    expect(q.jambes[0].a).toBeCloseTo(p.jambes[0].a + 15, 2);
    expect(q.bras[0].b).toBeCloseTo(p.bras[0].b + 15, 2);
    const a = placer(p),
      b = placer(q);
    expect(dist(b.hanche, b.mains[0])).toBeCloseTo(dist(a.hanche, a.mains[0]), 2);
  });
});

describe('calques (spec 035)', () => {
  it('le développement par défaut donne le même dessin que sans calques', () => {
    for (const id of ['fig-airplane', 'fig-star', 'fig-front-bird']) {
      const p = toutes[id];
      if (!p) continue;
      const avec = { ...p, couches: developperCalques(p) };
      const formes = (x: Pose) => dessiner(x).couches.flatMap((c) => c.formes);
      expect(formes(avec)).toEqual(formes(p));
    }
  });
  it('chaque partie de chaque personne apparaît une fois', () => {
    const e = developperCalques(duo());
    expect(e).toHaveLength(12);
    expect(new Set(e.map(String)).size).toBe(12);
  });
  it('les poses à couches existantes se développent en gardant leur ordre', () => {
    for (const [id, p] of Object.entries(toutes)) {
      if (!p.couches) continue;
      const e = developperCalques(p);
      const formes = (x: Pose) => dessiner(x).couches.flatMap((c) => c.formes);
      expect(formes({ ...p, couches: e }), id).toEqual(formes(p));
      expect(formes({ ...p, couches: compacterCalques(p, e) }), id).toEqual(formes(p));
      expect(poseValide({ ...p, couches: e }), id).toBe(true);
    }
  });
  it('monter un bras le place au-dessus de la partie suivante, et le compactage le garde', () => {
    const p = duo();
    const e = developperCalques(p);
    const i = e.indexOf('bras1:0');
    const m = monterPartie(e, i, 1);
    expect(m.indexOf('bras1:0')).toBe(i + 1);
    const c = compacterCalques(p, m);
    expect(developperCalques({ ...p, couches: c })).toEqual(m);
    expect(poseValide({ ...p, couches: c })).toBe(true);
  });
  it('remettre l’ordre par défaut efface les calques', () => {
    const p = duo();
    expect(compacterCalques(p, developperCalques(p))).toBeUndefined();
  });
  it('monter une personne passe tout son bloc au-dessus de l’autre', () => {
    const p = duo();
    const e = monterPersonne(developperCalques(p), 0, 1);
    expect(e.indexOf(0)).toBeGreaterThan(e.indexOf(1));
    expect(e.slice(-6).every((c) => c === 0 || String(c).endsWith(':0'))).toBe(true);
    expect(compacterCalques(p, e)).toEqual([1, 0]);
  });
  it('un bras au-dessus de l’autre personne la détoure, jamais son propre corps', () => {
    const p = duo();
    const m = [...developperCalques(p).filter((c) => c !== 'bras1:0'), 'bras1:0' as const];
    const d = dessiner({ ...p, couches: m });
    expect(d.couches).toHaveLength(3);
    const voltige = dessiner({ ...p, personnes: [p.personnes[1]] }).couches[0].formes;
    expect([...d.couches[0].dessus].sort()).toEqual([...voltige].sort());
    expect(d.couches[1].dessus).toEqual(d.couches[2].formes);
    expect(d.couches[2].dessus).toEqual([]);
  });
});
