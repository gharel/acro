import { describe, expect, it } from 'vitest';
import type { Cours } from '@/db/db';
import { controlesCours, csvEleves, dupliquerCycle, elevesDepuisCsv, nonFaits, prochainesFigures, tauxPresence, type EntreeControle } from './enseignement';

const ENTREES: Record<string, EntreeControle> = {
  'fig-front-bird': { id: 'fig-front-bird', type: 'figure', inversion: false, niveau: { n: 1 } },
  'fig-star': { id: 'fig-star', type: 'figure', inversion: false, niveau: { n: 2 }, prerequisIds: ['fig-front-bird'] },
  'fig-whale': { id: 'fig-whale', type: 'figure', inversion: true, niveau: { n: 3 }, prerequisIds: ['fig-throne'] },
  'pop-x': { id: 'pop-x', type: 'pop', inversion: false, niveau: { n: 4 } },
};
const entree = (k: string) => ENTREES[k];
const cours = (blocs: Cours['blocs'], duree?: number): Cours => ({ id: 'c', titre: 'Cours', date: 0, blocs, ...(duree ? { duree } : {}) });

describe('espace enseignant (specs 017 et 018)', () => {
  it('taux de présence par élève et global', () => {
    const p = [
      { id: '1|a', cours: '1', eleve: 'a', present: true },
      { id: '2|a', cours: '2', eleve: 'a', present: false },
      { id: '1|b', cours: '1', eleve: 'b', present: true },
    ];
    expect(tauxPresence(p, 'a')).toEqual({ presents: 1, total: 2, taux: 0.5 });
    expect(tauxPresence(p)).toEqual({ presents: 2, total: 3, taux: 2 / 3 });
    expect(tauxPresence(p, 'z').taux).toBeNull();
  });

  it('somme des durées contre la durée prévue', () => {
    const c = cours(
      [
        { type: 'accueil', titre: 'Accueil', duree: 10, etapes: [] },
        { type: 'figure', titre: 'Figure', duree: 45, etapes: [] },
      ],
      60,
    );
    expect(controlesCours(c, entree)).toMatchObject({ somme: 55, ecart: -5, securite: false });
  });

  it('signale le niveau, les prérequis non vus et la sécurité', () => {
    const c = cours([
      { type: 'echauffement', titre: '', duree: 10, etapes: [{ cle: 'fig-front-bird', duree: 0 }] },
      {
        type: 'figure',
        titre: '',
        duree: 30,
        etapes: [
          { cle: 'fig-star', duree: 0 },
          { cle: 'fig-whale', duree: 0 },
        ],
      },
    ]);
    const r = controlesCours(c, entree, 2);
    expect(r.auDessus).toEqual(['fig-whale']);
    // L’oiseau vient avant l’étoile dans le cours : seul le prérequis de la baleine manque.
    expect(r.prerequis).toEqual([{ figure: 'fig-whale', manque: ['fig-throne'] }]);
    expect(r.securite).toBe(true);
    expect(controlesCours(c, entree, 2, new Set(['fig-throne'])).prerequis).toEqual([]);
    expect(controlesCours(cours([{ type: 'flow', titre: '', duree: 5, etapes: [{ cle: 'pop-x', duree: 0 }] }]), entree).securite).toBe(true);
  });

  it('duplique un cycle avec les dates décalées, sans ce qui a été fait', () => {
    let n = 0;
    const l: Cours[] = [
      { id: 'a', titre: 'S1', date: new Date(2026, 8, 7, 18).getTime(), blocs: [{ type: 'figure', titre: '', duree: 30, etapes: [], fait: true }], apres: 'revoir', cycle: 'x' },
      { id: 'b', titre: 'S2', date: new Date(2026, 8, 14, 18).getTime(), blocs: [], cycle: 'x' },
    ];
    const d = dupliquerCycle(l, 364, 'y', () => `n${++n}`);
    expect(d.map((c) => c.id)).toEqual(['n1', 'n2']);
    expect(d.map((c) => new Date(c.date).toDateString())).toEqual([new Date(2027, 8, 6, 18).toDateString(), new Date(2027, 8, 13, 18).toDateString()]);
    expect(d[0].cycle).toBe('y');
    expect(d[0].apres).toBeUndefined();
    expect(d[0].blocs[0].fait).toBeUndefined();
    expect(l[0].blocs[0].fait).toBe(true);
  });

  it('reporte les blocs non faits', () => {
    const c = cours([
      { type: 'accueil', titre: 'A', duree: 5, etapes: [], fait: true },
      { type: 'figure', titre: 'B', duree: 30, etapes: [] },
    ]);
    expect(nonFaits(c).map((b) => b.titre)).toEqual(['B']);
  });

  it('CSV des élèves : export puis import identiques, sans la vigilance physique', () => {
    const csv = csvEleves(
      [
        {
          id: 'e1',
          nom: 'Lou',
          nomComplet: 'Lou Martin',
          groupe: 'g1',
          roles: ['base', 'parade'],
          niveau: 2,
          contact: 'lou@exemple.org',
          notes: 'dit "bonjour"; arrive tard',
          vigilance: 'épaule droite',
          cree: 0,
        },
      ],
      [{ id: 'g1', nom: 'Débutants jeudi' }],
    );
    expect(csv).not.toContain('épaule');
    expect(elevesDepuisCsv(csv)).toEqual([
      { nom: 'Lou', nomComplet: 'Lou Martin', groupe: 'Débutants jeudi', roles: ['base', 'parade'], niveau: 2, contact: 'lou@exemple.org', notes: 'dit "bonjour"; arrive tard' },
    ]);
  });

  it('import CSV tolérant : virgules, colonnes dans le désordre, lignes vides', () => {
    const csv = 'groupe,prenom_ou_surnom,roles\nAdultes,Sam,Voltige\n\n,Noa,base/voltige\n';
    expect(elevesDepuisCsv(csv)).toEqual([
      { nom: 'Sam', groupe: 'Adultes', roles: ['voltige'] },
      { nom: 'Noa', roles: ['base', 'voltige'] },
    ]);
  });
});

describe('prochaines figures', () => {
  it('propose les figures dont tous les prérequis sont acquis', () => {
    const figures = [{ id: 'a' }, { id: 'b', prerequisIds: ['a'] }, { id: 'c', prerequisIds: ['a', 'b'] }, { id: 'd', prerequisIds: ['x'] }];
    expect(prochainesFigures(figures, [{ figure: 'a', statut: 'acquise' }]).map((f) => f.id)).toEqual(['b']);
    expect(
      prochainesFigures(figures, [
        { figure: 'a', statut: 'maitrisee' },
        { figure: 'b', statut: 'acquise' },
      ]).map((f) => f.id),
    ).toEqual(['c']);
    expect(prochainesFigures(figures, [{ figure: 'a', statut: 'en-cours' }])).toEqual([]);
  });
});
