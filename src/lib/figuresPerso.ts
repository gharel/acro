// Figures personnelles (spec 003) : créées par la personne, gardées dans ses données, reliées au graphe,
// exportées avec la sauvegarde et partageables par lien. Le lien ne porte que la figure elle-même :
// jamais de note, de progression ni de donnée d’élève. La partie après « # » ne quitte pas le téléphone.
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { z } from 'zod';
import type { Entree } from '@/data/types';
import { arrondirPose, poseValide, type Pose } from './pose';
import type { Noeud, Passage } from './graphe';

export const PREFIXE_PERSO = 'perso-';
export const estPerso = (id: string) => id.startsWith(PREFIXE_PERSO);

const texte = (max: number) => z.string().trim().max(max);
const id = z.string().regex(/^[a-z0-9:-]{1,160}$/);
const url = z
  .string()
  .max(300)
  .refine((u) => /^https?:\/\//.test(u) && URL.canParse(u), 'adresse');

/** Contenu d’une figure personnelle, commun à la base, à la sauvegarde et au lien de partage. */
export const SchemaContenuFigure = z.strictObject({
  fr: texte(80).optional(),
  en: texte(80).optional(),
  alias: z.array(texte(60)).max(12).default([]),
  famille: texte(80).optional(),
  prise: texte(80).optional(),
  niveau: z.number().int().min(1).max(5).optional(),
  inversion: z.boolean().default(false),
  description: texte(2000).default(''),
  consignes: z.strictObject({ base: texte(1000).optional(), voltige: texte(1000).optional(), parade: texte(1000).optional() }).default({}),
  prerequis: z.array(id).max(20).default([]),
  vientDe: z.array(id).max(20).default([]),
  vaVers: z.array(id).max(20).default([]),
  sources: z.array(url).max(5).default([]),
  /** Pose dessinée dans l’éditeur (spec 006) : vérifiée, arrondie, sans rien de personnel. */
  pose: z
    .custom<Pose>((v) => poseValide(v), 'pose')
    .transform((p) => arrondirPose(p))
    .optional(),
});
export type ContenuFigure = z.infer<typeof SchemaContenuFigure>;

export const SchemaFigurePerso = SchemaContenuFigure.extend({
  id: z.string().regex(/^perso-[a-z0-9-]{1,60}$/),
  /** Numéro stable (plus grand + 1 à la création, jamais réutilisé) ; absent des figures créées avant son ajout, qui le reçoivent au chargement. */
  numero: z.number().int().min(1).optional(),
  cree: z.number(),
  modifie: z.number(),
}).refine((f) => !!(f.fr || f.en), { message: 'nom', path: ['fr'] });
export type FigurePerso = z.infer<typeof SchemaFigurePerso>;

/** Nom affiché : le français s’il est donné, sinon l’anglais (même règle que la bibliothèque, spec 003). */
/** Numéro à donner à une nouvelle figure personnelle : le plus grand déjà pris + 1. */
export const prochainNumero = (figures: Pick<FigurePerso, 'numero'>[]) => Math.max(0, ...figures.map((f) => f.numero ?? 0)) + 1;

export const nomFigure = (f: Pick<ContenuFigure, 'fr' | 'en'>) => f.fr || f.en || '';

/** Entrée de la bibliothèque correspondante : même fiche, même recherche, même atelier que les autres figures. */
export function versEntree(f: FigurePerso): Entree {
  const lignes = (s?: string) =>
    s
      ? s
          .split(/\n+/)
          .map((x) => x.trim())
          .filter(Boolean)
      : [];
  return {
    id: f.id,
    type: 'figure',
    ...(f.numero ? { numero: f.numero } : {}),
    en: f.en || f.fr || '',
    fr: f.fr || null,
    alias: f.alias,
    famille: f.famille ?? null,
    ...(f.prise ? { prise: f.prise } : {}),
    ...(f.niveau ? { niveau: { n: f.niveau, estime: false } } : {}),
    inversion: f.inversion,
    description: { fr: f.description, en: f.description },
    statut: 'decrite',
    sources: f.sources,
    ...(f.prerequis.length ? { prerequisIds: f.prerequis, prerequis: f.prerequis } : {}),
    ...(f.pose ? { pose: f.pose, picto: true } : {}),
    perso: {
      base: lignes(f.consignes.base),
      voltige: lignes(f.consignes.voltige),
      parade: lignes(f.consignes.parade),
    },
  };
}

/** Positions et passages que les figures personnelles ajoutent au graphe. Une position sans voisin connu n’a pas de place sur la carte. */
export function ajoutsGraphe(figures: FigurePerso[], noeuds: Map<string, Noeud>): { noeuds: Noeud[]; passages: Passage[] } {
  const passages: Passage[] = [];
  const connus = new Set([...noeuds.keys(), ...figures.map((f) => f.id)]);
  for (const f of figures) {
    for (const de of f.vientDe) if (connus.has(de) && de !== f.id) passages.push({ de, vers: f.id, type: 'perso', ref: f.id });
    for (const vers of f.vaVers) if (connus.has(vers) && vers !== f.id) passages.push({ de: f.id, vers, type: 'perso', ref: f.id });
  }
  const ajoutes = figures.map((f, i): Noeud => {
    const voisins = [...f.vientDe, ...f.vaVers].map((k) => noeuds.get(k)).filter((n): n is Noeud => n?.x !== undefined && n.y !== undefined);
    if (!voisins.length) return { k: f.id, nom: nomFigure(f), fig: f.id };
    // Au centre de ses voisins, légèrement décalée pour ne pas les recouvrir.
    const x = voisins.reduce((s, n) => s + n.x!, 0) / voisins.length + 14 + (i % 3) * 6;
    const y = voisins.reduce((s, n) => s + n.y!, 0) / voisins.length + 14;
    return { k: f.id, nom: nomFigure(f), fig: f.id, x: Math.round(x), y: Math.round(y) };
  });
  return { noeuds: ajoutes, passages };
}

/** Lien de partage : la figure seule, compressée ; l’identifiant, le numéro et les dates restent sur l’appareil. */
export function encoderFigure(f: FigurePerso): string {
  const { id: _id, numero: _numero, cree: _cree, modifie: _modifie, ...contenu } = f;
  void _id;
  void _numero;
  void _cree;
  void _modifie;
  const propre = Object.fromEntries(Object.entries(SchemaContenuFigure.parse(contenu)).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)));
  return compressToEncodedURIComponent(JSON.stringify({ v: 1, f: propre }));
}

export function decoderFigure(code: string): ContenuFigure | null {
  try {
    const brut = decompressFromEncodedURIComponent(code);
    if (!brut) return null;
    const d = z.strictObject({ v: z.literal(1), f: SchemaContenuFigure }).parse(JSON.parse(brut));
    return d.f.fr || d.f.en ? d.f : null;
  } catch {
    return null;
  }
}
