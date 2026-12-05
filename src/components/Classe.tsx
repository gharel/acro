// Mode classe (spec 019) : vue projetée, partagée par la fenêtre de projection et l’écran unique du présentateur.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { SchemaAnime } from '@/components/Animation';
import { useI18n } from '@/i18n';
import { entree, useGraphe, useIllustrations } from '@/data';
import { mmss, resteMinuteur, type EtatClasse } from '@/lib/classe';
import { cn, maintenant } from '@/lib/utils';

/** Horloge qui avance quatre fois par seconde, seulement quand un minuteur tourne. */
export function useHorloge(actif: boolean) {
  const [h, setH] = useState(maintenant);
  useEffect(() => {
    if (!actif) return;
    const i = setInterval(() => setH(maintenant()), 250);
    return () => clearInterval(i);
  }, [actif]);
  return h;
}

/** Plein écran de la page entière : la vue projetée et l’écran unique du présentateur. */
export function usePleinEcran() {
  const [actif, setActif] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement);
  useEffect(() => {
    const maj = () => setActif(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', maj);
    return () => document.removeEventListener('fullscreenchange', maj);
  }, []);
  const possible = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen;
  const basculer = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    else document.documentElement.requestFullscreen?.().catch(() => undefined);
  }, []);
  return { actif, possible, basculer };
}

/** Garde l’écran allumé pendant la projection, et le reprend quand la page revient au premier plan. */
export function useEcranAllume(actif: boolean) {
  useEffect(() => {
    if (!actif || !('wakeLock' in navigator)) return;
    let verrou: WakeLockSentinel | null = null;
    const prendre = async () => {
      try {
        if (document.visibilityState === 'visible') verrou = await navigator.wakeLock.request('screen');
      } catch {
        /* refusé : l’écran suivra ses réglages */
      }
    };
    prendre();
    document.addEventListener('visibilitychange', prendre);
    return () => {
      document.removeEventListener('visibilitychange', prendre);
      verrou?.release().catch(() => undefined);
    };
  }, [actif]);
}

/** Identifiant d’entrée d’une étape : une entrée de la bibliothèque, ou la figure d’une position du graphe (« p:… »). */
export function useResoudre() {
  const graphe = useGraphe();
  return (cle?: string) => (!cle ? undefined : entree(cle) ? cle : (graphe?.noeuds.get(cle)?.fig ?? undefined));
}

