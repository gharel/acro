// Bibliothèque (specs 003 et 004) : recherche tolérante, filtres combinables, adresse partageable.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bookmark, ChevronDown, LayoutGrid, List, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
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
import { cn } from '@/lib/utils';
import type { Cle } from '@/i18n/fr';

export type Onglet = 'tout' | 'figure' | 'machine' | 'transition' | 'pw' | 'exercice' | 'bases' | 'massage';
const ONGLETS: { v: Onglet; cle: Cle }[] = [
  { v: 'tout', cle: 'typeTout' },
  { v: 'figure', cle: 'ongletFigures' },
  { v: 'machine', cle: 'ongletMachines' },
  { v: 'transition', cle: 'ongletTransitions' },
  { v: 'pw', cle: 'ongletPopsWhips' },
  { v: 'exercice', cle: 'ongletExercices' },
  { v: 'bases', cle: 'ongletBases' },
  { v: 'massage', cle: 'ongletMassage' },
];
const BASES: TypeEntree[] = ['role', 'forme', 'notion', 'pratique'];
export const dansOnglet = (e: { type: TypeEntree }, o: Onglet) => o === 'tout' || e.type === o || (o === 'pw' && (e.type === 'pop' || e.type === 'whip')) || (o === 'bases' && BASES.includes(e.type));
// Dans « Tout », les figures d’abord, puis ce qui s’enchaîne, les exercices et enfin les bases (rôles, formes, notions).
const RANG_TYPE: Record<TypeEntree, number> = { figure: 0, machine: 1, transition: 2, pop: 3, whip: 4, exercice: 5, massage: 6, pratique: 7, role: 8, forme: 9, notion: 10 };
const PAS = 48;

