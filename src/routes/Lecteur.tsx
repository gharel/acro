// Lecteur de séance (spec 011) : plein écran, voix, minuteur, commandes au clavier, au casque et à l’écran.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Pause, Play, Repeat, Repeat1, SkipBack, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Chargement } from '@/components/Chargement';
import { SchemaAnime } from '@/components/Animation';
import { IconeType } from '@/components/CarteEntree';
import { useI18n } from '@/i18n';
import { chargerEntree, entree, useGraphe, useGroupes } from '@/data';
import { db, type Etape } from '@/db/db';
import { reglerUn, useReglages } from '@/db/reglages';
import { DUREE_MACHINE, dureeTexte, ficheEtape, libelleEtape } from '@/lib/enchainements';
import { graineDuJour } from '@/lib/hasard';
import { seance, type TypeSeance } from '@/lib/seances';
import { bip, dire, taire } from '@/lib/voix';
import { cn } from '@/lib/utils';
import type { Cle } from '@/i18n/fr';

const SEANCES = ['solaire', 'lunaire', 'mixte', 'echauffement'];

export default function Lecteur() {
  const { source = '' } = useParams();
  const { t, nom, autreNom, langue } = useI18n();
  const aller = useNavigate();
  const r = useReglages();
  const graphe = useGraphe();
  const tout = useGroupes(['figures', 'mouvements', 'exercices', 'bases']);
  const [donnees, setDonnees] = useState<{ nom: string; etapes: Etape[]; id?: string } | null>(null);
  const [i, setI] = useState(0);
  const [pause, setPause] = useState(false);
  const [restant, setRestant] = useState(0);
  const [fini, setFini] = useState(false);
  const [ressenti, setRessenti] = useState('');
  const finEtape = useRef(0);
  const debut = useRef(0);
  const [duree, setDuree] = useState(0);
  const dernierBip = useRef(-1);
  const lunaire = source === 'lunaire';
  const machine = source.startsWith('m:');
  // Boucle de tout l’enchaînement (spec 011) : active d’office pour une washing machine.
  const [boucle, setBoucle] = useState(machine);
  // Boucle d’une seule étape et ralenti des animations (spec 011).
  const [boucleEtape, setBoucleEtape] = useState(false);
  const [ralenti, setRalenti] = useState<1 | 0.5 | 0.25>(1);
  const [relance, setRelance] = useState(0);
  const [tours, setTours] = useState(1);

  useEffect(() => {
    if (!tout) return;
    if (SEANCES.includes(source)) {
      const nomSeance = source === 'echauffement' ? t('echauffementCourt') : t(`seance_${source}` as Cle);
      setDonnees({ nom: nomSeance, etapes: seance(source as TypeSeance, tout, graineDuJour()) });
    } else if (machine) {
      chargerEntree(source.slice(2)).then((e) =>
        setDonnees(e?.suiteCles && e.suiteCles.length > 1 ? { nom: nom(e), etapes: e.suiteCles.map((cle) => ({ cle, duree: DUREE_MACHINE })) } : { nom: '', etapes: [] }),
      );
    } else {
      db.enchainements.get(source).then((e) => setDonnees(e ? { nom: e.nom, etapes: e.etapes, id: e.id } : { nom: '', etapes: [] }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, tout]);

  const etapes = useMemo(() => donnees?.etapes ?? [], [donnees]);
  const etape = etapes[i];
  const libelle = useCallback((cle: string) => libelleEtape(cle, nom, graphe), [nom, graphe]);

  const demarrerEtape = useCallback(
    (n: number) => {
      const x = etapes[n];
      if (!x) return;
      finEtape.current = Date.now() + x.duree * 1000;
      setRestant(x.duree * 1000);
      dernierBip.current = -1;
      if (r.voix) dire(libelle(x.cle), langue, (r.vitesseVoix ?? 1) * (lunaire ? 0.85 : 1));
    },
    [etapes, r.voix, r.vitesseVoix, langue, libelle, lunaire],
  );

  const terminer = useCallback(() => {
    setFini(true);
    setDuree(Math.round((Date.now() - debut.current) / 1000));
    taire();
  }, []);

  const aller_ = useCallback(
    (n: number) => {
      if (n < 0) return;
      if (n >= etapes.length) {
        if (!boucle) return terminer();
        n = 0;
        setTours((x) => x + 1);
      }
      setI(n);
      setPause(false);
      setRelance((x) => x + 1);
      demarrerEtape(n);
    },
    [etapes.length, demarrerEtape, terminer, boucle],
  );

  // Premier départ.
  useEffect(() => {
    if (etapes.length && !fini) {
      debut.current = Date.now();
      demarrerEtape(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [donnees]);

  // Minuteur : calculé sur l’horloge, pas sur le nombre de tics (reprise juste après une mise en veille).
  useEffect(() => {
    if (!etape || pause || fini || etape.duree === 0) return;
    const tic = setInterval(() => {
      const reste = Math.max(0, finEtape.current - Date.now());
      setRestant(reste);
      const s = Math.ceil(reste / 1000);
      if (s <= 3 && s > 0 && s !== dernierBip.current) {
        dernierBip.current = s;
        if (!lunaire && r.voix) bip(660);
      }
      if (reste <= 0) aller_(boucleEtape ? i : i + 1);
    }, 200);
    return () => clearInterval(tic);
  }, [etape, pause, fini, i, aller_, lunaire, r.voix, boucleEtape]);

  const basculerPause = useCallback(() => {
    if (!etape || fini) return;
    if (pause) {
      finEtape.current = Date.now() + restant;
      setPause(false);
    } else {
      setRestant(Math.max(0, finEtape.current - Date.now()));
      setPause(true);
      taire();
    }
  }, [etape, fini, pause, restant]);

  // Clavier, touches média (casque, télécommande) et écran allumé.
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === ' ') {
        e.preventDefault();
        basculerPause();
      } else if (e.key === 'ArrowRight') aller_(i + 1);
      else if (e.key === 'ArrowLeft') aller_(i - 1);
      else if (e.key === 'Escape') aller(-1);
    };
    window.addEventListener('keydown', touche);
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: etape ? libelle(etape.cle) : '', artist: donnees?.nom ?? 'Acro' });
      navigator.mediaSession.setActionHandler('play', basculerPause);
      navigator.mediaSession.setActionHandler('pause', basculerPause);
      navigator.mediaSession.setActionHandler('nexttrack', () => aller_(i + 1));
      navigator.mediaSession.setActionHandler('previoustrack', () => aller_(i - 1));
    }
    return () => window.removeEventListener('keydown', touche);
  }, [basculerPause, aller_, i, aller, etape, libelle, donnees]);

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
    document.title = `${t('lecteurTitre')} · ${t('appNom')}`;
    return () => {
      document.removeEventListener('visibilitychange', demander);
      verrou?.release();
      taire();
    };
  }, [t]);

  const resume = { n: etapes.length, duree };

  if (!tout || !graphe || !donnees) return <Chargement />;
  if (!etapes.length) {
    return (
      <main className="mx-auto max-w-xl p-6">
        <h1 className="mb-4">{t('lecteurTitre')}</h1>
        <p className="mb-4">{t('enchainementVide')}</p>
        <Link to="/pratiquer" className="lien">
          {t('navPratiquer')}
        </Link>
      </main>
    );
  }

  if (fini) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-5 p-6">
        <h1>{t('seanceTerminee')}</h1>
        <p className="text-lg">{t('bilanSeance', { n: resume.n, duree: dureeTexte(resume.duree, langue) })}</p>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ressenti">{t('ressenti')}</Label>
          <Input id="ressenti" value={ressenti} maxLength={200} onChange={(e) => setRessenti(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="lg"
            onClick={async () => {
              await db.seances.add({ date: Date.now(), nom: donnees.nom, etapes: resume.n, duree: resume.duree, ...(donnees.id ? { enchainement: donnees.id } : {}), ...(ressenti.trim() ? { ressenti: ressenti.trim() } : {}) });
              if (donnees.id) {
                const e = await db.enchainements.get(donnees.id);
                if (e) await db.enchainements.update(e.id, { joue: e.joue + 1, dernierJeu: Date.now(), modifie: Date.now() });
              }
              toast(t('seanceEnregistree'));
              aller('/pratiquer');
            }}
          >
            {t('enregistrerJournal')}
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => {
              setFini(false);
              debut.current = Date.now();
              aller_(0);
            }}
          >
            {t('rejouer')}
          </Button>
          <Button size="lg" variant="ghost" onClick={() => aller('/pratiquer')}>
            {t('quitter')}
          </Button>
        </div>
      </main>
    );
  }

  const fiche = ficheEtape(etape.cle, graphe);
  const e = fiche ? entree(fiche) : undefined;
  const autre = e ? autreNom(e) : null;
  const suivante = boucleEtape ? etape : (etapes[i + 1] ?? (boucle ? etapes[0] : undefined));
  // Figure de l’étape d’avant : le schéma passe de l’une à l’autre (le tour suivant repart de la dernière).
  const precedente = boucleEtape ? undefined : ficheEtape((etapes[i - 1] ?? (tours > 1 ? etapes[etapes.length - 1] : undefined))?.cle ?? '', graphe);
  const secondes = Math.ceil(restant / 1000);

  return (
    <main className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center gap-2 p-3">
        <Button variant="ghost" size="icon" onClick={() => aller(-1)} aria-label={t('quitter')}>
          <X aria-hidden="true" />
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{donnees.nom}</h1>
        <Button variant="ghost" size="sm" onClick={() => setRalenti((v) => (v === 1 ? 0.5 : v === 0.5 ? 0.25 : 1))} aria-label={t('vitesseAnimations', { v: `${ralenti.toLocaleString(langue)}×` })} className="chiffres px-2">
          {`${ralenti.toLocaleString(langue)}×`}
        </Button>
        <Button variant="ghost" size="icon" aria-pressed={boucleEtape} onClick={() => setBoucleEtape((b) => !b)} aria-label={t('boucleEtape')} className={cn(boucleEtape && 'text-primary')}>
          <Repeat1 aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" aria-pressed={boucle} onClick={() => setBoucle((b) => !b)} aria-label={t('boucle')} className={cn(boucle && 'text-primary')}>
          <Repeat aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" aria-pressed={r.voix} onClick={() => reglerUn('voix', !r.voix)} aria-label={t('voix')}>
          {r.voix ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </Button>
      </header>
      <Progress value={((i + (etape.duree ? 1 - restant / (etape.duree * 1000) : 0)) / etapes.length) * 100} className="h-1 rounded-none" aria-label={t('etapeSur', { i: i + 1, n: etapes.length })} />

      {/* Toucher l’écran met en pause (confort au tapis) ; au clavier, Espace et le bouton Pause font de même. */}
      <div onClick={basculerPause} className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-4 p-4 text-center select-none">
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {t('etapeSur', { i: i + 1, n: etapes.length })}
          {boucle && tours > 1 && ` · ${t('tourN', { n: tours })}`}
        </span>
        {e?.picto ? (
          <SchemaAnime key={relance} id={e.id} depuis={precedente ?? undefined} vitesse={ralenti} nom={t('schemaTexte', { nom: nom(e) })} className="w-[min(70vw,42dvh)]" />
        ) : (
          <span className="grid size-28 place-items-center rounded-2xl bg-muted text-muted-foreground">{e ? <IconeType type={e.type} className="size-12" /> : <IconeType type="transition" className="size-12" />}</span>
        )}
        <span className="flex flex-col gap-1">
          <span className="text-3xl font-semibold text-balance sm:text-5xl" aria-live="assertive">
            {libelle(etape.cle)}
          </span>
          {autre && <span className="text-lg text-muted-foreground">{autre}</span>}
        </span>
        {etape.duree > 0 ? (
          <span className={cn('chiffres text-7xl font-semibold sm:text-8xl', secondes <= 3 && !lunaire && 'text-primary')} aria-hidden="true">
            {pause ? <Pause className="mx-auto size-20" /> : secondes}
          </span>
        ) : (
          <span className="max-w-sm text-muted-foreground">{t('aLaDemandeTexte')}</span>
        )}
        <span className="text-sm text-muted-foreground">{suivante ? t('ensuite', { nom: libelle(suivante.cle) }) : t('derniereEtape')}</span>
        <span className="sr-only">{t('toucherPause')}</span>
      </div>

      <nav className="zone-sure-bas flex items-center justify-center gap-4 border-t p-4" aria-label={t('lecteurTitre')}>
        <Button variant="outline" className="size-16" onClick={() => aller_(i - 1)} disabled={i === 0} aria-label={t('etapePrecedente')}>
          <SkipBack className="size-6" aria-hidden="true" />
        </Button>
        <Button className="size-20" onClick={basculerPause} aria-label={pause ? t('reprendreLecture') : t('pause')}>
          {pause ? <Play className="size-8" aria-hidden="true" /> : <Pause className="size-8" aria-hidden="true" />}
        </Button>
        <Button variant="outline" className="size-16" onClick={() => aller_(i + 1)} aria-label={boucle && i === etapes.length - 1 ? t('recommencerTour') : t('etapeSuivante')}>
          <SkipForward className="size-6" aria-hidden="true" />
        </Button>
      </nav>
    </main>
  );
}
