import { describe, expect, it } from 'vitest';
import poses from '../../docs/inventaire/poses.json';
import type { Pose } from './pose';
import { angleDe } from './limites';

const toutes = poses as unknown as Record<string, Pose>;

// Têtes des schémas (retours du 13 décembre 2026 : têtes « trop rentrées », à l’envers). Par défaut la tête reste dans
// l’axe du haut du dos ; une tête penchée de plus de 40° n’est admise que relue, avec sa raison.
const PENCHEES: Record<string, string> = {
  'forme-candlestick': 'nuque au sol, le corps à la verticale sur les épaules',
  'fig-double-child-s-pose': 'front au sol, en posture de l’enfant',
  'fig-double-wheel': 'en pont, la tête part en arrière',
  'fig-standing-shoulderstand': 'menton rentré, en appui sur les épaules',
};

describe('têtes des schémas', () => {
  it('chaque tête reste dans l’axe du haut du dos, à 40° près, sauf les cas relus', () => {
    const fautes: string[] = [];
    for (const [id, p] of Object.entries(toutes))
      p.personnes.forEach((q, i) => {
        const c = angleDe(q, 'cou');
        if (c !== null && Math.abs(c) > 40 && !PENCHEES[id]) fautes.push(`${id} (${i}) : ${Math.round(c)}°`);
      });
    expect(fautes).toEqual([]);
  });
  it('les cas relus sont bien penchés (sinon, les retirer de la liste)', () => {
    for (const id of Object.keys(PENCHEES))
      expect(toutes[id].personnes.some((q) => Math.abs(angleDe(q, 'cou') ?? 0) > 40), id).toBe(true);
  });
});
