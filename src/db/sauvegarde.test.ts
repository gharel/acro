import { beforeEach, describe, expect, it } from 'vitest';
import { AcroDB } from './db';
import { effacer, exporter, importer, lire } from './sauvegarde';

let n = 0;
let base: AcroDB;

beforeEach(async () => {
  base = new AcroDB(`acro-test-${n++}`);
  await base.open();
  await base.progression.put({ id: 'fig-star:base', figure: 'fig-star', role: 'base', statut: 'acquise', historique: [{ statut: 'acquise', date: 1 }] });
  await base.favoris.put({ id: 'fig-throne', date: 2 });
  await base.enchainements.put({ id: 'e1', nom: 'Essai', etapes: [{ cle: 'fig-star', duree: 10 }], etiquettes: [], cree: 1, modifie: 1, joue: 0 });
  await base.seances.add({ date: 3, nom: 'Séance solaire', etapes: 8, duree: 900 });
});

describe('sauvegarde (spec 002)', () => {
  it('exporte puis réimporte à l’identique', async () => {
    const fichier = JSON.stringify(await exporter(base));
    await effacer(base);
    expect(await base.progression.count()).toBe(0);
    const apercu = await lire(fichier, base);
    expect(apercu.compte.progression).toEqual({ fichier: 1, nouveaux: 1, remplaces: 0 });
    await importer(apercu.donnees, 'remplacement', base);
    expect(await base.progression.get('fig-star:base')).toMatchObject({ statut: 'acquise' });
    expect(await base.enchainements.get('e1')).toMatchObject({ nom: 'Essai' });
    expect(await base.seances.count()).toBe(1);
  });

  it('compte les lignes remplacées et ajoute les séances en fusion', async () => {
    const apercu = await lire(JSON.stringify(await exporter(base)), base);
    expect(apercu.compte.favoris).toEqual({ fichier: 1, nouveaux: 0, remplaces: 1 });
    await importer(apercu.donnees, 'fusion', base);
    expect(await base.favoris.count()).toBe(1);
    expect(await base.seances.count()).toBe(2);
  });

  it('refuse un fichier invalide sans rien écrire', async () => {
    await expect(lire('pas du json', base)).rejects.toThrow('json');
    await expect(lire(JSON.stringify({ app: 'autre', version: 1, date: '', tables: {} }), base)).rejects.toThrow('schema');
    const abime = { app: 'acro', version: 1, date: '2026-12-05', tables: { progression: [{ id: 'x', figure: 'y', role: 'base', statut: 'inconnu', historique: [] }] } };
    await expect(lire(JSON.stringify(abime), base)).rejects.toThrow('schema');
    expect(await base.progression.count()).toBe(1);
  });
});
