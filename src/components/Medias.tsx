// Médias personnels rattachés à une figure, un enchaînement ou une séance (spec 015). Rien ne quitte l’appareil.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Camera, ImagePlus, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { db, type Media } from '@/db/db';
import { nouvelId } from '@/lib/enchainements';
import { dureeVideo, trierMedias } from '@/lib/medias';
import { maintenant } from '@/lib/utils';

/** Adresse locale (blob:) d’un fichier, libérée quand le composant disparaît. */
export function useUrlBlob(blob?: Blob): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return blob ? url : undefined;
}

export async function ajouterMedias(fichiers: FileList | File[], cible: string): Promise<number> {
  let n = 0;
  for (const f of Array.from(fichiers)) {
    if (!f.type.startsWith('image/') && !f.type.startsWith('video/')) continue;
    const duree = f.type.startsWith('video/') ? await dureeVideo(f) : undefined;
    const m: Media = { id: nouvelId(), cible, nom: f.name || 'media', type: f.type, taille: f.size, date: maintenant(), blob: f, ...(duree ? { duree } : {}) };
    await db.medias.add(m);
    n++;
  }
  return n;
}

export function Vignette({ media, className }: { media: Media; className?: string }) {
  const url = useUrlBlob(media.blob);
  if (!url) return <div className={className} />;
  return media.type.startsWith('video/') ? (
    <video src={`${url}#t=0.1`} preload="metadata" muted playsInline className={className} aria-hidden="true" />
  ) : (
    <img src={url} alt="" className={className} />
  );
}

export function MediasLies({ cible, titre }: { cible: string; titre?: string }) {
  const { t } = useI18n();
  const medias = useLiveQuery(() => db.medias.where('cible').equals(cible).toArray(), [cible]);
  const galerie = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const recevoir = async (l: File[]) => {
    if (!l.length) return;
    try {
      const n = await ajouterMedias(l, cible);
      toast(t('mediasAjoutes', { n }));
    } catch {
      toast(t('mediaTropLourd'));
    }
  };
  return (
    <div className="flex flex-col gap-3">
      {titre && <h2>{titre}</h2>}
      <p className="text-sm text-muted-foreground">{t('mediasTexte')}</p>
      {medias && medias.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {trierMedias(medias).map((m) => (
            <li key={m.id}>
              <Link to={`/media/${m.id}`} className="group relative block overflow-hidden rounded-lg border bg-muted" aria-label={t('ouvrirMedia', { nom: m.nom })}>
                <Vignette media={m} className="aspect-video w-full object-cover" />
                {m.reference && (
                  <span className="absolute top-1 left-1 inline-flex items-center gap-1 rounded-[12px] bg-background/90 px-2 py-0.5 text-xs font-medium">
                    <Star className="size-3" aria-hidden="true" />
                    {t('reference')}
                  </span>
                )}
                {m.duree && <span className="absolute right-1 bottom-1 rounded-[12px] bg-background/90 px-2 py-0.5 text-xs chiffres">{Math.round(m.duree)} s</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => camera.current?.click()}>
          <Camera aria-hidden="true" />
          {t('filmer')}
        </Button>
        <Button variant="outline" onClick={() => galerie.current?.click()}>
          <ImagePlus aria-hidden="true" />
          {t('depuisGalerie')}
        </Button>
      </div>
      <input
        ref={camera}
        type="file"
        accept="video/*,image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          recevoir(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
      <input
        ref={galerie}
        type="file"
        accept="video/*,image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-label={t('depuisGalerie')}
        data-testid="ajout-media"
        onChange={(e) => {
          recevoir(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
    </div>
  );
}
