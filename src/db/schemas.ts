// Schémas retouchés dans la fiche (spec 035) : lecture partagée par toute l’appli, enregistrement, export et import
// du fichier « schémas retouchés » (pour reporter les poses dans la bibliothèque et refaire les illustrations).
import { useSyncExternalStore } from 'react';
import { liveQuery, type Subscription } from 'dexie';
import { z } from 'zod';
import { arrondirPose, poseValide, type Pose } from '@/lib/pose';
import { db, type AcroDB, type SchemaRetouche } from './db';

const pose = z.custom<Pose>((v) => poseValide(v), 'pose');
const id = z.string().regex(/^[a-z0-9:-]{1,160}$/);

export const SchemaLigneRetouche = z.object({ id, pose, origine: pose, date: z.number() });

export const SchemaFichierRetouches = z.object({
  app: z.literal('acro'),
  type: z.literal('schemas-retouches'),
  version: z.literal(1),
  date: z.string(),
  schemas: z.array(SchemaLigneRetouche.extend({ nom: z.string().max(200).optional() })).max(2000),
});
export type FichierRetouches = z.infer<typeof SchemaFichierRetouches>;

// Une seule abonnement Dexie pour tous les pictogrammes de la page.
let cache: Record<string, SchemaRetouche> = {};
let abonnement: Subscription | undefined;
const ecouteurs = new Set<() => void>();
function abonner(f: () => void) {
  ecouteurs.add(f);
  abonnement ??= liveQuery(() => db.schemasRetouches.toArray()).subscribe({
    next: (l) => {
      cache = Object.fromEntries(l.map((x) => [x.id, x]));
      ecouteurs.forEach((e) => e());
    },
    error: () => {},
  });
  return () => {
    ecouteurs.delete(f);
    if (!ecouteurs.size) {
      abonnement?.unsubscribe();
      abonnement = undefined;
    }
  };
}
const lireCache = () => cache;

/** Schémas retouchés, par identifiant de figure (mis à jour à chaque enregistrement). */
export const useSchemasRetouches = () => useSyncExternalStore(abonner, lireCache, lireCache);

export async function enregistrerRetouche(idFigure: string, nouvelle: Pose, origine: Pose, base: AcroDB = db) {
  await base.schemasRetouches.put({ id: idFigure, pose: arrondirPose(nouvelle), origine: arrondirPose(origine), date: Date.now() });
}

export const retirerRetouche = (idFigure: string, base: AcroDB = db) => base.schemasRetouches.delete(idFigure);
export const effacerRetouches = (base: AcroDB = db) => base.schemasRetouches.clear();

/** Fichier d’export : chaque schéma retouché avec sa pose d’origine et le nom de la figure (lisible dans le dépôt). */
export async function exporterRetouches(nomDe: (id: string) => string | undefined, base: AcroDB = db): Promise<FichierRetouches> {
  const lignes = (await base.schemasRetouches.toArray()).sort((a, b) => a.id.localeCompare(b.id));
  return {
    app: 'acro',
    type: 'schemas-retouches',
    version: 1,
    date: new Date().toISOString(),
    schemas: lignes.map((l) => {
      const nom = nomDe(l.id);
      return { id: l.id, ...(nom ? { nom } : {}), pose: l.pose, origine: l.origine, date: l.date };
    }),
  };
}

/** Lit un fichier d’export ; lève « json » ou « schema » sans rien écrire s’il est invalide. */
export function lireRetouches(texte: string): FichierRetouches {
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    throw new Error('json');
  }
  const r = SchemaFichierRetouches.safeParse(brut);
  if (!r.success) throw new Error('schema');
  return r.data;
}

/** Ajoute ou remplace les schémas du fichier (fusion) ; renvoie leur nombre. */
export async function importerRetouches(f: FichierRetouches, base: AcroDB = db): Promise<number> {
  await base.schemasRetouches.bulkPut(f.schemas.map(({ id: i, pose: p, origine, date }) => ({ id: i, pose: p, origine, date })));
  return f.schemas.length;
}
