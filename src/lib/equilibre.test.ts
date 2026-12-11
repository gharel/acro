import { describe, expect, it } from 'vitest';
import poses from '../../docs/inventaire/poses.json';
import { centreDeGravite, centreDuGroupe, defautsEquilibre, plusBas, poserAuSol, SEGMENTS } from './equilibre';
import { construire, placer, poseValide, type Pose } from './pose';

const toutes = poses as unknown as Record<string, Pose>;

// Appuis par contrepoids ou prise, relus un à un (spec 039) : la personne tient par une prise ou par l’autre, pas
// à l’aplomb de ses seuls appuis, ce que le contrôle horizontal ne voit pas.
const CONTREPOIDS: Record<string, string> = {
  'fig-back-to-back-breathing': 'assis dos à dos, chacun s’appuie sur le dos de l’autre',
  'fig-seated-forward-and-backbend': 'l’un tire, l’autre se penche : les mains se tiennent',
  'fig-thigh-stand': 'voltige penchée en avant, retenue par les mains de la base sur ses genoux',
  'fig-thigh-stand-flag': 'drapeau : la base retient la voltige, jambe libre en contrepoids',
};

const debout = () => construire({ role: 'base', hanche: [60, 66], tronc: -90, jambes: [{ a: 90, b: 90 }, { a: 90, b: 90 }], bras: [{ a: 90, b: 90 }, { a: 90, b: 90 }] });

describe('équilibre des schémas (spec 039)', () => {
  it('les masses des segments font le corps entier', () => {
    const S = SEGMENTS;
    const total = S.tete + S.tronc + 2 * (S.bras.m + S.avantBras.m + S.main + S.cuisse.m + S.tibia.m + S.pied);
    expect(total).toBeCloseTo(1, 1);
  });

  it('le centre de gravité d’une personne debout est entre les hanches et le nombril, sur la ligne des pieds', () => {
    const p = debout();
    const q = placer(p);
    const g = centreDeGravite(p);
    expect(Math.abs(g[0] - q.pieds[0][0])).toBeLessThan(1.5);
    expect(g[1]).toBeLessThan(q.hanche[1] + 1);
    expect(g[1]).toBeGreaterThan(q.epaules[1]);
    expect(centreDuGroupe([p, p])[0]).toBeCloseTo(g[0], 6);
  });

  it('poserAuSol pose les pieds sur le sol, sans toucher à ce qui est loin', () => {
    const p = debout();
    const sol = Math.round(plusBas(p)) + 3;
    const pose: Pose = { sol, personnes: [p] } as Pose;
    const posee = poserAuSol(pose);
    expect(plusBas(posee.personnes[0])).toBeCloseTo(sol, 1);
    const loin: Pose = { sol: sol + 30, personnes: [p] } as Pose;
    expect(poserAuSol(loin).personnes[0].hanche).toEqual(p.hanche);
  });

  it('personne ne s’enfonce dans le sol, ne flotte ni ne bascule (exceptions relues)', () => {
    const fautes: string[] = [];
    for (const [id, pose] of Object.entries(toutes)) {
      if (CONTREPOIDS[id]) continue;
      for (const d of defautsEquilibre(pose)) fautes.push(`${id} ${d.personne} ${d.type} ${d.ecart.toFixed(1)}`);
    }
    expect(fautes).toEqual([]);
  });

  it('chaque exception tient par contrepoids seulement : elle ne s’enfonce ni ne flotte', () => {
    for (const id of Object.keys(CONTREPOIDS)) {
      expect(toutes[id], id).toBeDefined();
      expect(defautsEquilibre(toutes[id]).filter((d) => d.type !== 'bascule'), id).toEqual([]);
    }
  });

  it('les formes de base existent, avec une pose valide', () => {
    for (const f of ['arch', 'hollow', 'tuck', 'pike', 'straddle', 'split', 'star', 'plank', 'handstand', 'candlestick', 'straight-layout', 'l-shape-l-sit-l-basing']) {
      const p = toutes[`forme-${f}`];
      expect(p, f).toBeDefined();
      expect(poseValide(p), f).toBe(true);
    }
  });
});
