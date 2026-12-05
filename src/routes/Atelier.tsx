// Atelier (spec 010) : on part d’une position, on n’ajoute que des positions atteignables par une transition
// connue (ou toute position, signalée), on contrôle, on comble les trous, on partage par lien et QR code.
import { maintenant } from '@/lib/utils';
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent, type Modifier } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import QRCode from 'qrcode';
import { ArrowDown, ArrowUp, CircleCheck, EllipsisVertical, GripVertical, Play, Share2, Trash2, TriangleAlert, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { MediasLies } from '@/components/Medias';
import { useI18n } from '@/i18n';
import { useGraphe, useGroupes } from '@/data';
import { db, type Etape } from '@/db/db';
import { creer, ficheEtape, libelleEtape } from '@/lib/enchainements';
import { encoder } from '@/lib/partage';
import { plat, rang } from '@/lib/texte';
import type { Cle } from '@/i18n/fr';
import { cn } from '@/lib/utils';

/** Déplacement vertical seulement : une liste d’étapes ne se range que de haut en bas. */
const vertical: Modifier = ({ transform }) => ({ ...transform, x: 0 });

/** Étape déplaçable (spec 010) : poignée à la souris, au doigt et au clavier ; les flèches restent pour qui préfère. */
function EtapeTriable({ id, libelle, children }: { id: string; libelle: string; children: (poignee: ReactNode) => ReactNode }) {
  const { t } = useI18n();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  };
  const poignee = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label={t('deplacerEtape', { nom: libelle })}
      className="-ml-1 grid size-9 shrink-0 cursor-grab pointer-coarse:size-11 touch-none place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
    >
      <GripVertical className="size-4" aria-hidden="true" />
    </button>
  );
  return (
    <li ref={setNodeRef} style={style} className={cn('relative flex flex-col gap-2', isDragging && 'z-10 opacity-90 [&>div:last-child]:shadow-lg')}>
      {children(poignee)}
    </li>
  );
}

