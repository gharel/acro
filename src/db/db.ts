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

export class AcroDB extends Dexie {
  reglages!: Table<Reglage, string>;
  progression!: Table<Progres, string>;
  favoris!: Table<Favori, string>;
  notes!: Table<Note, string>;
  enchainements!: Table<Enchainement, string>;
  seances!: Table<Seance, number>;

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
  }
}

export const db = new AcroDB();
export const TABLES = ['reglages', 'progression', 'favoris', 'notes', 'enchainements', 'seances'] as const;
export type NomTable = (typeof TABLES)[number];
