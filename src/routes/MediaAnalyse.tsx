// Lecteur d’analyse (spec 015) : ralenti, image par image, miroir, boucle A-B, zoom, plein écran, marqueurs.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, ChevronLeft, ChevronRight, Columns2, FlipHorizontal2, Maximize, Pause, Play, Repeat, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { useUrlBlob } from '@/components/Medias';
import { useI18n } from '@/i18n';
import { entree, useGroupes } from '@/data';
import { db, type Media } from '@/db/db';
import { bouclerAB, imageVoisine, tailleLisible, VITESSES, ZOOMS } from '@/lib/medias';
import { cn } from '@/lib/utils';
import Introuvable from './Introuvable';

const temps = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

/** Lien de retour vers ce à quoi le média est rattaché. */
function retour(cible: string): string {
  if (cible.startsWith('e:')) return `/atelier/${cible.slice(2)}`;
  if (cible.startsWith('s:')) return '/journal';
  return `/fiche/${cible}`;
}

export default function MediaAnalyse() {
  const { id = '' } = useParams();
  const m = useLiveQuery(() => db.medias.get(id).then((x) => x ?? null), [id]);
  if (m === undefined) return <Chargement />;
  if (m === null) return <Introuvable />;
  return <Analyse media={m} />;
}

function Analyse({ media }: { media: Media }) {
  const { t, langue, date, nom } = useI18n();
  const aller = useNavigate();
  useGroupes(['figures']);
  const url = useUrlBlob(media.blob);
  const video = useRef<HTMLVideoElement>(null);
  const cadre = useRef<HTMLDivElement>(null);
  const [vitesse, setVitesse] = useState(1);
  const [miroir, setMiroir] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [t0, setT0] = useState(0);
  const [lecture, setLecture] = useState(false);
  const [note, setNote] = useState('');
  const estVideo = media.type.startsWith('video/');
  const [dureeLue, setDureeLue] = useState(0);
  const duree = media.duree ?? dureeLue;
  const rattache = media.cible.startsWith('fig-') ? entree(media.cible) : undefined;

  useEffect(() => {
    if (video.current) video.current.playbackRate = vitesse;
  }, [vitesse]);
  // Boucle A-B surveillée à chaque image affichée quand le navigateur le permet, sinon à chaque mise à jour du temps.
  useEffect(() => {
    const v = video.current;
    if (!v || !estVideo) return;
    let poignee = 0;
    const verifier = () => {
      const suivant = bouclerAB(v.currentTime, a, b);
      if (suivant !== v.currentTime) v.currentTime = suivant;
      setT0(v.currentTime);
      if ('requestVideoFrameCallback' in v) poignee = v.requestVideoFrameCallback(verifier);
    };
    if ('requestVideoFrameCallback' in v) poignee = v.requestVideoFrameCallback(verifier);
    v.addEventListener('timeupdate', verifier);
    return () => {
      v.removeEventListener('timeupdate', verifier);
      if ('cancelVideoFrameCallback' in v) v.cancelVideoFrameCallback(poignee);
    };
  }, [a, b, estVideo, url]);

  const basculer = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => undefined);
    else v.pause();
  };
  const image = (sens: 1 | -1) => {
    const v = video.current;
    if (!v) return;
    v.pause();
    v.currentTime = imageVoisine(v.currentTime, sens, v.duration || duree);
  };
  const enregistrer = (x: Partial<Media>) => db.medias.update(media.id, x);
  const supprimer = async () => {
    await db.medias.delete(media.id);
    toast(t('mediaSupprime'), { action: { label: t('annuler'), onClick: () => db.medias.put(media) } });
    aller(retour(media.cible), { replace: true });
  };
  const ajouterMarqueur = () => {
    const v = video.current;
    if (!v || !note.trim()) return;
    const marqueurs = [...(media.marqueurs ?? []), { t: Math.round(v.currentTime * 30) / 30, note: note.trim() }].sort((x, y) => x.t - y.t);
    enregistrer({ marqueurs });
    setNote('');
  };

  return (
    <>
      <EnTete
        titre={media.nom}
        intro={`${date(media.date)} · ${tailleLisible(media.taille, langue)}${media.duree ? ` · ${Math.round(media.duree)} s` : ''}`}
        avant={
          <Button asChild variant="ghost" size="sm" className="self-start">
            <Link to={retour(media.cible)}>
              <ArrowLeft aria-hidden="true" />
              {rattache ? nom(rattache) : t('retour')}
            </Link>
          </Button>
        }
        actions={
          <>
            <Button variant={media.reference ? 'default' : 'outline'} aria-pressed={!!media.reference} onClick={() => enregistrer({ reference: !media.reference })}>
              <Star aria-hidden="true" />
              {t('reference')}
            </Button>
            {estVideo && (
              <Button asChild variant="outline">
                <Link to={`/medias/comparer?a=${media.id}`}>
                  <Columns2 aria-hidden="true" />
                  {t('comparer')}
                </Link>
              </Button>
            )}
            <Button variant="ghost" onClick={supprimer} aria-label={t('supprimerMedia', { nom: media.nom })}>
              <Trash2 aria-hidden="true" />
            </Button>
          </>
        }
      />

      <div ref={cadre} className="mb-3 overflow-hidden rounded-xl border bg-black">
        <div className="flex max-h-[70dvh] items-center justify-center overflow-auto">
          {url &&
            (estVideo ? (
              <video
                ref={video}
                src={url}
                playsInline
                preload="auto"
                onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDureeLue(e.currentTarget.duration)}
                onPlay={() => setLecture(true)}
                onPause={() => setLecture(false)}
                onClick={basculer}
                className="max-h-[70dvh] w-full origin-center object-contain"
                style={{ transform: `scale(${zoom}) scaleX(${miroir ? -1 : 1})` }}
                aria-label={media.nom}
              />
            ) : (
              <img src={url} alt={media.nom} className="max-h-[70dvh] w-full object-contain" style={{ transform: `scale(${zoom}) scaleX(${miroir ? -1 : 1})` }} />
            ))}
        </div>
      </div>

      {estVideo && (
        <>
          <input
            type="range"
            min={0}
            max={duree || 0}
            step={1 / 30}
            value={t0}
            onChange={(e) => {
              if (video.current) video.current.currentTime = Number(e.target.value);
              setT0(Number(e.target.value));
            }}
            aria-label={t('position')}
            aria-valuetext={temps(t0)}
            className="mb-2 w-full accent-primary"
          />
          <p className="chiffres mb-3 text-sm text-muted-foreground">
            {temps(t0)} / {temps(duree)}
            {a !== null && ` · A ${temps(a)}`}
            {b !== null && ` · B ${temps(b)}`}
          </p>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => image(-1)} aria-label={t('imagePrecedente')}>
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Button size="icon" onClick={basculer} aria-label={lecture ? t('pause') : t('lire')}>
              {lecture ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            </Button>
            <Button variant="outline" size="icon" onClick={() => image(1)} aria-label={t('imageSuivante')}>
              <ChevronRight aria-hidden="true" />
            </Button>
            <ToggleGroup type="single" variant="outline" value={String(vitesse)} onValueChange={(v) => v && setVitesse(Number(v))} aria-label={t('vitesseLecture')}>
              {VITESSES.map((x) => (
                <ToggleGroupItem key={x} value={String(x)} aria-label={t('vitesseN', { n: x })}>
                  {x}×
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setA(video.current?.currentTime ?? 0)}>
              {t('pointA')}
            </Button>
            <Button variant="outline" onClick={() => setB(video.current?.currentTime ?? 0)}>
              {t('pointB')}
            </Button>
            {(a !== null || b !== null) && (
              <Button
                variant="ghost"
                onClick={() => {
                  setA(null);
                  setB(null);
                }}
              >
                <Repeat aria-hidden="true" />
                {t('sansBoucle')}
              </Button>
            )}
            {a !== null && b !== null && b <= a && <span className="text-sm text-muted-foreground">{t('boucleBApresA')}</span>}
          </div>
        </>
      )}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Button variant={miroir ? 'default' : 'outline'} aria-pressed={miroir} onClick={() => setMiroir((x) => !x)}>
          <FlipHorizontal2 aria-hidden="true" />
          {t('miroir')}
        </Button>
        <ToggleGroup type="single" variant="outline" value={String(zoom)} onValueChange={(v) => v && setZoom(Number(v))} aria-label={t('zoom')}>
          {ZOOMS.map((x) => (
            <ToggleGroupItem key={x} value={String(x)} aria-label={t('zoomN', { n: x })}>
              {x}×
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {'requestFullscreen' in HTMLElement.prototype && (
          <Button variant="outline" onClick={() => cadre.current?.requestFullscreen().catch(() => undefined)}>
            <Maximize aria-hidden="true" />
            {t('pleinEcran')}
          </Button>
        )}
      </div>

      {estVideo && (
        <Section titre={t('marqueurs')}>
          <form
            className="mb-3 flex max-w-xl flex-col gap-2 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              ajouterMarqueur();
            }}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Label htmlFor="note-marqueur">{t('noteA', { temps: temps(t0) })}</Label>
              <Input id="note-marqueur" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('marqueurExemple')} maxLength={200} />
            </div>
            <Button type="submit" variant="outline" disabled={!note.trim()}>
              {t('ajouter')}
            </Button>
          </form>
          {(media.marqueurs ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('aucunMarqueur')}</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {media.marqueurs!.map((x, i) => (
                <li key={`${x.t}-${i}`} className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn('chiffres')}
                    onClick={() => {
                      if (video.current) video.current.currentTime = x.t;
                    }}
                    aria-label={t('allerA', { temps: temps(x.t) })}
                  >
                    {temps(x.t)}
                  </Button>
                  <span className="min-w-0 flex-1 break-words">{x.note}</span>
                  <Button variant="ghost" size="icon" onClick={() => enregistrer({ marqueurs: media.marqueurs!.filter((_, j) => j !== i) })} aria-label={t('supprimerMarqueur', { note: x.note })}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}
    </>
  );
}
