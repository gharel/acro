// Espace enseignant (specs 017 et 018) : logique sans interface. Présences, contrôles d’un plan de cours,
// modèles, cycles, report des blocs non faits, CSV des élèves, plan en Markdown.
import type { BlocCours, Cours, Eleve, Evaluation, Groupe, Presence, RoleEleve, TypeBloc } from '@/db/db';
import { champCsv } from './journal';

/** Présences : nombre de cours où l’élève était là, sur les appels faits. */
export function tauxPresence(presences: Presence[], eleve?: string): { presents: number; total: number; taux: number | null } {
  const l = eleve ? presences.filter((p) => p.eleve === eleve) : presences;
  const presents = l.filter((p) => p.present).length;
  return {
    presents,
    total: l.length,
    taux: l.length ? presents / l.length : null,
  };
}

export interface EntreeControle {
  id: string;
  niveau?: { n: number };
  inversion: boolean;
  type: string;
  prerequisIds?: string[];
}

/**
 * Contrôles d’un plan de cours : somme des durées contre la durée prévue, figures au-dessus du niveau du groupe,
 * prérequis jamais vus avant dans le cycle, rappel de sécurité si une inversion, un pop ou un whip est au programme.
 */
export function controlesCours(cours: Pick<Cours, 'blocs' | 'duree'>, entree: (id: string) => EntreeControle | undefined, niveauGroupe?: number, vusAvant: Set<string> = new Set()) {
  const somme = cours.blocs.reduce((s, b) => s + (b.duree || 0), 0);
  const cles = [...new Set(cours.blocs.flatMap((b) => b.etapes.map((e) => e.cle)))];
  const entrees = cles.map(entree).filter((e): e is EntreeControle => !!e);
  const auDessus = niveauGroupe ? entrees.filter((e) => e.niveau && e.niveau.n > niveauGroupe).map((e) => e.id) : [];
  const vus = new Set(vusAvant);
  const prerequis: { figure: string; manque: string[] }[] = [];
  for (const b of cours.blocs)
    for (const et of b.etapes) {
      const e = entree(et.cle);
      if (e?.prerequisIds?.length) {
        const manque = e.prerequisIds.filter((p) => !vus.has(p));
        if (manque.length && !prerequis.some((x) => x.figure === e.id)) prerequis.push({ figure: e.id, manque });
      }
      vus.add(et.cle);
    }
  const securite = entrees.some((e) => e.inversion || e.type === 'pop' || e.type === 'whip');
  return {
    somme,
    ecart: cours.duree ? somme - cours.duree : 0,
    auDessus,
    prerequis,
    securite,
  };
}

/** Bloc d’un modèle : type, durée, et pour les modèles complets un titre, une consigne et des étapes déjà choisies. */
export interface BlocModele {
  type: TypeBloc;
  duree: number;
  /** Clés de traduction du titre et de la consigne (le texte est écrit dans la langue de l’appli à la création). */
  titre?: string;
  consigne?: string;
  etapes?: string[];
}

const MASSAGE = ['massage-folded-leaf', 'massage-back-leaf'];
/** Cours de deux heures par niveau : même trame, cinq figures adaptées puis un enchaînement final. */
const coursDeuxHeures = (figures: string[]): BlocModele[] => [
  {
    type: 'accueil',
    duree: 5,
    titre: 'mTourParole',
    consigne: 'mTourParoleConsigne',
  },
  { type: 'echauffement', duree: 10, consigne: 'mEchauffementConsigne' },
  {
    type: 'figure',
    duree: 70,
    titre: 'mCinqFigures',
    consigne: 'mCinqFiguresConsigne',
    etapes: figures,
  },
  {
    type: 'flow',
    duree: 20,
    titre: 'mEnchainementFinal',
    consigne: 'mEnchainementConsigne',
    etapes: figures,
  },
  {
    type: 'therapeutique',
    duree: 10,
    titre: 'mMassage',
    consigne: 'mMassageConsigne',
    etapes: MASSAGE,
  },
  { type: 'bilan', duree: 5, titre: 'mMotFin', consigne: 'mMotFinConsigne' },
];

