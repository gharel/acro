// Accueil (specs 001 et 025) : reprendre, figure du jour, échauffement court, raccourcis, avant de voler.
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, BookOpen, Dices, MonitorPlay, NotebookPen, Play, Plus, Presentation, ShieldCheck, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CarteEntree } from '@/components/CarteEntree';
import { Section } from '@/components/EnTete';
import { Etiquettes } from '@/components/Etiquettes';
import { useI18n } from '@/i18n';
import { entree as entreeDe, useGroupes, useIllustrations } from '@/data';
import { db } from '@/db/db';
import { reglerUn, useReglages } from '@/db/reglages';
import { noteAMontrer } from '@/data/nouveautes';
import { generateur, graineDuJour } from '@/lib/hasard';
import { echauffement } from '@/lib/seances';
import { maintenant } from '@/lib/utils';

export default function Accueil() {
  const { t, nom, autreNom, b, langue } = useI18n();
  const illus = useIllustrations();
  useEffect(() => {
    document.title = t('appNom');
  }, [t]);
  const r = useReglages();
  const tout = useGroupes(['figures', 'exercices', 'bases']);
  const derniere = useLiveQuery(
    () =>
      db.enchainements
        .orderBy('modifie')
        .reverse()
        .filter((x) => !!x.dernierJeu)
        .first(),
    [],
  );
  const enCours = useLiveQuery(() => db.progression.where('statut').equals('en-cours').toArray(), []);
  // Quelqu’un qui pratique déjà : ses raccourcis passent avant l’illustration et la carte des débutants.
  const nbProgres = useLiveQuery(() => db.progression.count(), []);
  // Prochain cours (spec 018), en mode enseignant : jusqu’à deux heures après son début.
  const prochainCours = useLiveQuery(
    () =>
      db.cours
        .where('date')
        .aboveOrEqual(maintenant() - 2 * 3600_000)
        .first(),
    [],
  );
  const groupeCours = useLiveQuery(() => (prochainCours?.groupe ? db.groupes.get(prochainCours.groupe) : undefined), [prochainCours?.groupe]);

  const figureDuJour = useMemo(() => {
    if (!tout) return null;
    const max = r.niveau === 'decouvre' || !r.niveau ? 2 : r.niveau === 'pratique' ? 3 : 4;
    const l = tout.filter((e) => e.type === 'figure' && e.statut === 'decrite' && (e.niveau?.n ?? 9) <= max).sort((a, b) => Number(!!b.picto) - Number(!!a.picto) || a.id.localeCompare(b.id));
    const illustrees = illus ? l.filter((e) => illus[e.id]) : [];
    const choix = illustrees.length ? illustrees : l;
    return choix[Math.floor(generateur(graineDuJour() + 1)() * choix.length)] ?? null;
  }, [tout, r.niveau, illus]);
  const exos = useMemo(() => (tout ? echauffement(tout, graineDuJour()) : []), [tout]);
  const figuresEnCours = [...new Set((enCours ?? []).map((p) => p.figure))].slice(0, 6);
  const note = r.pret && r.accueilFait ? noteAMontrer(__VERSION__, r.quoiDeNeufVu) : null;
  const habitue = !!derniere || (nbProgres ?? 0) > 0 || (r.modeEnseignant && !!prochainCours);
  const carteDebutant = (!r.niveau || r.niveau === 'decouvre') && !r.securiteVue && !nbProgres;
  const dateHeure = (d: number) => new Intl.DateTimeFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(d);

  return (
    <>
      {/* Accroche : l’illustration entière à côté du texte (elle était recadrée et coupait les têtes). */}
      <section className="relative mb-8 overflow-hidden rounded-2xl border bg-gradient-to-br from-primary-soft via-card to-card shadow-sm" aria-labelledby="accroche">
        <div className="flex items-center gap-4 p-5 sm:gap-8 sm:p-8">
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">{t('appNom')}</p>
            <h1 id="accroche" className="text-2xl leading-tight break-words sm:text-4xl">
              {t('accueilAccroche')}
            </h1>
            {!habitue && <p className="max-w-[52ch] text-muted-foreground">{t('accueilAccrocheTexte')}</p>}
            <div className="mt-1 flex flex-wrap gap-2">
              <Button asChild>
                <Link to="/bibliotheque?t=figure">
                  <BookOpen aria-hidden="true" />
                  {t('explorerFigures')}
                </Link>
              </Button>
              <Button asChild variant="outline" className="bg-card/70">
                <Link to="/pratiquer">
                  <Play aria-hidden="true" />
                  {t('navPratiquer')}
                </Link>
              </Button>
            </div>
          </div>
          {illus?.['page-accueil'] && (
            <img
              src={`${import.meta.env.BASE_URL}illustrations/${illus['page-accueil'].fichier}`}
              alt=""
              width={224}
              height={224}
              className="aspect-square w-24 shrink-0 rounded-2xl border bg-[#f6efe3] object-cover shadow-sm max-[359px]:hidden sm:w-44 lg:w-56"
            />
          )}
        </div>
      </section>

      {note && (
        <section className="relative mb-8 rounded-xl border bg-card p-4 pr-12 shadow-sm" aria-labelledby="quoi-de-neuf">
          <h2 id="quoi-de-neuf" className="mb-2 flex items-center gap-2 text-lg">
            <Sparkles className="size-5 text-primary" aria-hidden="true" />
            {t('quoiDeNeuf', { v: note.version })}
          </h2>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
            {note.fonctions.map((f) => (
              <li key={f.en}>{f[langue]}</li>
            ))}
          </ul>
          <Button variant="ghost" size="icon-sm" className="absolute top-3 right-3" onClick={() => reglerUn('quoiDeNeufVu', note.version)} aria-label={t('fermerQuoiDeNeuf')}>
            <X aria-hidden="true" />
          </Button>
        </section>
      )}

      {carteDebutant && (
        <div className="relative mb-8 flex flex-col gap-3 rounded-xl border bg-primary-soft p-4 pr-12 sm:flex-row sm:items-center">
          <ShieldCheck className="size-6 shrink-0 text-primary" aria-hidden="true" />
          <p className="flex-1">{t('avantDeVolerCarte')}</p>
          <Button asChild className="self-start sm:self-auto">
            <Link to="/apprendre/securite">{t('lireAvantDeVoler')}</Link>
          </Button>
          <Button variant="ghost" size="icon-sm" className="absolute top-2 right-2" onClick={() => reglerUn('securiteVue', true)} aria-label={t('fermerCarteDebutant')}>
            <X aria-hidden="true" />
          </Button>
        </div>
      )}

      {r.modeEnseignant && prochainCours && (
        <Section titre={t('prochainCours')}>
          <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm sm:flex-row sm:items-center">
            <Presentation className="size-6 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold break-words">{prochainCours.titre}</p>
              <p className="text-sm text-muted-foreground">{[dateHeure(prochainCours.date), groupeCours?.nom].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link to={`/enseigner/cours/${prochainCours.id}`}>{t('ouvrir')}</Link>
              </Button>
              <Button asChild>
                <Link to={`/classe/${prochainCours.id}`}>
                  <MonitorPlay aria-hidden="true" />
                  {t('derouler')}
                </Link>
              </Button>
            </div>
          </div>
        </Section>
      )}

      {derniere && (
        <Section titre={t('reprendre')}>
          <Button asChild size="lg" className="max-w-full">
            <Link to={`/lecteur/${derniere.id}`}>
              <Play aria-hidden="true" />
              <span className="truncate">{t('reprendreSeance', { nom: derniere.nom })}</span>
            </Link>
          </Button>
        </Section>
      )}

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section titre={t('figureDuJour')}>
          {figureDuJour && illus?.[figureDuJour.id] ? (
            <Link
              to={`/fiche/${figureDuJour.id}`}
              className="group flex gap-4 overflow-hidden rounded-xl border bg-card p-3 shadow-sm transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-md"
            >
              <img
                src={`${import.meta.env.BASE_URL}illustrations/${illus[figureDuJour.id].fichier}`}
                alt=""
                width={144}
                height={144}
                className="aspect-square w-28 shrink-0 rounded-lg bg-[#f6efe3] object-cover sm:w-36"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
                <div>
                  <h3 className="text-lg leading-snug font-semibold break-words group-hover:underline">{nom(figureDuJour)}</h3>
                  {autreNom(figureDuJour) && <p className="text-sm break-words text-muted-foreground">{autreNom(figureDuJour)}</p>}
                </div>
                <Etiquettes e={figureDuJour} sansType essentiel />
                <p className="line-clamp-2 text-sm text-muted-foreground max-sm:hidden">{b(figureDuJour.description)}</p>
                <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-primary">
                  {t('voirFiche')}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ) : figureDuJour ? (
            <CarteEntree e={figureDuJour} />
          ) : (
            <div className="h-40 rounded-xl border bg-muted/40" />
          )}
        </Section>
        <Section titre={t('echauffementCourt')}>
          <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
            <ol className="flex list-decimal flex-col gap-1 pl-5">
              {exos.map((x) => {
                const e = entreeDe(x.cle);
                return (
                  <li key={x.cle}>
                    {e ? (
                      <Link to={`/fiche/${e.id}`} className="cible underline-offset-2 hover:underline">
                        {nom(e)}
                      </Link>
                    ) : (
                      x.cle
                    )}
                  </li>
                );
              })}
            </ol>
            <Button asChild variant="outline" className="self-start">
              <Link to="/lecteur/echauffement">
                <Play aria-hidden="true" />
                {t('lancerEchauffement')}
              </Link>
            </Button>
          </div>
        </Section>
      </div>

      {figuresEnCours.length > 0 && (
        <Section titre={t('mesFiguresEnCours')}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {figuresEnCours.map((id) => {
              const e = entreeDe(id);
              return e ? (
                <li key={id}>
                  <CarteEntree e={e} vue="liste" />
                </li>
              ) : null;
            })}
          </ul>
        </Section>
      )}

      <Section titre={t('raccourcis')}>
        <ul className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4">
          {(
            [
              ['/bibliotheque', BookOpen, 'ouvrirBibliotheque'],
              ['/atelier', Plus, 'nouvelEnchainement'],
              ['/tirage', Dices, 'tirerAuSort'],
              ['/journal?ajouter=1', NotebookPen, 'noterSeanceCourt'],
            ] as const
          ).map(([vers, Icone, cle]) => (
            <li key={vers}>
              <Link
                to={vers}
                className="flex h-full min-h-14 items-center gap-3 rounded-xl border bg-card p-3 text-sm font-medium shadow-sm transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-md"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                  <Icone className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 break-words">{t(cle)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
