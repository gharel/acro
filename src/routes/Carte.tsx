// Carte des figures (spec 007) : graphe des positions et des passages, zoom et déplacement,
// filtre par niveau, figures acquises en couleur pleine, plus court chemin d’une position à une autre.
import { useCallback, useMemo, useRef, useState, type PointerEvent as PE, type WheelEvent as WE } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Locate, Minus, Plus, Route } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { entree, useGraphe, useGroupes } from '@/data';
import { db } from '@/db/db';
import { creer, libelleEtape } from '@/lib/enchainements';
import { cn } from '@/lib/utils';
import type { Cle } from '@/i18n/fr';

type Vue = { x: number; y: number; w: number };
const DEPART: Vue = { x: -40, y: -40, w: 1080 };
const AUCUN = '-';

// « ?n=fig-x » (lien « Voir sur la carte » de la fiche) : position choisie au départ, vue centrée dessus.
export default function Carte() {
  const [params] = useSearchParams();
  const depart = params.get('n');
  return <CarteInterne key={depart ?? ''} depart={depart} />;
}

function CarteInterne({ depart }: { depart: string | null }) {
  const { t, nom } = useI18n();
  const aller = useNavigate();
  const graphe = useGraphe();
  const tout = useGroupes(['figures', 'mouvements']);
  const progres = useLiveQuery(() => db.progression.toArray(), []);
  const [vueReglee, setVue] = useState<Vue | null>(null);
  const [niveauMax, setNiveauMax] = useState('5');
  const [choix, setChoix] = useState<string | null>(depart);
  const [de, setDe] = useState(AUCUN);
  const [vers, setVers] = useState(AUCUN);
  const svg = useRef<SVGSVGElement>(null);
  const pointeurs = useRef(new Map<number, { x: number; y: number }>());
  const bouge = useRef(0);
  // Largeur affichée de la carte : points et textes de taille fixe à l’écran, quel que soit le zoom.
  const [taille, setTaille] = useState({ px: 360, k: 1 });
  const px = taille.px;
  // Rapport hauteur sur largeur du cadre : 4/3 sur téléphone, 1 au-delà ; la vue suit pour ne rien rogner.
  const k = taille.k;
  const refSvg = useCallback((el: SVGSVGElement | null) => {
    svg.current = el;
    if (!el) return;
    const ro = new ResizeObserver(() => setTaille({ px: el.clientWidth || 360, k: el.clientWidth ? el.clientHeight / el.clientWidth : 1 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const acquises = useMemo(() => new Set((progres ?? []).filter((p) => p.statut === 'acquise' || p.statut === 'maitrisee').map((p) => p.figure)), [progres]);
  const libelle = (k: string) => libelleEtape(k, nom, graphe);
  const permis = (k: string) => {
    const fig = graphe?.noeuds.get(k)?.fig;
    const n = fig ? entree(fig)?.niveau?.n : undefined;
    return n === undefined || n <= Number(niveauMax);
  };
  const noeuds = useMemo(() => (graphe ? [...graphe.noeuds.values()] : []), [graphe]);
  // Une figure personnelle sans voisin connu n’a pas de place sur la carte (spec 003) ; elle reste dans les listes.
  const places = useMemo(() => noeuds.filter((n) => n.x !== undefined && n.y !== undefined), [noeuds]);
  const tries = useMemo(() => [...noeuds].sort((a, b) => libelle(a.k).localeCompare(libelle(b.k), 'fr')), [noeuds, nom]); // eslint-disable-line react-hooks/exhaustive-deps
  const chemin = useMemo(() => (graphe && de !== AUCUN && vers !== AUCUN ? graphe.chemin(de, vers, permis) : null), [graphe, de, vers, niveauMax]); // eslint-disable-line react-hooks/exhaustive-deps
  // Les positions les plus reliées gardent leur nom quand la carte est vue de loin.
  const principaux = useMemo(() => {
    if (!graphe) return [];
    const degre = new Map<string, number>();
    for (const p of graphe.passages) for (const x of [p.de, p.vers]) degre.set(x, (degre.get(x) ?? 0) + 1);
    return places
      .filter((n) => n.fig)
      .sort((a, b) => (degre.get(b.k) ?? 0) - (degre.get(a.k) ?? 0))
      .slice(0, 40);
  }, [graphe, places]);
  const surChemin = useMemo(() => {
    const s = new Set<string>();
    chemin?.forEach((k, i) => i > 0 && s.add(`${chemin[i - 1]}>${k}`));
    return s;
  }, [chemin]);

  if (!graphe || !tout) return <Chargement />;
  const n0 = depart ? graphe.noeuds.get(depart) : undefined;
  const initiale: Vue = n0?.x !== undefined && n0.y !== undefined ? { x: n0.x - 90, y: n0.y - 90 * k, w: 180 } : { ...DEPART, y: DEPART.y - (DEPART.w * (k - 1)) / 2 };
  const vue = vueReglee ?? initiale;

  // Zoom et déplacement : souris, molette, doigts (un pour déplacer, deux pour zoomer) et boutons.
  const echelle = () => vue.w / (svg.current?.clientWidth || 1);
  const zoomer = (facteur: number, cx = vue.x + vue.w / 2, cy = vue.y + (vue.w * k) / 2) =>
    setVue((p) => {
      const v = p ?? initiale;
      const w = Math.min(1400, Math.max(120, v.w * facteur));
      return { w, x: cx - ((cx - v.x) * w) / v.w, y: cy - ((cy - v.y) * w) / v.w };
    });
  const versCarte = (e: { clientX: number; clientY: number }) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: vue.x + (e.clientX - r.left) * echelle(), y: vue.y + (e.clientY - r.top) * echelle() };
  };
  const bas = (e: PE<SVGSVGElement>) => {
    svg.current?.setPointerCapture(e.pointerId);
    pointeurs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    bouge.current = 0;
  };
  const deplace = (e: PE<SVGSVGElement>) => {
    const avant = pointeurs.current.get(e.pointerId);
    if (!avant) return;
    const p = pointeurs.current;
    if (p.size === 2) {
      const [a, b] = [...p.values()];
      const autre = [...p.entries()].find(([id]) => id !== e.pointerId)![1];
      const d0 = Math.hypot(a.x - b.x, a.y - b.y);
      const d1 = Math.hypot(e.clientX - autre.x, e.clientY - autre.y);
      if (d0 > 0 && d1 > 0) zoomer(d0 / d1, ...(Object.values(versCarte({ clientX: (e.clientX + autre.x) / 2, clientY: (e.clientY + autre.y) / 2 })) as [number, number]));
    } else {
      const s = echelle();
      setVue((p) => {
        const v = p ?? initiale;
        return { ...v, x: v.x - (e.clientX - avant.x) * s, y: v.y - (e.clientY - avant.y) * s };
      });
    }
    bouge.current += Math.abs(e.clientX - avant.x) + Math.abs(e.clientY - avant.y);
    p.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const haut = (e: PE<SVGSVGElement>) => {
    pointeurs.current.delete(e.pointerId);
    if (bouge.current > 6) return;
    // Un toucher sans déplacement choisit la position la plus proche.
    const c = versCarte(e);
    let meilleur: string | null = null;
    let dmin = 24 * echelle();
    for (const n of places) {
      const d = Math.hypot((n.x ?? 0) - c.x, (n.y ?? 0) - c.y);
      if (d < dmin) [dmin, meilleur] = [d, n.k];
    }
    setChoix(meilleur);
  };
  const molette = (e: WE<SVGSVGElement>) => {
    const c = versCarte(e);
    zoomer(e.deltaY > 0 ? 1.15 : 1 / 1.15, c.x, c.y);
  };

  const u = vue.w / px; // unités de carte par pixel d’écran
  const etiquettes = u < 0.7;
  // Rayon d’un point en pixels : 6 de près, jusqu’à 3 quand la carte entière tient sur un téléphone.
  const rayon = Math.min(6, Math.max(3, 6 / Math.sqrt(u))) * u;
  // De loin, au plus huit noms parmi les positions les plus reliées, sans qu’ils se chevauchent.
  const nomsDeLoin = new Set<string>();
  if (!etiquettes) {
    const boites: number[][] = [];
    for (const n of principaux) {
      if (nomsDeLoin.size >= 8) break;
      if (!permis(n.k)) continue;
      const l = (libelle(n.k).length * 7 + 12) * u;
      const bas = (n.y ?? 0) - rayon - 2 * u;
      const b = [(n.x ?? 0) - l / 2, bas - 18 * u, (n.x ?? 0) + l / 2, bas];
      if (boites.some(([g, h, d, s]) => b[0] < d && b[2] > g && b[1] < s && b[3] > h)) continue;
      boites.push(b);
      nomsDeLoin.add(n.k);
    }
  }
  const choisi = choix ? graphe.noeuds.get(choix) : undefined;
  const ficheChoisie = choisi?.fig ? entree(choisi.fig) : undefined;

  return (
    <>
      <EnTete titre={t('carteTitre')} intro={t('carteIntro')} />
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="niveau-carte">{t('niveauMax')}</Label>
          <Select value={niveauMax} onValueChange={setNiveauMax}>
            <SelectTrigger id="niveau-carte" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {t('niveauN', { n })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="ml-auto flex gap-1">
          <Button variant="outline" size="icon" onClick={() => zoomer(1 / 1.4)} aria-label={t('zoomPlus')}>
            <Plus aria-hidden="true" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => zoomer(1.4)} aria-label={t('zoomMoins')}>
            <Minus aria-hidden="true" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => setVue({ ...DEPART, y: DEPART.y - (DEPART.w * (k - 1)) / 2 })} aria-label={t('recentrer')}>
            <Locate aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border bg-card">
        <svg
          ref={refSvg}
          viewBox={`${vue.x} ${vue.y} ${vue.w} ${vue.w * k}`}
          className="block aspect-[3/4] max-h-[70dvh] w-full sm:aspect-square cursor-grab touch-none select-none active:cursor-grabbing"
          role="img"
          aria-label={t('carteTexte', { n: graphe.noeuds.size, m: graphe.passages.length })}
          onPointerDown={bas}
          onPointerMove={deplace}
          onPointerUp={haut}
          onPointerCancel={(e) => pointeurs.current.delete(e.pointerId)}
          onWheel={molette}
        >
          <g strokeLinecap="round">
            {graphe.passages.map((p, i) => {
              const a = graphe.noeuds.get(p.de)!;
              const b = graphe.noeuds.get(p.vers)!;
              if (a.x === undefined || b.x === undefined) return null;
              const fort = surChemin.has(`${p.de}>${p.vers}`);
              const pale = !permis(p.de) || !permis(p.vers);
              return (
                <line
                  key={i}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={fort ? 'var(--primary)' : 'var(--muted-foreground)'}
                  strokeWidth={(fort ? 3.5 : 1) * u}
                  opacity={fort ? 1 : pale ? 0.12 : 0.45}
                />
              );
            })}
          </g>
          {places.map((n) => {
            const acquise = !!n.fig && acquises.has(n.fig);
            const actif = n.k === choix || chemin?.includes(n.k);
            const r = n.fig ? rayon : rayon * 0.7;
            return (
              <circle
                key={n.k}
                opacity={permis(n.k) ? 1 : 0.2}
                cx={n.x}
                cy={n.y}
                r={actif ? r * 1.5 : r}
                fill={acquise ? 'var(--primary)' : n.fig ? 'var(--card)' : 'var(--muted)'}
                stroke={n.fig ? 'var(--primary)' : 'var(--muted-foreground)'}
                strokeWidth={(actif ? 2.5 : 1.5) * u}
              />
            );
          })}
          {/* Les noms par-dessus tous les points ; celui de la position choisie et du chemin en dernier. */}
          <g className="pointer-events-none" textAnchor="middle" fontSize={12 * u} fill="var(--foreground)" paintOrder="stroke" stroke="var(--card)" strokeWidth={3 * u} strokeLinejoin="round">
            {[...places]
              .map((n) => ({ n, actif: n.k === choix || !!chemin?.includes(n.k) }))
              .filter(({ n, actif }) => etiquettes || actif || nomsDeLoin.has(n.k))
              .sort((a, b) => Number(a.actif) - Number(b.actif))
              .map(({ n, actif }) => (
                <text key={n.k} x={n.x} y={(n.y ?? 0) - rayon * (actif ? 1.5 : 1) - 4 * u} fontWeight={actif ? 600 : undefined} opacity={permis(n.k) ? 1 : 0.35}>
                  {libelle(n.k)}
                </text>
              ))}
          </g>
        </svg>
      </div>
      <div className="mt-2 mb-6 flex flex-col gap-1">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-hidden="true">
          <li className="flex items-center gap-1">
            <span className="size-2.5 rounded-full bg-primary" />
            {t('legendeAcquise')}
          </li>
          <li className="flex items-center gap-1">
            <span className="size-2.5 rounded-full border-2 border-primary" />
            {t('legendeFiche')}
          </li>
          <li className="flex items-center gap-1">
            <span className="size-2 rounded-full border border-muted-foreground bg-muted" />
            {t('legendeSansFiche')}
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">{t('carteAide')}</p>
      </div>

      {choisi && (
        <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border bg-card p-4" role="status">
          <span className="mr-auto min-w-0">
            <span className="block font-semibold">{libelle(choisi.k)}</span>
            <span className="text-sm text-muted-foreground">{t('sortiesN', { n: graphe.depuis(choisi.k).length })}</span>
          </span>
          {ficheChoisie && (
            <Button asChild variant="outline" size="sm">
              <Link to={`/fiche/${ficheChoisie.id}`}>{t('voirFiche')}</Link>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setDe(choisi.k)}>
            {t('partirIci')}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setVers(choisi.k)}>
            {t('allerIci')}
          </Button>
        </div>
      )}

      <Section titre={t('cheminTitre')}>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ['de', de, setDe, 'de'],
              ['vers', vers, setVers, 'vers'],
            ] as const
          ).map(([id, valeur, regler, cle]) => (
            <div key={id} className="flex flex-col gap-1.5">
              <Label htmlFor={`chemin-${id}`}>{t(cle as Cle)}</Label>
              <Select
                value={valeur}
                onValueChange={(v) => {
                  regler(v);
                  setChoix(v === AUCUN ? null : v);
                }}
              >
                <SelectTrigger id={`chemin-${id}`} className="w-full">
                  <SelectValue placeholder={t('choisirPosition')} />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                  <SelectItem value={AUCUN}>{t('choisirPosition')}</SelectItem>
                  {tries.map((n) => (
                    <SelectItem key={n.k} value={n.k}>
                      {libelle(n.k)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
        {de !== AUCUN && vers !== AUCUN && (
          <div className="mt-4">
            {!chemin ? (
              <p className="text-muted-foreground">{t('aucunChemin')}</p>
            ) : (
              <>
                <ol className="flex flex-col gap-1.5">
                  {chemin.map((k, i) => {
                    const p = i > 0 ? graphe.depuis(chemin[i - 1]).find((x) => x.vers === k) : undefined;
                    const fig = graphe.noeuds.get(k)?.fig;
                    return (
                      <li key={k} className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="chiffres grid size-6 shrink-0 place-items-center rounded-md bg-primary-soft text-xs font-semibold text-primary">{i + 1}</span>
                        {fig ? (
                          <Link to={`/fiche/${fig}`} className="lien">
                            {libelle(k)}
                          </Link>
                        ) : (
                          <span>{libelle(k)}</span>
                        )}
                        {p && (
                          <Link to={`/fiche/${p.ref}`} className={cn('text-muted-foreground underline-offset-2 hover:underline')}>
                            ({t(`passage_${p.type}` as Cle)} · {entree(p.ref) ? nom(entree(p.ref)!) : p.ref})
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ol>
                <Button
                  className="mt-4"
                  onClick={async () => {
                    const id = await creer(
                      `${libelle(chemin[0])} → ${libelle(chemin[chemin.length - 1])}`,
                      chemin.map((cle) => ({ cle, duree: 20 })),
                    );
                    aller(`/atelier/${id}`);
                  }}
                >
                  <Route aria-hidden="true" />
                  {t('creerDepuisChemin')}
                </Button>
              </>
            )}
          </div>
        )}
      </Section>
    </>
  );
}
