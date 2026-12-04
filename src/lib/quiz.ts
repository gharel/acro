// Quiz (spec 008) : séries de questions à quatre choix (ou vrai / faux), tirées des données de l’appli.
// Chaque question a exactement une bonne réponse parmi ses choix ; rien n’est inventé.
import { generateur } from './hasard';
import { plat } from './texte';

export type TypeQuestion = 'lexique-en-fr' | 'lexique-fr-en' | 'schema-nom' | 'nom-schema' | 'appuis' | 'securite';
export const TYPES_QUESTION: TypeQuestion[] = ['lexique-en-fr', 'lexique-fr-en', 'schema-nom', 'nom-schema', 'appuis', 'securite'];

export interface Question {
  type: TypeQuestion;
  /** Terme du lexique, figure ou affirmation sur laquelle porte la question. */
  sujet: string;
  /** Identifiants des choix (termes, figures, prises) ou « vrai » / « faux ». */
  choix: string[];
  bonne: string;
}

export interface TermeQuiz {
  id: string;
  en: string;
  fr: string;
}
export interface FigureQuiz {
  id: string;
  prise?: string;
  picto?: boolean;
}

/** Affirmations de sécurité (spec 016) : chacune renvoie au texte de la page « Avant de voler » qui l’explique. */
export const AFFIRMATIONS: { id: string; vrai: boolean; explication: string }[] = [
  { id: 'parade3', vrai: true, explication: 'secuParadeTexte' },
  { id: 'inversionSansParade', vrai: false, explication: 'secuParadeTexte' },
  { id: 'motsAvant', vrai: true, explication: 'secuMotsTexte' },
  { id: 'descendsFinir', vrai: false, explication: 'secuMotsTexte' },
  { id: 'echauffement', vrai: true, explication: 'secuEchauffementTexte' },
  { id: 'bijoux', vrai: false, explication: 'secuSurfaceTexte' },
  { id: 'consentement', vrai: true, explication: 'secuConsentementTexte' },
  { id: 'sortiesSol', vrai: true, explication: 'secuDescendreTexte' },
  { id: 'avisMedical', vrai: false, explication: 'secuContreTexte' },
  { id: 'chacunArrete', vrai: true, explication: 'secuRolesTexte' },
];

/** Parties du corps qu’on sait nommer dans les deux langues (clés « partie_… »). */
export const PARTIES_CONNUES = new Set(['pieds', 'mains', 'hanches', 'épaules', 'dos', 'cuisses', 'genoux', 'tibias']);
/** Prise « base-voltige » dont les deux parties sont connues, sinon null. */
export function priseLisible(prise: string | undefined): [string, string] | null {
  const i = prise?.indexOf('-') ?? -1;
  if (!prise || i <= 0) return null;
  const a = prise.slice(0, i);
  const b = prise.slice(i + 1);
  return PARTIES_CONNUES.has(a) && PARTIES_CONNUES.has(b) ? [a, b] : null;
}

function melanger<T>(l: T[], hasard: () => number): T[] {
  const r = [...l];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** Trois intrus différents de la bonne réponse (et entre eux), puis les quatre choix mélangés. */
function choixAvec(bonne: string, autres: string[], hasard: () => number, memeValeur: (a: string, b: string) => boolean = (a, b) => a === b): string[] | null {
  const intrus: string[] = [];
  for (const x of melanger(autres, hasard)) {
    if (memeValeur(x, bonne) || intrus.some((y) => memeValeur(x, y))) continue;
    intrus.push(x);
    if (intrus.length === 3) break;
  }
  return intrus.length === 3 ? melanger([bonne, ...intrus], hasard) : null;
}

export interface SourcesQuiz {
  termes: TermeQuiz[];
  figures: FigureQuiz[];
}

/** Questions possibles d’un type donné ; chaque appel les mélange selon la graine. */
function questionsDe(type: TypeQuestion, s: SourcesQuiz, hasard: () => number): Question[] {
  const q: Question[] = [];
  if (type === 'lexique-en-fr' || type === 'lexique-fr-en') {
    // Seulement les termes qui changent d’une langue à l’autre.
    const distincts = s.termes.filter((t) => plat(t.en) !== plat(t.fr));
    const cote = type === 'lexique-en-fr' ? 'fr' : 'en';
    const memeTexte = (a: string, b: string) => plat(distincts.find((t) => t.id === a)![cote]) === plat(distincts.find((t) => t.id === b)![cote]);
    for (const t of distincts) {
      const choix = choixAvec(
        t.id,
        distincts.map((x) => x.id),
        hasard,
        memeTexte,
      );
      if (choix) q.push({ type, sujet: t.id, choix, bonne: t.id });
    }
  } else if (type === 'schema-nom' || type === 'nom-schema') {
    const avec = s.figures.filter((f) => f.picto).map((f) => f.id);
    for (const f of avec) {
      const choix = choixAvec(f, avec, hasard);
      if (choix) q.push({ type, sujet: f, choix, bonne: f });
    }
  } else if (type === 'appuis') {
    const lisibles = s.figures.filter((f) => priseLisible(f.prise));
    const prises = [...new Set(lisibles.map((f) => f.prise!))];
    for (const f of lisibles) {
      const choix = choixAvec(f.prise!, prises, hasard);
      if (choix) q.push({ type, sujet: f.id, choix, bonne: f.prise! });
    }
  } else {
    for (const a of AFFIRMATIONS) q.push({ type, sujet: a.id, choix: ['vrai', 'faux'], bonne: a.vrai ? 'vrai' : 'faux' });
  }
  return melanger(q, hasard);
}

/** Série de n questions (10 par défaut), reproductible par sa graine, types alternés quand il y en a plusieurs. */
export function serie(s: SourcesQuiz, graine: number, types: TypeQuestion[] = TYPES_QUESTION, n = 10): Question[] {
  const hasard = generateur(graine);
  const reserves = types.map((t) => questionsDe(t, s, hasard)).filter((l) => l.length);
  const r: Question[] = [];
  for (let i = 0; r.length < n && reserves.some((l) => l.length); i++) {
    const l = reserves[i % reserves.length];
    const x = l.shift();
    if (x) r.push(x);
  }
  return melanger(r, hasard);
}