/** Ce que voit la salle : figure en grand, noms FR et EN, minuteur, consigne courte ; contraste fort, lisible de loin. */
export function VueProjetee({ etat, className }: { etat: EtatClasse | null; className?: string }) {
  const { t } = useI18n();
  const horloge = useHorloge(!!etat?.fin);
  const graphe = useGraphe();
  const illus = useIllustrations();
  // Figure projetée juste avant : le schéma passe de l’une à l’autre quand le présentateur avance.
  const [avant, setAvant] = useState<{
    courante?: string;
    precedente?: string;
  }>({});
  const vu = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (etat?.figure === vu.current) return;
    setAvant({ courante: etat?.figure, precedente: vu.current });
    vu.current = etat?.figure;
  }, [etat?.figure]);
  if (!etat) {
    return (
      <div className={cn('grid flex-1 place-items-center p-8 text-center', className)}>
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl">{t('vueProjetee')}</h1>
          <p className="max-w-[40ch] text-2xl text-muted-foreground">{t('projectionAttente')}</p>
        </div>
      </div>
    );
  }
  if (etat.fini) {
    return (
      <div className={cn('grid flex-1 place-items-center p-8 text-center', className)}>
        <div className="flex flex-col items-center gap-4">
          <h1 className="text-4xl font-semibold sm:text-6xl">{t('seanceTerminee')}</h1>
          <p className="max-w-[36ch] text-2xl text-muted-foreground sm:text-3xl">{t('seanceTermineeTexte')}</p>
        </div>
      </div>
    );
  }
  const f = etat.figure ? entree(etat.figure) : undefined;
  const reste = resteMinuteur(etat, horloge);
  const fr = f ? f.fr || f.en : null;
  // Une transition, un pop ou un whip projeté se montre en boucle, de sa position de départ à celle d’arrivée.
  const trajet = f && graphe && ['transition', 'pop', 'whip'].includes(f.type) ? graphe.passages.find((p) => p.ref === f.id && p.type !== 'suite') : undefined;
  const trajetDe = trajet ? graphe?.noeuds.get(trajet.de)?.fig : undefined;
  const trajetVers = trajet ? graphe?.noeuds.get(trajet.vers)?.fig : undefined;
  return (
    <div className={cn('relative flex flex-1 flex-col gap-4 p-4 sm:p-8', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="min-w-0 text-xl font-medium break-words sm:text-3xl">{etat.bloc ?? etat.titre}</p>
        {reste !== null && (
          <p className={cn('chiffres text-5xl font-semibold sm:text-7xl', !etat.fin && 'opacity-60')} aria-label={t('tempsRestant', { temps: mmss(reste) })}>
            {mmss(reste)}
          </p>
        )}
      </div>
      <div className="grid flex-1 items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {f ? (
          <>
            {trajetDe && trajetVers ? (
              <SchemaAnime
                key={f.id}
                id={trajetVers}
                depuis={trajetDe}
                boucle
                nom={t('animationTexte', {
                  nom: fr ?? f.en,
                  de: graphe!.noeuds.get(trajet!.de)?.nom ?? '',
                  vers: graphe!.noeuds.get(trajet!.vers)?.nom ?? '',
                })}
                className="mx-auto w-full max-w-[min(70vh,36rem)]"
              />
            ) : illus?.[f.id] ? (
              <img
                key={f.id}
                src={`${import.meta.env.BASE_URL}illustrations/${illus[f.id].fichier}`}
                alt={t('schemaTexte', { nom: fr ?? f.en })}
                className="mx-auto max-h-[70vh] w-full max-w-[min(70vh,36rem)] rounded-2xl object-contain"
              />
            ) : f.picto ? (
              <SchemaAnime
                key={f.id}
                id={f.id}
                depuis={avant.courante === f.id ? avant.precedente : undefined}
                nom={t('schemaTexte', { nom: fr ?? f.en })}
                className="mx-auto w-full max-w-[min(70vh,36rem)]"
              />
            ) : (
              <div aria-hidden="true" />
            )}
            <div className="flex min-w-0 flex-col gap-3">
              <h1 className="text-4xl leading-tight font-semibold break-words sm:text-6xl">{fr}</h1>
              {fr !== f.en && (
                <p className="text-2xl break-words text-muted-foreground sm:text-4xl" lang="en">
                  {f.en}
                </p>
              )}
              {etat.consigne && <p className="max-w-[40ch] text-xl sm:text-2xl">{etat.consigne}</p>}
              {etat.tour && <p className="text-lg text-muted-foreground sm:text-xl">{etat.tour}</p>}
            </div>
          </>
        ) : (
          <div className="md:col-span-2">
            <h1 className="text-4xl leading-tight font-semibold break-words sm:text-6xl">{etat.bloc ?? etat.titre}</h1>
            {etat.consigne && <p className="mt-4 max-w-[50ch] text-xl sm:text-2xl">{etat.consigne}</p>}
          </div>
        )}
      </div>
      {etat.suivant && <p className="text-lg text-muted-foreground sm:text-xl">{t('ensuite', { nom: etat.suivant })}</p>}
      {etat.securite && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-background p-8 text-center" role="alert">
          <ShieldAlert className="size-16 text-primary" aria-hidden="true" />
          <p className="text-4xl font-semibold sm:text-6xl">{t('rappelSecuriteTitre')}</p>
          <p className="max-w-[36ch] text-2xl sm:text-3xl">{t('secuMotsTexte')}</p>
          <p className="max-w-[36ch] text-xl text-muted-foreground sm:text-2xl">{t('secuParadeTexte')}</p>
        </div>
      )}
    </div>
  );
}
