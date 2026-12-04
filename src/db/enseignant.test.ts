import { afterEach, describe, expect, it } from 'vitest';
import { AcroDB } from './db';
import { effacerEleve, evaluer, noterPresence, restaurerEleve } from './enseignant';
import { exporter } from './sauvegarde';

describe('espace enseignant en base (spec 017)', () => {
  let n = 0;
  const bases: AcroDB[] = [];
  const nouvelle = () => {
    const b = new AcroDB(`acro-test-enseignant-${++n}`);
    bases.push(b);
    return b;
  };
  afterEach(async () => {
    for (const b of bases.splice(0)) await b.delete();
  });

  it('efface un élève sans reste dans les autres tables, et sait annuler', async () => {
    const db = nouvelle();
    await db.eleves.bulkPut([
      { id: 'e1', nom: 'Camille', vigilance: 'genou', cree: 0 },
      { id: 'e2', nom: 'Sam', cree: 0 },
    ]);
    await noterPresence('c1', 'e1', true, db);
    await noterPresence('c1', 'e2', false, db);
    await evaluer('e1', 'fig-star', 'base', 'en-cours', 1, db);
    await evaluer('e1', 'fig-star', 'base', 'acquise', 2, db);
    await evaluer('e2', 'fig-star', 'voltige', 'acquise', 2, db);

    const r = await effacerEleve('e1', db);
    const reste = JSON.stringify((await exporter(db)).tables);
    expect(reste).not.toContain('e1');
    expect(reste).not.toContain('Camille');
    expect(await db.presences.count()).toBe(1);
    expect(await db.evaluations.count()).toBe(1);

    await restaurerEleve(r, db);
    expect(await db.eleves.get('e1')).toMatchObject({ nom: 'Camille' });
    expect((await db.evaluations.get('e1|fig-star|base'))?.historique?.map((h) => h.statut)).toEqual(['en-cours', 'acquise']);
  });

  it('une évaluation identique n’ajoute rien à l’historique', async () => {
    const db = nouvelle();
    await evaluer('e', 'fig-star', 'base', 'acquise', 1, db);
    await evaluer('e', 'fig-star', 'base', 'acquise', 2, db);
    expect((await db.evaluations.get('e|fig-star|base'))?.historique).toHaveLength(1);
  });
});