/** Modèles de cours : une structure de blocs et de durées ; les quatre premiers arrivent remplis, à ajuster. */
export const MODELES_COURS = {
  debutant: coursDeuxHeures(['fig-front-bird', 'fig-throne', 'fig-folded-leaf', 'fig-straddle-throne', 'fig-thigh-stand']),
  intermediaire: coursDeuxHeures(['fig-free-bird', 'fig-bat', 'fig-bird-on-hands', 'fig-reverse-bird', 'fig-star']),
  avance: coursDeuxHeures(['fig-free-star', 'fig-foot-to-hand', 'fig-reverse-star', 'fig-hand-to-hand', 'fig-two-high']),
  'parent-enfant': [
    {
      type: 'accueil',
      duree: 10,
      titre: 'mPresentation',
      consigne: 'mPresentationConsigne',
    },
    {
      type: 'jeu',
      duree: 5,
      titre: 'mEchauffementLudique',
      consigne: 'mEchauffementLudiqueConsigne',
    },
    {
      type: 'figure',
      duree: 40,
      titre: 'mFiguresBase',
      consigne: 'mFiguresBaseConsigne',
      etapes: ['fig-front-bird', 'fig-throne', 'fig-folded-leaf', 'fig-airplane', 'fig-back-to-back-breathing'],
    },
    { type: 'bilan', duree: 5, titre: 'mMotFin', consigne: 'mMotFinConsigne' },
  ],
  decouverte: [
    { type: 'accueil', duree: 5 },
    { type: 'echauffement', duree: 15 },
    { type: 'educatifs', duree: 15 },
    { type: 'figure', duree: 25 },
    { type: 'jeu', duree: 10 },
    { type: 'therapeutique', duree: 10 },
    { type: 'bilan', duree: 10 },
  ],
  inversion: [
    { type: 'accueil', duree: 5 },
    { type: 'echauffement', duree: 20 },
    { type: 'educatifs', duree: 20 },
    { type: 'figure', duree: 25 },
    { type: 'retour-calme', duree: 10 },
    { type: 'bilan', duree: 10 },
  ],
  therapeutique: [
    { type: 'accueil', duree: 5 },
    { type: 'echauffement', duree: 10 },
    { type: 'therapeutique', duree: 50 },
    { type: 'retour-calme', duree: 10 },
    { type: 'bilan', duree: 15 },
  ],
  'jam-guidee': [
    { type: 'accueil', duree: 5 },
    { type: 'echauffement', duree: 15 },
    { type: 'transitions', duree: 20 },
    { type: 'flow', duree: 30 },
    { type: 'retour-calme', duree: 10 },
    { type: 'bilan', duree: 10 },
  ],
} satisfies Record<string, BlocModele[]>;
export type ModeleCours = keyof typeof MODELES_COURS;
export const MODELES: ModeleCours[] = Object.keys(MODELES_COURS) as ModeleCours[];

/** Durée totale d’un modèle, en minutes. */
export const dureeModele = (m: ModeleCours) => (MODELES_COURS[m] as BlocModele[]).reduce((s, b) => s + b.duree, 0);

/** Blocs d’un nouveau cours d’après un modèle ; `texte` traduit les titres et consignes des modèles complets. */
export const blocsDuModele = (m: ModeleCours, titre: (t: TypeBloc) => string, texte: (cle: string) => string = (c) => c): BlocCours[] =>
  (MODELES_COURS[m] as BlocModele[]).map((b) => ({
    type: b.type,
    duree: b.duree,
    titre: b.titre ? texte(b.titre) : titre(b.type),
    ...(b.consigne ? { consigne: texte(b.consigne) } : {}),
    etapes: (b.etapes ?? []).map((cle) => ({ cle, duree: 0 })),
  }));

/**
 * Réorganise des cours : l’ordre change, les créneaux restent. Le cours déplacé prend la date du créneau où il arrive,
 * les autres glissent d’un créneau. Rend les nouvelles dates par identifiant.
 */
export function reordonner(cours: Pick<Cours, 'id' | 'date'>[], de: number, vers: number): { id: string; date: number }[] {
  const tries = [...cours].sort((a, b) => a.date - b.date);
  const creneaux = tries.map((c) => c.date);
  const l = [...tries];
  const [x] = l.splice(de, 1);
  l.splice(vers, 0, x);
  return l.map((c, i) => ({ id: c.id, date: creneaux[i] }));
}

/** Duplique les cours d’un cycle, dates décalées de « jours » ; ce qui a été fait et les notes d’après repartent à zéro. */
export function dupliquerCycle(cours: Cours[], jours: number, cycle: string, nouvelId: () => string): Cours[] {
  return cours.map((c) => {
    const d = new Date(c.date);
    d.setDate(d.getDate() + jours);
    return {
      ...c,
      id: nouvelId(),
      date: d.getTime(),
      cycle,
      apres: undefined,
      blocs: c.blocs.map((b) => ({ ...b, fait: undefined })),
    };
  });
}

/** Blocs non faits d’un cours, prêts à reporter sur le suivant. */
export const nonFaits = (c: Pick<Cours, 'blocs'>): BlocCours[] => c.blocs.filter((b) => !b.fait).map((b) => ({ ...b, fait: undefined }));

export const ENTETES_CSV_ELEVES = ['prenom_ou_surnom', 'nom_complet', 'groupe', 'roles', 'niveau', 'contact', 'notes'] as const;

/** CSV des élèves (modèle d’import compris) : point-virgule, UTF-8 avec BOM. La vigilance physique n’y figure pas. */
export function csvEleves(eleves: Eleve[], groupes: Groupe[]): string {
  const nomGroupe = new Map(groupes.map((g) => [g.id, g.nom]));
  const lignes = [
    ENTETES_CSV_ELEVES as readonly string[],
    ...eleves.map((e) => [e.nom, e.nomComplet ?? '', e.groupe ? (nomGroupe.get(e.groupe) ?? '') : '', (e.roles ?? []).join(' '), e.niveau ?? '', e.contact ?? '', e.notes ?? '']),
  ];
  return '﻿' + lignes.map((l) => l.map((v) => champCsv(v)).join(';')).join('\r\n') + '\r\n';
}

