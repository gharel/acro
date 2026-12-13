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
  num?: string; // numéro de forme ou de figure (spec 041)
}

/**
 * Mots des figures en français et en anglais (à plat), pour chercher dans les deux langues :
 * « oiseau » trouve « Bird on Hands », « throne » trouve « Trône ». Le premier terme anglais sert de traduction.
 */
const MOTS: [string, string[]][] = [
  ['oiseau', ['bird']],
  ['trone', ['throne']],
  ['etoile', ['star']],
  ['chauve souris', ['bat']],
  ['baleine', ['whale']],
  ['feuille', ['leaf']],
  ['pliee', ['folded']],
  ['plie', ['folded']],
  ['libre', ['free']],
  ['inverse', ['reverse']],
  ['inversee', ['reverse']],
  ['main', ['hand']],
  ['mains', ['hands', 'hand']],
  ['pied', ['foot']],
  ['pieds', ['feet', 'foot']],
  ['epaule', ['shoulder']],
  ['epaules', ['shoulders', 'shoulder']],
  ['genou', ['knee']],
  ['genoux', ['knees', 'knee']],
  ['cuisse', ['thigh']],
  ['cuisses', ['thighs', 'thigh']],
  ['tibias', ['shins', 'shin']],
  ['coude', ['elbow']],
  ['coudes', ['elbows', 'elbow']],
  ['dos', ['back']],
  ['debout', ['standing']],
  ['assis', ['seated', 'sitting', 'sit']],
  ['assise', ['seated', 'sitting', 'sit']],
  ['allonge', ['lying']],
  ['planche', ['plank']],
  ['poirier', ['handstand']],
  ['equilibre sur les mains', ['handstand']],
  ['chandelle', ['shoulderstand', 'candle']],
  ['arc', ['bow']],
  ['avion', ['airplane', 'plane']],
  ['bateau', ['boat']],
  ['barque', ['boat']],
  ['arbre', ['tree']],
  ['guerrier', ['warrior']],
  ['chat', ['cat']],
  ['chien', ['dog']],
  ['papillon', ['butterfly']],
  ['nid', ['nest']],
  ['haut', ['high']],
  ['haute', ['high']],
  ['bas', ['low']],
  ['volant', ['flying']],
  ['torsion', ['twist']],
  ['pince', ['pike']],
  ['lune', ['moon']],
  ['soleil', ['sun']],
  ['temple', ['temple']],
  ['ecart', ['straddle']],
  ['grand ecart', ['splits', 'straddle']],
  ['tabouret', ['stool']],
  ['enfant', ['child']],
  ['respiration', ['breathing']],
  ['machine a laver', ['washing machine']],
  ['transition', ['transition']],
  ['massage', ['massage']],
  ['echauffement', ['warm up']],
];
/** Petits mots ignorés quand la requête en compte plusieurs. */
const VIDES = new Set(['le', 'la', 'les', 'l', 'un', 'une', 'de', 'du', 'des', 'd', 'sur', 'en', 'a', 'au', 'aux', 'et', 'avec', 'the', 'on', 'of', 'in', 'to', 'with', 'and']);
const VERS_EN = new Map(MOTS.map(([fr, en]) => [fr, en[0]]));
const VERS_FR = new Map<string, string>();
for (const [fr, en] of MOTS) for (const m of en) if (!VERS_FR.has(m)) VERS_FR.set(m, fr);

/** La requête et sa traduction mot à mot (expressions de plusieurs mots d’abord), dans un sens puis dans l’autre. */
export function variantes(q: string): string[] {
  const traduire = (dico: Map<string, string>) => {
    let t = ` ${q} `;
    const cles = [...dico.keys()].sort((a, b) => b.length - a.length);
    let change = false;
    for (const k of cles)
      if (t.includes(` ${k} `)) {
        t = t.split(` ${k} `).join(` ${dico.get(k)} `);
        change = true;
      }
    return change ? t.trim().replace(/\s+/g, ' ') : null;
  };
  return [...new Set([q, traduire(VERS_EN), traduire(VERS_FR)].filter((x): x is string => !!x))];
}

/** Rang d’un résultat : 0 nom ou alias exact, 1 début de nom, 2 début d’un mot du nom, 3 alias, 4 dans le nom, 5 texte, 6 faute de frappe ; null si absent.
 *  La requête est aussi cherchée traduite (français ou anglais) : « bird » trouve Oiseau, « oiseau » trouve Bird on Hands. */
export function rang(c: Cherchable, q: string): number | null {
  if (!q) return 0;
  // Un numéro seul (« 12 », « n° 12 », « no 12 », « #12 ») ne trouve que la forme ou la figure qui le porte.
  const num = /^(?:n[o°]?\.? ?|#)?(\d+)$/.exec(q.trim());
  if (num) return c.num === num[1] ? 0 : null;
  let meilleur: number | null = null;
  for (const v of variantesEnCache(q)) {
    const r = rangSimple(c, v);
    if (r !== null && (meilleur === null || r < meilleur)) meilleur = r;
    if (meilleur === 0) break;
  }
  return meilleur;
}

let derniere: { q: string; v: string[] } = { q: '', v: [''] };
const variantesEnCache = (q: string) => (derniere.q === q ? derniere.v : (derniere = { q, v: variantes(q) }).v);

function rangSimple(c: Cherchable, q: string): number | null {
  if (c.noms.some((n) => n === q) || c.alias.some((a) => a === q)) return 0;
  if (c.noms.some((n) => n.startsWith(q))) return 1;
  if (c.noms.some((n) => n.split(' ').some((m) => m.startsWith(q)))) return 2;
  // Plusieurs mots, dans n’importe quel ordre : « star reverse » trouve « Reverse Star ».
  const mots = q.split(' ').filter((m) => m && !VIDES.has(m));
  const tousLesMots = (n: string) => mots.length > 1 && mots.every((m) => n.split(' ').some((x) => x.startsWith(m)));
  if (c.noms.some(tousLesMots)) return 2;
  if (c.alias.some((a) => a.startsWith(q) || a.includes(' ' + q)) || c.alias.some(tousLesMots)) return 3;
  if (c.noms.some((n) => n.includes(q))) return 4;
  if (c.alias.some((a) => a.includes(q)) || c.texte.includes(q)) return 5;
  if (q.length >= 4) {
    const max = q.length >= 7 ? 2 : 1;
    const candidats = [...c.noms, ...c.alias].flatMap((n) => [n, ...n.split(' ')]);
    if (candidats.some((m) => distance(m, q, max) <= max)) return 6;
  }
  return null;
}
