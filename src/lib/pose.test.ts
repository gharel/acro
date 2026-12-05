import { describe, expect, it } from 'vitest';
import poses from '../../docs/inventaire/poses.json';
import { accroches, aimanter, arrondirPose, articulations, atteindre, construire, deplacer, dist, ecartEntre, ecartPoses, isolees, L, miroir, placer, pointDe, poseValide, type Personne, type Pose } from './pose';
import { dessiner, versSvg } from './corps';

const toutes = poses as unknown as Record<string, Pose>;
const base = (): Personne => construire({ role: 'base', hanche: [60, 94], tronc: 180, jambes: [{ a: -90, b: -90 }], bras: [{ vers: [25, 70], pli: 1 }] });

/** Chaque segment d’une personne a sa longueur, à un centième près. */
function longueursJustes(p: Personne) {
  const q = placer(p);
  expect(dist(q.hanche, q.epaules)).toBeCloseTo(L.tronc, 2);
  expect(dist(q.epaules, q.tete)).toBeCloseTo(L.cou, 2);
  q.genoux.forEach((g, i) => {
    expect(dist(q.hanches[i], g)).toBeCloseTo(L.cuisse, 2);
    expect(dist(g, q.pieds[i])).toBeCloseTo(L.tibia, 2);
  });
  q.coudes.forEach((c, i) => {
    expect(dist(q.epaulesMembres[i], c)).toBeCloseTo(L.bras, 2);
    expect(dist(c, q.mains[i])).toBeCloseTo(L.avantBras, 2);
  });
}

describe('poses (spec 006)', () => {
  it('chaque pose de la bibliothèque est valide, sans valeur manquante ni invalide', () => {
    expect(Object.keys(toutes).length).toBeGreaterThan(0);
    for (const [id, p] of Object.entries(toutes)) expect(poseValide(p), id).toBe(true);
  });

  it('refuse une pose abîmée : nombre absent, rôle inconnu, trop de membres, couche hors de la pose', () => {
    const p = structuredClone(toutes['fig-front-bird']);
    expect(poseValide({ ...p, personnes: [{ ...p.personnes[0], tronc: Number.NaN }] })).toBe(false);
    expect(poseValide({ ...p, personnes: [{ ...p.personnes[0], role: 'chef' }] })).toBe(false);
    expect(poseValide({ ...p, personnes: [{ ...p.personnes[0], bras: [...p.personnes[0].bras, { a: 0, b: 0 }] }] })).toBe(false);
    expect(poseValide({ ...p, couches: [0, 5] })).toBe(false);
    expect(poseValide({ ...p, couches: ['tete:1', 0, 1] })).toBe(true);
    expect(poseValide({ personnes: [] })).toBe(false);
    expect(poseValide(null)).toBe(false);
  });

  it('les longueurs des segments sont conservées par toutes les poses et par chaque déplacement', () => {
    for (const p of Object.values(toutes)) p.personnes.forEach(longueursJustes);
    const b = base();
    for (const a of articulations(b)) {
      const q = pointDe(placer(b), a);
      longueursJustes(deplacer(b, a, [q[0] + 7, q[1] - 5]));
    }
  });

  it('un pied ou une main atteint un point à portée, et s’étire vers un point hors de portée', () => {
    const b = base();
    const vise: [number, number] = [70, 64];
    const q = deplacer(b, 'pied0', vise);
    expect(dist(placer(q).pieds[0], vise)).toBeLessThan(0.05);
    const loin = deplacer(b, 'main1', [200, 200]);
    longueursJustes(loin);
    const m = placer(loin);
    expect(dist(m.epaulesMembres[1], m.mains[1])).toBeCloseTo(L.bras + L.avantBras, 1);
  });

  it('le pli d’un genou garde son sens quand on déplace le pied', () => {
    const r = atteindre([0, 0], [20, 0], L.cuisse, L.tibia, 1);
    const genou = placer({ role: 'base', hanche: [0, 0], tronc: -90, tete: -90, jambes: [r], bras: [] }).genoux[0];
    expect(genou[1]).toBeGreaterThan(0);
    const b = base();
    const avant = placer(b);
    const apres = placer(deplacer(b, 'main0', [avant.mains[0][0] + 3, avant.mains[0][1] + 2]));
    const cote = (o: number[], m: number[], e: number[]) => Math.sign((m[0] - o[0]) * (e[1] - m[1]) - (m[1] - o[1]) * (e[0] - m[0]));
    expect(cote(apres.epaulesMembres[0], apres.coudes[0], apres.mains[0])).toBe(cote(avant.epaulesMembres[0], avant.coudes[0], avant.mains[0]));
  });

  it('aimante un pied sur le point d’accroche le plus proche de l’autre personne, et seulement à courte distance', () => {
    const pose = toutes['fig-front-bird'];
    const points = accroches(pose, 0);
    const hancheVoltige = placer(pose.personnes[1]).hanche;
    expect(aimanter([hancheVoltige[0] + 2, hancheVoltige[1] + 1], points, 4)).toEqual(hancheVoltige);
    expect(aimanter([hancheVoltige[0] + 30, hancheVoltige[1]], points, 4)).toBeNull();
    // Une fois aimanté, le pied rejoint bien le point (ou s’en approche au plus près s’il est hors de portée).
    const cible = aimanter([hancheVoltige[0] + 1, hancheVoltige[1]], points, 4)!;
    const b = deplacer(pose.personnes[0], 'pied0', cible);
    const portee = Math.max(0, dist(placer(pose.personnes[0]).hanches[0], cible) - (L.cuisse + L.tibia));
    expect(dist(placer(b).pieds[0], cible)).toBeLessThan(portee + 0.05);
    // À portée : le pied s’y pose exactement.
    const proche = deplacer(pose.personnes[0], 'pied0', [cible[0], cible[1] + 12]);
    expect(dist(placer(proche).pieds[0], [cible[0], cible[1] + 12])).toBeLessThan(0.05);
  });

  it('le miroir est sa propre réciproque', () => {
    const p = toutes['fig-throne'];
    expect(arrondirPose(miroir(miroir(p)))).toEqual(arrondirPose(p));
  });

  it('dessine chaque pose en SVG sans valeur invalide ni identifiant de masque en double', () => {
    for (const [id, p] of Object.entries(toutes)) {
      const svg = versSvg(dessiner(p), 'plein', `t-${id}`);
      expect(svg, id).not.toMatch(/NaN|Infinity|undefined/);
      const ids = [...svg.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size, id).toBe(ids.length);
    }
  });
});