export default function Atelier() {
  const { id: idParam } = useParams();
  const [params] = useSearchParams();
  const { t, nom } = useI18n();
  const aller = useNavigate();
  const graphe = useGraphe();
  const tout = useGroupes(['figures', 'mouvements', 'exercices', 'bases']);
  const [id, setId] = useState<string | null>(idParam ?? null);
  const [titre, setTitre] = useState('');
  const [etapes, setEtapes] = useState<Etape[]>([]);
  const [charge, setCharge] = useState(!idParam);
  const [q, setQ] = useState('');
  const [partage, setPartage] = useState<{ url: string; qr: string } | null>(null);
  const capteurs = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    if (!idParam) {
      const depart = params.get('depart');
      if (depart) setEtapes([{ cle: depart, duree: 20 }]);
      setTitre(t('nomParDefaut'));
      return;
    }
    db.enchainements.get(idParam).then((e) => {
      if (e) {
        setTitre(e.nom);
        setEtapes(e.etapes);
      }
      setCharge(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idParam]);

  // Enregistrement au fil de l’eau : créé à la première étape, mis à jour ensuite.
  const enregistrer = async (nouvellesEtapes: Etape[], nouveauTitre = titre) => {
    setEtapes(nouvellesEtapes);
    if (id)
      await db.enchainements.update(id, {
        nom: nouveauTitre,
        etapes: nouvellesEtapes,
        modifie: maintenant(),
      });
    else if (nouvellesEtapes.length) {
      const nid = await creer(nouveauTitre || t('nomParDefaut'), nouvellesEtapes);
      setId(nid);
      aller(`/atelier/${nid}`, { replace: true });
    }
  };

  const derniere = etapes[etapes.length - 1]?.cle;
  const suivants = useMemo(() => (graphe && derniere ? graphe.depuis(derniere) : []), [graphe, derniere]);
  const enGraphe = (k: string) => !!graphe?.noeuds.has(k);
  const trous = useMemo(() => {
    if (!graphe) return [];
    return etapes.map((_, i) => i).filter((i) => i > 0 && enGraphe(etapes[i - 1].cle) && enGraphe(etapes[i].cle) && !graphe.relies(etapes[i - 1].cle, etapes[i].cle));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graphe, etapes]);

  // Recherche de positions : celles du graphe et toutes les entrées de la bibliothèque qu’on peut pratiquer.
  const candidats = useMemo(() => {
    const qp = plat(q);
    if (!graphe || !tout || qp.length < 2) return [];
    const vus = new Set<string>();
    // Même recherche que la bibliothèque (français et anglais, fautes de frappe), classée par pertinence.
    const r: { cle: string; libelle: string; type: string; rang: number }[] = [];
    for (const n of graphe.noeuds.values()) {
      const lib = libelleEtape(n.k, nom, graphe);
      const fiche = n.fig ? tout.find((e) => e.id === n.fig) : undefined;
      const x = fiche ? rang(fiche._c, qp) : plat(lib).includes(qp) || plat(n.nom).includes(qp) ? 4 : null;
      if (x !== null) {
        r.push({ cle: n.k, libelle: lib, type: n.fig ? 'type_figure' : 'passage_transition', rang: x });
        vus.add(n.k);
        if (n.fig) vus.add(n.fig);
      }
    }
    for (const e of tout) {
      if (vus.has(e.id) || !['figure', 'exercice', 'massage', 'machine', 'forme'].includes(e.type)) continue;
      const x = rang(e._c, qp);
      if (x !== null) r.push({ cle: e.id, libelle: nom(e), type: `type_${e.type}`, rang: x });
    }
    r.sort((a, c) => a.rang - c.rang || a.libelle.localeCompare(c.libelle, 'fr'));
    return r.slice(0, 20);
  }, [q, graphe, tout, nom]);

  const ajouter = (cle: string) => {
    enregistrer([...etapes, { cle, duree: 20 }]);
    setQ('');
    toast(t('etapeAjoutee', { nom: libelleEtape(cle, nom, graphe) }));
  };
  const deplacer = (i: number, d: -1 | 1) => {
    const l = [...etapes];
    [l[i], l[i + d]] = [l[i + d], l[i]];
    enregistrer(l);
  };
  const deposer = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) enregistrer(arrayMove(etapes, Number(active.id), Number(over.id)));
  };
  // Annonces du glisser-déposer pour les lecteurs d’écran, dans la langue de l’appli.
  const nomDe = (id: string | number) => libelleEtape(etapes[Number(id)]?.cle ?? '', nom, graphe);
  const annonces = {
    onDragStart: ({ active }: { active: { id: string | number } }) =>
      t('annonceSaisie', {
        nom: nomDe(active.id),
        i: Number(active.id) + 1,
        n: etapes.length,
      }),
    onDragOver: ({ active, over }: { active: { id: string | number }; over: { id: string | number } | null }) =>
      over
        ? t('annonceDeplacee', {
            nom: nomDe(active.id),
            i: Number(over.id) + 1,
            n: etapes.length,
          })
        : undefined,
    onDragEnd: ({ active, over }: { active: { id: string | number }; over: { id: string | number } | null }) =>
      over
        ? t('annoncePosee', {
            nom: nomDe(active.id),
            i: Number(over.id) + 1,
            n: etapes.length,
          })
        : undefined,
    onDragCancel: ({ active }: { active: { id: string | number } }) => t('annonceAnnulee', { nom: nomDe(active.id) }),
  };
  const combler = (i: number) => {
    const ch = graphe?.chemin(etapes[i - 1].cle, etapes[i].cle);
    if (!ch) return toast(t('comblerImpossible'));
    const l = [...etapes];
    l.splice(i, 0, ...ch.slice(1, -1).map((cle) => ({ cle, duree: etapes[i].duree })));
    enregistrer(l);
  };
  const partager = async () => {
    const url = `${location.origin}${import.meta.env.BASE_URL}#/partage/${encoder(titre, etapes)}`;
    const qr = await QRCode.toDataURL(url, {
      margin: 1,
      width: 320,
      errorCorrectionLevel: 'L',
    });
    setPartage({ url, qr });
    try {
      await navigator.clipboard.writeText(url);
      toast(t('lienCopie'));
    } catch {
      /* copie refusée : le lien reste affiché */
    }
  };

  if (!charge || !graphe || !tout) return <Chargement />;

  return (
    <>
      <EnTete titre={t('atelierTitre')} />
      <div className="mb-6 flex flex-col gap-1.5">
        <Label htmlFor="nom-enchainement">{t('nomEnchainement')}</Label>
        <Input id="nom-enchainement" value={titre} maxLength={120} onChange={(e) => setTitre(e.target.value)} onBlur={() => id && enregistrer(etapes, titre)} />
      </div>

      <Section
        titre={t('etapesTitre')}
        actions={
          etapes.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {id && (
                <Button size="sm" asChild>
                  <Link to={`/lecteur/${id}`}>
                    <Play aria-hidden="true" />
                    {t('lancerLecteur')}
                  </Link>
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={partager}>
                <Share2 aria-hidden="true" />
                {t('partager')}
              </Button>
            </div>
          )
        }
      >
        {etapes.length === 0 ? (
          <p className="text-muted-foreground">{t('choisirDepart')}</p>
        ) : (
          <>
            <DndContext
              sensors={capteurs}
              collisionDetection={closestCenter}
              modifiers={[vertical]}
              onDragEnd={deposer}
              accessibility={{
                announcements: annonces,
                screenReaderInstructions: {
                  draggable: t('instructionsGlisser'),
                },
              }}
            >
              <SortableContext items={etapes.map((_, i) => String(i))} strategy={verticalListSortingStrategy}>
                <ol className="flex flex-col gap-2">
                  {etapes.map((x, i) => {
                    const fiche = ficheEtape(x.cle, graphe);
                    const lib = libelleEtape(x.cle, nom, graphe);
                    return (
                      <EtapeTriable key={`${x.cle}-${i}`} id={String(i)} libelle={lib}>
                        {(poignee) => (
                          <>
                            {trous.includes(i) && (
                              <div className="flex flex-wrap items-center gap-2 rounded-md bg-warning-soft px-3 py-2 text-sm">
                                <TriangleAlert className="size-4" aria-hidden="true" />
                                <span className="flex-1">
                                  {t('trouEntre', {
                                    a: libelleEtape(etapes[i - 1].cle, nom, graphe),
                                    b: lib,
                                  })}
                                </span>
                                <Button size="sm" variant="outline" onClick={() => combler(i)}>
                                  <Wand2 aria-hidden="true" />
                                  {t('combler')}
                                </Button>
                              </div>
                            )}
                            <div className="flex items-center gap-1.5 rounded-xl border bg-card p-2 sm:gap-2 sm:p-3">
                              {poignee}
                              <span className="chiffres w-5 shrink-0 text-right text-sm text-muted-foreground">{i + 1}</span>
                              <div className="min-w-0 flex-1 hyphens-auto">
                                {fiche ? (
                                  <Link to={`/fiche/${fiche}`} className="font-medium break-words underline-offset-2 hover:underline">
                                    {lib}
                                  </Link>
                                ) : (
                                  <span className="font-medium break-words">{lib}</span>
                                )}
                              </div>
                              <Label className="flex shrink-0 items-center gap-1 text-sm font-normal">
                                <span className="sr-only">
                                  {t('dureeSecondes')} · {lib}
                                </span>
                                <Input
                                  type="number"
                                  inputMode="numeric"
                                  min={0}
                                  max={600}
                                  value={x.duree}
                                  onChange={(e) =>
                                    enregistrer(
                                      etapes.map((y, j) =>
                                        j === i
                                          ? {
                                              ...y,
                                              duree: Math.max(0, Math.min(600, Number(e.target.value) || 0)),
                                            }
                                          : y,
                                      ),
                                    )
                                  }
                                  className="w-16 px-2 sm:w-20"
                                />
                                <span aria-hidden="true">s</span>
                              </Label>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button size="icon-sm" variant="ghost" className="shrink-0" aria-label={t('actionsEtape', { nom: lib })}>
                                    <EllipsisVertical aria-hidden="true" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem disabled={i === 0} onSelect={() => deplacer(i, -1)}>
                                    <ArrowUp aria-hidden="true" />
                                    {t('monter')}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem disabled={i === etapes.length - 1} onSelect={() => deplacer(i, 1)}>
                                    <ArrowDown aria-hidden="true" />
                                    {t('descendre')}
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem variant="destructive" onSelect={() => enregistrer(etapes.filter((_, j) => j !== i))}>
                                    <Trash2 aria-hidden="true" />
                                    {t('retirer')}
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </>
                        )}
                      </EtapeTriable>
                    );
                  })}
                </ol>
              </SortableContext>
            </DndContext>
            <p role="status" className="mt-3 flex items-center gap-2 text-sm">
              {trous.length === 0 ? (
                <>
                  <CircleCheck className="size-4 text-success" aria-hidden="true" />
                  {t('valide')}
                </>
              ) : (
                <>
                  <TriangleAlert className="size-4 text-warning" aria-hidden="true" />
                  {t('trous', { n: trous.length })}
                </>
              )}
            </p>
          </>
        )}
      </Section>

      <Section titre={t('ajouterEtape')}>
        {derniere && (
          <div className="mb-4">
            <h3 className="mb-2 text-base font-semibold">{t('atteignables', { nom: libelleEtape(derniere, nom, graphe) })}</h3>
            {suivants.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('aucuneSortie')}</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {[...new Map(suivants.map((p) => [p.vers, p])).values()].map((p) => (
                  <li key={p.vers}>
                    <Button variant="outline" size="sm" className="h-auto min-h-9 pointer-coarse:min-h-11 py-1.5 whitespace-normal" onClick={() => ajouter(p.vers)}>
                      {libelleEtape(p.vers, nom, graphe)}
                      <Badge variant="secondary">{t(`passage_${p.type}` as Cle)}</Badge>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="chercher-position">{etapes.length ? t('toutesPositions') : t('depart')}</Label>
          <Input id="chercher-position" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('chercherPosition')} />
        </div>
        {candidats.length > 0 && (
          <ul className="mt-2 flex flex-col divide-y rounded-xl border">
            {candidats.map((c) => (
              <li key={c.cle}>
                <button type="button" onClick={() => ajouter(c.cle)} className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-accent">
                  <span className="font-medium">{c.libelle}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{t(c.type as Cle)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {id && (
        <Section titre={t('mesVideos')}>
          <MediasLies cible={`e:${id}`} />
        </Section>
      )}

      <Dialog open={!!partage} onOpenChange={(o) => !o && setPartage(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('partager')}</DialogTitle>
            <DialogDescription>{t('confPartageTexte')}</DialogDescription>
          </DialogHeader>
          {partage && (
            <div className="flex flex-col items-center gap-3">
              <img src={partage.qr} alt={t('qrTexte')} width={240} height={240} className="rounded-md bg-white p-2" />
              <Input readOnly value={partage.url} onFocus={(e) => e.target.select()} aria-label={t('copierLien')} />
              <Button
                variant="outline"
                onClick={async () => {
                  await navigator.clipboard.writeText(partage.url);
                  toast(t('lienCopie'));
                }}
              >
                {t('copierLien')}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
