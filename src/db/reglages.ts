// Réglages (spec 001, spec 025) : dans Dexie, avec la langue recopiée dans localStorage pour le premier affichage.
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type BlocCours } from './db';

/** Routine du minuteur d’intervalles enregistrée (spec 009). */
export interface Routine {
  nom: string;
  travail: number;
  repos: number;
  tours: number;
  exercices?: string[];
}

export interface Reglages {
  langue: 'fr' | 'en';
  role: 'base' | 'voltige' | 'parade' | 'plusieurs' | null;
  niveau: 'decouvre' | 'pratique' | 'enseigne' | null;
  accueilFait: boolean;
  voix: boolean;
  vitesseVoix: number;
  vue: 'grille' | 'liste';
  rappelSauvegarde: boolean;
  derniereSauvegarde: number | null;
  rappelFerme: number | null;
  /** Filtres enregistrés de la bibliothèque (spec 004) : un nom et la chaîne de l’adresse. */
  filtres: { nom: string; params: string }[];
  contributeur: boolean;
  modeEnseignant: boolean;
  quoiDeNeufVu: string | null;
  /** Vitrine vue au premier passage (spec 025) : l’accueil n’y renvoie plus. */
  vitrineVue: boolean;
  /** « Avant de voler » lu ou carte fermée : l’accueil ne la propose plus. */
  securiteVue: boolean;
  /** Jours où des cartes ont été révisées (AAAA-MM-JJ), pour la série de jours (spec 008). */
  joursRevision: string[];
  minuteurs: Routine[];
  /** Duo (spec 014) : surnom montré dans le QR et choix de partager aussi les figures en cours. */
  surnomDuo: string;
  duoEnCours: boolean;
  /** Dernière jam préparée (spec 014) : présents et rythme des rotations. */
  jam: ConfigJam | null;
  /** Empreinte SHA-256 du code local de l’espace enseignant (spec 017) ; null sans verrou. */
  codeEnseignant: string | null;
  /** Modèles de cours personnels (spec 018) : une structure de blocs réutilisable. */
  modelesCours: { nom: string; blocs: BlocCours[] }[];
}

export interface ConfigJam {
  presents: { surnom: string; roles: ('base' | 'voltige' | 'parade')[] }[];
  minutes: number;
  changement: number; // secondes
  tours: number;
  niveau: number; // niveau maximal du défi du tour
  graine: number;
}

export const langueInitiale = (): 'fr' | 'en' => {
  try {
    const l = localStorage.getItem('acro:langue');
    if (l === 'fr' || l === 'en') return l;
  } catch {
    /* rien */
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : navigator?.language ? 'en' : 'fr';
};

export const DEFAUTS: Reglages = {
  langue: langueInitiale(),
  role: null,
  niveau: null,
  accueilFait: false,
  voix: true,
  vitesseVoix: 1,
  vue: 'grille',
  rappelSauvegarde: true,
  derniereSauvegarde: null,
  rappelFerme: null,
  filtres: [],
  contributeur: false,
  modeEnseignant: false,
  quoiDeNeufVu: null,
  vitrineVue: false,
  securiteVue: false,
  joursRevision: [],
  minuteurs: [],
  surnomDuo: '',
  duoEnCours: true,
  jam: null,
  codeEnseignant: null,
  modelesCours: [],
};

export async function reglerUn<K extends keyof Reglages>(cle: K, valeur: Reglages[K]) {
  if (cle === 'langue') {
    try {
      localStorage.setItem('acro:langue', valeur as string);
    } catch {
      /* rien */
    }
  }
  await db.reglages.put({ cle, valeur });
}

/** Réglages courants ; les valeurs par défaut tant que la base n’a pas répondu. */
export function useReglages(): Reglages & { pret: boolean } {
  const lignes = useLiveQuery(() => db.reglages.toArray(), []);
  const r = { ...DEFAUTS, pret: lignes !== undefined } as Reglages & { pret: boolean };
  for (const l of lignes ?? []) (r as unknown as Record<string, unknown>)[l.cle] = l.valeur;
  return r;
}
