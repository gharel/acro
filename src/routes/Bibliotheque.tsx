// Bibliothèque (specs 003 et 004) : recherche tolérante, filtres combinables, adresse partageable.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { LayoutGrid, List, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
export const dansOnglet = (e: { type: TypeEntree }, o: Onglet) =>
  o === 'tout' || e.type === o || (o === 'pw' && (e.type === 'pop' || e.type === 'whip')) || (o === 'bases' && BASES.includes(e.type));
const RANG_TYPE: Record<TypeEntree, number> = { role: 0, forme: 1, notion: 2, pratique: 3, figure: 4, exercice: 5, massage: 6, machine: 7, transition: 8, pop: 9, whip: 10 };
const PAS = 48;

export interface Filtres {
  q: string;
  onglet: Onglet;
  famille: string;
  niveau: string;
  pratique: string;
  sansInversion: boolean;
  favoris: boolean;
  schema: boolean;
  decrites: boolean;
  tri: 'nom' | 'niveau' | 'famille';
}

/** Filtre et trie les entrées (logique testée dans Bibliotheque.test.ts). */
export function filtrer(tout: EntreeIndexee[], f: Filtres, favoris: Set<string>, nom: (e: EntreeIndexee) => string): EntreeIndexee[] {
  const q = plat(f.q);
  const rangs = new Map<string, number>();
  const l = tout.filter((e) => {
    if (!dansOnglet(e, f.onglet)) return false;
    if (f.famille && e.famille !== f.famille) return false;
    if (f.niveau === '0' ? !!e.niveau : f.niveau && String(e.niveau?.n) !== f.niveau) return false;
    if (f.pratique && e.pratique !== f.pratique) return false;
    if (f.sansInversion && e.inversion) return false;
    if (f.favoris && !favoris.has(e.id)) return false;
    if (f.schema && !e.picto) return false;
    if (f.decrites && e.statut !== 'decrite') return false;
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
  const [montres, setMontres] = useState(PAS);
  const finListe = useRef<HTMLDivElement>(null);

  const f: Filtres = {
    q: params.get('q') ?? '',
    onglet: (ONGLETS.some((o) => o.v === params.get('t')) ? params.get('t') : 'tout') as Onglet,
    famille: params.get('fam') ?? '',
    niveau: params.get('niv') ?? '',
    pratique: params.get('pra') ?? '',
    sansInversion: params.get('inv') === '0',
    favoris: params.get('fav') === '1',
    schema: params.get('sch') === '1',
    decrites: params.get('dec') === '1',
    tri: (['nom', 'niveau', 'famille'].includes(params.get('tri') ?? '') ? params.get('tri') : 'nom') as Filtres['tri'],
  };
  const regler = (cle: string, v: string | null) => {
    const p = new URLSearchParams(params);
    if (v) p.set(cle, v);
    else p.delete(cle);
    if (cle === 't') p.delete('fam');
    setParams(p, { replace: true });
  };

  const cleParams = params.toString();
  const liste = useMemo(() => (tout ? filtrer(tout, f, favoris, nom) : []), [tout, cleParams, favoris, nom]); // eslint-disable-line react-hooks/exhaustive-deps
  const familles = useMemo(
    () => (tout ? [...new Set(tout.filter((e) => dansOnglet(e, f.onglet) && e.famille).map((e) => e.famille!))].sort((a, b) => famille(a).localeCompare(famille(b), 'fr')) : []),
    [tout, f.onglet, famille],
  );
  const comptes = useMemo(() => Object.fromEntries(ONGLETS.map((o) => [o.v, tout ? tout.filter((e) => dansOnglet(e, o.v)).length : 0])), [tout]);
  const filtresActifs = !!(f.famille || f.niveau || f.pratique || f.sansInversion || f.favoris || f.schema || f.decrites);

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
      <EnTete titre={t('bibliothequeTitre')} intro={t('bibliothequeIntro', { n: tout?.length ?? 2227 })} />

      <div className="mb-4 flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" value={f.q} onChange={(e) => regler('q', e.target.value)} placeholder={t('chercherPlaceholder')} aria-label={t('chercherPlaceholder')} className="pr-10 pl-9" />
          {f.q && (
            <Button variant="ghost" size="icon-sm" className="absolute top-1/2 right-1 -translate-y-1/2" onClick={() => regler('q', null)} aria-label={t('effacerRecherche')}>
              <X aria-hidden="true" />
            </Button>
          )}
        </div>

        <div role="group" aria-label={t('filtres')} className="flex flex-wrap gap-1.5">
          {ONGLETS.map((o) => (
            <Button key={o.v} size="sm" variant={f.onglet === o.v ? 'default' : 'outline'} aria-pressed={f.onglet === o.v} onClick={() => regler('t', o.v === 'tout' ? null : o.v)}>
              {t(o.cle)}
              <span className="chiffres text-xs opacity-80">{nombre(comptes[o.v] ?? 0)}</span>
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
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
        </div>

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
          {filtresActifs && (
            <Button variant="ghost" size="sm" onClick={() => setParams(f.q ? { q: f.q, ...(f.onglet !== 'tout' ? { t: f.onglet } : {}) } : f.onglet !== 'tout' ? { t: f.onglet } : {}, { replace: true })}>
              {t('effacerFiltres')}
            </Button>
          )}
          <ToggleGroup type="single" variant="outline" size="sm" value={r.vue} onValueChange={(v) => v && reglerUn('vue', v as 'grille' | 'liste')} className="ml-auto" aria-label={t('affichage')}>
            <ToggleGroupItem value="grille" aria-label={t('vueGrille')}>
              <LayoutGrid aria-hidden="true" />
            </ToggleGroupItem>
            <ToggleGroupItem value="liste" aria-label={t('vueListe')}>
              <List aria-hidden="true" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {!tout ? (
        <Chargement />
      ) : (
        <>
          <p id="etat" role="status" className="mb-3 text-sm text-muted-foreground">
            {liste.length === 1 ? t('unResultat') : t('nResultats', { n: liste.length })}
          </p>
          {liste.length === 0 ? (
            <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">{t('aucunResultat')}</p>
          ) : (
            <ul className={r.vue === 'grille' ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-2'}>
              {liste.slice(0, montres).map((e) => (
                <li key={e.id} className="min-w-0">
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
