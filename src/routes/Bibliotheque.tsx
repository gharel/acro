// Bibliothèque (specs 003 et 004) : recherche tolérante, filtres combinables, adresse partageable.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router';
import { ecrireMemoire, lireMemoire } from '@/lib/memoire-bibliotheque';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDownUp, Ban, Bookmark, Eye, LayoutGrid, List, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Toggle } from '@/components/ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { CarteEntree } from '@/components/CarteEntree';
import { Chargement } from '@/components/Chargement';
import { EnTete } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { TOUS_GROUPES, useGroupes, type EntreeIndexee, type TypeEntree } from '@/data';
import { db } from '@/db/db';
import { reglerUn, useReglages } from '@/db/reglages';
import { plat, rang } from '@/lib/texte';
import { estPerso } from '@/lib/figuresPerso';
import { garder, liste as valeurs, paires, PARTIES_BASE, PARTIES_VOLTIGE } from '@/lib/appuis';
import { cn, maintenant } from '@/lib/utils';
import type { Cle } from '@/i18n/fr';

export type Onglet = 'tout' | 'figure' | 'machine' | 'transition' | 'pw' | 'exercice' | 'bases' | 'role' | 'forme' | 'notion' | 'pratique' | 'massage';
const ONGLETS: { v: Onglet; cle: Cle; sous?: boolean }[] = [
  { v: 'tout', cle: 'typeTout' },
  { v: 'figure', cle: 'ongletFigures' },
  { v: 'machine', cle: 'ongletMachines' },
  { v: 'transition', cle: 'ongletTransitions' },
  { v: 'pw', cle: 'ongletPopsWhips' },
  { v: 'exercice', cle: 'ongletExercices' },
  { v: 'bases', cle: 'ongletBases' },
  // Sous-types des bases, en retrait sous « Les bases ».
  { v: 'role', cle: 'groupe_role', sous: true },
  { v: 'forme', cle: 'groupe_forme', sous: true },
  { v: 'notion', cle: 'groupe_notion', sous: true },
  { v: 'pratique', cle: 'groupe_pratique', sous: true },
  { v: 'massage', cle: 'ongletMassage' },
];
const BASES: TypeEntree[] = ['role', 'forme', 'notion', 'pratique'];
export const dansOnglet = (e: { type: TypeEntree }, o: Onglet) => o === 'tout' || e.type === o || (o === 'pw' && (e.type === 'pop' || e.type === 'whip')) || (o === 'bases' && BASES.includes(e.type));
// Dans « Tout », les figures d’abord, puis ce qui s’enchaîne, les exercices et enfin les bases (rôles, formes, notions).
const RANG_TYPE: Record<TypeEntree, number> = {
  figure: 0,
  machine: 1,
  transition: 2,
  pop: 3,
  whip: 4,
  exercice: 5,
  massage: 6,
  pratique: 7,
  role: 8,
  forme: 9,
  notion: 10,
};
const PAS = 48;

const clePartie = (p: string) => `partie_${plat(p)}` as Cle;

export interface Filtres {
  q: string;
  onglet: Onglet;
  famille: string;
  niveau: string;
  pratique: string;
  sansInversion: boolean;
  favoris: boolean;
  /** Figures personnelles seulement (spec 003). */
  mes?: boolean;
  schema: boolean;
  decrites: boolean;
  tri: 'nom' | 'niveau' | 'famille' | 'numero';
  /** Parties choisies, séparées par des virgules (spec 034). */
  appuiBase?: string;
  appuiVoltige?: string;
  /** Écarter les figures qui correspondent au lieu de les montrer (spec 034). */
  ecarter?: boolean;
  /** « aucun » (pas encore suivie), « en-cours » ou « acquise » (acquise ou maîtrisée, dans un rôle au moins). */
  statut?: string;
}

