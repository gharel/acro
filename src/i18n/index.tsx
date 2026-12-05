// Langues (ADR 0004) : bascule immédiate, textes typés, noms de figures toujours dans les deux langues.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { fr, type Cle } from './fr';
import { en } from './en';
import type { Bilingue, Entree, ListeBilingue } from '@/data/types';

export type Langue = 'fr' | 'en';
const DICOS: Record<Langue, Record<Cle, string>> = { fr, en };

// Familles et mots des prises, traduits pour l’anglais (les familles de washing machines restent en anglais).
const FAMILLES_EN: Record<string, string> = {
  'Base allongée': 'L-basing',
  'À trois et plus': 'Three or more',
  'Base debout': 'Standing',
  'À deux au sol': 'Partner floor work',
  'Vol thérapeutique': 'Therapeutic flying',
  'Base assise ou à genoux': 'Seated or kneeling base',
  Gainage: 'Core',
  'Jambes de la base': 'Base legs',
  'Équilibres et inversions': 'Balance and inversions',
  Souplesse: 'Flexibility',
  Épaules: 'Shoulders',
  'Chutes et sorties de secours': 'Falling and bail-outs',
  'Échauffement à deux': 'Partner warm-up',
  'Préparation de la voltige': 'Flyer conditioning',
  Colonne: 'Spine',
  Hanches: 'Hips',
  Parade: 'Spotting',
  Poignets: 'Wrists',
  'Jeux de confiance': 'Trust games',
  Rôles: 'Roles',
  'Formes du corps': 'Body shapes',
  'Notions partagées': 'Shared notions',
  Technique: 'Technique',
  Sécurité: 'Safety',
  Solaire: 'Solar',
  Lunaire: 'Lunar',
};
const MOTS_PRISE_EN: Record<string, string> = {
  pieds: 'feet',
  mains: 'hands',
  hanches: 'hips',
  épaules: 'shoulders',
  dos: 'back',
  genoux: 'knees',
  cuisses: 'thighs',
  corps: 'body',
  tibias: 'shins',
  mixte: 'mixed',
  tête: 'head',
  bras: 'arms',
  ventre: 'belly',
  bassin: 'pelvis',
  à: 'to',
  sol: 'floor',
};

export interface I18n {
  langue: Langue;
  t: (cle: Cle, vars?: Record<string, string | number>) => string;
  /** Texte d’un champ bilingue dans la langue choisie. */
  b: (v: Bilingue | undefined) => string;
  bl: (v: ListeBilingue | undefined) => string[];
  /** Nom d’une entrée dans la langue choisie, et l’autre nom s’il diffère. */
  nom: (e: Pick<Entree, 'en' | 'fr'>) => string;
  autreNom: (e: Pick<Entree, 'en' | 'fr'>) => string | null;
  famille: (f: string | null | undefined) => string;
  prise: (p: string | null | undefined) => string;
  nombre: (n: number) => string;
  date: (d: number) => string;
}

export function creerI18n(langue: Langue): I18n {
  const dico = DICOS[langue];
  const nf = new Intl.NumberFormat(langue === 'fr' ? 'fr-FR' : 'en-GB');
  const df = new Intl.DateTimeFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const pr = new Intl.PluralRules(langue === 'fr' ? 'fr-FR' : 'en-GB');
  return {
    langue,
    t: (cle, vars) => {
      let s = dico[cle] ?? fr[cle] ?? cle;
      if (vars) {
        // Accord : « {n|séance|séances} » prend le singulier ou le pluriel selon n (0 et 1 au singulier en français).
        s = s.replace(/\{(\w+)\|([^|{}]*)\|([^|{}]*)\}/g, (m, k: string, un: string, autre: string) => (typeof vars[k] === 'number' ? (pr.select(vars[k] as number) === 'one' ? un : autre) : m));
        for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, typeof v === 'number' ? nf.format(v) : v);
      }
      return s;
    },
    b: (v) => (v ? (langue === 'fr' ? v.fr : v.en) || v.fr || v.en : ''),
    bl: (v) => (v ? (langue === 'fr' ? v.fr : v.en) : []),
    // Le nom le plus répandu (spec 003) : le français seulement s’il est très utilisé, sinon l’anglais dans les deux langues.
    nom: (e) => (langue === 'fr' ? e.fr || e.en : e.en),
    autreNom: (e) => (e.fr && e.fr !== e.en ? (langue === 'fr' ? e.en : e.fr) : null),
    famille: (f) => (!f ? '' : langue === 'en' ? (FAMILLES_EN[f] ?? f) : f),
    prise: (p) => (!p ? '' : langue === 'en' ? p.split(/([-\s])/).map((m) => MOTS_PRISE_EN[m] ?? (m === '-' ? '–' : m)).join('') : p),
    nombre: (n) => nf.format(n),
    date: (d) => df.format(new Date(d)),
  };
}

const Contexte = createContext<I18n>(creerI18n('fr'));

export function FournisseurLangue({ langue, children }: { langue: Langue; children: ReactNode }) {
  const valeur = useMemo(() => creerI18n(langue), [langue]);
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export const useI18n = () => useContext(Contexte);
