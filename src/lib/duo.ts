// Duo (spec 014) : deux téléphones comparent leurs progressions par un lien ou un QR code, sans serveur.
// Le lien ne contient que le surnom choisi et des couples figure, rôle, statut : jamais de douleur,
// de note ni de donnée d’élève (spec 002). La partie après « # » ne quitte jamais le téléphone.
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { z } from 'zod';

export interface ProgresDuo {
  figure: string;
  role: 'base' | 'voltige';
  statut: 'decouvrir' | 'en-cours' | 'acquise' | 'maitrisee';
}
type Partage = Omit<ProgresDuo, 'statut'> & { statut: Exclude<ProgresDuo['statut'], 'decouvrir'> };

const ROLES = { b: 'base', v: 'voltige' } as const;
const STATUTS = { e: 'en-cours', a: 'acquise', m: 'maitrisee' } as const;
const code = <T extends Record<string, string>>(t: T, v: string) => Object.keys(t).find((k) => t[k] === v)!;

const SchemaDuo = z.strictObject({
  v: z.literal(1),
  s: z.string().max(40).optional(),
  p: z.array(z.tuple([z.string().regex(/^[a-z0-9-]{1,120}$/), z.enum(['b', 'v']), z.enum(['e', 'a', 'm'])])).max(2000),
});

const acquis = (s: ProgresDuo['statut']) => s === 'acquise' || s === 'maitrisee';

export function encoderDuo(surnom: string | undefined, progression: ProgresDuo[], choix: { enCours: boolean }): string {
  const p = progression
    .filter((x) => acquis(x.statut) || (choix.enCours && x.statut === 'en-cours'))
    .filter((x) => x.figure.startsWith('fig-'))
    .map((x) => [x.figure.slice(4), code(ROLES, x.role), code(STATUTS, x.statut)] as [string, 'b' | 'v', 'e' | 'a' | 'm']);
  const s = surnom?.trim().slice(0, 40);
  return compressToEncodedURIComponent(JSON.stringify({ v: 1, ...(s ? { s } : {}), p }));
}

export function decoderDuo(texte: string): { surnom?: string; progression: Partage[] } | null {
  try {
    const brut = decompressFromEncodedURIComponent(texte);
    if (!brut) return null;
    const d = SchemaDuo.parse(JSON.parse(brut));
    return { ...(d.s ? { surnom: d.s } : {}), progression: d.p.map(([f, r, s]) => ({ figure: `fig-${f}`, role: ROLES[r], statut: STATUTS[s] })) };
  } catch {
    return null;
  }
}

export interface FigureADeux {
  figure: string;
  /** Qui porte : « moi » en base et l’autre en voltige, ou l’inverse. */
  base: 'moi' | 'autre';
}

/**
 * Compare deux progressions. « À deux » : l’un l’a acquise en base, l’autre en voltige. « En cours » : rôles
 * complémentaires commencés des deux côtés sans être acquis. « Prochaines » : figures voisines (une transition)
 * d’une figure faite à deux, au plus un niveau au-dessus de leur niveau commun le plus haut.
 */
export function comparer(moi: ProgresDuo[], autre: ProgresDuo[], voisins: (k: string) => string[], niveau: (k: string) => number | undefined) {
  const statut = (l: ProgresDuo[], f: string, r: ProgresDuo['role']) => l.find((x) => x.figure === f && x.role === r)?.statut;
  const commence = (s?: ProgresDuo['statut']) => s === 'en-cours' || (s !== undefined && acquis(s));
  const figures = [...new Set([...moi, ...autre].map((x) => x.figure))].sort();
  const aDeux: FigureADeux[] = [];
  const enCours: FigureADeux[] = [];
  for (const f of figures) {
    const sens: FigureADeux[] = [
      { figure: f, base: 'moi' },
      { figure: f, base: 'autre' },
    ];
    const etat = sens.map((x) => {
      const b = statut(x.base === 'moi' ? moi : autre, f, 'base');
      const v = statut(x.base === 'moi' ? autre : moi, f, 'voltige');
      return { x, fait: !!b && !!v && acquis(b) && acquis(v), commence: commence(b) && commence(v) };
    });
    const fait = etat.find((e) => e.fait);
    if (fait) aDeux.push(fait.x);
    else {
      const c = etat.find((e) => e.commence);
      if (c) enCours.push(c.x);
    }
  }
  const dejaVues = new Set([...aDeux, ...enCours].map((x) => x.figure));
  const plafond = Math.max(0, ...aDeux.map((x) => niveau(x.figure) ?? 0)) + 1;
  const prochaines = [...new Set(aDeux.flatMap((x) => voisins(x.figure)))].filter((k) => k.startsWith('fig-') && !dejaVues.has(k) && (niveau(k) ?? 99) <= plafond).sort();
  return { aDeux, enCours, prochaines };
}

/** Séances du journal faites avec ce partenaire (surnom comparé sans casse ni accents), la plus récente d’abord. */
export function seancesAvec<T extends { date: number; partenaires?: string[] }>(seances: T[], surnom: string): T[] {
  const plat = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .trim()
      .toLowerCase();
  const cle = plat(surnom);
  return seances.filter((s) => s.partenaires?.some((p) => plat(p) === cle)).sort((a, b) => b.date - a.date);
}