/** Parties du corps de la recherche par appuis (spec 004), d’après la prise « base-voltige » des fiches. */
export const PARTIES_BASE = ['pieds', 'mains'] as const;
export const PARTIES_VOLTIGE = ['hanches', 'épaules', 'mains', 'pieds', 'dos', 'cuisses', 'genoux', 'tibias'] as const;
export function appuis(prise: string | undefined): [string, string] | null {
  const i = prise?.indexOf('-') ?? -1;
  return prise && i > 0 ? [prise.slice(0, i), prise.slice(i + 1)] : null;
}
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
  tri: 'nom' | 'niveau' | 'famille';
  appuiBase?: string;
  appuiVoltige?: string;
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
    if (f.appuiBase || f.appuiVoltige) {
      const a = appuis(e.prise);
      if (!a || (f.appuiBase && a[0] !== f.appuiBase) || (f.appuiVoltige && a[1] !== f.appuiVoltige)) return false;
    }
    if (f.statut && (perso.get(e.id) ?? 'aucun') !== f.statut) return false;
    if (q) {
      const r = rang(e._c, q);
      if (r === null) return false;
      rangs.set(e.id, r);
    }
    return true;
  });
  const parNom = (a: EntreeIndexee, b: EntreeIndexee) => nom(a).localeCompare(nom(b), 'fr', { sensitivity: 'base' });
  const parType = (a: EntreeIndexee, b: EntreeIndexee) => (f.onglet === 'tout' || f.onglet === 'bases' ? RANG_TYPE[a.type] - RANG_TYPE[b.type] : 0);
  const cle =
    f.tri === 'niveau'
      ? (a: EntreeIndexee, b: EntreeIndexee) => (a.niveau?.n ?? 9) - (b.niveau?.n ?? 9) || parNom(a, b)
      : f.tri === 'famille'
        ? (a: EntreeIndexee, b: EntreeIndexee) => (a.famille ?? '~').localeCompare(b.famille ?? '~', 'fr') || parNom(a, b)
        : parNom;
  return l.sort((a, b) => (q ? (rangs.get(a.id) ?? 9) - (rangs.get(b.id) ?? 9) : 0) || parType(a, b) || cle(a, b));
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
  const [montres, setMontres] = useState(PAS);
  // Sur téléphone, les filtres sont repliés pour que les résultats arrivent tout de suite.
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
    tri: (['nom', 'niveau', 'famille'].includes(params.get('tri') ?? '') ? params.get('tri') : 'nom') as Filtres['tri'],
    appuiBase: params.get('ab') ?? '',
    appuiVoltige: params.get('av') ?? '',
    statut: params.get('st') ?? '',
  };
  const regler = (cle: string, v: string | null) => {
    const p = new URLSearchParams(params);
    if (v) p.set(cle, v);
    else p.delete(cle);
    if (cle === 't') p.delete('fam');
    setParams(p, { replace: true });
  };

  const cleParams = params.toString();
  const liste = useMemo(() => (tout ? filtrer(tout, f, favoris, nom, perso) : []), [tout, cleParams, favoris, nom, perso]); // eslint-disable-line react-hooks/exhaustive-deps
  const familles = useMemo(
    () => (tout ? [...new Set(tout.filter((e) => dansOnglet(e, f.onglet) && e.famille).map((e) => e.famille!))].sort((a, b) => famille(a).localeCompare(famille(b), 'fr')) : []),
    [tout, f.onglet, famille],
  );
  const nbPerso = useMemo(() => (tout ? tout.filter((e) => estPerso(e.id)).length : 0), [tout]);
  const comptes = useMemo(() => Object.fromEntries(ONGLETS.map((o) => [o.v, tout ? tout.filter((e) => dansOnglet(e, o.v)).length : 0])), [tout]);
  const nbFiltres = [f.famille, f.niveau, f.pratique, f.sansInversion, f.favoris, f.mes, f.schema, f.decrites, f.appuiBase, f.appuiVoltige, f.statut].filter(Boolean).length;
  const filtresActifs = nbFiltres > 0;
  const effacerFiltres = () => setParams(f.q ? { q: f.q, ...(f.onglet !== 'tout' ? { t: f.onglet } : {}) } : f.onglet !== 'tout' ? { t: f.onglet } : {}, { replace: true });
  const enregistrerFiltres = async () => {
    const nomF = nomFiltres?.trim();
    if (!nomF) return;
    await reglerUn('filtres', [...r.filtres.filter((x) => x.nom !== nomF), { nom: nomF, params: cleParams }]);
    setNomFiltres(null);
    toast.success(t('filtresEnregistresOk'));
  };

  useEffect(() => setMontres(PAS), [params]);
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

        <div role="group" aria-label={t('typesEntrees')} className="-mx-3 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {ONGLETS.map((o) => (
            <Button
              key={o.v}
              size="sm"
              className="shrink-0"
              variant={f.onglet === o.v ? 'default' : 'outline'}
              aria-pressed={f.onglet === o.v}
              onClick={() => regler('t', o.v === 'tout' ? null : o.v)}
            >
              {t(o.cle)}
              <span className="chiffres text-xs opacity-80">{nombre(comptes[o.v] ?? 0)}</span>
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:hidden">
          <Button variant="outline" size="sm" aria-expanded={filtresOuverts} aria-controls="panneau-filtres" onClick={() => setFiltresOuverts((o) => !o)}>
            <SlidersHorizontal aria-hidden="true" />
            {t('filtres')}
            {nbFiltres > 0 && <span className="chiffres rounded-[12px] bg-primary px-1.5 text-xs text-primary-foreground">{nbFiltres}</span>}
          </Button>
          {filtresActifs && (
            <Button variant="ghost" size="sm" onClick={effacerFiltres}>
              {t('effacerFiltres')}
            </Button>
          )}
        </div>

        <div id="panneau-filtres" className={cn('flex flex-col gap-3', !filtresOuverts && 'max-sm:hidden')}>
          <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2 sm:flex sm:flex-wrap">
            {familles.length > 1 && (
              <Select value={f.famille || 'tout'} onValueChange={(v) => regler('fam', v === 'tout' ? null : v)}>
                <SelectTrigger className="w-full sm:w-56" aria-label={t('filtreFamille')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                  <SelectItem value="tout">{t('toutesFamilles')}</SelectItem>
                  {familles.map((x) => (
                    <SelectItem key={x} value={x}>
                      {famille(x)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Select value={f.niveau || 'tout'} onValueChange={(v) => regler('niv', v === 'tout' ? null : v)}>
              <SelectTrigger className="w-full sm:w-44" aria-label={t('filtreNiveau')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tout">{t('tousNiveaux')}</SelectItem>
                {[1, 2, 3, 4, 5].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {t('niveauN', { n })}
                  </SelectItem>
                ))}
                <SelectItem value="0">{t('sansNiveau')}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={f.pratique || 'tout'} onValueChange={(v) => regler('pra', v === 'tout' ? null : v)}>
              <SelectTrigger className="w-full sm:w-44" aria-label={t('filtrePratique')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tout">{t('toutesPratiques')}</SelectItem>
                <SelectItem value="solaire">{t('solaire')}</SelectItem>
                <SelectItem value="lunaire">{t('lunaire')}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={f.tri} onValueChange={(v) => regler('tri', v === 'nom' ? null : v)}>
              <SelectTrigger className="w-full sm:w-40" aria-label={t('tri')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="nom">{t('triNom')}</SelectItem>
                <SelectItem value="niveau">{t('triNiveau')}</SelectItem>
                <SelectItem value="famille">{t('triFamille')}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={f.statut || 'tout'} onValueChange={(v) => regler('st', v === 'tout' ? null : v)}>
              <SelectTrigger className="w-full sm:w-48" aria-label={t('filtreStatut')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tout">{t('statutTous')}</SelectItem>
                <SelectItem value="aucun">{t('statutNonSuivie')}</SelectItem>
                <SelectItem value="en-cours">{t('statut_en-cours')}</SelectItem>
                <SelectItem value="acquise">{t('statut_acquise')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <details className="group rounded-xl border bg-card px-4" open={!!(f.appuiBase || f.appuiVoltige)}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium marker:hidden">
              {t('appuis')}
              {(f.appuiBase || f.appuiVoltige) && (
                <span className="text-muted-foreground">
                  · {f.appuiBase ? t(clePartie(f.appuiBase)) : t('partout')} → {f.appuiVoltige ? t(clePartie(f.appuiVoltige)) : t('partout')}
                </span>
              )}
              <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="flex flex-col gap-3 pb-4">
              {(
                [
                  ['ab', 'appuiBase', PARTIES_BASE, f.appuiBase],
                  ['av', 'appuiVoltige', PARTIES_VOLTIGE, f.appuiVoltige],
                ] as const
              ).map(([cle, libelle, parties, valeur]) => (
                <div key={cle} className="flex flex-col gap-1.5">
                  <p className="text-sm text-muted-foreground" id={`l-${cle}`}>
                    {t(libelle)}
                  </p>
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    size="sm"
                    value={valeur || ''}
                    onValueChange={(v) => regler(cle, v || null)}
                    aria-labelledby={`l-${cle}`}
                    className="flex-wrap justify-start"
                  >
                    {parties.map((p) => (
                      <ToggleGroupItem key={p} value={p} className="px-3">
                        {t(clePartie(p))}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </div>
              ))}
            </div>
          </details>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['inv', '0', f.sansInversion, 'sansInversion'],
                ['fav', '1', f.favoris, 'favorisSeulement'],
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
            {filtresActifs && (
              <Button variant="outline" size="sm" onClick={() => setNomFiltres('')}>
                <Bookmark aria-hidden="true" />
                {t('enregistrerFiltres')}
              </Button>
            )}
            {filtresActifs && (
              <Button variant="ghost" size="sm" className="max-sm:hidden" onClick={effacerFiltres}>
                {t('effacerFiltres')}
              </Button>
            )}
          </div>
        </div>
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
            <p id="etat" role="status" className="text-sm text-muted-foreground">
              {t('nResultats', { n: liste.length })}
            </p>
            <ToggleGroup type="single" variant="outline" size="sm" value={r.vue} onValueChange={(v) => v && reglerUn('vue', v as 'grille' | 'liste')} aria-label={t('affichage')}>
              <ToggleGroupItem value="grille" aria-label={t('vueGrille')}>
                <LayoutGrid aria-hidden="true" />
              </ToggleGroupItem>
              <ToggleGroupItem value="liste" aria-label={t('vueListe')}>
                <List aria-hidden="true" />
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          {liste.length === 0 ? (
            <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">{t('aucunResultat')}</p>
          ) : (
            <ul className={r.vue === 'grille' ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-2'}>
              {liste.slice(0, montres).map((e) => (
                <li key={e.id} className="flex min-w-0 flex-col">
                  <CarteEntree e={e} vue={r.vue} />
                </li>
              ))}
            </ul>
          )}
          {liste.length > montres && (
            <div ref={finListe} className="mt-4 flex justify-center">
              <Button variant="outline" onClick={() => setMontres((m) => m + PAS)}>
                {t('afficherPlus', { n: Math.min(PAS, liste.length - montres) })}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
