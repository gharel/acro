// Répétition espacée (spec 008) : SM-2 simplifié à trois réponses. Une carte ratée revient le jour même,
// une carte hésitante revient un peu plus tard, une carte sue s’éloigne de plus en plus.
export type Reponse = 0 | 1 | 2; // 0 : à revoir, 1 : hésitante, 2 : sue

export interface EtatCarte {
  id: string;
  facilite: number; // 1,3 à 3
  intervalle: number; // jours
  repetitions: number; // bonnes réponses d’affilée
  prochaine: number; // horodatage
  vues: number;
  justes: number;
  derniere?: number;
}

export const FACILITE_DEPART = 2.5;

/** Minuit local du jour de « t ». */
export function debutJour(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Ajoute n jours civils (et non n × 24 h : les changements d’heure ne décalent pas la date). */
function plusJours(t: number, n: number): number {
  const d = new Date(debutJour(t));
  d.setDate(d.getDate() + n);
  return d.getTime();
}

export function nouvelleCarte(id: string, maintenant: number): EtatCarte {
  return { id, facilite: FACILITE_DEPART, intervalle: 0, repetitions: 0, prochaine: maintenant, vues: 0, justes: 0 };
}

export function reviser(c: EtatCarte, r: Reponse, maintenant: number): EtatCarte {
  const vues = c.vues + 1;
  if (r === 0) {
    // Ratée : on repart de zéro, elle revient dans dix minutes.
    return { ...c, facilite: Math.max(1.3, c.facilite - 0.2), intervalle: 0, repetitions: 0, prochaine: maintenant + 10 * 60_000, vues, derniere: maintenant };
  }
  const repetitions = c.repetitions + 1;
  const facilite = Math.min(3, Math.max(1.3, c.facilite + (r === 2 ? 0.1 : -0.15)));
  let intervalle: number;
  if (repetitions === 1) intervalle = r === 2 ? 1 : 0;
  else if (repetitions === 2) intervalle = r === 2 ? 3 : 1;
  else intervalle = Math.max(c.intervalle + 1, Math.round(c.intervalle * facilite * (r === 2 ? 1 : 0.6)));
  const prochaine = intervalle === 0 ? maintenant + 10 * 60_000 : plusJours(maintenant, intervalle);
  return { ...c, facilite, intervalle, repetitions, prochaine, vues, justes: c.justes + 1, derniere: maintenant };
}

/** Cartes à revoir aujourd’hui (échéance avant la fin du jour), les plus en retard d’abord. */
export function aRevoir<T extends EtatCarte>(cartes: T[], maintenant: number): T[] {
  const fin = plusJours(maintenant, 1);
  return cartes.filter((c) => c.prochaine < fin).sort((a, b) => a.prochaine - b.prochaine);
}

/** Une carte est « sue » quand elle tient au moins une semaine. */
export const estSue = (c: EtatCarte) => c.intervalle >= 7;

/** Jours de révision d’affilée jusqu’à aujourd’hui (ou hier, si on n’a pas encore révisé aujourd’hui). */
export function serieJours(jours: string[], maintenant: number): number {
  const set = new Set(jours);
  let t = debutJour(maintenant);
  if (!set.has(cleJour(t))) t = plusJours(t, -1);
  let n = 0;
  while (set.has(cleJour(t))) {
    n++;
    t = plusJours(t, -1);
  }
  return n;
}

export function cleJour(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
