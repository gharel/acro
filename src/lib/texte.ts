// Recherche tolérante (spec 004) : accents, casse, ponctuation et fautes de frappe.

/** Texte à plat : minuscules, sans accents ni ponctuation. Même règle que scripts/donnees.mjs. */
export const plat = (s: unknown): string =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Distance de Damerau-Levenshtein (transpositions comprises), arrêtée au-delà de max. */
export function distance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let minLigne = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cout = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cout);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      minLigne = Math.min(minLigne, d[i][j]);
    }
    if (minLigne > max) return max + 1;
  }
  return Math.min(d[a.length][b.length], max + 1);
}

export interface Cherchable {
  noms: string[]; // noms principaux (à plat)
  alias: string[]; // alias (à plat)
  texte: string; // description et autres champs (à plat)
}

/** Rang d’un résultat : 0 nom exact, 1 début de nom, 2 début d’un mot du nom, 3 alias, 4 dans le nom, 5 texte, 6 faute de frappe ; null si absent. */
export function rang(c: Cherchable, q: string): number | null {
  if (!q) return 0;
  if (c.noms.some((n) => n === q)) return 0;
  if (c.noms.some((n) => n.startsWith(q))) return 1;
  if (c.noms.some((n) => n.split(' ').some((m) => m.startsWith(q)))) return 2;
  if (c.alias.some((a) => a === q || a.startsWith(q) || a.includes(' ' + q))) return 3;
  if (c.noms.some((n) => n.includes(q))) return 4;
  if (c.alias.some((a) => a.includes(q)) || c.texte.includes(q)) return 5;
  if (q.length >= 4) {
    const max = q.length >= 7 ? 2 : 1;
    const mots = [...c.noms, ...c.alias].flatMap((n) => [n, ...n.split(' ')]);
    if (mots.some((m) => distance(m, q, max) <= max)) return 6;
  }
  return null;
}
