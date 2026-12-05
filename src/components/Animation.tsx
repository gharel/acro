// Animation des transitions (spec 006) : de la pose de départ à celle d’arrivée, lecture, pause, ralenti et image
// par image. Jamais lancée d’office : la personne appuie sur Lecture (et rien ne bouge si elle a demandé moins
// d’animations, sauf à sa demande). Une animation non relue est marquée « indicative ».
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, StepBack, StepForward } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Picto } from '@/components/Picto';
import { Silhouette, useMouvementReduit } from '@/components/Silhouette';
import { useI18n } from '@/i18n';
import { entree, usePoses } from '@/data';
import { adoucir, animable, images, interpoler } from '@/lib/animation';
import { cadre } from '@/lib/corps';
import type { Pose } from '@/lib/pose';
import { cn } from '@/lib/utils';

/** Durée du mouvement à vitesse normale, en secondes ; une image par image en avance d’1/24. */
export const DUREE_ANIMATION = 2.4;
const PAS = 1 / 24;
const ATTENTE_FIN = 0.9;
const VITESSES = [0.25, 0.5, 1] as const;
type Vitesse = (typeof VITESSES)[number];

/** Avancement d’une animation qui tourne : t de 0 à 1, une courte attente à l’arrivée, puis on recommence (ou on s’arrête). */
function useAvancement(lecture: boolean, vitesse: number, boucle: boolean, fini?: () => void) {
  const [t, setT] = useState(0);
  const etat = useRef({ t: 0, attente: 0 });
  const finRef = useRef(fini);
  useEffect(() => {
    etat.current.t = t;
    finRef.current = fini;
  });
  useEffect(() => {
    if (!lecture) return;
    let dernier = performance.now();
    let id = 0;
    const tic = (now: number) => {
      const dt = Math.min(0.1, (now - dernier) / 1000);
      dernier = now;
      const e = etat.current;
      if (e.t >= 1) {
        e.attente += dt;
        if (e.attente >= ATTENTE_FIN) {
          if (!boucle) {
            finRef.current?.();
            return;
          }
          e.attente = 0;
          e.t = 0;
          setT(0);
        }
      } else {
        e.t = Math.min(1, e.t + (dt * vitesse) / DUREE_ANIMATION);
        setT(e.t);
      }
      id = requestAnimationFrame(tic);
    };
    id = requestAnimationFrame(tic);
    return () => cancelAnimationFrame(id);
  }, [lecture, vitesse, boucle]);
  return [t, setT] as const;
}

const texteVitesse = (v: number, langue: string) => `${v.toLocaleString(langue)}×`;

/** Lecteur d’animation de la fiche d’une transition, d’un pop ou d’un whip. */
export function AnimationTransition({ de, vers, nom, nomDe, nomVers, relue = false }: { de: Pose; vers: Pose; nom: string; nomDe: string; nomVers: string; relue?: boolean }) {
  const { t, langue } = useI18n();
  const [lecture, setLecture] = useState(false);
  const [vitesse, setVitesse] = useState<Vitesse>(1);
  const [avance, setAvance] = useAvancement(lecture, vitesse, true);
  const commun = useMemo(() => cadre(images(de, vers, 12)), [de, vers]);
  const pose = useMemo(() => interpoler(de, vers, adoucir(avance)), [de, vers, avance]);
  const pas = (d: number) => {
    setLecture(false);
    setAvance((x) => Math.max(0, Math.min(1, Math.round((x + d) / PAS) * PAS)));
  };
  const ou = avance <= 0 ? t('animationDepart', { nom: nomDe }) : avance >= 1 ? t('animationArrivee', { nom: nomVers }) : t('animationPourcent', { n: Math.round(avance * 100) });
  return (
    <figure className="mb-8 flex flex-col gap-3 rounded-xl border bg-card p-4">
      <Silhouette pose={pose} cadre={commun} nom={t('animationTexte', { nom, de: nomDe, vers: nomVers })} className="mx-auto w-full max-w-80" />
      <figcaption className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => (avance >= 1 && !lecture ? (setAvance(0), setLecture(true)) : setLecture((l) => !l))} aria-label={lecture ? t('pause') : t('lireAnimation')}>
            {lecture ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {lecture ? t('pause') : t('lire')}
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => pas(-PAS)} disabled={avance <= 0} aria-label={t('imagePrecedente')}>
            <StepBack aria-hidden="true" />
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => pas(PAS)} disabled={avance >= 1} aria-label={t('imageSuivante')}>
            <StepForward aria-hidden="true" />
          </Button>
          <ToggleGroup type="single" variant="outline" size="sm" value={String(vitesse)} onValueChange={(v) => v && setVitesse(Number(v) as Vitesse)} aria-label={t('vitesseAnimation')} className="ml-auto">
            {VITESSES.map((v) => (
              <ToggleGroupItem key={v} value={String(v)} className="px-2.5">
                {texteVitesse(v, langue)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(avance * 100)}
          onChange={(e) => {
            setLecture(false);
            setAvance(Number(e.target.value) / 100);
          }}
          aria-label={t('avancementAnimation')}
          aria-valuetext={ou}
          className="cible w-full accent-primary"
        />
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span aria-hidden="true">{ou}</span>
          {!relue && <Badge variant="outline">{t('animationIndicative')}</Badge>}
        </p>
        {!relue && <p className="text-sm text-muted-foreground">{t('animationIndicativeTexte')}</p>}
      </figcaption>
    </figure>
  );
}

/**
 * Schéma du lecteur et du mode classe : passe une fois de la figure précédente à celle-ci (ou en boucle pour une
 * transition), puis reste sur la figure. Sans pose des deux côtés, ou si moins d’animations est demandé : le schéma seul.
 */
export function SchemaAnime({ id, depuis, boucle = false, vitesse = 1, nom, className }: { id: string; depuis?: string; boucle?: boolean; vitesse?: number; nom: string; className?: string }) {
  const poses = usePoses();
  const reduit = useMouvementReduit();
  const a = depuis ? (poses?.[depuis] ?? entree(depuis)?.pose) : undefined;
  const b = poses?.[id] ?? entree(id)?.pose;
  const anime = !reduit && animable(a, b);
  const [enCours, setEnCours] = useState(true);
  const [avance] = useAvancement(anime && enCours, vitesse, boucle, () => setEnCours(false));
  const commun = useMemo(() => (a && b && anime ? cadre(images(a, b, 12)) : undefined), [a, b, anime]);
  if (!anime || !a || !b) return <Picto id={id} nom={nom} style="deux" className={className} />;
  return <Silhouette pose={enCours ? interpoler(a, b, adoucir(avance)) : b} cadre={commun} nom={nom} className={cn(className)} />;
}
