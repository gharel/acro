// Fiche d’une entrée (spec 005) : noms, schéma, description, sécurité, transitions, ma pratique, sources.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, ChevronLeft, ChevronRight, CopyPlus, ExternalLink, FlipHorizontal2, Flag, Heart, Network, Pencil, Play, Repeat, Share2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Avertissements } from '@/components/Avertissements';
import { MediasLies } from '@/components/Medias';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { Etiquettes } from '@/components/Etiquettes';
import { Picto } from '@/components/Picto';
import { useI18n } from '@/i18n';
import { chargerEntree, entree as entreeDe, useCharge, useGraphe, useGroupes, type CleListe } from '@/data';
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
            <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
              <NomPosition k={cote === 'vers' ? p.vers : p.de} graphe={graphe} className="font-medium" />
              <Badge variant="outline">{t(`passage_${p.type}` as Cle)}</Badge>
              {ref && (
                <Link to={`/fiche/${ref.id}`} className="text-sm text-muted-foreground underline-offset-2 hover:underline">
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

export default function Fiche() {
  const { id = '' } = useParams();
  const { t, b, bl, nom, autreNom, langue } = useI18n();
  const aller = useNavigate();
  const e = useCharge(() => chargerEntree(id), [id]);
  const graphe = useGraphe();
  // Figures et mouvements chargés pour nommer les positions, les prérequis et les passages.
  const voisins = useGroupes(['figures', 'mouvements']);
  const [miroir, setMiroir] = useState(false);
  const favori = useLiveQuery(() => db.favoris.get(id), [id]);
  const progres = useLiveQuery(() => db.progression.where('figure').equals(id).toArray(), [id]);
  const note = useLiveQuery(() => db.notes.get(id), [id]);
  // Figure personnelle telle qu’enregistrée : sert au lien de partage et à la suppression.
  const figurePerso = useLiveQuery(async () => (estPerso(id) ? ((await db.figuresPerso.get(id)) ?? null) : null), [id]);
  const [texteNote, setTexteNote] = useState<string | null>(null);
  const toucher = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setTexteNote(null);
    window.scrollTo(0, 0);
  }, [id]);

  // Précédente et suivante dans la dernière liste filtrée de la bibliothèque.
  const [prec, suiv] = useMemo(() => {
    try {
      const l: string[] = JSON.parse(sessionStorage.getItem('acro:liste') ?? '[]');
      const i = l.indexOf(id);
      return i < 0 ? [null, null] : [l[i - 1] ?? null, l[i + 1] ?? null];
    } catch {
      return [null, null];
    }
  }, [id]);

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
    <article
      onTouchStart={(ev) => (toucher.current = { x: ev.touches[0].clientX, y: ev.touches[0].clientY })}
      onTouchEnd={(ev) => {
        const d = toucher.current;
        toucher.current = null;
        if (!d) return;
        const dx = ev.changedTouches[0].clientX - d.x;
        const dy = ev.changedTouches[0].clientY - d.y;
        if (Math.abs(dx) > 90 && Math.abs(dy) < 50) {
          const cible = dx < 0 ? suiv : prec;
          if (cible) aller(`/fiche/${cible}`);
        }
      }}
    >
      <EnTete
        avant={
          <nav className="flex flex-wrap items-center gap-2" aria-label={t('navBibliotheque')}>
            <Button variant="ghost" size="sm" onClick={() => (history.length > 1 ? aller(-1) : aller('/bibliotheque'))}>
              <ArrowLeft aria-hidden="true" />
              {t('retour')}
            </Button>
            <div className="ml-auto flex gap-1">
              <Button variant="outline" size="icon-sm" disabled={!prec} onClick={() => prec && aller(`/fiche/${prec}`)} aria-label={t('precedente')}>
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon-sm" disabled={!suiv} onClick={() => suiv && aller(`/fiche/${suiv}`)} aria-label={t('suivante')}>
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </nav>
        }
        titre={n}
        intro={
          <>
            {autre && <span className="block text-base text-foreground/80">{autre}</span>}
            {e.alias.length > 0 && (
              <span className="mt-1 block text-sm">
                {t('aussiAppelee')} : {e.alias.slice(0, 8).join(', ')}
              </span>
            )}
          </>
        }
      />

      <div className="mb-6 flex flex-col gap-3">
        <Etiquettes e={e} />
        <div className="flex flex-wrap gap-2">
          <Button variant={favori ? 'secondary' : 'outline'} size="sm" onClick={basculerFavori} aria-pressed={!!favori}>
            <Heart className={cn(favori && 'fill-current text-primary')} aria-hidden="true" />
            {favori ? t('retirerFavori') : t('ajouterFavori')}
          </Button>
          <Button variant="outline" size="sm" onClick={partager}>
            <Share2 aria-hidden="true" />
            {t('partager')}
          </Button>
          {figurePerso && (
            <>
              <Button variant="outline" size="sm" asChild>
                <Link to={`/mes-figures/${figurePerso.id}`}>
                  <Pencil aria-hidden="true" />
                  {t('modifier')}
                </Link>
              </Button>
              <Button variant="outline" size="sm" onClick={supprimer}>
                <Trash2 aria-hidden="true" />
                {t('supprimer')}
              </Button>
            </>
          )}
          {estPosition && sortants.length > 0 && (
            <Button variant="outline" size="sm" asChild>
              <Link to={`/atelier?depart=${encodeURIComponent(e.id)}`}>
                <Play aria-hidden="true" />
                {t('commencerIci')}
              </Link>
            </Button>
          )}
          {e.suiteCles && e.suiteCles.length > 1 && (
            <>
              <Button size="sm" asChild>
                <Link to={`/lecteur/m:${e.id}`}>
                  <Repeat aria-hidden="true" />
                  {t('jouerEnBoucle')}
                </Link>
              </Button>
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
              <Link to={`/carte?n=${encodeURIComponent(e.id)}`}>
                <Network aria-hidden="true" />
                {t('voirCarte')}
              </Link>
            </Button>
          )}
        </div>
        <Avertissements e={e} />
      </div>

      {(e.picto || e.illustration) && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          {e.illustration && (
            <figure className="overflow-hidden rounded-xl border bg-card">
              <img
                src={`${import.meta.env.BASE_URL}illustrations/${e.illustration}`}
                alt={t('illustrationTexte', { nom: n })}
                className="aspect-square w-full object-cover"
                loading="lazy"
                width={768}
                height={768}
              />
            </figure>
          )}
          {e.picto && (
            <figure className="flex flex-col gap-3 rounded-xl border bg-card p-4">
              <Picto id={e.id} nom={t('schemaTexte', { nom: n })} style="deux" miroir={miroir} className="mx-auto w-full max-w-80" />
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
                <Button variant="ghost" size="sm" aria-pressed={miroir} onClick={() => setMiroir((m) => !m)}>
                  <FlipHorizontal2 aria-hidden="true" />
                  {t('vueMiroir')}
                </Button>
              </figcaption>
            </figure>
          )}
        </div>
      )}

      <Section titre={t('description')}>
        {e.perso && !b(e.description) ? <p className="text-muted-foreground">{t('sansDescription')}</p> : <p className={cn('max-w-[70ch]', e.perso && 'whitespace-pre-line')}>{b(e.description)}</p>}
        <p className="mt-3 max-w-[70ch] text-sm text-muted-foreground">{e.perso ? t('fichePerso') : e.statut === 'nom' ? t('ficheNomSeul') : t('ficheARelire')}</p>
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
                    <Link to={`/fiche/${fid}`} className="inline-flex min-h-9 items-center rounded-md border px-3 text-sm hover:bg-accent">
                      {fig ? nom(fig) : f}
                    </Link>
                  ) : (
                    <span className="inline-flex min-h-9 items-center rounded-md border border-dashed px-3 text-sm text-muted-foreground">{f}</span>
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
                  <Link to={`/fiche/${p}`} className="inline-flex min-h-9 items-center rounded-md border px-3 text-sm hover:bg-accent">
                    {x ? nom(x) : p}
                  </Link>
                </li>
              );
            })}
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
                  <Link to={`/fiche/${m}`} className="inline-flex min-h-9 items-center rounded-md border px-3 text-sm hover:bg-accent">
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
          <ul className="flex flex-col gap-1.5">
            {e.sources.map((u) => (
              <li key={u} className="min-w-0">
                <a href={u} rel="noopener noreferrer" target="_blank" className="lien inline-flex max-w-full items-center gap-1 break-all">
                  {new URL(u).hostname.replace(/^www\./, '')}
                  <span className="truncate text-muted-foreground no-underline">{decodeURIComponent(new URL(u).pathname).slice(0, 60)}</span>
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
            {e.video && (
              <li>
                <a href={e.video} rel="noopener noreferrer" target="_blank" className="lien inline-flex items-center gap-1">
                  {t('video')}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </li>
            )}
          </ul>
          {!e.perso && (
            <a
              href={lienCorrection}
              rel="noopener noreferrer"
              target="_blank"
              className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-2 hover:underline"
              lang={langue}
            >
              <Flag className="size-4" aria-hidden="true" />
              {t('proposerCorrection')}
            </a>
          )}
        </Section>
      )}
    </article>
  );
}
