import { describe, expect, it } from 'vitest';
import poses from '../../docs/inventaire/poses.json';
import { contenuSvg, dessiner } from './corps';
import { ang, dirPied, placer, type Pose } from './pose';

// Cheveux et camaïeu (spec 038) : les cheveux sont à l’opposé du nez, pour que l’arrière de la tête ne soit jamais
// pris pour le visage (le nez lu comme un chignon gâchait des illustrations).
// Centre des points d’un tracé : extrémités des M, L et A (les rayons et l’angle des arcs ne comptent pas).
const centre = (d: string): [number, number] => {
  const n = [...d.matchAll(/([MLA])((?:\s*-?[\d.]+)+)/g)].map((m) => {
    const v = m[2].trim().split(/\s+/).map(Number);
    return m[1] === 'A' ? v.slice(5, 7) : v.slice(0, 2);
  });
  return [n.reduce((s, q) => s + q[0], 0) / n.length, n.reduce((s, q) => s + q[1], 0) / n.length];
};

describe('cheveux et camaïeu (spec 038)', () => {
  it('chaque personne a des cheveux, à l’opposé du nez quand elle est de profil', () => {
    for (const [id, pose] of Object.entries(poses as unknown as Record<string, Pose>)) {
      pose.personnes.forEach((p) => {
        // Une personne seule : ses parties sont réparties en couches par profondeur (spec 041).
        const d = dessiner({ ...pose, personnes: [p], couches: undefined }, { contact: true });
        const tons = d.couches.flatMap((c) => c.tons);
        // Couche de la tête : celle des cheveux, dont le nez est la dernière forme « peau ».
        const tete = d.couches.find((c) => c.tons.includes('cheveux'))!;
        expect(tons.filter((t) => t === 'cheveux'), id).toHaveLength(1);
        if (p.face) return;
        const t = placer(p).tete;
        const nez = centre(tete.formes[tete.tons.lastIndexOf('peau')]);
        const meche = centre(tete.formes[tete.tons.indexOf('cheveux')]);
        const produit = (nez[0] - t[0]) * (meche[0] - t[0]) + (nez[1] - t[1]) * (meche[1] - t[1]);
        expect(produit, `${id} · ${p.role}`).toBeLessThan(0);
      });
    }
  });

  it('les pieds pointent du côté du visage (avant du corps), jamais vers le dos', () => {
    // Côté des orteils par rapport au tibia : -k est l’avant du corps, là où regarde le nez (regard 1).
    const norm = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;
    const fautes: string[] = [];
    for (const [id, pose] of Object.entries(poses as unknown as Record<string, Pose>))
      pose.personnes.forEach((p) => {
        if (p.face) return;
        const q = placer(p);
        const avant = -(p.k ?? 1) * (p.regard ?? 1);
        p.jambes.forEach((_, n) => {
          const d = dirPied(p, n, q.genoux[n], q.pieds[n]);
          if (d === null) return;
          const e = norm(d - ang(q.genoux[n], q.pieds[n]));
          if (Math.abs(e) > 3 && Math.sign(e) !== avant) fautes.push(`${id} · ${p.role} · pied ${n}`);
        });
      });
    expect(fautes).toEqual([]);
  });

  it('jambes et bassin en teinte « bas », bras et tête en « haut »', () => {
    const pose = (poses as unknown as Record<string, Pose>)['fig-throne'];
    // De profil (spec 041) : jambe et bras du fond, tronc, tête, jambe et bras de devant.
    const c = dessiner({ ...pose, personnes: [pose.personnes[0]], couches: undefined }, { contact: true }).couches.map((x) => x.tons);
    expect(c).toHaveLength(6);
    for (const j of [0, 4]) expect(c[j].every((t) => t === 'bas')).toBe(true);
    for (const j of [1, 5]) expect(c[j].every((t) => t === 'haut' || t === 'peau')).toBe(true);
    expect(c[2]).toContain('bas');
    expect(c[2]).toContain('haut');
    expect(c[3].at(-1)).toBe('cheveux');
  });

  it('le rendu « deux » emploie les teintes du camaïeu, le rendu « plein » une seule couleur', () => {
    const pose = (poses as unknown as Record<string, Pose>)['fig-throne'];
    const d = dessiner(pose);
    const pal = { base: '#111', baseBas: '#222', baseCheveux: '#333', voltige: '#444', voltigeBas: '#555', voltigeCheveux: '#666' };
    const deux = contenuSvg(d, 'deux', 't', pal);
    for (const c of Object.values(pal)) expect(deux).toContain(`fill:${c}`);
    expect(contenuSvg(d, 'plein', 't', pal)).not.toContain('fill:#222');
  });
});