/** Lit un CSV (point-virgule ou virgule, guillemets doublés). */
export function lireCsv(texte: string): string[][] {
  const t = texte.replace(/^\uFEFF/, '');
  const sep = (t.split(/\r?\n/)[0].match(/;/g)?.length ?? 0) >= (t.split(/\r?\n/)[0].match(/,/g)?.length ?? 0) ? ';' : ',';
  const lignes: string[][] = [];
  let champ = '';
  let ligne: string[] = [];
  let guillemets = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (guillemets) {
      if (c === '"' && t[i + 1] === '"') {
        champ += '"';
        i++;
      } else if (c === '"') guillemets = false;
      else champ += c;
    } else if (c === '"') guillemets = true;
    else if (c === sep) {
      ligne.push(champ);
      champ = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      ligne.push(champ);
      if (ligne.some((x) => x.trim())) lignes.push(ligne);
      ligne = [];
      champ = '';
    } else champ += c;
  }
  ligne.push(champ);
  if (ligne.some((x) => x.trim())) lignes.push(ligne);
  return lignes;
}

/** Élèves lus depuis un CSV au format du modèle ; les groupes inconnus sont créés à part par l’appelant. */
export function elevesDepuisCsv(texte: string): {
  nom: string;
  nomComplet?: string;
  groupe?: string;
  roles?: RoleEleve[];
  niveau?: number;
  contact?: string;
  notes?: string;
}[] {
  const [entetes, ...lignes] = lireCsv(texte);
  if (!entetes) return [];
  const col = (n: (typeof ENTETES_CSV_ELEVES)[number]) => entetes.findIndex((h) => h.trim().toLowerCase() === n);
  const i = Object.fromEntries(ENTETES_CSV_ELEVES.map((n) => [n, col(n)])) as Record<(typeof ENTETES_CSV_ELEVES)[number], number>;
  const v = (l: string[], k: (typeof ENTETES_CSV_ELEVES)[number]) => (i[k] >= 0 ? (l[i[k]] ?? '').trim() : '');
  return lignes
    .map((l) => {
      const roles = v(l, 'roles')
        .split(/[\s,/]+/)
        .map((r) => r.toLowerCase())
        .filter((r): r is RoleEleve => r === 'base' || r === 'voltige' || r === 'parade');
      const niveau = Number(v(l, 'niveau'));
      return {
        nom: v(l, 'prenom_ou_surnom').slice(0, 60),
        ...(v(l, 'nom_complet') ? { nomComplet: v(l, 'nom_complet') } : {}),
        ...(v(l, 'groupe') ? { groupe: v(l, 'groupe') } : {}),
        ...(roles.length ? { roles } : {}),
        ...(niveau >= 1 && niveau <= 5 ? { niveau: Math.round(niveau) } : {}),
        ...(v(l, 'contact') ? { contact: v(l, 'contact') } : {}),
        ...(v(l, 'notes') ? { notes: v(l, 'notes') } : {}),
      };
    })
    .filter((e) => e.nom);
}

/** Plan de cours en Markdown (spec 020). */
export function coursEnMarkdown(
  c: Cours,
  libelles: {
    etape: (cle: string) => string;
    bloc: (t: TypeBloc) => string;
    minutes: (n: number) => string;
    date: string;
    objectif: string;
    consigne: string;
    materiel: string;
  },
): string {
  const l = [`# ${c.titre}`, '', c.date ? libelles.date : '', c.objectif ? `**${libelles.objectif}** ${c.objectif}` : ''].filter((x, i) => i < 2 || x);
  for (const b of c.blocs) {
    l.push('', `## ${b.titre || libelles.bloc(b.type)} (${libelles.minutes(b.duree)})`);
    for (const e of b.etapes) l.push(`- ${libelles.etape(e.cle)}${e.note ? ` : ${e.note}` : ''}`);
    if (b.consigne) l.push('', `${libelles.consigne} ${b.consigne}`);
    if (b.materiel) l.push('', `${libelles.materiel} ${b.materiel}`);
  }
  return l.join('\n') + '\n';
}

/** Prochaines figures conseillées à un élève : prérequis tous acquis, figure pas encore acquise (règle de la spec 012). */
export function prochainesFigures<F extends { id: string; prerequisIds?: string[] }>(figures: F[], evaluations: Pick<Evaluation, 'figure' | 'statut'>[], max = 8): F[] {
  const acquises = new Set(evaluations.filter((x) => x.statut === 'acquise' || x.statut === 'maitrisee').map((x) => x.figure));
  return figures.filter((f) => f.prerequisIds?.length && !acquises.has(f.id) && f.prerequisIds.every((x) => acquises.has(x))).slice(0, max);
}
