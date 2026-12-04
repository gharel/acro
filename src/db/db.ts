// Données personnelles, sur l’appareil seulement (ADR 0005, spec 002) : IndexedDB par Dexie.
import type { EtatCarte } from '@/lib/repetition';
import Dexie, { type Table } from 'dexie';

export type Role = 'base' | 'voltige';
export type Statut = 'decouvrir' | 'en-cours' | 'acquise' | 'maitrisee';
export const STATUTS: Statut[] = ['decouvrir', 'en-cours', 'acquise', 'maitrisee'];

export interface Reglage {
  cle: string;
  valeur: unknown;
}
export interface Progres {
  id: string; // figure|role
  figure: string;
  role: Role;
  statut: Statut;
  historique: { statut: Statut; date: number }[];
}
export interface Favori {
  id: string;
  date: number;
}
export interface Note {
  id: string;
  texte: string;
  date: number;
}
export interface Etape {
  /** Identifiant d’une entrée (figure, exercice, massage…) ou d’une position du graphe (« p:… »). */
  cle: string;
  duree: number; // secondes, 0 = à la demande
  note?: string;
}
export interface Enchainement {
  id: string;
  nom: string;
  etapes: Etape[];
  etiquettes: string[];
  cree: number;
  modifie: number;
  joue: number;
  dernierJeu?: number;
  graine?: number;
}
export interface Seance {
  id?: number;
  date: number;
  enchainement?: string;
  nom: string;
  etapes: number;
  duree: number; // secondes
  ressenti?: string;
  /** Champs du journal (spec 013), tous facultatifs. */
  type?: 'libre' | 'cours' | 'jam' | 'stage' | 'preparation';
  lieu?: string;
  partenaires?: string[];
  role?: 'base' | 'voltige' | 'parade' | 'plusieurs';
  energie?: number; // 1 à 5
  plaisir?: number; // 1 à 5
  correction?: string;
  figures?: string[];
}

/** Douleur notée (spec 013) : donnée sensible, jamais dans un lien de partage, effaçable à part. */
export interface Douleur {
  id: string;
  date: number;
  zone: string;
  intensite: number; // 1 à 10
  note?: string;
}

/** Proposition de complément d’une entrée (spec 023), exportée en fichier pour une demande de fusion. */
export interface Contribution {
  id: string; // identifiant de l’entrée
  champs: Record<string, string>;
  date: number;
}
/** Carte de mémorisation (spec 008) : « lex|lex-base » ou « fig|fig-star », état de la répétition espacée. */
export type Carte = EtatCarte;
/** Photo ou vidéo personnelle (spec 015), jamais exportée dans le fichier de sauvegarde ni dans un lien. */
export interface Media {
  id: string;
  /** Rattachement : identifiant d’une figure, « e:<id> » pour un enchaînement, « s:<id> » pour une séance. */
  cible: string;
  nom: string;
  type: string;
  taille: number;
  date: number;
  blob: Blob;
  duree?: number; // secondes, pour une vidéo
  reference?: boolean;
  marqueurs?: { t: number; note: string }[];
}
/** Partenaire (spec 014) : un surnom suffit. Le dernier échange Duo reçu est gardé pour le carnet. */
export interface Partenaire {
  id: string;
  surnom: string;
  roles: ('base' | 'voltige' | 'parade')[];
  notes?: string;
  objectif?: string;
  duo?: { date: number; progression: { figure: string; role: Role; statut: Statut }[] };
  cree: number;
}
/** Espace enseignant (specs 017 à 019) : rien de tout cela n’entre dans un lien de partage. */
export interface Eleve {
  id: string;
  nom: string;
  groupe?: string;
  role?: 'base' | 'voltige' | 'parade' | 'plusieurs';
  notes?: string;
  cree: number;
}
export interface Groupe {
  id: string;
  nom: string;
}
export interface BlocCours {
  titre: string;
  duree: number; // minutes
  etapes: Etape[];
  consigne?: string;
}
export interface Cours {
  id: string;
  titre: string;
  date: number;
  groupe?: string;
  objectif?: string;
  blocs: BlocCours[];
  notes?: string;
  cycle?: string;
}
export interface Presence {
  id: string; // cours|eleve
  cours: string;
  eleve: string;
  present: boolean;
}
export interface Evaluation {
  id: string; // eleve|figure|role
  eleve: string;
  figure: string;
  role: Role;
  statut: Statut;
  date: number;
}

export class AcroDB extends Dexie {
  reglages!: Table<Reglage, string>;
  progression!: Table<Progres, string>;
  favoris!: Table<Favori, string>;
  notes!: Table<Note, string>;
  enchainements!: Table<Enchainement, string>;
  seances!: Table<Seance, number>;
  douleurs!: Table<Douleur, string>;
  contributions!: Table<Contribution, string>;
  cartes!: Table<Carte, string>;
  medias!: Table<Media, string>;
  partenaires!: Table<Partenaire, string>;
  eleves!: Table<Eleve, string>;
  groupes!: Table<Groupe, string>;
  cours!: Table<Cours, string>;
  presences!: Table<Presence, string>;
  evaluations!: Table<Evaluation, string>;

  constructor(nom = 'acro') {
    super(nom);
    this.version(1).stores({
      reglages: 'cle',
      progression: 'id, figure, role, statut',
      favoris: 'id, date',
      notes: 'id, date',
      enchainements: 'id, nom, modifie',
      seances: '++id, date',
    });
    this.version(2).stores({
      contributions: 'id, date',
      cartes: 'id, prochaine',
      medias: 'id, cible, date',
      partenaires: 'id, surnom',
      eleves: 'id, nom, groupe',
      groupes: 'id, nom',
      cours: 'id, date, groupe',
      presences: 'id, cours, eleve',
      evaluations: 'id, eleve, figure',
      douleurs: 'id, date',
    });
  }
}

export const db = new AcroDB();
/** Tables du fichier de sauvegarde ; les médias (fichiers lourds) restent hors du fichier. */
export const TABLES = [
  'reglages',
  'progression',
  'favoris',
  'notes',
  'enchainements',
  'seances',
  'contributions',
  'cartes',
  'eleves',
  'groupes',
  'cours',
  'presences',
  'evaluations',
  'douleurs',
  'partenaires',
] as const;
export type NomTable = (typeof TABLES)[number];
export const TOUTES_TABLES = [...TABLES, 'medias'] as const;
