import { describe, expect, it } from 'vitest';
import { compressToEncodedURIComponent } from 'lz-string';
import { comparer, decoderDuo, encoderDuo, type ProgresDuo } from './duo';

const p = (figure: string, role: 'base' | 'voltige', statut: ProgresDuo['statut']): ProgresDuo => ({ figure, role, statut });

describe('Duo par lien et QR (spec 014)', () => {
  const moi = [
    p('fig-front-bird', 'base', 'acquise'),
    p('fig-throne', 'base', 'maitrisee'),
    p('fig-star', 'base', 'en-cours'),
    p('fig-folded-leaf', 'voltige', 'acquise'),
    p('fig-whale', 'base', 'decouvrir'),
  ];

  it('fait l’aller-retour sans perte, sans les figures « à découvrir »', () => {
    const r = decoderDuo(encoderDuo('Lou', moi, { enCours: true }));
    expect(r?.surnom).toBe('Lou');
    expect(r?.progression).toEqual(moi.filter((x) => x.statut !== 'decouvrir'));
  });

  it('chacun choisit : sans les figures en cours, seul l’acquis part', () => {
    const r = decoderDuo(encoderDuo(undefined, moi, { enCours: false }));
    expect(r?.surnom).toBeUndefined();
    expect(r?.progression.every((x) => x.statut === 'acquise' || x.statut === 'maitrisee')).toBe(true);
  });

  it('le lien ne contient que surnom, figures, rôles et statuts : jamais de douleur ni d’élève (spec 002)', () => {
    // On glisse exprès des champs étrangers : ils ne doivent pas passer dans le lien.
    const pollue = moi.map((x) => ({ ...x, note: 'douleur au poignet', eleve: 'Camille Martin', historique: [{ date: 1 }] }));
    const code = encoderDuo('Lou', pollue, { enCours: true });
    const brut = decoderDuo(code)!;
    expect(Object.keys(brut).sort()).toEqual(['progression', 'surnom']);
    for (const x of brut.progression) expect(Object.keys(x).sort()).toEqual(['figure', 'role', 'statut']);
    const json = JSON.stringify(brut);
    expect(json).not.toMatch(/douleur|poignet|Camille|historique/);
  });

  it('refuse un lien abîmé, hors schéma ou trop long', () => {
    expect(decoderDuo('n’importe quoi')).toBeNull();
    expect(decoderDuo('')).toBeNull();
    expect(decoderDuo(compressToEncodedURIComponent(JSON.stringify({ v: 1, p: [['front-bird', 'x', 'a']] })))).toBeNull();
    expect(decoderDuo(compressToEncodedURIComponent(JSON.stringify({ v: 1, p: [], extra: 'douleur' })))).toBeNull();
    expect(decoderDuo(compressToEncodedURIComponent(JSON.stringify({ v: 2, p: [] })))).toBeNull();
  });

  it('compare : à deux maintenant, en cours à deux, prochaines figures voisines', () => {
    const autre = [p('fig-front-bird', 'voltige', 'acquise'), p('fig-throne', 'voltige', 'en-cours'), p('fig-folded-leaf', 'base', 'maitrisee'), p('fig-star', 'voltige', 'acquise')];
    const voisins: Record<string, string[]> = { 'fig-front-bird': ['fig-star', 'fig-throne', 'fig-whale'], 'fig-folded-leaf': ['fig-bow'] };
    const niveaux: Record<string, number> = { 'fig-front-bird': 1, 'fig-folded-leaf': 1, 'fig-star': 2, 'fig-throne': 1, 'fig-whale': 2, 'fig-bow': 4 };
    const c = comparer(
      moi,
      autre,
      (k) => voisins[k] ?? [],
      (k) => niveaux[k],
    );
    expect(c.aDeux).toEqual([
      { figure: 'fig-folded-leaf', base: 'autre' },
      { figure: 'fig-front-bird', base: 'moi' },
    ]);
    expect(c.enCours).toEqual([
      { figure: 'fig-star', base: 'moi' },
      { figure: 'fig-throne', base: 'moi' },
    ]);
    // Voisines d’une figure faite à deux, pas plus d’un niveau au-dessus, hors figures déjà listées.
    expect(c.prochaines).toEqual(['fig-whale']);
  });
});

describe('séances avec un partenaire', () => {
  it('compare les surnoms sans casse ni accents, la plus récente d’abord', async () => {
    const { seancesAvec } = await import('./duo');
    const s = [{ date: 1, partenaires: ['Zoé'] }, { date: 3, partenaires: ['zoe ', 'Sam'] }, { date: 2, partenaires: ['Sam'] }, { date: 4 }];
    expect(seancesAvec(s, 'ZOE').map((x) => x.date)).toEqual([3, 1]);
  });
});