/** Filtre et trie les entrées (logique testée dans Bibliotheque.test.ts). */
export function filtrer(tout: EntreeIndexee[], f: Filtres, favoris: Set<string>, nom: (e: EntreeIndexee) => string, perso: Map<string, string> = new Map()): EntreeIndexee[] {
  const q = plat(f.q);
  const rangs = new Map<string, number>();
  const l = tout.filter((e) => {
    if (!dansOnglet(e, f.onglet)) return false;
    if (f.famille && e.famille !== f.famille) return false;
    if (f.niveau === '0' ? !!e.niveau : f.niveau && String(e.niveau?.n) !== f.niveau) return false;
    if (f.pratique && e.pratique !== f.pratique) return false;
    if (f.sansInversion && e.inversion) return false;
    if (f.favoris && !favoris.has(e.id)) return false;
    if (f.mes && !estPerso(e.id)) return false;
    if (f.schema && !e.picto) return false;
    if (f.decrites && e.statut !== 'decrite') return false;
    if ((f.appuiBase || f.appuiVoltige) && !garder(e, valeurs(f.appuiBase), valeurs(f.appuiVoltige), !!f.ecarter)) return false;
    if (f.statut && (perso.get(e.id) ?? 'aucun') !== f.statut) return false;
    if (q) {
      const r = rang(e._c, q);
      if (r === null) return false;
      rangs.set(e.id, r);
    }
    return true;
  });
  const serie = (e: EntreeIndexee) => (!e.numero ? 2 : estPerso(e.id) ? 1 : 0);
  const parNom = (a: EntreeIndexee, b: EntreeIndexee) => nom(a).localeCompare(nom(b), 'fr', { sensitivity: 'base' });
  const parType = (a: EntreeIndexee, b: EntreeIndexee) => (f.onglet === 'tout' || f.onglet === 'bases' ? RANG_TYPE[a.type] - RANG_TYPE[b.type] : 0);
  const cle =
    f.tri === 'niveau'
      ? (a: EntreeIndexee, b: EntreeIndexee) => (a.niveau?.n ?? 9) - (b.niveau?.n ?? 9) || parNom(a, b)
      : f.tri === 'famille'
        ? (a: EntreeIndexee, b: EntreeIndexee) => (a.famille ?? '~').localeCompare(b.famille ?? '~', 'fr') || parNom(a, b)
        : f.tri === 'numero'
          ? // Numéros de la bibliothèque d’abord, puis ceux des figures personnelles (série à part), les entrées sans numéro à la fin (spec 043).
            (a: EntreeIndexee, b: EntreeIndexee) => serie(a) - serie(b) || (a.numero ?? 0) - (b.numero ?? 0) || parNom(a, b)
          : parNom;
  return l.sort((a, b) => (q ? (rangs.get(a.id) ?? 9) - (rangs.get(b.id) ?? 9) : 0) || parType(a, b) || cle(a, b));
}

/** Découpe la liste en groupes consécutifs du même type (onglet « Les bases ») ; sinon un seul groupe sans intertitre. */
function groupes(parType: boolean, l: EntreeIndexee[]): { type?: TypeEntree; entrees: EntreeIndexee[] }[] {
  if (!parType) return [{ entrees: l }];
  const g: { type?: TypeEntree; entrees: EntreeIndexee[] }[] = [];
  for (const e of l) {
    const dernier = g[g.length - 1];
    if (dernier?.type === e.type) dernier.entrees.push(e);
    else g.push({ type: e.type, entrees: [e] });
  }
  return g;
}

