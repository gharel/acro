// Données personnelles, sur l’appareil seulement (ADR 0005, spec 002) : IndexedDB par Dexie.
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
}

/** Proposition de complément d’une entrée (spec 023), exportée en fichier pour une demande de fusion. */
export interface Contribution {
  id: string; // identifiant de l’entrée
  champs: Record<string, string>;
  date: number;
}
/** Carte de mémorisation (spec 008), boîtes de Leitner : 1 (chaque jour) à 5 (tous les 16 jours). */
export interface Carte {
  id: string; // type de question|entrée
  boite: number;
  prochaine: number;
  vues: number;
  justes: number;
}
/** Photo ou vidéo personnelle d’une figure (spec 015), jamais exportée dans le fichier de sauvegarde. */
export interface Media {
  id: string;
  figure: string;
  nom: string;
  type: string;
  taille: number;
  date: number;
  blob: Blob;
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
  contributions!: Table<Contribution, string>;
  cartes!: Table<Carte, string>;
  medias!: Table<Media, string>;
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
      cartes: 'id, prochaine, boite',
      medias: 'id, figure, date',
      eleves: 'id, nom, groupe',
      groupes: 'id, nom',
      cours: 'id, date, groupe',
      presences: 'id, cours, eleve',
      evaluations: 'id, eleve, figure',
    });
  }
}

export const db = new AcroDB();
/** Tables du fichier de sauvegarde ; les médias (fichiers lourds) restent hors du fichier. */
export const TABLES = ['reglages', 'progression', 'favoris', 'notes', 'enchainements', 'seances', 'contributions', 'cartes', 'eleves', 'groupes', 'cours', 'presences', 'evaluations'] as const;
export type NomTable = (typeof TABLES)[number];
export const TOUTES_TABLES = [...TABLES, 'medias'] as const;
