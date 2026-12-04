// Partage d’un enchaînement par lien (spec 010) : l’enchaînement est compressé dans l’adresse.
// Le lien ne contient que le nom et les étapes : jamais de données personnelles (spec 002).
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { z } from 'zod';

const SchemaPartage = z.object({
  v: z.literal(1),
  n: z.string().max(120),
  e: z.array(z.tuple([z.string().max(200), z.number().int().min(0).max(3600)])).min(1).max(200),
});
export type Partage = z.infer<typeof SchemaPartage>;

export interface EtapePartagee {
  cle: string;
  duree: number;
}

export function encoder(nom: string, etapes: EtapePartagee[]): string {
  const p: Partage = { v: 1, n: nom.slice(0, 120), e: etapes.map((x) => [x.cle, x.duree]) };
  return compressToEncodedURIComponent(JSON.stringify(p));
}

export function decoder(code: string): { nom: string; etapes: EtapePartagee[] } | null {
  try {
    const brut = decompressFromEncodedURIComponent(code);
    if (!brut) return null;
    const p = SchemaPartage.parse(JSON.parse(brut));
    return { nom: p.n, etapes: p.e.map(([cle, duree]) => ({ cle, duree })) };
  } catch {
    return null;
  }
}
