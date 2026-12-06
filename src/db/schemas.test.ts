import { beforeEach, describe, expect, it } from 'vitest';
import poses from '../../docs/inventaire/poses.json';
import type { Pose } from '@/lib/pose';
import { tournerPersonne } from '@/lib/retouche';
import { AcroDB } from './db';
import { enregistrerRetouche, exporterRetouches, importerRetouches, lireRetouches, retirerRetouche } from './schemas';
import { exporter, lire } from './sauvegarde';

const star = (poses as unknown as Record<string, Pose>)['fig-star'];
const retouchee: Pose = { ...star, personnes: star.personnes.map((p, i) => (i === 1 ? tournerPersonne(p, 15) : p)) };
let n = 0;
let base: AcroDB;

beforeEach(async () => {
  base = new AcroDB(`acro-schemas-${n++}`);
  await base.open();
});

describe('schémas retouchés (spec 035)', () => {
  it('enregistre, exporte puis réimporte à l’identique', async () => {
    await enregistrerRetouche('fig-star', retouchee, star, base);
    const f = await exporterRetouches((id) => (id === 'fig-star' ? 'Star' : undefined), base);
    expect(f).toMatchObject({ app: 'acro', type: 'schemas-retouches', version: 1 });
    expect(f.schemas).toHaveLength(1);
    expect(f.schemas[0]).toMatchObject({ id: 'fig-star', nom: 'Star' });
    await retirerRetouche('fig-star', base);
    expect(await base.schemasRetouches.count()).toBe(0);
    expect(await importerRetouches(lireRetouches(JSON.stringify(f)), base)).toBe(1);
    expect((await base.schemasRetouches.get('fig-star'))?.pose).toEqual(f.schemas[0].pose);
  });

  it('refuse un fichier invalide sans rien écrire', () => {
    expect(() => lireRetouches('{')).toThrow('json');
    expect(() => lireRetouches(JSON.stringify({ app: 'acro', type: 'schemas-retouches', version: 1, date: '', schemas: [{ id: 'x', pose: { personnes: [] }, origine: star, date: 1 }] }))).toThrow('schema');
    expect(() => lireRetouches(JSON.stringify({ app: 'autre', type: 'schemas-retouches', version: 1, date: '', schemas: [] }))).toThrow('schema');
  });

  it('les schémas retouchés font partie de la sauvegarde complète', async () => {
    await enregistrerRetouche('fig-star', retouchee, star, base);
    const apercu = await lire(JSON.stringify(await exporter(base)), base);
    expect(apercu.compte.schemasRetouches).toEqual({ fichier: 1, nouveaux: 0, remplaces: 1 });
  });
});
