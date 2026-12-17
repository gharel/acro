// Fiche d’une entrée (spec 005) : noms, schéma, description, sécurité, transitions, ma pratique, sources.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useBlocker, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, CopyPlus, Ellipsis, ExternalLink, FlipHorizontal2, Flag, Heart, Network, Pencil, PenLine, Play, Repeat, RotateCcw, Share2, Sparkles, Trash2, Unlink } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Avertissements } from '@/components/Avertissements';
import { MediasLies } from '@/components/Medias';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { Etiquettes } from '@/components/Etiquettes';
import { Picto } from '@/components/Picto';
import { CarteEntree } from '@/components/CarteEntree';
import { AnimationTransition } from '@/components/Animation';
import { EditeurPose } from '@/components/EditeurPose';
import { enregistrerRetouche, retirerRetouche, useSchemasRetouches } from '@/db/schemas';
import { arrondirPose, ecartPoses, poseParDefaut, type Pose } from '@/lib/pose';
import { useI18n } from '@/i18n';
import { chargerEntree, entree as entreeDe, useCharge, useGraphe, useGroupes, usePoses, type CleListe } from '@/data';
import { animable } from '@/lib/animation';
import { lienBibliotheque } from '@/lib/memoire-bibliotheque';
import { allerEnHaut, suivreBalayage } from '@/lib/fiches';
import { db, STATUTS, type Role, type Statut } from '@/db/db';
import type { Graphe, Passage } from '@/lib/graphe';
import type { Cle } from '@/i18n/fr';
import { cn } from '@/lib/utils';
import { DEPOT } from '@/lib/liens';
import { creer, DUREE_MACHINE } from '@/lib/enchainements';
import { encoderFigure, estPerso } from '@/lib/figuresPerso';

const LISTES: CleListe[] = ['responsabilites', 'consignes', 'conseils', 'elements', 'seance'];

export async function changerStatut(figure: string, role: Role, statut: Statut) {
  const id = `${figure}|${role}`;
  const avant = await db.progression.get(id);
  if (statut === 'decouvrir' && !avant) return;
  await db.progression.put({ id, figure, role, statut, historique: [...(avant?.historique ?? []), { statut, date: Date.now() }] });
}

function Liste({ titre, items }: { titre: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <Section titre={titre}>
      <ul className="flex list-disc flex-col gap-1.5 pl-5">
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </Section>
  );
}

/** Lien vers la fiche d’une position du graphe quand elle en a une, sinon son nom. */
export function NomPosition({ k, graphe, className }: { k: string; graphe: Graphe; className?: string }) {
  const { nom } = useI18n();
  const n = graphe.noeuds.get(k);
  const fig = n?.fig ? entreeDe(n.fig) : undefined;
  const libelle = fig ? nom(fig) : (n?.nom ?? k);
  return n?.fig ? (
    <Link to={`/fiche/${n.fig}`} className={cn('lien', className)}>
      {libelle}
    </Link>
  ) : (
    <span className={className}>{libelle}</span>
  );
}

