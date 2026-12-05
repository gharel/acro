// Mode classe, vue présentateur (spec 019) : déroule un plan de cours bloc par bloc, ou une séance improvisée.
// Pilote la vue projetée (autre fenêtre) par BroadcastChannel ; sur un seul écran, projette ici avec des commandes discrètes.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { CircleCheck, ChevronLeft, ChevronRight, ExternalLink, Maximize, Minimize, Pause, Play, Shield, ShieldAlert, Shuffle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chargement } from '@/components/Chargement';
import { avertissementsDe } from '@/components/Avertissements';
import { useEcranAllume, useHorloge, usePleinEcran, useResoudre, VueProjetee } from '@/components/Classe';
import { ChoixEntree, cleBloc, VerrouEnseignant } from '@/components/Enseignant';
import { Picto } from '@/components/Picto';
import { DerouleClasse } from '@/components/DerouleClasse';
import { nouvelId } from '@/lib/enchainements';
import { useI18n } from '@/i18n';
import { entree, TOUS_GROUPES, useGroupes } from '@/data';
import { db, type Cours } from '@/db/db';
import { reglerUn, useReglages } from '@/db/reglages';
import { basculerMinuteur, CANAL_CLASSE, DELAI_PRESENCE, mmss, positions, resteMinuteur, type EtatClasse, type MessageClasse } from '@/lib/classe';
import { nouvelleGraine } from '@/lib/hasard';
import { cn, maintenant } from '@/lib/utils';
import Introuvable from './Introuvable';

export default function Classe() {
  return (
    <VerrouEnseignant>
      <Chargeur />
    </VerrouEnseignant>
  );
}

function Chargeur() {
  const { id } = useParams();
  const pret = useGroupes(TOUS_GROUPES);
  const c = useLiveQuery(async () => (id ? ((await db.cours.get(id)) ?? null) : null), [id]);
  if (!pret || c === undefined) return <Chargement />;
  if (id && c === null) return <Introuvable />;
  return <Presentateur cours={c} />;
}

interface Minuteur {
  cle: string;
  fin: number | null;
  reste: number | null;
}

