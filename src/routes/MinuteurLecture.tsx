// Minuteur plein écran (spec 009) : grandes commandes, annonce vocale, bips de fin, écran allumé.
import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Pause, Play, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useMinuteur } from '@/components/useMinuteur';
import { useI18n } from '@/i18n';
import { entree, useGroupes } from '@/data';
import { reglerUn, useReglages } from '@/db/reglages';
import { phases, type Phase } from '@/lib/minuteur';
import { dire } from '@/lib/voix';
import { cn } from '@/lib/utils';
import type { Cle } from '@/i18n/fr';

export default function MinuteurLecture() {
  const [params] = useSearchParams();
  const { t, nom, langue } = useI18n();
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
  const libelle = useCallback(
    (p: Phase) => {
      const x = p.exercice ? entree(p.exercice) : undefined;
      return x ? nom(x) : '';
    },
    [nom],
  );
  const annoncer = useCallback(
    (p: Phase) => {
      if (!r.voix) return;
      const ex = libelle(p);
      const texte =
        p.type === 'travail' ? ex || t('phase_travail') : p.type === 'repos' ? (ex ? t('reposPuis', { nom: ex }) : t('phase_repos')) : ex ? t('preparezVous', { nom: ex }) : t('phase_preparation');
      dire(texte, langue, r.vitesseVoix ?? 1);
    },
    [r.voix, r.vitesseVoix, libelle, t, langue],
  );
  const finir = useCallback(() => {
    if (r.voix) dire(t('minuteurFini'), langue);
  }, [r.voix, t, langue]);
  const m = useMinuteur(ph, { son: r.voix, annoncer, finir });
  const { e, phase, pause, ecoule } = m;

  useEffect(() => {
    document.title = `${t('minuteurTitre')} · ${t('appNom')}`;
  }, [t]);

  const suivantePhase = ph[e.index + 1];
  const tours = ph.filter((p) => p.type === 'travail').length;
  const couleur = phase.type === 'travail' ? 'bg-primary text-primary-foreground' : phase.type === 'repos' ? 'bg-success-soft text-foreground' : 'bg-muted text-foreground';

  return (
    <main className={cn('flex min-h-dvh flex-col transition-colors motion-reduce:transition-none', e.fini ? 'bg-background' : couleur)}>
      <header className="flex items-center gap-2 p-3">
        <Button variant="ghost" size="icon" onClick={m.quitter} aria-label={t('quitter')} className="hover:bg-black/10">
          <X aria-hidden="true" />
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{t('minuteurTitre')}</h1>
        <Button variant="ghost" size="icon" aria-pressed={r.voix} onClick={() => reglerUn('voix', !r.voix)} aria-label={t('voix')} className="hover:bg-black/10">
          {r.voix ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </Button>
      </header>
      <Progress value={m.progression} className="h-1 rounded-none" aria-label={t('progressionMinuteur')} />

      <div onClick={m.basculer} className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-3 p-4 text-center select-none">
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
              {m.horloge}
            </p>
            <p className="text-sm opacity-80">{suivantePhase ? t('ensuite', { nom: libelle(suivantePhase) || t(`phase_${suivantePhase.type}` as Cle) }) : t('derniereEtape')}</p>
            {pause && <p className="text-lg">{ecoule === 0 ? t('toucherDemarrer') : t('enPauseToucher')}</p>}
          </>
        )}
      </div>

      <nav className="zone-sure-bas flex items-center justify-center gap-4 border-t border-current/15 p-4" aria-label={t('minuteurTitre')}>
        {e.fini ? (
          <Button size="lg" onClick={m.rejouer}>
            {t('rejouer')}
          </Button>
        ) : (
          <>
            <Button variant="secondary" className="size-20" onClick={m.basculer} aria-label={pause ? (ecoule === 0 ? t('demarrer') : t('reprendreLecture')) : t('pause')}>
              {pause ? <Play className="size-8" aria-hidden="true" /> : <Pause className="size-8" aria-hidden="true" />}
            </Button>
            <Button variant="secondary" className="size-16" onClick={m.suivante} aria-label={t('phaseSuivante')}>
              <SkipForward className="size-6" aria-hidden="true" />
            </Button>
          </>
        )}
      </nav>
    </main>
  );
}
