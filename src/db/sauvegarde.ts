// Export, import et effacement (spec 002). Le fichier .acro.json est vérifié par Zod avant toute écriture.
import { z } from 'zod';
import { SchemaFigurePerso } from '@/lib/figuresPerso';
import { SchemaLigneRetouche } from './schemas';
import { db, TABLES, TOUTES_TABLES, TYPES_BLOC, type AcroDB, type NomTable } from './db';

const statut = z.enum(['decouvrir', 'en-cours', 'acquise', 'maitrisee']);
const etape = z.object({ cle: z.string(), duree: z.number(), note: z.string().optional() });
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
    etapes: z.array(etape),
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
    type: z.enum(['libre', 'cours', 'jam', 'stage', 'preparation']).optional(),
    lieu: z.string().optional(),
    partenaires: z.array(z.string()).optional(),
    role: z.enum(['base', 'voltige', 'parade', 'plusieurs']).optional(),
    energie: z.number().int().min(1).max(5).optional(),
    plaisir: z.number().int().min(1).max(5).optional(),
    correction: z.string().optional(),
    figures: z.array(z.string()).optional(),
  }),
  douleurs: z.object({ id: z.string(), date: z.number(), zone: z.string(), intensite: z.number().int().min(1).max(10), note: z.string().optional() }),
  contributions: z.object({ id: z.string(), champs: z.record(z.string(), z.string()), date: z.number() }),
  cartes: z.object({
    id: z.string(),
    facilite: z.number().min(1.3).max(3),
    intervalle: z.number().min(0),
    repetitions: z.number().int().min(0),
    prochaine: z.number(),
    vues: z.number(),
    justes: z.number(),
    derniere: z.number().optional(),
  }),
  eleves: z.object({
    id: z.string(),
    nom: z.string(),
    nomComplet: z.string().optional(),
    groupe: z.string().optional(),
    roles: z.array(z.enum(['base', 'voltige', 'parade'])).optional(),
    niveau: z.number().int().min(1).max(5).optional(),
    notes: z.string().optional(),
    vigilance: z.string().optional(),
    contact: z.string().optional(),
    cree: z.number(),
  }),
  groupes: z.object({
    id: z.string(),
    nom: z.string(),
    lieu: z.string().optional(),
    jour: z.number().int().min(0).max(6).optional(),
    heure: z.string().optional(),
    duree: z.number().optional(),
    niveau: z.number().int().min(1).max(5).optional(),
    couleur: z.string().optional(),
  }),
  cours: z.object({
    id: z.string(),
    titre: z.string(),
    date: z.number(),
    duree: z.number().optional(),
    groupe: z.string().optional(),
    objectif: z.string().optional(),
    blocs: z.array(
      z.object({
        type: z.enum(TYPES_BLOC),
        titre: z.string(),
        duree: z.number(),
        etapes: z.array(etape),
        consigne: z.string().optional(),
        materiel: z.string().optional(),
        fait: z.boolean().optional(),
      }),
    ),
    notes: z.string().optional(),
    apres: z.string().optional(),
    cycle: z.string().optional(),
  }),
  cycles: z.object({ id: z.string(), nom: z.string(), groupe: z.string().optional(), cree: z.number() }),
  presences: z.object({ id: z.string(), cours: z.string(), eleve: z.string(), present: z.boolean() }),
  evaluations: z.object({
    id: z.string(),
    eleve: z.string(),
    figure: z.string(),
    role: z.enum(['base', 'voltige']),
    statut,
    date: z.number(),
    historique: z.array(z.object({ statut, date: z.number() })).optional(),
  }),
  partenaires: z.object({
    id: z.string(),
    surnom: z.string(),
    roles: z.array(z.enum(['base', 'voltige', 'parade'])),
    notes: z.string().optional(),
    objectif: z.string().optional(),
    duo: z.object({ date: z.number(), progression: z.array(z.object({ figure: z.string(), role: z.enum(['base', 'voltige']), statut })) }).optional(),
    cree: z.number(),
  }),
  figuresPerso: SchemaFigurePerso,
  schemasRetouches: SchemaLigneRetouche,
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
  await base.transaction(
    'rw',
    TABLES.map((t) => base.table(t)),
    async () => {
      for (const t of TABLES) {
        if (mode === 'remplacement') await base.table(t).clear();
        const lignes = donnees.tables[t] as object[];
        if (t === 'seances' && mode === 'fusion') await base.table(t).bulkAdd(lignes.map((l) => ({ ...l, id: undefined })));
        else await base.table(t).bulkPut(lignes);
      }
    },
  );
}

export async function effacer(base: AcroDB = db) {
  await base.transaction(
    'rw',
    TOUTES_TABLES.map((t) => base.table(t)),
    async () => {
      for (const t of TOUTES_TABLES) await base.table(t).clear();
    },
  );
}

export async function demanderStockagePersistant(): Promise<boolean | null> {
  if (!navigator.storage?.persist) return null;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
