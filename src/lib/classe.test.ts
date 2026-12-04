import { describe, expect, it } from 'vitest';
import { basculerMinuteur, mmss, positions, resteMinuteur } from './classe';

describe('mode classe', () => {
  it('parcourt chaque étape, ou le bloc seul quand il n’en a pas', () => {
    expect(
      positions([
        {
          etapes: [
            { cle: 'a', duree: 0 },
            { cle: 'b', duree: 0 },
          ],
        },
        { etapes: [] },
        { etapes: [{ cle: 'c', duree: 0 }] },
      ]),
    ).toEqual([
      { bloc: 0, etape: 0 },
      { bloc: 0, etape: 1 },
      { bloc: 1, etape: null },
      { bloc: 2, etape: 0 },
    ]);
    expect(positions([])).toEqual([]);
  });

  it('met en pause et reprend le minuteur sans perdre de temps', () => {
    const enCours = { fin: 10_000, reste: null };
    expect(resteMinuteur(enCours, 4_000)).toBe(6_000);
    expect(resteMinuteur(enCours, 12_000)).toBe(0);
    const pause = basculerMinuteur(enCours, 4_000);
    expect(pause).toEqual({ fin: null, reste: 6_000 });
    expect(resteMinuteur(pause, 99_000)).toBe(6_000);
    expect(basculerMinuteur(pause, 20_000)).toEqual({ fin: 26_000, reste: null });
    expect(resteMinuteur({ fin: null, reste: null }, 0)).toBeNull();
  });

  it('affiche minutes et secondes', () => {
    expect(mmss(0)).toBe('0:00');
    expect(mmss(61_000)).toBe('1:01');
    expect(mmss(59_001)).toBe('1:00');
  });
});
