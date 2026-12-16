// Modèle d’une entrée de la bibliothèque (spec 003, spec 023), tel qu’écrit par scripts/donnees.mjs.
import type { Pose } from '@/lib/pose';
export type TypeEntree =
  | 'figure'
  | 'machine'
  | 'transition'
  | 'pop'
  | 'whip'
  | 'exercice'
  | 'role'
  | 'forme'
  | 'notion'
  | 'pratique'
  | 'massage';

export type Groupe = 'figures' | 'mouvements' | 'exercices' | 'bases';
export const GROUPE_DE: Record<TypeEntree, Groupe> = {
  figure: 'figures',
  machine: 'mouvements',
  transition: 'mouvements',
  pop: 'mouvements',
  whip: 'mouvements',
  exercice: 'exercices',
  role: 'bases',
  forme: 'bases',
  notion: 'bases',
  pratique: 'bases',
  massage: 'bases',
};

export interface Bilingue {
  fr: string;
  en: string;
}
export interface ListeBilingue {
  fr: string[];
  en: string[];
}
export type CleListe = 'responsabilites' | 'consignes' | 'conseils' | 'elements' | 'seance';

export interface Entree {
  id: string;
  type: TypeEntree;
  en: string;
  fr: string | null;
  alias: string[];
  famille: string | null;
  /** Numéro des formes et des figures (spec 041), stable, pour les repérer d’un coup d’œil. */
  numero?: number;
  prise?: string;
  /** Contacts « base-voltige » calculés depuis le schéma (spec 034), pour les figures posées. */
  contacts?: string[];
  niveau?: { n: number; estime: boolean };
  inversion: boolean;
  pratique?: 'solaire' | 'lunaire';
  description: Bilingue;
  /** « nom » : la source ne donne qu’un titre ou une vidéo ; « decrite » : description reprise des sources. */
  statut: 'nom' | 'decrite';
  sources: string[];
  /** Vue en pratique, sans source publique : exception décidée par l’auteur, dite sur la fiche. */
  vueEnPratique?: boolean;
  /** Sources et vidéo que le contrôle des liens a trouvées mortes (spec 024) : affichées « source à remplacer ». */
  sourcesMortes?: string[];
  videoMorte?: boolean;
  video?: string;
  suite?: string[];
  /** Clés du graphe de chaque position de la suite (washing machines). */
  suiteCles?: string[];
  de?: string;
  vers?: string;
  genre?: string;
  pour?: string | null;
  aDeux?: boolean;
  dose?: Bilingue;
  precautions?: Bilingue;
  position?: Bilingue;
  pourQui?: Bilingue;
  listes?: Partial<Record<CleListe, ListeBilingue>>;
  figures?: string[];
  figuresIds?: (string | null)[];
  prerequis?: string[];
  prerequisIds?: string[];
  picto?: boolean;
  illustration?: string;
  /** Figure personnelle (spec 003) : consignes écrites par la personne, par rôle. */
  perso?: { base: string[]; voltige: string[]; parade: string[] };
  /** Consignes par rôle (lot 4) : base et voltige, ou « à deux » au sol ; parade. À relire par une personne qui enseigne. */
  roles?: Partial<Record<'base' | 'voltige' | 'deux' | 'parade', ListeBilingue>>;
  erreurs?: ListeBilingue;
  /** Pose, consignes par rôle, erreurs fréquentes et parade quand il la faut : statut « complète » (spec 023). */
  complete?: boolean;
  /** Pose dessinée dans l’éditeur (figure personnelle, spec 006) ; celles de la bibliothèque sont dans poses.json. */
  pose?: Pose;
}

/** Terme du lexique (spec 008), écrit par scripts/donnees.mjs depuis docs/inventaire/lexique*.json. */
export interface Terme {
  id: string;
  en: string;
  fr: string;
  variantes: string[];
  theme: 'roles' | 'styles' | 'principes' | 'mouvements' | 'prises' | 'pratique' | 'figures';
  definition: Bilingue;
  usage: Bilingue;
  /** Statut du terme français relevé par la recherche (attested-french, english-kept…). */
  statut: string;
  sources: string[];
  entree?: string;
}

export interface Picto {
  plein: string;
  deux: string;
}

export interface Illustration {
  fichier: string;
  graine: number;
  style: string;
  relue: string;
}
