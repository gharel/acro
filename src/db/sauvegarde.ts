// Export, import et effacement (spec 002). Le fichier .acro.json est vérifié par Zod avant toute écriture.
import { z } from 'zod';
import { db, TABLES, type AcroDB, type NomTable } from './db';

const statut = z.enum(['decouvrir', 'en-cours', 'acquise', 'maitrisee']);
const SCHEMAS = {
  reglages: z.object({ cle: z.string(), valeur: z.unknown() }),
  progression: z.object({
    id: z.string(),
    figure: z.string(),
    role: z.enum(['base', 'voltige']),
    statut,
    historique: z.array(z.object({ statut, date: z.number() })),
  }),
  favoris: z.object({ id: z.string(), date: z.number() }),
  notes: z.object({ id: z.string(), texte: z.string(), date: z.number() }),
  enchainements: z.object({
    id: z.string(),
    nom: z.string(),
    etapes: z.array(z.object({ cle: z.string(), duree: z.number(), note: z.string().optional() })),
    etiquettes: z.array(z.string()),
    cree: z.number(),
    modifie: z.number(),
    joue: z.number(),
    dernierJeu: z.number().optional(),
    graine: z.number().optional(),
  }),
  seances: z.object({
    id: z.number().optional(),
    date: z.number(),
    enchainement: z.string().optional(),
    nom: z.string(),
    etapes: z.number(),
    duree: z.number(),
    ressenti: z.string().optional(),
  }),
} satisfies Record<NomTable, z.ZodType>;

export const SchemaExport = z.object({
  app: z.literal('acro'),
  version: z.literal(1),
  date: z.string(),
  tables: z.object(Object.fromEntries(TABLES.map((t) => [t, z.array(SCHEMAS[t]).default([])])) as { [K in NomTable]: z.ZodDefault<z.ZodArray<(typeof SCHEMAS)[K]>> }),
});
export type Export = z.infer<typeof SchemaExport>;

export async function exporter(base: AcroDB = db): Promise<Export> {
  const tables = {} as Record<NomTable, unknown[]>;
  for (const t of TABLES) tables[t] = await base.table(t).toArray();
  return { app: 'acro', version: 1, date: new Date().toISOString(), tables } as Export;
}

export interface Apercu {
  donnees: Export;
  compte: Record<NomTable, { fichier: number; nouveaux: number; remplaces: number }>;
}

/** Lit et vérifie un fichier d’export ; lève une erreur lisible sans rien écrire s’il est invalide. */
export async function lire(texte: string, base: AcroDB = db): Promise<Apercu> {
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    throw new Error('json');
  }
  const r = SchemaExport.safeParse(brut);
  if (!r.success) throw new Error('schema');
  const compte = {} as Apercu['compte'];
  for (const t of TABLES) {
    const lignes = r.data.tables[t] as { id?: unknown; cle?: unknown }[];
    const cles = lignes.map((l) => (t === 'reglages' ? l.cle : l.id)).filter((c) => c != null) as string[];
    const existants = t === 'seances' ? 0 : (await base.table(t).bulkGet(cles)).filter(Boolean).length;
    compte[t] = { fichier: lignes.length, nouveaux: lignes.length - existants, remplaces: existants };
  }
  return { donnees: r.data, compte };
}

export async function importer(donnees: Export, mode: 'fusion' | 'remplacement', base: AcroDB = db) {
  await base.transaction('rw', TABLES.map((t) => base.table(t)), async () => {
    for (const t of TABLES) {
      if (mode === 'remplacement') await base.table(t).clear();
      const lignes = donnees.tables[t] as object[];
      if (t === 'seances' && mode === 'fusion') await base.table(t).bulkAdd(lignes.map((l) => ({ ...l, id: undefined })));
      else await base.table(t).bulkPut(lignes);
    }
  });
}

export async function effacer(base: AcroDB = db) {
  await base.transaction('rw', TABLES.map((t) => base.table(t)), async () => {
    for (const t of TABLES) await base.table(t).clear();
  });
}

export async function demanderStockagePersistant(): Promise<boolean | null> {
  if (!navigator.storage?.persist) return null;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
