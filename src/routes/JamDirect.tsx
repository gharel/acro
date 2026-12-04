// Jam en direct (spec 014) : rotations minutées plein écran, groupes du tour, défi du tour, annonce vocale.
// Lisible de loin : peut servir d’affichage grand écran (spec 019).
import { useCallback, useEffect, useMemo } from 'react';
import { Navigate } from 'react-router';
import { Pause, Play, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Chargement } from '@/components/Chargement';
import { GroupeLigne } from '@/components/Duo';
import { useMinuteur } from '@/components/useMinuteur';
import { useI18n } from '@/i18n';
import { useGroupes } from '@/data';
import { reglerUn, useReglages, type ConfigJam } from '@/db/reglages';
import { generateur } from '@/lib/hasard';
import { planJam } from '@/lib/jam';
import { phases, type Phase } from '@/lib/minuteur';
import { dire } from '@/lib/voix';
import { cn } from '@/lib/utils';

export default function JamDirect() {
  const r = useReglages();
  if (!r.pret) return <Chargement />;
  if (!r.jam || r.jam.presents.length < 2) return <Navigate to="/jam" replace />;
  return <Direct config={r.jam} />;
}

function Direct({ config }: { config: ConfigJam }) {
  const { t, nom, langue } = useI18n();
  const r = useReglages();
  const figures = useGroupes(['figures']);
  const plan = useMemo(() => planJam(config.presents, config.tours, config.graine), [config]);
  const ph = useMemo(() => phases({ travail: config.minutes * 60, repos: config.changement, tours: config.tours, preparation: 10 }), [config]);
  // Défi du tour : une figure décrite, sans inversion, au plus au niveau choisi ; tirage reproductible par la graine.
  const defis = useMemo(() => {
    const permises = (figures ?? []).filter((f) => f.statut === 'decrite' && !f.inversion && (f.niveau?.n ?? 9) <= config.niveau);
    const hasard = generateur(config.graine);
    return plan.map(() => (permises.length ? permises[Math.floor(hasard() * permises.length)] : undefined));
  }, [figures, plan, config]);

  const annoncer = useCallback(
    (p: Phase) => {
      if (!r.voix) return;
      const defi = defis[Math.max(0, p.tour - 1)];
      if (p.type === 'travail') dire(`${t('tourSur', { i: p.tour, n: config.tours })}. ${defi ? t('defiDuTour', { nom: nom(defi) }) : ''}`, langue, r.vitesseVoix ?? 1);
      else if (p.type === 'repos') dire(t('changezPartenaire'), langue, r.vitesseVoix ?? 1);
      else dire(t('jamPreparation'), langue, r.vitesseVoix ?? 1);
    },
    [r.voix, r.vitesseVoix, defis, t, nom, langue, config.tours],
  );
  const finir = useCallback(() => {
    if (r.voix) dire(t('jamFinie'), langue);
  }, [r.voix, t, langue]);
  const m = useMinuteur(ph, { son: r.voix, annoncer, finir });
  const { e, phase, pause, ecoule } = m;

  useEffect(() => {
    document.title = `${t('jamTitre')} · ${t('appNom')}`;
  }, [t]);

  if (!figures) return <Chargement />;
  // Pendant la préparation et le changement, on montre déjà les groupes du tour qui vient.
  const tourAffiche = phase.type === 'travail' ? phase.tour : phase.type === 'repos' ? phase.tour + 1 : 1;
  const groupes = plan[tourAffiche - 1] ?? [];
  const defi = defis[tourAffiche - 1];
  const couleur = phase.type === 'travail' ? 'bg-background' : 'bg-muted';

  return (
    <main className={cn('flex min-h-dvh flex-col', couleur)}>
      <header className="flex items-center gap-2 p-3">
        <Button variant="ghost" size="icon" onClick={m.quitter} aria-label={t('quitter')}>
          <X aria-hidden="true" />
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{t('jamTitre')}</h1>
        <Button variant="ghost" size="icon" aria-pressed={r.voix} onClick={() => reglerUn('voix', !r.voix)} aria-label={t('voix')}>
          {r.voix ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </Button>
      </header>
      <Progress value={m.progression} className="h-1 rounded-none" aria-label={t('progressionMinuteur')} />

      {e.fini ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4 text-center">
          <p className="text-4xl font-semibold">{t('jamFinie')}</p>
          <p className="text-muted-foreground">{t('jamFinieTexte', { n: config.tours })}</p>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 p-4">
          <div onClick={m.basculer} className="flex cursor-pointer flex-col items-center gap-1 text-center select-none">
            <p className="text-lg font-medium uppercase" aria-live="polite">
              {phase.type === 'repos' ? t('changezPartenaire') : phase.type === 'preparation' ? t('jamPreparation') : t('tourSur', { i: phase.tour, n: config.tours })}
            </p>
            <p className={cn('chiffres text-7xl font-semibold sm:text-8xl', pause && 'opacity-60')} aria-hidden="true">
              {m.horloge}
            </p>
            {pause && <p>{ecoule === 0 ? t('toucherDemarrer') : t('enPauseToucher')}</p>}
          </div>
          {defi && (
            <p className="rounded-xl border bg-card p-3 text-center text-lg">
              <span className="text-muted-foreground">{phase.type === 'travail' ? t('defiLibelle') : t('defiSuivant')}</span> <span className="font-semibold">{nom(defi)}</span>
            </p>
          )}
          <section aria-labelledby="groupes-tour">
            <h2 id="groupes-tour" className="mb-2 text-base">
              {phase.type === 'travail' ? t('groupesDuTour') : t('groupesTourSuivant', { i: tourAffiche })}
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {groupes.map((g) => (
                <li key={g.base} className="rounded-xl border bg-card p-3 text-base sm:text-lg">
                  <GroupeLigne g={g} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      <nav className="zone-sure-bas flex items-center justify-center gap-4 border-t p-4" aria-label={t('jamTitre')}>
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
