// Mode classe (spec 019) : état partagé entre la vue présentateur et la vue projetée, par BroadcastChannel.
// Rien ne sort de l’appareil : le canal relie seulement les fenêtres de la même origine.
import type { BlocCours } from '@/db/db';

export const CANAL_CLASSE = 'acro:classe';

export interface EtatClasse {
  titre: string;
  /** Figure ou mouvement projeté. */
  figure?: string;
  /** Bloc en cours et suivant, déjà traduits par le présentateur. */
  bloc?: string;
  suivant?: string;
  consigne?: string;
  /** Minuteur : fin prévue (horloge murale) quand il tourne, sinon reste en millisecondes. */
  fin?: number | null;
  reste?: number | null;
  securite: boolean;
  /** Ligne des rôles ou du tour de rotation. */
  tour?: string;
  /** Séance terminée : la vue projetée affiche la fin et les remerciements. */
  fini?: boolean;
}

/** « present » : la vue projetée signale qu’elle est ouverte, toutes les quelques secondes. */
export type MessageClasse = { type: 'etat'; etat: EtatClasse } | { type: 'demande' } | { type: 'present' } | { type: 'commande'; commande: 'suivant' | 'precedent' | 'pause' | 'securite' };

/** Délai au-delà duquel la vue projetée est tenue pour fermée. */
export const DELAI_PRESENCE = 7000;

export interface Position {
  bloc: number;
  /** Étape dans le bloc ; null quand le bloc n’a pas d’étape. */
  etape: number | null;
}

/** Positions successives d’un cours : chaque étape de chaque bloc, ou le bloc seul s’il n’en a pas. */
export function positions(blocs: Pick<BlocCours, 'etapes'>[]): Position[] {
  return blocs.flatMap((b, i): Position[] => (b.etapes.length ? b.etapes.map((_, k) => ({ bloc: i, etape: k })) : [{ bloc: i, etape: null }]));
}

/** Millisecondes restantes du minuteur, jamais négatives. */
export function resteMinuteur(e: Pick<EtatClasse, 'fin' | 'reste'>, maintenant: number): number | null {
  if (e.fin) return Math.max(0, e.fin - maintenant);
  return e.reste ?? null;
}

/** Bascule pause ou reprise du minuteur. */
export function basculerMinuteur(e: Pick<EtatClasse, 'fin' | 'reste'>, maintenant: number): Pick<EtatClasse, 'fin' | 'reste'> {
  if (e.fin) return { fin: null, reste: Math.max(0, e.fin - maintenant) };
  if (e.reste) return { fin: maintenant + e.reste, reste: null };
  return { fin: e.fin ?? null, reste: e.reste ?? null };
}

export const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
