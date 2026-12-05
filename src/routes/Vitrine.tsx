// Vitrine (spec 025) : ce que fait Acro en une minute, trois captures, installation, principes, dépôt.
// Montrée au premier passage sur l’accueil, avant les trois questions ; toujours joignable depuis « À propos ».
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { BookOpen, CloudOff, ExternalLink, GraduationCap, HandCoins, Languages, Quote, UserRoundX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BoutonTheme } from '@/components/BoutonTheme';
import { Logo } from '@/components/Logo';
import { BoutonInstaller } from '@/components/Pwa';
import { useI18n } from '@/i18n';
import { reglerUn, useReglages } from '@/db/reglages';
import { DEPOT } from '@/lib/liens';
import type { Cle } from '@/i18n/fr';

/** Captures de la vitrine (public/vitrine/), en clair et en sombre, écrites par docs/captures/vitrine.mjs. */
export const CAPTURES: { id: string; alt: Cle }[] = [
  { id: 'bibliotheque', alt: 'captureBibliotheque' },
  { id: 'lecteur', alt: 'captureLecteur' },
  { id: 'classe', alt: 'captureClasse' },
];

const PRINCIPES: { cle: Cle; icone: typeof CloudOff }[] = [
  { cle: 'principeHorsLigne', icone: CloudOff },
  { cle: 'principeCompte', icone: UserRoundX },
  { cle: 'principeGratuit', icone: HandCoins },
  { cle: 'principeSources', icone: Quote },
];

export default function Vitrine() {
  const { t, langue } = useI18n();
  const r = useReglages();
  const aller = useNavigate();
  const base = import.meta.env.BASE_URL;

  useEffect(() => {
    document.title = `${t('appNom')} · ${t('vitrinePhrase')}`;
  }, [t]);

  const ouvrir = async () => {
    await reglerUn('vitrineVue', true);
    aller('/');
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4">
        <span className="flex items-center gap-2 font-semibold">
          <Logo className="size-7" />
          {t('appNom')}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => reglerUn('langue', langue === 'fr' ? 'en' : 'fr')} aria-label={t('autreLangueNom')} title={t('autreLangueNom')}>
            <Languages aria-hidden="true" />
          </Button>
          <BoutonTheme />
        </div>
      </header>

      <main id="contenu" className="mx-auto max-w-5xl px-4 pb-16">
        <section className="py-10 sm:py-16" aria-labelledby="phrase">
          <h1 id="phrase" className="max-w-3xl text-4xl leading-tight font-semibold text-balance sm:text-5xl">
            {t('vitrinePhrase')}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{t('vitrineSousTitre')}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={ouvrir}>
              {t('ouvrirAcro')}
            </Button>
            <BoutonInstaller />
          </div>
        </section>

        <section aria-labelledby="titre-captures" className="mb-14">
          <h2 id="titre-captures" className="sr-only">
            {t('capturesTitre')}
          </h2>
          <ul className="grid grid-cols-1 justify-items-center gap-6 sm:grid-cols-3">
            {CAPTURES.map((c) => (
              <li key={c.id} className="w-full max-w-64">
                <figure className="flex flex-col items-center gap-3">
                  <div className="overflow-hidden rounded-[28px] border-4 border-foreground/85 bg-card shadow-lg">
                    {(['light', 'dark'] as const).map((m) => (
                      <img
                        key={m}
                        src={`${base}vitrine/${c.id}-${langue}-${m}.webp`}
                        alt={t(c.alt)}
                        width={360}
                        height={780}
                        loading={c.id === 'bibliotheque' ? 'eager' : 'lazy'}
                        className={m === 'light' ? 'block h-auto w-full dark:hidden' : 'hidden h-auto w-full dark:block'}
                      />
                    ))}
                  </div>
                  <figcaption className="text-center text-sm text-muted-foreground">{t(c.alt)}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="titre-pour" className="mb-14 grid gap-4 sm:grid-cols-2">
          <h2 id="titre-pour" className="sr-only">
            {t('vitrinePourQui')}
          </h2>
          {(
            [
              ['vitrinePratiquer', 'vitrinePratiquerTexte', BookOpen],
              ['vitrineEnseigner', 'vitrineEnseignerTexte', GraduationCap],
            ] as const
          ).map(([titre, texte, I]) => (
            <div key={titre} className="rounded-xl border bg-card p-5 shadow-sm">
              <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold">
                <I className="size-5 text-primary" aria-hidden="true" />
                {t(titre)}
              </h3>
              <p className="text-muted-foreground">{t(texte)}</p>
            </div>
          ))}
        </section>

        <div className="grid gap-10 sm:grid-cols-2">
          <section aria-labelledby="titre-installer">
            <h2 id="titre-installer" className="mb-3">
              {t('installerTitre')}
            </h2>
            <ul className="flex flex-col gap-2 text-muted-foreground">
              {(['installerAndroid', 'installerIos', 'installerOrdi'] as const).map((k) => (
                <li key={k}>{t(k)}</li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="titre-principes">
            <h2 id="titre-principes" className="mb-3">
              {t('principes')}
            </h2>
            <ul className="flex flex-col gap-3">
              {PRINCIPES.map((p) => (
                <li key={p.cle} className="flex gap-3">
                  <p.icone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                  <span>{t(p.cle)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted-foreground">
          <a href={DEPOT} target="_blank" rel="noopener noreferrer" className="lien cible inline-flex items-center gap-1">
            {t('codeSource')}
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          {r.vitrineVue && (
            <Link to="/" className="lien cible">
              {t('retourAppli')}
            </Link>
          )}
          <span>{t('piedDonnees')}</span>
        </div>
      </footer>
    </div>
  );
}
