import { describe, expect, it } from 'vitest';
import figures from '@/data/gen/figures.json';
import bases from '@/data/gen/bases.json';
import { fr } from '@/i18n/fr';
import { en } from '@/i18n/en';
import { blocsDuModele, dureeModele, MODELES, MODELES_COURS, reordonner, type BlocModele } from './enseignement';

const ids = new Set([...(figures as { id: string }[]), ...(bases as { id: string }[])].map((e) => e.id));

describe('modèles de cours', () => {
  it('débutant, intermédiaire et avancé durent deux heures, parent et enfant une heure', () => {
    expect(dureeModele('debutant')).toBe(120);
    expect(dureeModele('intermediaire')).toBe(120);
    expect(dureeModele('avance')).toBe(120);
    expect(dureeModele('parent-enfant')).toBe(60);
  });

  it('les quatre modèles complets arrivent en tête de liste', () => {
    expect(MODELES.slice(0, 4)).toEqual(['debutant', 'intermediaire', 'avance', 'parent-enfant']);
  });

  it('chaque modèle complet propose cinq figures', () => {
    for (const m of ['debutant', 'intermediaire', 'avance', 'parent-enfant'] as const) {
      const fig = (MODELES_COURS[m] as BlocModele[]).find((b) => b.type === 'figure');
      expect(fig?.etapes).toHaveLength(5);
    }
  });

  it('toutes les étapes des modèles existent dans la bibliothèque', () => {
    for (const m of MODELES) for (const b of MODELES_COURS[m] as BlocModele[]) for (const cle of b.etapes ?? []) expect(ids.has(cle), `${m} : ${cle}`).toBe(true);
  });

  it('les titres et consignes sont traduits dans les deux langues, typographie française comprise', () => {
    for (const m of MODELES)
      for (const b of MODELES_COURS[m] as BlocModele[])
        for (const cle of [b.titre, b.consigne].filter((x): x is string => !!x)) {
          expect(fr[cle as keyof typeof fr], cle).toBeTruthy();
          expect(en[cle as keyof typeof en], cle).toBeTruthy();
          expect(fr[cle as keyof typeof fr]).not.toMatch(/ [:;!?»]|« /);
        }
  });

  it('crée des blocs traduits, consignes et étapes comprises', () => {
    const blocs = blocsDuModele(
      'debutant',
      (t) => t,
      (c) => `«${c}»`,
    );
    expect(blocs[0]).toMatchObject({
      type: 'accueil',
      titre: '«mTourParole»',
      consigne: '«mTourParoleConsigne»',
      duree: 5,
    });
    expect(blocs[1].titre).toBe('echauffement');
    expect(blocs[2].etapes.map((e) => e.cle)).toContain('fig-front-bird');
  });
});

describe('réorganiser les cours', () => {
  const cours = [
    { id: 'a', date: 100 },
    { id: 'b', date: 200 },
    { id: 'c', date: 300 },
  ];
  it('le cours déplacé prend le créneau d’arrivée, les autres glissent', () => {
    expect(reordonner(cours, 2, 0)).toEqual([
      { id: 'c', date: 100 },
      { id: 'a', date: 200 },
      { id: 'b', date: 300 },
    ]);
    expect(reordonner(cours, 0, 1)).toEqual([
      { id: 'b', date: 100 },
      { id: 'a', date: 200 },
      { id: 'c', date: 300 },
    ]);
  });
  it('trie d’abord par date', () => {
    expect(reordonner([cours[2], cours[0], cours[1]], 0, 0).map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });
});