function Presentateur({ cours }: { cours: Cours | null }) {
  const { t, nom, autreNom, bl } = useI18n();
  const allerA = useNavigate();
  const r = useReglages();
  const [i, setI] = useState(0);
  // Séance improvisée : la liste survit à un rechargement de l’onglet (rien ne quitte l’appareil).
  const [improvisees, setImprovisees] = useState<{ id: string; cle: string }[]>(() => {
    try {
      return JSON.parse(sessionStorage.getItem('acro:improvise') ?? '[]');
    } catch {
      return [];
    }
  });
  useEffect(() => {
    sessionStorage.setItem('acro:improvise', JSON.stringify(improvisees));
  }, [improvisees]);
  const [securite, setSecurite] = useState(false);
  const [ecranUnique, setEcranUnique] = useState(false);
  const [minuteur, setMinuteur] = useState<Minuteur | null>(null);
  // Dernier signe de vie de la vue projetée (autre fenêtre).
  const [vueVue, setVueVue] = useState(0);
  const plein = usePleinEcran();
  const resoudre = useResoudre();
  useEcranAllume(true);
  const presents = useLiveQuery(async () => {
    if (!cours) return [];
    const p = await db.presences.where('cours').equals(cours.id).toArray();
    const ids = p.filter((x) => x.present).map((x) => x.eleve);
    return (await db.eleves.bulkGet(ids)).filter((e) => !!e);
  }, [cours?.id]);

  // Pas à pas : étapes du plan, ou figures choisies à la volée.
  const pas = cours ? positions(cours.blocs) : improvisees.map((_, k) => ({ bloc: -1, etape: k }));
  const n = pas.length;
  const k = Math.min(i, Math.max(0, n - 1));
  const p = pas[k];
  const bloc = cours && p ? cours.blocs[p.bloc] : undefined;
  const figureDe = (x: (typeof pas)[number] | undefined) =>
    resoudre(!x ? undefined : cours ? (x.etape !== null ? cours.blocs[x.bloc].etapes[x.etape]?.cle : undefined) : improvisees[x.etape ?? 0]?.cle);
  const figure = figureDe(p);
  const f = figure ? entree(figure) : undefined;
  const suivantPas = pas[k + 1];
  const fs = figureDe(suivantPas) ? entree(figureDe(suivantPas)!) : undefined;
  const libelleSuivant = suivantPas ? (fs ? nom(fs) : cours?.blocs[suivantPas.bloc]?.titre) : undefined;

  // Minuteur du bloc : repart de la durée prévue à chaque changement de bloc.
  const cleMinuteur = cours ? `b${p?.bloc ?? 0}` : 'improvise';
  const m: Minuteur =
    minuteur?.cle === cleMinuteur
      ? minuteur
      : {
          cle: cleMinuteur,
          fin: null,
          reste: bloc ? bloc.duree * 60_000 : null,
        };
  const horloge = useHorloge(!!m.fin);
  const reste = resteMinuteur(m, horloge);

  const etat: EtatClasse = {
    titre: cours?.titre ?? t('seanceImprovisee'),
    figure,
    bloc: bloc ? `${bloc.titre}` : undefined,
    suivant: libelleSuivant,
    consigne: bloc?.consigne,
    fin: m.fin,
    reste: m.reste,
    securite,
  };

  const aller = (d: -1 | 1) => setI(Math.max(0, Math.min(n - 1, k + d)));
  const ajouter = (cle: string) => {
    setImprovisees((l) => [...l, { id: nouvelId(), cle }]);
    setI(improvisees.length);
  };
  const deplacer = (de: number, vers: number) => {
    if (vers < 0 || vers >= improvisees.length) return;
    const l = [...improvisees];
    const [x] = l.splice(de, 1);
    l.splice(vers, 0, x);
    setImprovisees(l);
    // La figure à l’écran reste à l’écran, où qu’elle aille dans la liste.
    if (k === de) setI(vers);
    else if (de < k && vers >= k) setI(k - 1);
    else if (de > k && vers <= k) setI(k + 1);
  };
  const retirer = (j: number) => {
    setImprovisees((l) => l.filter((_, x) => x !== j));
    if (j < k || (j === k && k === improvisees.length - 1)) setI(Math.max(0, k - 1));
  };
  const lignes = cours
    ? pas.map((x, j) => {
        const cle = figureDe(x);
        const e = cle ? entree(cle) : undefined;
        const b = cours.blocs[x.bloc];
        return { id: String(j), libelle: e ? nom(e) : b.titre, detail: e ? b.titre : t(cleBloc(b.type)) };
      })
    : improvisees.map((x) => {
        const cle = resoudre(x.cle);
        const e = cle ? entree(cle) : undefined;
        return { id: x.id, libelle: e ? nom(e) : x.cle, detail: e ? autreNom(e) || undefined : undefined };
      });
  const basculer = () => {
    const b = basculerMinuteur(m, maintenant());
    setMinuteur({
      cle: cleMinuteur,
      fin: b.fin ?? null,
      reste: b.reste ?? null,
    });
  };

  // Diffusion vers la vue projetée ; elle redemande l’état quand elle s’ouvre ou se rouvre.
  const canal = useRef<BroadcastChannel | null>(null);
  const dernier = useRef(etat);
  const envoye = useRef('');
  const actions = useRef({
    aller,
    basculer,
    securite: () => setSecurite((s) => !s),
  });
  // Séance terminée : plus aucun état envoyé, la vue projetée garde l’écran de fin.
  const termine = useRef(false);
  useEffect(() => {
    if (termine.current) return;
    dernier.current = etat;
    actions.current = {
      aller,
      basculer,
      securite: () => setSecurite((s) => !s),
    };
    const json = JSON.stringify(etat);
    if (canal.current && json !== envoye.current) {
      envoye.current = json;
      canal.current.postMessage({ type: 'etat', etat } satisfies MessageClasse);
    }
  });
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const c = new BroadcastChannel(CANAL_CLASSE);
    canal.current = c;
    c.onmessage = (ev: MessageEvent<MessageClasse>) => {
      const msg = ev.data;
      if (msg?.type === 'present') setVueVue(Date.now());
      else if (msg?.type === 'demande') {
        setVueVue(Date.now());
        c.postMessage({
          type: 'etat',
          etat: dernier.current,
        } satisfies MessageClasse);
      } else if (msg?.type === 'commande') {
        if (msg.commande === 'suivant') actions.current.aller(1);
        else if (msg.commande === 'precedent') actions.current.aller(-1);
        else if (msg.commande === 'pause') actions.current.basculer();
        else actions.current.securite();
      }
    };
    c.postMessage({
      type: 'etat',
      etat: dernier.current,
    } satisfies MessageClasse);
    return () => {
      c.close();
      canal.current = null;
    };
  }, []);

  // Clavier et télécommande (flèches, Page précédente et suivante, espace, S).
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      // Ni dans un champ, ni sur une poignée de glisser-déposer (ses flèches déplacent la figure, pas l’étape).
      if (e.defaultPrevented || (e.target as HTMLElement)?.closest('input, textarea, select, [role="combobox"], [role="dialog"], [aria-roledescription]')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') actions.current.aller(1);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') actions.current.aller(-1);
      else if (e.key === ' ') actions.current.basculer();
      else if (e.key.toLowerCase() === 's') actions.current.securite();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, []);

  useEffect(() => {
    document.title = `${t('modeClasse')} · ${t('appNom')}`;
  }, [t]);

  const ouvrirProjection = () => window.open(`${location.pathname}#/projection`, 'acro-projection', 'popup,width=1280,height=720');
  // Indicateur « vue projetée ouverte » : recalculé à chaque seconde d’horloge.
  const [instant, setInstant] = useState(() => Date.now());
  useEffect(() => {
    const i = setInterval(() => setInstant(Date.now()), 2000);
    return () => clearInterval(i);
  }, []);
  const vueOuverte = instant - vueVue < DELAI_PRESENCE;
  // Projeter ici : plein écran quand le navigateur le permet ; sortir du plein écran revient à la vue présentateur.
  const projeterIci = () => {
    setEcranUnique(true);
    if (plein.possible && !plein.actif) plein.basculer();
  };
  const quitterIci = () => {
    setEcranUnique(false);
    if (plein.actif) plein.basculer();
  };
  const rotations = async () => {
    const liste = (presents ?? []).map((e) => ({
      surnom: e.nom,
      roles: e.roles?.length ? e.roles : (['base', 'voltige', 'parade'] as const).slice(),
    }));
    await reglerUn('jam', {
      ...(r.jam ?? { minutes: 5, changement: 30, tours: 6, niveau: 2 }),
      presents: liste,
      graine: nouvelleGraine(),
    });
    allerA('/jam');
  };
  const retour = cours ? `/enseigner/cours/${cours.id}` : '/enseigner';
  const terminer = () => {
    termine.current = true;
    dernier.current = { ...etat, fini: true, securite: false };
    canal.current?.postMessage({ type: 'etat', etat: dernier.current } satisfies MessageClasse);
    if (plein.actif) plein.basculer();
    if (!cours) setImprovisees([]);
    allerA(retour);
  };
  const dernier_ = n > 0 && k >= n - 1;
  const vigilances = (presents ?? []).filter((e) => e.vigilance);

  const commandes = (discret: boolean) => (
    <div className={cn('flex flex-wrap items-center justify-center gap-2', discret && 'opacity-60 focus-within:opacity-100 hover:opacity-100')}>
      <Button variant="secondary" size={discret ? 'icon' : 'lg'} onClick={() => aller(-1)} disabled={k === 0} aria-label={t('precedent')}>
        <ChevronLeft aria-hidden="true" />
        {!discret && <span className="max-sm:sr-only">{t('precedent')}</span>}
      </Button>
      <Button variant="secondary" size={discret ? 'icon' : 'lg'} onClick={basculer} disabled={reste === null} aria-label={m.fin ? t('pause') : t('demarrer')}>
        {m.fin ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        {!discret && <span className="max-sm:sr-only">{m.fin ? t('pause') : t('demarrer')}</span>}
      </Button>
      {dernier_ ? (
        <Button size={discret ? 'icon' : 'lg'} onClick={terminer} aria-label={t('terminerSeance')}>
          <CircleCheck aria-hidden="true" />
          {!discret && <span className="max-sm:sr-only">{t('terminerSeance')}</span>}
        </Button>
      ) : (
        <Button size={discret ? 'icon' : 'lg'} onClick={() => aller(1)} disabled={k >= n - 1} aria-label={t('suivant')}>
          {!discret && <span className="max-sm:sr-only">{t('suivant')}</span>}
          <ChevronRight aria-hidden="true" />
        </Button>
      )}
      <Button variant={securite ? 'default' : 'outline'} size={discret ? 'icon' : 'lg'} aria-pressed={securite} onClick={() => setSecurite((s) => !s)} aria-label={t('rappelSecurite')}>
        {securite ? <ShieldAlert aria-hidden="true" /> : <Shield aria-hidden="true" />}
        {!discret && <span className="max-sm:sr-only">{t('rappelSecurite')}</span>}
      </Button>
    </div>
  );

  if (ecranUnique) {
    return (
      <main className="flex min-h-dvh flex-col bg-background">
        <VueProjetee etat={etat} />
        <div className="zone-sure-bas flex items-center justify-between gap-2 p-2">
          <Button variant="ghost" size="icon" onClick={quitterIci} aria-label={t('vuePresentateur')} className="opacity-60 hover:opacity-100 focus-visible:opacity-100">
            <Minimize aria-hidden="true" />
          </Button>
          {commandes(true)}
          <span className="chiffres w-9 text-right text-sm text-muted-foreground">{n ? `${k + 1}/${n}` : ''}</span>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b p-3">
        <Button asChild variant="ghost" size="icon">
          <Link to={retour} aria-label={t('quitter')}>
            <X aria-hidden="true" />
          </Link>
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{etat.titre}</h1>
        <span className={cn('flex items-center gap-1.5 text-sm max-md:hidden', vueOuverte ? 'text-foreground' : 'text-muted-foreground')} role="status">
          <span className={cn('size-2 rounded-full', vueOuverte ? 'bg-success' : 'bg-muted-foreground/40')} aria-hidden="true" />
          {vueOuverte ? t('projectionConnectee') : t('projectionAttendue')}
        </span>
        <Button variant="outline" size="sm" onClick={ouvrirProjection} className="pointer-coarse:hidden">
          <ExternalLink aria-hidden="true" />
          {t('ouvrirVueProjetee')}
        </Button>
        <Button variant="outline" size="sm" onClick={projeterIci}>
          <Maximize aria-hidden="true" />
          {t('projeterIci')}
        </Button>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-4 p-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <section className="flex flex-col gap-3 rounded-xl border bg-card p-4" aria-labelledby="en-cours" aria-live="polite">
            <p className="text-sm text-muted-foreground">
              {n ? t('etapeSur', { i: k + 1, n }) : ''} {bloc ? `· ${t(cleBloc(bloc.type))}` : ''}
            </p>
            <div className="flex items-center gap-4">
              {f?.picto && <Picto id={f.id} nom="" style="deux" className="w-24 shrink-0 sm:w-32" />}
              <div className="min-w-0">
                <h2 id="en-cours" className="text-2xl font-semibold break-words">
                  {f ? nom(f) : (bloc?.titre ?? t('rienAProjeter'))}
                </h2>
                {bloc && f && bloc.titre !== t(cleBloc(bloc.type)) && <p className="text-muted-foreground">{bloc.titre}</p>}
              </div>
            </div>
            {reste !== null && (
              <p className={cn('chiffres text-6xl font-semibold', !m.fin && 'opacity-60')} aria-hidden="true">
                {mmss(reste)}
              </p>
            )}
            {commandes(false)}
            {libelleSuivant && <p>{t('ensuite', { nom: libelleSuivant })}</p>}
          </section>

          <section className="flex flex-col gap-3 rounded-xl border bg-card p-4" aria-labelledby="deroule">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="deroule" className="text-base font-semibold">
                {cours ? t('derouleSeance') : t('figuresAProjeterN', { n: improvisees.length })}
              </h2>
              {n > 0 && (
                <Button variant="outline" size="sm" onClick={terminer}>
                  <CircleCheck aria-hidden="true" />
                  {t('terminerSeance')}
                </Button>
              )}
            </div>
            {!cours && (
              <>
                <ChoixEntree id="projeter-figure" libelle={t('ajouterFigureProjeter')} choisir={(e) => ajouter(e.id)} />
                {improvisees.length === 0 && <p className="text-sm text-muted-foreground">{t('improviseVide')}</p>}
              </>
            )}
            {lignes.length > 0 && <DerouleClasse lignes={lignes} courante={k} projeter={setI} modifiable={!cours} deplacer={deplacer} retirer={retirer} />}
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          {(bloc?.consigne || bloc?.materiel || cours?.notes) && (
            <section className="rounded-xl border bg-card p-4" aria-labelledby="notes-privees">
              <h2 id="notes-privees" className="mb-2 text-base font-semibold">
                {t('notesPrivees')}
              </h2>
              {bloc?.consigne && <p className="mb-2 whitespace-pre-line">{bloc.consigne}</p>}
              {bloc?.materiel && (
                <p className="mb-2 text-sm">
                  <span className="font-medium">{t('materiel')}</span> {bloc.materiel}
                </p>
              )}
              {cours?.notes && <p className="text-sm whitespace-pre-line text-muted-foreground">{cours.notes}</p>}
            </section>
          )}
          {f && (avertissementsDe(f).length > 0 || bl(f.listes?.consignes).length > 0) && (
            <section className="rounded-xl border bg-card p-4" aria-labelledby="parade">
              <h2 id="parade" className="mb-2 text-base font-semibold">
                {t('pointsParade')}
              </h2>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
                {avertissementsDe(f).map((c) => (
                  <li key={c}>{t(c)}</li>
                ))}
                {bl(f.listes?.consignes).map((x, j) => (
                  <li key={j}>{x}</li>
                ))}
              </ul>
            </section>
          )}
          {vigilances.length > 0 && (
            <section className="rounded-xl border bg-card p-4" aria-labelledby="vigilances">
              <h2 id="vigilances" className="mb-2 flex items-center gap-2 text-base font-semibold">
                <ShieldAlert className="size-4 text-warning" aria-hidden="true" />
                {t('vigilancesDuJour')}
              </h2>
              <ul className="flex flex-col gap-1 text-sm">
                {vigilances.map((e) => (
                  <li key={e.id}>
                    <span className="font-medium">{e.nom}</span> : {e.vigilance}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {cours && (
            <section className="rounded-xl border bg-card p-4" aria-labelledby="rotations">
              <h2 id="rotations" className="mb-1 text-base font-semibold">
                {t('rotationsGroupe')}
              </h2>
              <p className="mb-3 text-sm text-muted-foreground">{presents?.length ? t('rotationsTexte', { n: presents.length }) : t('rotationsSansAppel')}</p>
              <Button variant="outline" size="sm" onClick={rotations} disabled={(presents?.length ?? 0) < 2}>
                <Shuffle aria-hidden="true" />
                {t('preparerRotations')}
              </Button>
            </section>
          )}
          <p className="text-sm text-muted-foreground">{t('projectionAide')}</p>
          <p className="text-sm text-muted-foreground">{t('raccourcisClasse')}</p>
        </aside>
      </div>
    </main>
  );
}
