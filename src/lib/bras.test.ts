import { describe, expect, it } from 'vitest';
import poses from '../../docs/inventaire/poses.json';
import { placer, type Pose, type Pt } from './pose';
import { developperCalques } from './corps';

const toutes = poses as unknown as Record<string, Pose>;

// Bras des schémas (retours du 14 décembre 2026 : « il manque des bras », bras de la base cachés derrière la voltige).
// Chaque bras se voit au moins à moitié : ses points ne sont pas tous sous les membres d’une personne dessinée par-dessus
// (ordre des calques ; les bras des autres ne comptent pas : deux mains qui se tiennent se recouvrent). Un bras est toujours
// dessiné par-dessus le tronc de sa personne.
type Capsule = [Pt, Pt, number];
const distSegment = (p: Pt, a: Pt, b: Pt) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
const dedans = (p: Pt, cs: Capsule[]) => cs.some(([a, b, r]) => distSegment(p, a, b) < r);
/** Parties d’une personne, chacune avec sa couche (developperCalques). */
function parties(q: ReturnType<typeof placer>, o: number): [string | number, Capsule[]][] {
  return [
    [o, [[q.hanche, q.epaules, 5.5]]],
    [`tete:${o}`, [[q.tete, q.tete, 6]]],
    ...q.genoux.map((g, k): [string, Capsule[]] => [`jambe${k}:${o}`, [[q.hanche, g, 4.6], [g, q.pieds[k], 3.6]]]),
    ...q.mains.map((m, k): [string, Capsule[]] => [`bras${k}:${o}`, [[q.epaulesMembres[k], q.coudes[k], 3.3], [q.coudes[k], m, 2.5]]]),
  ];
}
export function brasCaches(p: Pose): string[] {
  const ordre: (string | number)[] = developperCalques(p);
  const pl = p.personnes.map((q) => placer(q));
  const fautes: string[] = [];
  pl.forEach((r, i) => {
    r.mains.forEach((m, k) => {
      const rang = ordre.indexOf(`bras${k}:${i}`);
      const dessus = pl.flatMap((o, j) => (j === i ? [] : parties(o, j).filter(([c]) => ordre.indexOf(c) > rang && !String(c).startsWith('bras')).flatMap(([, cs]) => cs)));
      const pts: Pt[] = [];
      for (const [a, b] of [[r.epaulesMembres[k], r.coudes[k]], [r.coudes[k], m]] as [Pt, Pt][])
        for (let t = 0.2; t <= 1; t += 0.2) pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      const vus = pts.filter((x) => !dedans(x, dessus)).length;
      if (vus < pts.length / 2) fautes.push(`personne ${i}, bras ${k} : ${vus}/${pts.length} points visibles`);
    });
  });
  return fautes;
}

describe('bras des schémas', () => {
  it('chaque bras se voit au moins à moitié', () => {
    const fautes = Object.entries(toutes).flatMap(([id, p]) => brasCaches(p).map((f) => `${id} ${f}`));
    expect(fautes).toEqual([]);
  });
});