describe('revue des schémas (spec 031)', () => {
  // Figures dont la description dit qu’il n’y a pas de contact entre partenaires.
  const SANS_CONTACT = new Set(['fig-double-cat-cow']);

  it('à deux ou plus, chaque personne touche le groupe : un appui ne flotte pas', () => {
    for (const [id, p] of Object.entries(toutes)) {
      if (SANS_CONTACT.has(id)) continue;
      expect(isolees(p), id).toEqual([]);
    }
  });

  it('repère une personne qui flotte, et deux personnes qui se touchent', () => {
    const p = structuredClone(toutes['fig-front-bird']);
    expect(isolees(p)).toEqual([]);
    p.personnes[1].hanche = [p.personnes[1].hanche[0], p.personnes[1].hanche[1] - 20];
    expect(isolees(p)).toEqual([1]);
    expect(ecartEntre(toutes['fig-double-cat-cow'].personnes[0], toutes['fig-double-cat-cow'].personnes[1])).toBeGreaterThan(5);
  });

  it('deux figures n’ont pas le même dessin, sauf quand seul le sens de la voltige change', () => {
    const l = Object.entries(toutes);
    const proches: string[] = [];
    for (let i = 0; i < l.length; i++)
      for (let j = i + 1; j < l.length; j++) {
        const [a, pa] = l[i],
          [b, pb] = l[j];
        if (ecartPoses(pa, pb) >= 1.6) continue;
        // Mêmes articulations : le sens (ventre d’un côté ou de l’autre) doit différer pour au moins une personne.
        const sens = pa.personnes.some((x, k) => (x.k ?? 1) !== (pb.personnes[k].k ?? 1));
        if (!sens) proches.push(`${a} / ${b}`);
      }
    expect(proches).toEqual([]);
  });
});