export default function Bibliotheque() {
  const { t, nom, famille, nombre } = useI18n();
  const r = useReglages();
  const [params, setParams] = useSearchParams();
  const tout = useGroupes(TOUS_GROUPES);
  const favorisListe = useLiveQuery(() => db.favoris.toArray(), []);
  const favoris = useMemo(() => new Set((favorisListe ?? []).map((f) => f.id)), [favorisListe]);
  const progres = useLiveQuery(() => db.progression.toArray(), []);
  // Statut personnel le plus avancé de chaque figure, tous rôles confondus.
  const perso = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of progres ?? []) {
      const v = p.statut === 'acquise' || p.statut === 'maitrisee' ? 'acquise' : p.statut === 'en-cours' ? 'en-cours' : null;
      if (v && m.get(p.figure) !== 'acquise') m.set(p.figure, v);
    }
    return m;
  }, [progres]);
  const [nomFiltres, setNomFiltres] = useState<string | null>(null);
  const navigation = useNavigationType();
  const { state } = useLocation();
  // Retour d’une fiche (bouton Retour, geste du navigateur ou onglet) : on retrouve les cartes chargées et le défilement.
  const [aRestaurer] = useState(() => {
    const m = lireMemoire();
    const retour = navigation === 'POP' || (state as { retour?: boolean } | null)?.retour;
    return retour && m && m.params === params.toString() ? m : null;
  });
  const [montres, setMontres] = useState(aRestaurer?.montres ?? PAS);
  const premierRendu = useRef(true);
  // Filtres repliés : les résultats arrivent tout de suite ; les filtres actifs restent visibles en pastilles.
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  const finListe = useRef<HTMLDivElement>(null);

  const f: Filtres = {
    q: params.get('q') ?? '',
    onglet: (ONGLETS.some((o) => o.v === params.get('t')) ? params.get('t') : 'tout') as Onglet,
    famille: params.get('fam') ?? '',
    niveau: params.get('niv') ?? '',
    pratique: params.get('pra') ?? '',
    sansInversion: params.get('inv') === '0',
    favoris: params.get('fav') === '1',
    mes: params.get('mes') === '1',
    schema: params.get('sch') === '1',
    decrites: params.get('dec') === '1',
    tri: (['nom', 'niveau', 'famille', 'numero'].includes(params.get('tri') ?? '') ? params.get('tri') : 'nom') as Filtres['tri'],
    appuiBase: params.get('ab') ?? '',
    appuiVoltige: params.get('av') ?? '',
    ecarter: params.get('ax') === '1',
    statut: params.get('st') ?? '',
  };
  const regler = (cle: string, v: string | null) => {
    const p = new URLSearchParams(params);
    if (v) p.set(cle, v);
    else p.delete(cle);
    if (cle === 't') p.delete('fam');
    if ((cle === 'ab' || cle === 'av') && !p.get('ab') && !p.get('av')) p.delete('ax');
    setParams(p, { replace: true });
  };

  const cleParams = params.toString();
  const liste = useMemo(() => (tout ? filtrer(tout, f, favoris, nom, perso) : []), [tout, cleParams, favoris, nom, perso]); // eslint-disable-line react-hooks/exhaustive-deps
  const nbPerso = useMemo(() => (tout ? tout.filter((e) => estPerso(e.id)).length : 0), [tout]);
  const comptes = useMemo(() => Object.fromEntries(ONGLETS.map((o) => [o.v, tout ? tout.filter((e) => dansOnglet(e, o.v)).length : 0])), [tout]);
  const nbFiltres = [f.famille, f.niveau, f.pratique, f.sansInversion, f.favoris, f.mes, f.schema, f.decrites, f.appuiBase, f.appuiVoltige, f.statut].filter(Boolean).length;
  const filtresActifs = nbFiltres > 0;
  const libelleStatut: Record<string, Cle> = {
    aucun: 'statutNonSuivie',
    'en-cours': 'statut_en-cours',
    acquise: 'statut_acquise',
  };
  const libelleAppui = (cle: Cle, v: string) => {
    const l = `${t(cle)} · ${valeurs(v)
      .map((x) => t(clePartie(x)))
      .join(', ')}`;
    return f.ecarter ? t('sansAppui', { nom: l }) : l;
  };
  // En mode Écarter, les figures gardées faute de savoir ce qu’elles touchent (prise mixte, pas de schéma).
  const inconnues = f.ecarter && (f.appuiBase || f.appuiVoltige) ? liste.filter((e) => e.type === 'figure' && !paires(e).length).length : 0;
  const puces: { cle: string; libelle: string }[] = [
    f.famille && {
      cle: 'fam',
      libelle: t('filtreFamilleNom', { nom: famille(f.famille) }),
    },
    f.niveau && {
      cle: 'niv',
      libelle: f.niveau === '0' ? t('sansNiveau') : t('niveauN', { n: Number(f.niveau) }),
    },
    f.pratique && {
      cle: 'pra',
      libelle: t(f.pratique === 'lunaire' ? 'lunaire' : 'solaire'),
    },
    f.statut && {
      cle: 'st',
      libelle: t(libelleStatut[f.statut] ?? 'statutTous'),
    },
    f.favoris && { cle: 'fav', libelle: t('favorisSeulement') },
    f.sansInversion && { cle: 'inv', libelle: t('sansInversion') },
    f.schema && { cle: 'sch', libelle: t('avecSchema') },
    f.decrites && { cle: 'dec', libelle: t('decritesSeulement') },
    f.mes && { cle: 'mes', libelle: t('mesFiguresN', { n: nbPerso }) },
    f.appuiBase && {
      cle: 'ab',
      libelle: libelleAppui('appuiBase', f.appuiBase),
    },
    f.appuiVoltige && {
      cle: 'av',
      libelle: libelleAppui('appuiVoltige', f.appuiVoltige),
    },
  ].filter((x): x is { cle: string; libelle: string } => !!x);
  const basculerFavori = async (id: string) => {
    if (favoris.has(id)) {
      await db.favoris.delete(id);
      toast(t('favoriRetire'));
    } else {
      await db.favoris.put({ id, date: maintenant() });
      toast(t('favoriAjoute'));
    }
  };
  const choisirMode = (v: string) => {
    if (!v) return;
    const p = new URLSearchParams(params);
    if (v === 'ecarter') p.set('ax', '1');
    else {
      // Montrer : une seule partie de chaque côté.
      p.delete('ax');
      for (const c of ['ab', 'av']) {
        const premier = valeurs(p.get(c))[0];
        if (premier) p.set(c, premier);
      }
    }
    setParams(p, { replace: true });
  };
  const effacerFiltres = () => setParams(f.q ? { q: f.q, ...(f.onglet !== 'tout' ? { t: f.onglet } : {}) } : f.onglet !== 'tout' ? { t: f.onglet } : {}, { replace: true });
  const enregistrerFiltres = async () => {
    const nomF = nomFiltres?.trim();
    if (!nomF) return;
    await reglerUn('filtres', [...r.filtres.filter((x) => x.nom !== nomF), { nom: nomF, params: cleParams }]);
    setNomFiltres(null);
    toast.success(t('filtresEnregistresOk'));
  };

  useEffect(() => {
    if (premierRendu.current) {
      premierRendu.current = false;
      return;
    }
    setMontres(PAS);
  }, [params]);
  const restaure = useRef(false);
  useEffect(() => {
    if (!aRestaurer || restaure.current || !tout) return;
    restaure.current = true;
    requestAnimationFrame(() => window.scrollTo(0, aRestaurer.y));
  }, [aRestaurer, tout]);
  useEffect(() => {
    let attente = 0;
    const garder = () => {
      cancelAnimationFrame(attente);
      attente = requestAnimationFrame(() => ecrireMemoire({ params: cleParams, montres, y: window.scrollY }));
    };
    garder();
    addEventListener('scroll', garder, { passive: true });
    return () => {
      cancelAnimationFrame(attente);
      removeEventListener('scroll', garder);
    };
  }, [cleParams, montres]);
  useEffect(() => {
    try {
      sessionStorage.setItem('acro:liste', JSON.stringify(liste.map((e) => e.id).slice(0, 3000)));
    } catch {
      /* rien */
    }
  }, [liste]);
  useEffect(() => {
    const el = finListe.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const o = new IntersectionObserver((x) => x[0].isIntersecting && setMontres((m) => m + PAS), { rootMargin: '600px' });
    o.observe(el);
    return () => o.disconnect();
  }, [liste.length, montres]);

  return (
    <>
      <EnTete
        titre={t('bibliothequeTitre')}
        intro={
          <>
            <span className="sm:hidden">{t('bibliothequeIntroCourt', { n: tout?.length ?? 2227 })}</span>
            <span className="max-sm:hidden">{t('bibliothequeIntro', { n: tout?.length ?? 2227 })}</span>
          </>
        }
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/mes-figures/nouvelle">
              <Plus aria-hidden="true" />
              {t('creerFigure')}
            </Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" value={f.q} onChange={(e) => regler('q', e.target.value)} placeholder={t('chercherCourt')} aria-label={t('chercherPlaceholder')} className="pr-10 pl-9" />
          {f.q && (
            <Button variant="ghost" size="icon-sm" className="absolute top-1/2 right-1 -translate-y-1/2" onClick={() => regler('q', null)} aria-label={t('effacerRecherche')}>
              <X aria-hidden="true" />
            </Button>
          )}
        </div>

        {/* Type d’entrée en sélecteur (une ligne à toutes les largeurs), filtres repliés à côté. */}
        <div className="flex gap-2">
          <Select value={f.onglet} onValueChange={(v) => regler('t', v === 'tout' ? null : v)}>
            <SelectTrigger className="min-w-0 flex-1 sm:max-w-72 sm:flex-none sm:basis-72" aria-label={t('typesEntrees')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ONGLETS.map((o) => (
                <SelectItem key={o.v} value={o.v}>
                  <span className={cn('flex w-full items-center gap-2', o.sous && 'pl-4')}>
                    {t(o.cle)}
                    <span className="chiffres ml-auto text-xs text-muted-foreground">{nombre(comptes[o.v] ?? 0)}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant={filtresOuverts ? 'secondary' : 'outline'} aria-expanded={filtresOuverts} aria-controls="panneau-filtres" onClick={() => setFiltresOuverts((o) => !o)}>
            <SlidersHorizontal aria-hidden="true" />
            {t('filtres')}
            {nbFiltres > 0 && <span className="chiffres rounded-[12px] bg-primary px-1.5 text-xs text-primary-foreground">{nbFiltres}</span>}
          </Button>
        </div>

        {filtresOuverts && (
          <div id="panneau-filtres" className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
            <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  ['niv', f.niveau, 'filtreNiveau', [['tout', t('tousNiveaux')], ...[1, 2, 3, 4, 5].map((n) => [String(n), t('niveauN', { n })]), ['0', t('sansNiveau')]]],
                  [
                    'pra',
                    f.pratique,
                    'filtrePratique',
                    [
                      ['tout', t('toutesPratiques')],
                      ['solaire', t('solaire')],
                      ['lunaire', t('lunaire')],
                    ],
                  ],
                  [
                    'st',
                    f.statut,
                    'filtreStatut',
                    [
                      ['tout', t('statutTous')],
                      ['aucun', t('statutNonSuivie')],
                      ['en-cours', t('statut_en-cours')],
                      ['acquise', t('statut_acquise')],
                    ],
                  ],
                ] as const
              ).map(([cle, valeur, libelle, options]) => (
                <div key={cle} className="flex flex-col gap-1.5">
                  <Label htmlFor={`filtre-${cle}`} className="text-sm text-muted-foreground">
                    {t(libelle)}
                  </Label>
                  <Select value={valeur || 'tout'} onValueChange={(v) => regler(cle, v === 'tout' ? null : v)}>
                    <SelectTrigger id={`filtre-${cle}`} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {options.map(([v, l]) => (
                        <SelectItem key={v} value={v}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>

            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-sm text-muted-foreground">{t('afficherSeulement')}</legend>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['fav', '1', f.favoris, 'favorisSeulement'],
                    ['inv', '0', f.sansInversion, 'sansInversion'],
                    ['sch', '1', f.schema, 'avecSchema'],
                    ['dec', '1', f.decrites, 'decritesSeulement'],
                  ] as const
                ).map(([cle, v, actif, libelle]) => (
                  <Toggle key={cle} variant="outline" size="sm" pressed={actif} onPressedChange={(p) => regler(cle, p ? v : null)}>
                    {t(libelle)}
                  </Toggle>
                ))}
                {(nbPerso > 0 || f.mes) && (
                  <Toggle variant="outline" size="sm" pressed={!!f.mes} onPressedChange={(p) => regler('mes', p ? '1' : null)}>
                    {t('mesFiguresN', { n: nbPerso })}
                  </Toggle>
                )}
              </div>
            </fieldset>

            {/* Qui touche quoi ? Montrer les figures qui correspondent, ou les écarter (spec 034). */}
            <div className="flex flex-col gap-1.5">
              <p className="text-sm text-muted-foreground" id="l-ax">
                {t('appuis')}
              </p>
              <ToggleGroup type="single" variant="outline" size="sm" value={f.ecarter ? 'ecarter' : 'montrer'} onValueChange={choisirMode} aria-labelledby="l-ax" className="justify-start">
                <ToggleGroupItem value="montrer" className="px-3">
                  <Eye aria-hidden="true" />
                  {t('appuisMontrer')}
                </ToggleGroupItem>
                <ToggleGroupItem value="ecarter" className="px-3">
                  <Ban aria-hidden="true" />
                  {t('appuisEcarter')}
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
            {(
              [
                ['ab', 'appuiBase', PARTIES_BASE, f.appuiBase],
                ['av', 'appuiVoltige', PARTIES_VOLTIGE, f.appuiVoltige],
              ] as const
            ).map(([cle, libelle, parties, valeur]) => {
              const items = parties.map((p) => (
                <ToggleGroupItem key={p} value={p} className={cn('px-3', f.ecarter && 'data-[state=on]:line-through')}>
                  {f.ecarter && valeurs(valeur).includes(p) && <Ban aria-hidden="true" />}
                  {t(clePartie(p))}
                </ToggleGroupItem>
              ));
              const commun = { variant: 'outline', size: 'sm', 'aria-labelledby': `l-${cle}`, className: 'flex-wrap justify-start' } as const;
              return (
                <div key={cle} className="flex flex-col gap-1.5">
                  <p className="text-sm text-muted-foreground" id={`l-${cle}`}>
                    {t(libelle)}
                  </p>
                  {f.ecarter ? (
                    <ToggleGroup type="multiple" {...commun} value={valeurs(valeur)} onValueChange={(v) => regler(cle, v.join(',') || null)}>
                      {items}
                    </ToggleGroup>
                  ) : (
                    <ToggleGroup type="single" {...commun} value={valeurs(valeur)[0] ?? ''} onValueChange={(v) => regler(cle, v || null)}>
                      {items}
                    </ToggleGroup>
                  )}
                </div>
              );
            })}

            <div className="flex flex-wrap gap-2 border-t pt-3">
              <Button size="sm" onClick={() => setFiltresOuverts(false)}>
                {t('voirResultatsN', { n: liste.length })}
              </Button>
              {filtresActifs && (
                <Button variant="outline" size="sm" onClick={() => setNomFiltres('')}>
                  <Bookmark aria-hidden="true" />
                  {t('enregistrerFiltres')}
                </Button>
              )}
              {filtresActifs && (
                <Button variant="ghost" size="sm" onClick={effacerFiltres}>
                  {t('effacerFiltres')}
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Filtres actifs : une pastille par filtre, retirable d’un geste. */}
        {puces.length > 0 && (
          <ul className="flex flex-wrap items-center gap-1.5" aria-label={t('filtres')}>
            {puces.map((p) => (
              <li key={p.cle}>
                <button
                  type="button"
                  onClick={() => regler(p.cle, null)}
                  aria-label={t('retirerFiltreNom', { nom: p.libelle })}
                  className="inline-flex min-h-8 items-center gap-1 rounded-[12px] border border-primary/30 bg-primary-soft py-1 pr-2 pl-3 text-sm text-foreground hover:border-primary/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none pointer-coarse:min-h-11"
                >
                  {p.libelle}
                  <X className="size-3.5 text-muted-foreground" aria-hidden="true" />
                </button>
              </li>
            ))}
            {puces.length > 1 && (
              <li>
                <Button variant="ghost" size="sm" onClick={effacerFiltres}>
                  {t('effacerFiltres')}
                </Button>
              </li>
            )}
          </ul>
        )}
      </div>

      {r.filtres.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label={t('filtresEnregistres')}>
          <span className="mr-1 text-sm text-muted-foreground">{t('filtresEnregistres')}</span>
          {r.filtres.map((x) => (
            <span key={x.nom} className="inline-flex items-center rounded-md border bg-card">
              <Button variant="ghost" size="sm" className="rounded-r-none" aria-pressed={cleParams === x.params} onClick={() => setParams(new URLSearchParams(x.params), { replace: true })}>
                {x.nom}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="rounded-l-none"
                aria-label={t('retirerFiltres', { nom: x.nom })}
                onClick={() =>
                  reglerUn(
                    'filtres',
                    r.filtres.filter((y) => y.nom !== x.nom),
                  )
                }
              >
                <X aria-hidden="true" />
              </Button>
            </span>
          ))}
        </div>
      )}

      <Dialog open={nomFiltres !== null} onOpenChange={(o) => !o && setNomFiltres(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('enregistrerFiltres')}</DialogTitle>
          </DialogHeader>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              enregistrerFiltres();
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nom-filtres">{t('nomFiltres')}</Label>
              <Input id="nom-filtres" value={nomFiltres ?? ''} onChange={(e) => setNomFiltres(e.target.value)} maxLength={60} autoFocus />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={!nomFiltres?.trim()}>
                {t('enregistrer')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {!tout ? (
        <Chargement />
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between gap-2">
            <p id="etat" role="status" className="min-w-0 text-sm text-muted-foreground">
              {t('nResultats', { n: liste.length })}
              {inconnues > 0 && <span className="block text-xs">{t('appuisInconnus', { n: inconnues })}</span>}
            </p>
            <div className="flex items-center gap-2">
              <Select value={f.tri} onValueChange={(v) => regler('tri', v === 'nom' ? null : v)}>
                <SelectTrigger size="sm" className="w-auto gap-1.5" aria-label={t('tri')}>
                  <ArrowDownUp className="size-4 text-muted-foreground" aria-hidden="true" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="nom">{t('triNom')}</SelectItem>
                  <SelectItem value="niveau">{t('triNiveau')}</SelectItem>
                  <SelectItem value="famille">{t('triFamille')}</SelectItem>
                  <SelectItem value="numero">{t('triNumero')}</SelectItem>
                </SelectContent>
              </Select>
              <ToggleGroup type="single" variant="outline" size="sm" value={r.vue} onValueChange={(v) => v && reglerUn('vue', v as 'grille' | 'liste')} aria-label={t('affichage')}>
                <ToggleGroupItem value="grille" aria-label={t('vueGrille')}>
                  <LayoutGrid aria-hidden="true" />
                </ToggleGroupItem>
                <ToggleGroupItem value="liste" aria-label={t('vueListe')}>
                  <List aria-hidden="true" />
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
          </div>
          {liste.length === 0 ? (
            <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">{t('aucunResultat')}</p>
          ) : (
            // Onglet « Les bases » : un intertitre par type (rôles, formes du corps, notions, pratiques), chacun ayant sa propre série de numéros.
            groupes(f.onglet === 'bases', liste.slice(0, montres)).map((g) => (
              <section key={g.type ?? 'tout'} aria-labelledby={g.type ? `groupe-${g.type}` : undefined} className="mb-6 last:mb-0">
                {g.type && (
                  <h2 id={`groupe-${g.type}`} className="mb-3 text-lg font-semibold">
                    {t(`groupe_${g.type}` as Cle)} <span className="font-normal text-muted-foreground tabular-nums">({liste.filter((x) => x.type === g.type).length})</span>
                  </h2>
                )}
                <ul className={r.vue === 'grille' ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-2'}>
                  {g.entrees.map((e) => (
                    <li key={e.id} className="flex min-w-0 flex-col">
                      <CarteEntree e={e} vue={r.vue} favori={favoris.has(e.id)} onFavori={() => basculerFavori(e.id)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
          {liste.length > montres && (
            <div ref={finListe} className="mt-4 flex justify-center">
              <Button variant="outline" onClick={() => setMontres((m) => m + PAS)}>
                {t('afficherPlus', {
                  n: Math.min(PAS, liste.length - montres),
                })}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
