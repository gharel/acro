// Comparaison côte à côte de deux vidéos (spec 015) : chacune a son repère, la lecture commune part des repères.
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Flag, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Chargement } from '@/components/Chargement';
import { EnTete } from '@/components/EnTete';
import { useUrlBlob } from '@/components/Medias';
import { useI18n } from '@/i18n';
import { db, type Media } from '@/db/db';
import { VITESSES } from '@/lib/medias';

export default function Comparer() {
  const { t, date } = useI18n();
  const [params, setParams] = useSearchParams();
  const videos = useLiveQuery(() => db.medias.filter((m) => m.type.startsWith('video/')).toArray(), []);
  const refs = [useRef<HTMLVideoElement>(null), useRef<HTMLVideoElement>(null)];
  const [reperes, setReperes] = useState<[number, number]>([0, 0]);
  const [vitesse, setVitesse] = useState(1);
  const [lecture, setLecture] = useState(false);
  if (!videos) return <Chargement />;

  const ids = [params.get('a') ?? '', params.get('b') ?? ''];
  const choisir = (i: 0 | 1, id: string) => {
    const p = new URLSearchParams(params);
    p.set(i === 0 ? 'a' : 'b', id);
    setParams(p, { replace: true });
  };
  const ensemble = () => {
    const v = refs.map((r) => r.current);
    if (v.some((x) => !x)) return;
    if (lecture) {
      v.forEach((x) => x!.pause());
      setLecture(false);
      return;
    }
    v.forEach((x, i) => {
      x!.currentTime = reperes[i];
      x!.playbackRate = vitesse;
    });
    Promise.all(v.map((x) => x!.play())).catch(() => undefined);
    setLecture(true);
  };

  return (
    <>
      <EnTete titre={t('comparerTitre')} intro={t('comparerIntro')} />
      {videos.length < 2 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('comparerDeuxVideos')}</p>
      ) : (
        <>
          <div className="mb-4 grid gap-4 md:grid-cols-2">
            {([0, 1] as const).map((i) => (
              <Cote
                key={i}
                i={i}
                media={videos.find((v) => v.id === ids[i])}
                videos={videos}
                choisir={(id) => choisir(i, id)}
                refVideo={refs[i]}
                repere={reperes[i]}
                marquer={(x) => setReperes((r) => (i === 0 ? [x, r[1]] : [r[0], x]))}
                libelle={(m) => `${m.nom} · ${date(m.date)}`}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="lg" onClick={ensemble} disabled={!ids[0] || !ids[1]}>
              {lecture ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
              {lecture ? t('pause') : t('lireEnsemble')}
            </Button>
            <ToggleGroup type="single" variant="outline" value={String(vitesse)} onValueChange={(v) => v && setVitesse(Number(v))} aria-label={t('vitesseLecture')}>
              {VITESSES.map((x) => (
                <ToggleGroupItem key={x} value={String(x)} aria-label={t('vitesseN', { n: x })}>
                  {x}×
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </>
      )}
    </>
  );
}

function Cote({
  i,
  media,
  videos,
  choisir,
  refVideo,
  repere,
  marquer,
  libelle,
}: {
  i: 0 | 1;
  media?: Media;
  videos: Media[];
  choisir: (id: string) => void;
  refVideo: React.RefObject<HTMLVideoElement | null>;
  repere: number;
  marquer: (t: number) => void;
  libelle: (m: Media) => string;
}) {
  const { t } = useI18n();
  const url = useUrlBlob(media?.blob);
  const id = `video-${i}`;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{i === 0 ? t('videoAvant') : t('videoApres')}</Label>
      <Select value={media?.id ?? ''} onValueChange={choisir}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={t('choisirVideo')} />
        </SelectTrigger>
        <SelectContent>
          {videos.map((v) => (
            <SelectItem key={v.id} value={v.id}>
              {libelle(v)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="overflow-hidden rounded-xl border bg-black">
        {url ? <video ref={refVideo} src={url} controls playsInline muted preload="auto" className="aspect-video w-full object-contain" /> : <div className="aspect-video" />}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" disabled={!url} onClick={() => marquer(refVideo.current?.currentTime ?? 0)}>
          <Flag aria-hidden="true" />
          {t('repereIci')}
        </Button>
        <span className="chiffres text-sm text-muted-foreground">{t('repereA', { s: repere.toFixed(2) })}</span>
      </div>
    </div>
  );
}
