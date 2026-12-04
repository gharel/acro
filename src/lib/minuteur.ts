// Minuteur d’intervalles (spec 009) : préparation, puis travail et repos sur un nombre de tours.
// L’état se calcule sur le temps écoulé (horloge murale), jamais sur un nombre de tics : la reprise après une
// mise en veille tombe juste.
export interface ConfigMinuteur {
  travail: number; // secondes
  repos: number; // secondes
  tours: number;
  preparation?: number; // secondes, 5 par défaut
  /** Exercices annoncés tour après tour (identifiants de la bibliothèque), répétés s’il y a plus de tours. */
  exercices?: string[];
}

export type TypePhase = 'preparation' | 'travail' | 'repos';
export interface Phase {
  type: TypePhase;
  duree: number; // secondes
  tour: number; // 1 à tours (0 pour la préparation)
  exercice?: string;
}

export const LIMITES = { travail: [5, 600], repos: [0, 600], tours: [1, 50] } as const;
const borne = (v: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, Math.round(v) || a));

export function phases(c: ConfigMinuteur): Phase[] {
  const travail = borne(c.travail, LIMITES.travail);
  const repos = borne(c.repos, LIMITES.repos);
  const tours = borne(c.tours, LIMITES.tours);
  const ex = c.exercices?.filter(Boolean) ?? [];
  const r: Phase[] = [];
  const prep = c.preparation ?? 5;
  if (prep > 0) r.push({ type: 'preparation', duree: prep, tour: 0, ...(ex[0] ? { exercice: ex[0] } : {}) });
  for (let t = 1; t <= tours; t++) {
    const exercice = ex.length ? ex[(t - 1) % ex.length] : undefined;
    r.push({ type: 'travail', duree: travail, tour: t, ...(exercice ? { exercice } : {}) });
    if (t < tours && repos > 0) {
      const suivant = ex.length ? ex[t % ex.length] : undefined;
      r.push({ type: 'repos', duree: repos, tour: t, ...(suivant ? { exercice: suivant } : {}) });
    }
  }
  return r;
}

export const dureeTotale = (ph: Phase[]) => ph.reduce((s, p) => s + p.duree, 0);

/** Phase en cours et temps restant après « ecouleMs » millisecondes de minuteur (pauses déjà retirées). */
export function etat(ph: Phase[], ecouleMs: number): { index: number; restantMs: number; fini: boolean } {
  let t = Math.max(0, ecouleMs);
  for (let i = 0; i < ph.length; i++) {
    const d = ph[i].duree * 1000;
    if (t < d) return { index: i, restantMs: d - t, fini: false };
    t -= d;
  }
  return { index: ph.length - 1, restantMs: 0, fini: true };
}

/** Temps écoulé au début de la phase i : sert à passer directement à la phase suivante. */
export const debutPhase = (ph: Phase[], i: number) => ph.slice(0, i).reduce((s, p) => s + p.duree * 1000, 0);