function ListePassages({ titre, passages, cote, graphe }: { titre: string; passages: Passage[]; cote: 'de' | 'vers'; graphe: Graphe }) {
  const { t, nom } = useI18n();
  if (!passages.length) return null;
  return (
    <Section titre={titre}>
      <ul className="flex flex-col divide-y rounded-xl border">
        {passages.slice(0, 40).map((p, i) => {
          // Un lien personnel porte le nom de la figure qui le crée, déjà affiché d’un côté du passage.
          const ref = p.type === 'perso' ? undefined : entreeDe(p.ref);
          return (
            <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 pointer-coarse:py-0">
              <NomPosition k={cote === 'vers' ? p.vers : p.de} graphe={graphe} className="cible font-medium" />
              <Badge variant="outline">{t(`passage_${p.type}` as Cle)}</Badge>
              {ref && (
                <Link to={`/fiche/${ref.id}`} className="cible text-sm text-muted-foreground underline-offset-2 hover:underline">
                  {nom(ref)}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/** Précédente et suivante dans la dernière liste filtrée et triée de la bibliothèque (sessionStorage). */
function voisinsDansListe(id: string): [string | null, string | null] {
  try {
    const l: string[] = JSON.parse(sessionStorage.getItem('acro:liste') ?? '[]');
    const i = l.indexOf(id);
    return i < 0 ? [null, null] : [l[i - 1] ?? null, l[i + 1] ?? null];
  } catch {
    return [null, null];
  }
}

export default function Fiche() {
  const { id = '' } = useParams();
  const { t, b, bl, nom, autreNom, langue, famille } = useI18n();
  const aller = useNavigate();
  const e = useCharge(() => chargerEntree(id), [id]);
  const graphe = useGraphe();
  const poses = usePoses();
  // Figures et mouvements chargés pour nommer les positions, les prérequis et les passages.
  const voisins = useGroupes(['figures', 'mouvements']);
  const [miroir, setMiroir] = useState(false);
  const favori = useLiveQuery(() => db.favoris.get(id), [id]);
  const progres = useLiveQuery(() => db.progression.where('figure').equals(id).toArray(), [id]);
  const note = useLiveQuery(() => db.notes.get(id), [id]);
  // Figure personnelle telle qu’enregistrée : sert au lien de partage et à la suppression.
  const figurePerso = useLiveQuery(async () => (estPerso(id) ? ((await db.figuresPerso.get(id)) ?? null) : null), [id]);
  const [texteNote, setTexteNote] = useState<string | null>(null);
  const [tousAlias, setTousAlias] = useState(false);
  // Sur téléphone, l’illustration et le schéma partagent la même place : on bascule de l’un à l’autre.
  const [visuel, setVisuel] = useState<'illustration' | 'schema'>('illustration');
  const articleRef = useRef<HTMLElement>(null);
  // Retouche du schéma (spec 035) : brouillon de l’éditeur, enregistré sur l’appareil.
  const retouche = useSchemasRetouches()[id];
  const [retoucher, setRetoucher] = useState(false);
  const [brouillon, setBrouillon] = useState<Pose | null>(null);
  const poseOrigine = poses?.[id];
  // Figure ou forme sans illustration ni schéma : un schéma de départ à retoucher.
  const poseVide = useMemo(() => poseParDefaut(), []);
  const departRetouche = useMemo(() => retouche?.pose ?? poseOrigine ?? poseVide, [retouche, poseOrigine, poseVide]);
  // Changements non enregistrés : « Enregistrer » s’active, quitter demande confirmation (analyse UX des éditeurs).
  const modifie = useMemo(() => !!brouillon && JSON.stringify(brouillon) !== JSON.stringify(arrondirPose(departRetouche)), [brouillon, departRetouche]);
  const [confirmerSortie, setConfirmerSortie] = useState(false);
  const blocage = useBlocker(({ currentLocation, nextLocation }) => retoucher && modifie && currentLocation.pathname !== nextLocation.pathname);
  // Fermeture de l’éditeur : le focus revient au bouton « Retoucher le schéma ».
  const boutonRetouche = useRef<HTMLButtonElement>(null);
  const rendreFocus = useRef(false);
  const sortieParNavigation = useRef(false);
  useEffect(() => {
    if (retoucher || !rendreFocus.current) return;
    rendreFocus.current = false;
    boutonRetouche.current?.focus();
  }, [retoucher]);
  useEffect(() => {
    if (!retoucher || !modifie) return;
    const garder = (ev: BeforeUnloadEvent) => ev.preventDefault();
    addEventListener('beforeunload', garder);
    return () => removeEventListener('beforeunload', garder);
  }, [retoucher, modifie]);

  // Avant l’affichage, pour ne jamais montrer la fiche au milieu ou en bas (défilement par inertie sur iPhone).
  useLayoutEffect(() => {
    setTexteNote(null);
    setTousAlias(false);
    setRetoucher(false);
    setBrouillon(null);
    allerEnHaut();
  }, [id]);

  const { memeFamille, tailleFamille } = useMemo(() => {
    if (!e?.famille || !voisins || ['role', 'forme', 'notion'].includes(e.type)) return { memeFamille: [], tailleFamille: 0 };
    const l = voisins.filter((x) => x.famille === e.famille && x.id !== e.id);
    const n = e.niveau?.n ?? 3;
    const proches = [...l]
      .sort(
        (a, c) =>
          Number(c.statut === 'decrite') - Number(a.statut === 'decrite') ||
          Number(!!c.picto) - Number(!!a.picto) ||
          Math.abs((a.niveau?.n ?? 9) - n) - Math.abs((c.niveau?.n ?? 9) - n) ||
          a.id.localeCompare(c.id),
      )
      .slice(0, 6);
    return { memeFamille: proches, tailleFamille: l.length + 1 };
  }, [e, voisins]);

  // Précédente et suivante dans la dernière liste filtrée de la bibliothèque.
  const [prec, suiv] = useMemo(() => voisinsDansListe(id), [id]);
  // Balayage et flèches du clavier : fiche précédente ou suivante, sauf pendant la retouche (le doigt y déplace les articulations).
  const pret = e != null && voisins !== null;
  // État lu au moment du geste (et non à l’abonnement) : deux flèches de suite ne doivent pas viser la même fiche.
  const courant = useRef({ id, retoucher });
  useLayoutEffect(() => {
    courant.current = { id, retoucher };
  }, [id, retoucher]);
  useEffect(() => {
    const el = articleRef.current;
    if (!el) return;
    return suivreBalayage(el, {
      aller: (sens) => {
        const { id: idCourant, retoucher: enRetouche } = courant.current;
        if (enRetouche) return false;
        const [p, s] = voisinsDansListe(idCourant);
        const cible = sens < 0 ? p : s;
        if (!cible) return false;
        courant.current.id = cible; // gestes enchaînés avant l’affichage de la nouvelle fiche
        aller(`/fiche/${cible}`, { replace: true });
        return true;
      },
      arrivee: 'article[data-fiche]',
      clavier: true,
    });
  }, [pret, aller]);

  if (e === null || voisins === null) return <Chargement />;
  if (!e) {
    return (
      <>
        <EnTete titre={t('introuvableEntree')} />
        <Link to="/bibliotheque" className="lien">
          {t('ouvrirBibliotheque')}
        </Link>
      </>
    );
  }

  const n = nom(e);
  const autre = autreNom(e);
  const estPosition = graphe?.noeuds.has(e.id);
  const sortants = graphe && estPosition ? graphe.depuis(e.id).filter((p) => p.type !== 'suite') : [];
  const entrants = graphe && estPosition ? graphe.vers(e.id).filter((p) => p.type !== 'suite') : [];
  const machines = graphe && estPosition ? [...new Set([...graphe.depuis(e.id), ...graphe.vers(e.id)].filter((p) => p.type === 'suite').map((p) => p.ref))] : [];
  // Une transition, un pop ou un whip se montre par ses deux positions, de l’une à l’autre.
  const trajet = graphe && !e.picto && !e.illustration ? graphe.passages.find((p) => p.ref === e.id && p.type !== 'suite') : undefined;
  const figDe = trajet ? graphe?.noeuds.get(trajet.de)?.fig : undefined;
  const figVers = trajet ? graphe?.noeuds.get(trajet.vers)?.fig : undefined;
  const poseDe = figDe ? (poses?.[figDe] ?? entreeDe(figDe)?.pose) : undefined;
  const poseVers = figVers ? (poses?.[figVers] ?? entreeDe(figVers)?.pose) : undefined;
  const deuxVisuels = !!(e.picto && e.illustration);
  const schemaLibre = !e.picto && !e.illustration && !e.perso && (e.type === 'figure' || e.type === 'forme');
  const retouchable = !e.perso && ((!!e.picto && !!poseOrigine) || schemaLibre);
  const enRetouche = retouchable && retoucher;
  const fermerRetouche = () => {
    rendreFocus.current = true;
    setRetoucher(false);
    setBrouillon(null);
  };
  const enregistrer = async () => {
    const origine = poseOrigine ?? (schemaLibre ? poseVide : undefined);
    if (!brouillon || !origine) return;
    const commeOrigine =
      !schemaLibre && ecartPoses(brouillon, origine) < 0.01 && JSON.stringify(brouillon.couches ?? null) === JSON.stringify(origine.couches ?? null);
    if (commeOrigine) await retirerRetouche(id);
    else await enregistrerRetouche(id, brouillon, origine);
    fermerRetouche();
    toast(commeOrigine ? t('retoucheRetiree') : t('retoucheEnregistree'));
  };
  const revenirOrigine = async () => {
    await retirerRetouche(id);
    fermerRetouche();
    toast(t('retoucheRetiree'));
  };
  const quitterSansEnregistrer = () => {
    setConfirmerSortie(false);
    if (blocage.state === 'blocked') {
      sortieParNavigation.current = true;
      setRetoucher(false);
      setBrouillon(null);
      blocage.proceed();
    } else fermerRetouche();
  };
  const continuerRetouche = () => {
    setConfirmerSortie(false);
    if (blocage.state === 'blocked') blocage.reset();
  };
  const alias = tousAlias ? e.alias : e.alias.slice(0, 3);
  const statutDe = (r: Role) => progres?.find((p) => p.role === r)?.statut ?? 'decouvrir';
  const lienCorrection = `${DEPOT}/issues/new?${new URLSearchParams({
    title: `Correction : ${e.en} (${e.id})`,
    body: `Entrée : ${e.id}\nNom : ${e.en}${e.fr ? ` / ${e.fr}` : ''}\nVersion de la bibliothèque : ${__VERSION__}\nChamp concerné :\nCorrection proposée :\nSource :\n`,
  })}`;

  const partager = async () => {
    // Une figure personnelle se partage par son contenu : le lien l’emporte, l’identifiant et les dates restent ici.
    const url = figurePerso ? `${location.origin}${location.pathname}#/figure-partagee/${encoderFigure(figurePerso)}` : location.href;
    try {
      if (navigator.share) await navigator.share({ title: n, url });
      else {
        await navigator.clipboard.writeText(url);
        toast(t('lienCopie'));
      }
    } catch {
      /* partage annulé */
    }
  };
  const supprimer = async () => {
    if (!figurePerso) return;
    await db.figuresPerso.delete(figurePerso.id);
    aller('/bibliotheque?mes=1', { replace: true });
    toast(t('figureSupprimee'), {
      action: {
        label: t('annuler'),
        onClick: async () => {
          await db.figuresPerso.put(figurePerso);
          aller(`/fiche/${figurePerso.id}`);
        },
      },
    });
  };
  const basculerFavori = async () => {
    if (favori) {
      await db.favoris.delete(id);
      toast(t('favoriRetire'));
    } else {
      await db.favoris.put({ id, date: Date.now() });
      toast(t('favoriAjoute'));
    }
  };

  return (
    <article ref={articleRef} data-fiche>
      <EnTete
        avant={
          <nav className="flex flex-wrap items-center gap-2" aria-label={t('navBibliotheque')}>
            <Button variant="ghost" size="sm" onClick={() => (history.length > 1 ? aller(-1) : aller(lienBibliotheque(''), { state: { retour: true } }))}>
              <ArrowLeft aria-hidden="true" />
              {t('retour')}
            </Button>
            <div className="ml-auto flex gap-1">
              <Button variant="outline" size="icon-sm" disabled={!prec} onClick={() => prec && aller(`/fiche/${prec}`, { replace: true })} aria-label={t('precedente')}>
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon-sm" disabled={!suiv} onClick={() => suiv && aller(`/fiche/${suiv}`, { replace: true })} aria-label={t('suivante')}>
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </nav>
        }
        titre={n}
        intro={
          <>
            {e.numero && (
              <span className="block select-text text-sm text-muted-foreground tabular-nums">
                {t('numeroTypeId', { type: t(e.perso ? 'type_perso' : `type_${e.type}`), n: e.numero })} <span aria-hidden="true">·</span> <span className="font-mono text-xs">{e.id}</span>
              </span>
            )}
            {autre && <span className="block text-base text-foreground/80">{autre}</span>}
            {e.alias.length > 0 && (
              <span className="mt-1 block text-sm">
                {t('aussiAppelee')} : {alias.join(', ')}
                {e.alias.length > 3 && (
                  <button type="button" className="lien cible ml-1.5" aria-expanded={tousAlias} onClick={() => setTousAlias((v) => !v)}>
                    {tousAlias ? t('moinsDeNoms') : t('autresNomsN', { n: e.alias.length - 3 })}
                  </button>
                )}
              </span>
            )}
          </>
        }
      />

      <div className="mb-6 flex flex-col gap-3">
        <Etiquettes e={e} />
        {((estPosition && sortants.length > 0) || (e.suiteCles && e.suiteCles.length > 1)) && (
          <div className="flex flex-wrap gap-2">
            {estPosition && sortants.length > 0 && (
              <Button asChild>
                <Link to={`/atelier?depart=${encodeURIComponent(e.id)}`}>
                  <Play aria-hidden="true" />
                  {t('commencerIci')}
                </Link>
              </Button>
            )}
            {e.suiteCles && e.suiteCles.length > 1 && (
              <Button asChild>
                <Link to={`/lecteur/m:${e.id}`}>
                  <Repeat aria-hidden="true" />
                  {t('jouerEnBoucle')}
                </Link>
              </Button>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant={favori ? 'secondary' : 'outline'} size="sm" onClick={basculerFavori} aria-pressed={!!favori}>
            <Heart className={cn(favori && 'fill-current text-primary')} aria-hidden="true" />
            {t('favori')}
          </Button>
          <Button variant="outline" size="sm" onClick={partager}>
            <Share2 aria-hidden="true" />
            {t('partager')}
          </Button>
          {figurePerso && (
            <Button variant="outline" size="sm" asChild>
              <Link to={`/mes-figures/${figurePerso.id}`}>
                <Pencil aria-hidden="true" />
                {t('modifier')}
              </Link>
            </Button>
          )}
          {e.suiteCles && e.suiteCles.length > 1 && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={async () =>
                  aller(
                    `/atelier/${await creer(
                      nom(e),
                      e.suiteCles!.map((cle) => ({ cle, duree: DUREE_MACHINE })),
                    )}`,
                  )
                }
              >
                <CopyPlus aria-hidden="true" />
                {t('copierAtelier')}
              </Button>
            </>
          )}
          {estPosition && graphe?.noeuds.get(e.id)?.x !== undefined && (
            <Button variant="outline" size="sm" asChild>
              <Link to={`/carte?n=${encodeURIComponent(e.id)}`} aria-label={t('voirCarte')}>
                <Network aria-hidden="true" />
                {t('carte')}
              </Link>
            </Button>
          )}
        </div>
        <Avertissements e={e} />
      </div>

      {deuxVisuels && !enRetouche && (
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={visuel}
          onValueChange={(v) => v && setVisuel(v as 'illustration' | 'schema')}
          className="mb-3 sm:hidden"
          aria-label={t('affichage')}
        >
          <ToggleGroupItem value="illustration" className="px-3">
            {t('illustration')}
          </ToggleGroupItem>
          <ToggleGroupItem value="schema" className="px-3">
            {t('schema')}
          </ToggleGroupItem>
        </ToggleGroup>
      )}
      {/* Pendant la retouche, l’éditeur prend la place des visuels : le schéma et ses outils restent ensemble. */}
      {(e.picto || e.illustration || schemaLibre) && !enRetouche && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          {e.illustration && (
            <figure className={cn('overflow-hidden rounded-xl border bg-card', deuxVisuels && visuel !== 'illustration' && 'max-sm:hidden')}>
              <img
                src={`${import.meta.env.BASE_URL}illustrations/${e.illustration}`}
                alt={t('illustrationTexte', { nom: n })}
                className="aspect-square w-full object-cover"
                loading="lazy"
                width={768}
                height={768}
              />
              <figcaption className="flex items-center gap-1.5 border-t px-3 py-2 text-xs text-muted-foreground">
                <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                {retouche ? t('illustrationOrigine') : t('illustrationIA')}
              </figcaption>
            </figure>
          )}
          {(e.picto || schemaLibre) && (
            <figure className={cn('flex flex-col gap-3 rounded-xl border bg-card p-2 sm:p-4', deuxVisuels && visuel !== 'schema' && 'max-sm:hidden')}>
              {/* Le schéma occupe la hauteur libre, centré, quand l’illustration voisine est plus haute. */}
              <div className="flex flex-1 items-center justify-center">
                {e.picto || retouche ? (
                  <Picto id={e.id} nom={t('schemaTexte', { nom: n })} style="deux" miroir={miroir} className="w-full" />
                ) : (
                  <p className="py-10 text-center text-sm text-muted-foreground">{t('schemaVide')}</p>
                )}
              </div>
              <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm">
                {e.type === 'figure' ? (
                  <span className="flex flex-wrap gap-3">
                    <span className="flex items-center gap-1.5">
                      <span className="size-3 rounded-[3px] bg-[var(--schema-base)]" aria-hidden="true" />
                      {t('legendeBase')}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="size-3 rounded-[3px] bg-[var(--schema-voltige)]" aria-hidden="true" />
                      {t('legendeVoltige')}
                    </span>
                  </span>
                ) : (
                  <span>{t('schema')}</span>
                )}
                <span className="flex flex-wrap gap-1">
                  {(e.picto || retouche) && (
                    <Button variant="ghost" size="sm" aria-pressed={miroir} onClick={() => setMiroir((m) => !m)}>
                      <FlipHorizontal2 aria-hidden="true" />
                      {t('vueMiroir')}
                    </Button>
                  )}
                  {retouchable && (
                    <Button ref={boutonRetouche} variant="ghost" size="sm" aria-expanded={retoucher} aria-controls="retouche" onClick={() => setRetoucher((v) => !v)}>
                      <PenLine aria-hidden="true" />
                      {e.picto || retouche ? t('retoucherSchema') : t('dessinerSchema')}
                    </Button>
                  )}
                </span>
              </figcaption>
              {retouche && (
                <Badge variant="secondary" className="self-start">
                  {t('schemaRetouche')}
                </Badge>
              )}
            </figure>
          )}
        </div>
      )}

      {enRetouche && (
        <section id="retouche" data-sans-balayage className="mb-8" aria-labelledby="retouche-titre">
          <h2 id="retouche-titre" className="text-lg font-semibold">
            {t('retoucheTitre')}
          </h2>
          <p className="mt-1 mb-3 max-w-[70ch] text-sm text-muted-foreground">{t('retoucheIntro')}</p>
          <EditeurPose
            depart={departRetouche}
            gabarits={{}}
            onChange={setBrouillon}
            focusAuDebut
            actions={
              <>
                <Button onClick={enregistrer} disabled={!modifie}>
                  {t('enregistrer')}
                </Button>
                <Button variant="outline" onClick={() => (modifie ? setConfirmerSortie(true) : fermerRetouche())}>
                  {t('annulerSortie')}
                </Button>
                {retouche && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="ml-auto" aria-label={t('plusActions')}>
                        <Ellipsis aria-hidden="true" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={revenirOrigine}>
                        <RotateCcw aria-hidden="true" />
                        {t('revenirOrigine')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </>
            }
          />
        </section>
      )}
      <Dialog open={confirmerSortie || blocage.state === 'blocked'} onOpenChange={(o) => !o && continuerRetouche()}>
        <DialogContent
          className="sm:max-w-md"
          showCloseButton={false}
          onCloseAutoFocus={(ev) => {
            // Sortie confirmée : le bouton « Annuler » n’existe plus, le focus va au bouton « Retoucher le schéma ».
            if (retoucher) return;
            ev.preventDefault();
            if (sortieParNavigation.current) sortieParNavigation.current = false;
            else boutonRetouche.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t('quitterRetouche')}</DialogTitle>
            <DialogDescription>{t('quitterRetoucheTexte')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={continuerRetouche}>
              {t('continuerRetouche')}
            </Button>
            <Button variant="destructive" onClick={quitterSansEnregistrer}>
              {t('quitterSansEnregistrer')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {trajet && figDe && figVers && poseDe && poseVers && animable(poseDe, poseVers) && (
        <AnimationTransition de={poseDe} vers={poseVers} nom={n} nomDe={entreeDe(figDe) ? nom(entreeDe(figDe)!) : figDe} nomVers={entreeDe(figVers) ? nom(entreeDe(figVers)!) : figVers} />
      )}
      {trajet && figDe && figVers && (
        <figure className="mb-8 flex items-center justify-center gap-2 rounded-xl border bg-card p-4 sm:gap-6">
          {[figDe, figVers].map((fig, i) => {
            const x = entreeDe(fig);
            return (
              <div key={fig} className="contents">
                {i === 1 && <ArrowRight className="size-6 shrink-0 text-muted-foreground" aria-label={t('puis')} />}
                <Link to={`/fiche/${fig}`} className="flex w-2/5 max-w-48 flex-col items-center gap-2 rounded-lg p-1 text-center text-sm font-medium hover:bg-accent">
                  {x?.picto ? <Picto id={fig} nom="" style="deux" className="w-full" /> : <span className="aspect-square w-full rounded-lg bg-muted" aria-hidden="true" />}
                  {x ? nom(x) : fig}
                </Link>
              </div>
            );
          })}
        </figure>
      )}

      <Section titre={t('description')}>
        {e.perso && !b(e.description) ? <p className="text-muted-foreground">{t('sansDescription')}</p> : <p className={cn('max-w-[70ch]', e.perso && 'whitespace-pre-line')}>{b(e.description)}</p>}
        <p className="mt-3 max-w-[70ch] text-sm text-muted-foreground">{e.perso ? t('fichePerso') : e.statut === 'nom' ? t('ficheNomSeul') : e.complete ? t('ficheComplete') : t('ficheARelire')}</p>
        {e.niveau && <p className="mt-1 text-sm text-muted-foreground">{e.niveau.estime ? t('niveauEstimeNote') : t('niveauIndicatif')}</p>}
      </Section>

      {e.type === 'exercice' && (e.pour || e.dose || e.aDeux !== undefined) && (
        <Section titre={t('surLeTapis')}>
          <ul className="flex flex-col gap-1.5">
            {e.pour && <li>{t(`pour_${e.pour}` as Cle)}</li>}
            <li>{e.aDeux ? t('aDeux') : t('seul')}</li>
            {e.dose && (
              <li>
                <strong className="font-medium">{t('dosage')} :</strong> {b(e.dose)}
              </li>
            )}
          </ul>
        </Section>
      )}

      {e.perso && (['base', 'voltige', 'parade'] as const).some((r) => e.perso![r].length) && (
        <Section titre={t('consignesParRole')}>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_1fr] sm:gap-x-4">
            {(['base', 'voltige', 'parade'] as const)
              .filter((r) => e.perso![r].length)
              .map((r) => (
                <div key={r} className="contents">
                  <dt className="font-medium">{r === 'base' ? t('enBase') : r === 'voltige' ? t('enVoltige') : t('aLaParade')}</dt>
                  <dd>
                    <ul className="flex list-disc flex-col gap-1 pl-5">
                      {e.perso![r].map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
          </dl>
        </Section>
      )}

      {e.roles && (
        <Section titre={t('consignesParRole')}>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_1fr] sm:gap-x-4">
            {(['base', 'voltige', 'deux', 'parade'] as const)
              .filter((r) => e.roles![r])
              .map((r) => (
                <div key={r} className="contents">
                  <dt className="font-medium">{r === 'base' ? t('enBase') : r === 'voltige' ? t('enVoltige') : r === 'deux' ? t('aDeuxRole') : t('aLaParade')}</dt>
                  <dd>
                    <ul className="flex list-disc flex-col gap-1 pl-5">
                      {bl(e.roles![r]).map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
          </dl>
          <p className="mt-3 text-sm text-muted-foreground">{t('consignesARelire')}</p>
        </Section>
      )}
      <Liste titre={t('erreursCourantes')} items={bl(e.erreurs)} />

      {LISTES.map((k) => (
        <Liste key={k} titre={t(`liste_${k}` as Cle)} items={bl(e.listes?.[k])} />
      ))}

      {(e.position || e.pourQui) && (
        <Section titre={t('surLeTapis')}>
          <dl className="grid gap-2 sm:grid-cols-[auto_1fr] sm:gap-x-4">
            {e.position && (
              <>
                <dt className="font-medium">{t('position')}</dt>
                <dd>{b(e.position)}</dd>
              </>
            )}
            {e.pourQui && (
              <>
                <dt className="font-medium">{t('roles')}</dt>
                <dd>{b(e.pourQui)}</dd>
              </>
            )}
          </dl>
        </Section>
      )}

      {e.precautions && (
        <Section titre={t('precautions')}>
          <p className="max-w-[70ch] rounded-xl border bg-warning-soft p-4">{b(e.precautions)}</p>
        </Section>
      )}

      {e.figures && e.figures.length > 0 && (
        <Section titre={e.type === 'pratique' ? t('exemplesFigures') : t('figuresOuOnLaRetrouve')}>
          <ul className="flex flex-wrap gap-2">
            {e.figures.map((f, i) => {
              const fid = e.figuresIds?.[i];
              const fig = fid ? entreeDe(fid) : undefined;
              return (
                <li key={i}>
                  {fid ? (
                    <Link to={`/fiche/${fid}`} className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center rounded-md border px-3 text-sm hover:bg-accent">
                      {fig ? nom(fig) : f}
                    </Link>
                  ) : (
                    <span className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center rounded-md border border-dashed px-3 text-sm text-muted-foreground">{f}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {e.suite && e.suite.length > 0 && graphe && (
        <Section titre={t('suiteFigures')}>
          <ol className="flex flex-wrap items-center gap-2">
            {e.suite.map((s, i) => {
              const noeud = [...graphe.noeuds.values()].find((x) => x.nom === s);
              return (
                <li key={i} className="flex items-center gap-2">
                  {i > 0 && (
                    <span aria-hidden="true" className="text-muted-foreground">
                      →
                    </span>
                  )}
                  {noeud ? <NomPosition k={noeud.k} graphe={graphe} /> : <span>{s}</span>}
                </li>
              );
            })}
          </ol>
        </Section>
      )}

      {e.prerequisIds && e.prerequisIds.length > 0 && (
        <Section titre={t('prerequis')}>
          <ul className="flex flex-wrap gap-2">
            {e.prerequisIds.map((p) => {
              const x = entreeDe(p);
              return (
                <li key={p}>
                  <Link to={`/fiche/${p}`} className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center rounded-md border px-3 text-sm hover:bg-accent">
                    {x ? nom(x) : p}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {/* Même famille : la liste des familles n’est plus dans les filtres de la bibliothèque, on y arrive d’ici. */}
      {memeFamille.length > 0 && e.famille && (
        <Section
          titre={`${t('memeFamille')} · ${famille(e.famille)}`}
          actions={
            <Button asChild variant="outline" size="sm">
              <Link to={`/bibliotheque?fam=${encodeURIComponent(e.famille)}`}>
                {t('voirFamilleN', { n: tailleFamille })}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        >
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {memeFamille.map((x) => (
              <li key={x.id} className="flex min-w-0 flex-col">
                <CarteEntree e={x} vue="liste" compacte />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {graphe && <ListePassages titre={t('ouAllerEnsuite')} passages={sortants} cote="vers" graphe={graphe} />}
      {graphe && <ListePassages titre={t('dOuVenir')} passages={entrants} cote="de" graphe={graphe} />}
      {machines.length > 0 && (
        <Section titre={t('machinesIci')}>
          <ul className="flex flex-wrap gap-2">
            {machines.slice(0, 30).map((m) => {
              const x = entreeDe(m);
              return (
                <li key={m}>
                  <Link to={`/fiche/${m}`} className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center rounded-md border px-3 text-sm hover:bg-accent">
                    {x ? nom(x) : m}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {e.type === 'figure' && (
        <Section titre={t('maPratique')}>
          <div className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
            {(['base', 'voltige'] as Role[]).map((r) => (
              <div key={r} className="flex flex-col gap-1.5">
                <Label htmlFor={`statut-${r}`}>{r === 'base' ? t('enBase') : t('enVoltige')}</Label>
                <Select
                  value={statutDe(r)}
                  onValueChange={async (v) => {
                    await changerStatut(e.id, r, v as Statut);
                    toast(t('statutEnregistre'));
                  }}
                >
                  <SelectTrigger id={`statut-${r}`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUTS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {t(`statut_${s}` as Cle)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="note">{t('notes')}</Label>
              <Textarea
                id="note"
                value={texteNote ?? note?.texte ?? ''}
                onChange={(x) => setTexteNote(x.target.value)}
                onBlur={async () => {
                  if (texteNote === null) return;
                  if (texteNote.trim()) await db.notes.put({ id: e.id, texte: texteNote, date: Date.now() });
                  else await db.notes.delete(e.id);
                }}
                aria-describedby="note-aide"
                rows={3}
              />
              <p id="note-aide" className="text-sm text-muted-foreground">
                {t('notesAide')}
              </p>
            </div>
          </div>
        </Section>
      )}

      {e.type === 'figure' && (
        <Section titre={t('mesVideos')}>
          <MediasLies cible={e.id} />
        </Section>
      )}

      {(!e.perso || e.sources.length > 0) && (
        <Section titre={t('sources')}>
          {e.vueEnPratique && <p className="text-sm text-muted-foreground">{t('vueEnPratique')}</p>}
          <ul className="flex flex-col gap-1.5">
            {e.sources.map((u) => (
              <li key={u} className="flex min-w-0 flex-wrap items-center gap-x-2">
                <a href={u} rel="noopener noreferrer" target="_blank" className="lien cible inline-flex max-w-full items-center gap-1 break-all">
                  {new URL(u).hostname.replace(/^www\./, '')}
                  <span className="truncate text-muted-foreground no-underline">{decodeURIComponent(new URL(u).pathname).slice(0, 60)}</span>
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
                {e.sourcesMortes?.includes(u) && <SourceARemplacer />}
              </li>
            ))}
            {e.video && (
              <li className="flex flex-wrap items-center gap-x-2">
                <a href={e.video} rel="noopener noreferrer" target="_blank" className="lien cible inline-flex items-center gap-1">
                  {t('video')}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
                {e.videoMorte && <SourceARemplacer />}
              </li>
            )}
          </ul>
          {!e.perso && (
            <a
              href={lienCorrection}
              rel="noopener noreferrer"
              target="_blank"
              className="cible mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-2 hover:underline"
              lang={langue}
            >
              <Flag className="size-4" aria-hidden="true" />
              {t('proposerCorrection')}
            </a>
          )}
        </Section>
      )}

      {figurePerso && (
        <div className="mt-8 border-t pt-6">
          <Button variant="outline" onClick={supprimer}>
            <Trash2 aria-hidden="true" />
            {t('supprimerFigure')}
          </Button>
        </div>
      )}
    </article>
  );
}

/** Mention d’un lien que le contrôle hebdomadaire a trouvé mort (spec 024) : l’entrée reste affichée. */
function SourceARemplacer() {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-1 rounded-[12px] border border-dashed px-2 py-0.5 text-xs text-muted-foreground">
      <Unlink className="size-3" aria-hidden="true" />
      {t('sourceARemplacer')}
    </span>
  );
}
