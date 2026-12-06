// Recherche par appuis (specs 004 et 034) : « qui touche quoi », pour montrer ou pour écarter des figures.
// Une figure a une prise « partie de la base-partie de la voltige » ; une figure de prise mixte posée a en plus les
// contacts calculés depuis son schéma (src/lib/pose.ts, contacts()).

/** Parties du corps proposées, dans l’ordre d’affichage. */
export const PARTIES_BASE = ['pieds', 'mains', 'tibias', 'genoux', 'cuisses', 'épaules', 'dos', 'bras', 'coudes', 'chevilles'] as const;
export const PARTIES_VOLTIGE = ['hanches', 'épaules', 'mains', 'pieds', 'dos', 'cuisses', 'genoux', 'tibias', 'chevilles'] as const;

export type Paire = [string, string];

export interface AvecAppuis {
  prise?: string;
  contacts?: string[];
}

const coupe = (s: string): Paire | null => {
  const i = s.indexOf('-');
  return i > 0 ? [s.slice(0, i), s.slice(i + 1)] : null;
};

/** Prise lue « base, voltige », ou null (prise mixte, absente ou « dos à dos »). */
export function appuis(prise: string | undefined): Paire | null {
  if (!prise || prise === 'mixte') return null;
  if (prise === 'dos à dos') return ['dos', 'dos'];
  return coupe(prise);
}

/** Paires connues d’une figure : sa prise, ou les contacts de son schéma quand la prise est mixte. */
export function paires(e: AvecAppuis): Paire[] {
  const p = appuis(e.prise);
  if (p) return [p];
  return (e.contacts ?? []).map(coupe).filter((x): x is Paire => !!x);
}

/** Une partie choisie couvre-t-elle la partie notée ? « pieds » couvre les chevilles, « corps » et « jambes » sont couverts par leurs parties. */
export function couvre(choisie: string, notee: string): boolean {
  if (choisie === notee) return true;
  if (choisie === 'pieds' && notee === 'chevilles') return true;
  if (notee === 'corps') return ['hanches', 'dos', 'épaules'].includes(choisie);
  if (notee === 'jambes') return ['cuisses', 'genoux', 'tibias', 'pieds', 'chevilles'].includes(choisie);
  return false;
}

const touche = (p: Paire, base: string[], voltige: string[]) => (!base.length || base.some((b) => couvre(b, p[0]))) && (!voltige.length || voltige.some((v) => couvre(v, p[1])));

/**
 * Garde-t-on la figure ? Sans choix, oui. Montrer : une de ses paires correspond au choix. Écarter : aucune ne
 * correspond ; une figure sans paire connue est gardée (on ne sait pas ce qu’elle touche).
 */
export function garder(e: AvecAppuis, base: string[], voltige: string[], ecarter: boolean): boolean {
  if (!base.length && !voltige.length) return true;
  const l = paires(e);
  const correspond = l.some((p) => touche(p, base, voltige));
  return ecarter ? !correspond : correspond;
}

/** Valeurs multiples d’un paramètre d’adresse (« mains,pieds »). */
export const liste = (v: string | null | undefined): string[] => (v ? v.split(',').filter(Boolean) : []);
