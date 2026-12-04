// Minuteur plein écran (spec 009) : grandes commandes, annonce vocale, bips de fin, écran allumé.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Pause, Play, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useI18n } from '@/i18n';
import { entree, useGroupes } from '@/data';
import { reglerUn, useReglages } from '@/db/reglages';
import { debutPhase, etat, phases, type Phase } from '@/lib/minuteur';
import { maintenant } from '@/lib/utils';
import { bip, dire, taire } from '@/lib/voix';
import { cn } from '@/lib/utils';
import type { Cle } from '@/i18n/fr';

export default function MinuteurLecture() {
  const [params] = useSearchParams();
  const { t, nom, langue } = useI18n();
  const aller = useNavigate();
  const r = useReglages();
  useGroupes(['exercices']); // charge les noms des exercices annoncés
  const ph = useMemo(
    () =>
      phases({
        travail: Number(params.get('t')) || 30,
        repos: Number(params.get('r') ?? 15),
        tours: Number(params.get('n')) || 8,
        exercices: params.get('ex')?.split(',').filter(Boolean),
      }),
    [params],
  );
  // Temps de minuteur écoulé = (maintenant − départ) ; la pause fige « ecouleFige ».
  const depart = useRef(0);
  const [ecouleFige, setEcouleFige] = useState<number | null>(0);
  const [ecoule, setEcoule] = useState(0);
  const annoncee = useRef(-1);
  const dernierBip = useRef(-1);

  const e = etat(ph, ecoule);
  const phase: Phase = ph[e.index];
  const pause = ecouleFige !== null;
  const libelle = useCallback(
    (p: Phase) => {
      const x = p.exercice ? entree(p.exercice) : undefined;
      return x ? nom(x) : '';
    },
    [nom],
  );

  const reprendre = useCallback(
    (depuis: number) => {
      depart.current = maintenant() - depuis;
      setEcouleFige(null);
    },
    [],
  );
  const basculer = useCallback(() => {
    if (e.fini) return;
    if (pause) reprendre(ecouleFige ?? 0);
    else {
      setEcouleFige(maintenant() - depart.current);
      taire();
    }
  }, [e.fini, pause, reprendre, ecouleFige]);
  const suivante = useCallback(() => {
    const cible = debutPhase(ph, Math.min(ph.length, e.index + 1));
    setEcoule(cible);
    annoncee.current = -1;
    if (pause) setEcouleFige(cible);
    else depart.current = maintenant() - cible;
  }, [ph, e.index, pause]);

  // Tic sur l’horloge murale.
  useEffect(() => {
    if (pause) return;
    const tic = setInterval(() => setEcoule(maintenant() - depart.current), 200);
    return () => clearInterval(tic);
  }, [pause]);

  // Annonces et bips.
  useEffect(() => {
    if (pause) return;
    if (e.fini) {
      if (annoncee.current !== ph.length) {
        annoncee.current = ph.length;
        if (r.voix) {
          bip(880, 0.4);
          dire(t('minuteurFini'), langue);
        }
      }
      return;
    }
    if (annoncee.current !== e.index) {
      annoncee.current = e.index;
      dernierBip.current = -1;
      if (r.voix) {
        const ex = libelle(phase);
        const texte = phase.type === 'travail' ? ex || t('phase_travail') : phase.type === 'repos' ? (ex ? t('reposPuis', { nom: ex }) : t('phase_repos')) : ex ? t('preparezVous', { nom: ex }) : t('phase_preparation');
        dire(texte, langue, r.vitesseVoix ?? 1);
      }
    }
    const s = Math.ceil(e.restantMs / 1000);
    if (s <= 3 && s > 0 && s !== dernierBip.current) {
      dernierBip.current = s;
      if (r.voix) bip(660);
    }
  }, [e.index, e.fini, e.restantMs, pause, phase, r.voix, r.vitesseVoix, langue, libelle, t, ph.length]);

  // Clavier et écran allumé.
  useEffect(() => {
    const touche = (ev: KeyboardEvent) => {
      if (ev.key === ' ') {
        ev.preventDefault();
        basculer();
      } else if (ev.key === 'ArrowRight') suivante();
      else if (ev.key === 'Escape') aller(-1);
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [basculer, suivante, aller]);
  useEffect(() => {
    let verrou: WakeLockSentinel | null = null;
    const demander = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') verrou = await navigator.wakeLock.request('screen');
      } catch {
        /* refusé : l’écran suit le réglage de l’appareil */
      }
    };
    demander();
    document.addEventListener('visibilitychange', demander);
    document.title = `${t('minuteurTitre')} · ${t('appNom')}`;
    return () => {
      document.removeEventListener('visibilitychange', demander);
      verrou?.release();
      taire();
    };
  }, [t]);

  const secondes = Math.ceil(e.restantMs / 1000);
  const mm = Math.floor(secondes / 60);
  const ss = String(secondes % 60).padStart(2, '0');
  const suivantePhase = ph[e.index + 1];
  const tours = ph.filter((p) => p.type === 'travail').length;
  const couleur = phase.type === 'travail' ? 'bg-primary text-primary-foreground' : phase.type === 'repos' ? 'bg-success-soft text-foreground' : 'bg-muted text-foreground';

  return (
    <main className={cn('flex min-h-dvh flex-col transition-colors motion-reduce:transition-none', e.fini ? 'bg-background' : couleur)}>
      <header className="flex items-center gap-2 p-3">
        <Button variant="ghost" size="icon" onClick={() => aller(-1)} aria-label={t('quitter')} className="hover:bg-black/10">
          <X aria-hidden="true" />
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{t('minuteurTitre')}</h1>
        <Button variant="ghost" size="icon" aria-pressed={r.voix} onClick={() => reglerUn('voix', !r.voix)} aria-label={t('voix')} className="hover:bg-black/10">
          {r.voix ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </Button>
      </header>
      <Progress value={(ecoule / (debutPhase(ph, ph.length) || 1)) * 100} className="h-1 rounded-none" aria-label={t('progressionMinuteur')} />

      <div onClick={basculer} className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-3 p-4 text-center select-none">
        {e.fini ? (
          <>
            <p className="text-4xl font-semibold">{t('minuteurFini')}</p>
            <p className="text-muted-foreground">{t('minuteurFiniTexte', { n: tours })}</p>
          </>
        ) : (
          <>
            <p className="text-lg font-medium uppercase" aria-live="polite">
              {t(`phase_${phase.type}` as Cle)}
              {phase.tour > 0 && ` · ${t('tourSur', { i: phase.tour, n: tours })}`}
            </p>
            {libelle(phase) && <p className="text-3xl font-semibold text-balance sm:text-5xl">{libelle(phase)}</p>}
            <p className={cn('chiffres text-8xl font-semibold sm:text-9xl', pause && 'opacity-60')} aria-hidden="true">
              {`${mm}:${ss}`}
            </p>
            <p className="text-sm opacity-80">{suivantePhase ? t('ensuite', { nom: libelle(suivantePhase) || t(`phase_${suivantePhase.type}` as Cle) }) : t('derniereEtape')}</p>
            {pause && <p className="text-lg">{ecoule === 0 ? t('toucherDemarrer') : t('enPauseToucher')}</p>}
          </>
        )}
      </div>

      <nav className="zone-sure-bas flex items-center justify-center gap-4 border-t border-current/15 p-4" aria-label={t('minuteurTitre')}>
        {e.fini ? (
          <Button
            size="lg"
            onClick={() => {
              setEcoule(0);
              annoncee.current = -1;
              reprendre(0);
            }}
          >
            {t('rejouer')}
          </Button>
        ) : (
          <>
            <Button variant="secondary" className="size-20" onClick={basculer} aria-label={pause ? (ecoule === 0 ? t('demarrer') : t('reprendreLecture')) : t('pause')}>
              {pause ? <Play className="size-8" aria-hidden="true" /> : <Pause className="size-8" aria-hidden="true" />}
            </Button>
            <Button variant="secondary" className="size-16" onClick={suivante} aria-label={t('phaseSuivante')}>
              <SkipForward className="size-6" aria-hidden="true" />
            </Button>
          </>
        )}
      </nav>
    </main>
  );
}
