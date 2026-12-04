// Journal (spec 013) : statistiques et export CSV des séances. Les douleurs n’entrent jamais dans un export
// de partage ; l’export CSV ne contient que le carnet de séances.
import type { Seance } from '@/db/db';
import { cleJour, debutJour } from './repetition';

export const TYPES_SEANCE_JOURNAL = ['libre', 'cours', 'jam', 'stage', 'preparation'] as const;
export type TypeSeanceJournal = (typeof TYPES_SEANCE_JOURNAL)[number];

/** Clé « AAAA-MM » du mois de t. */
export const cleMois = (t: number) => cleJour(t).slice(0, 7);

/** Minutes pratiquées par mois sur les n derniers mois (le plus ancien d’abord), mois vides compris. */
export function minutesParMois(seances: Seance[], maintenant: number, n = 6): { mois: string; minutes: number }[] {
  const d = new Date(maintenant);
  const mois: string[] = [];
  for (let i = n - 1; i >= 0; i--) mois.push(cleMois(new Date(d.getFullYear(), d.getMonth() - i, 1).getTime()));
  const somme = new Map(mois.map((m) => [m, 0]));
  for (const s of seances) {
    const m = cleMois(s.date);
    if (somme.has(m)) somme.set(m, somme.get(m)! + s.duree / 60);
  }
  return mois.map((m) => ({ mois: m, minutes: Math.round(somme.get(m)!) }));
}

/** Lundi (minuit) de la semaine de t. */
function lundi(t: number): number {
  const d = new Date(debutJour(t));
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/** Semaines pratiquées d’affilée jusqu’à celle-ci (ou la précédente, si rien encore cette semaine). */
export function serieSemaines(seances: Seance[], maintenant: number): number {
  const semaines = new Set(seances.map((s) => cleJour(lundi(s.date))));
  const recul = (t: number) => {
    const d = new Date(t);
    d.setDate(d.getDate() - 7);
    return d.getTime();
  };
  let t = lundi(maintenant);
  if (!semaines.has(cleJour(t))) t = recul(t);
  let n = 0;
  while (semaines.has(cleJour(t))) {
    n++;
    t = recul(t);
  }
  return n;
}

/** Les plus fréquents d’abord, à égalité par ordre alphabétique. */
export function plusFrequents(valeurs: string[], n = 5): { valeur: string; nombre: number }[] {
  const c = new Map<string, number>();
  for (const v of valeurs) if (v) c.set(v, (c.get(v) ?? 0) + 1);
  return [...c.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'))
    .slice(0, n)
    .map(([valeur, nombre]) => ({ valeur, nombre }));
}

/** Champ CSV : entre guillemets dès qu’il contient le séparateur, un guillemet ou un retour à la ligne. */
export function champCsv(v: unknown, sep = ';'): string {
  const s = v === undefined || v === null ? '' : String(v);
  return /["\n\r]/.test(s) || s.includes(sep) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV du journal pour un tableur : UTF-8 avec BOM, point-virgule, une ligne par séance, la plus ancienne d’abord. */
export function csvJournal(seances: Seance[], entetes: string[], ligne: (s: Seance) => unknown[]): string {
  const lignes = [entetes, ...[...seances].sort((a, b) => a.date - b.date).map(ligne)].map((l) => l.map((v) => champCsv(v)).join(';'));
  return '﻿' + lignes.join('\r\n') + '\r\n';
}
