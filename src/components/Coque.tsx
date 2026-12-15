// Coque (spec 001) : barre du haut, barre latérale dès 900 px, onglets en bas sur téléphone.
import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { lienBibliotheque } from '@/lib/memoire-bibliotheque';
import { BookOpen, ChartNoAxesColumn, Ellipsis, GraduationCap, Languages, Play, Presentation, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { reglerUn, useReglages } from '@/db/reglages';
import { cn } from '@/lib/utils';
import { BoutonTheme } from './BoutonTheme';
import { Palette } from './Palette';
import { PremierLancement } from './PremierLancement';
import { BandeauPwa, BoutonInstaller } from './Pwa';
import { RappelSauvegarde } from './RappelSauvegarde';
import { Logo } from './Logo';
import { LienPerso } from './LienPerso';
import type { Cle } from '@/i18n/fr';

interface Lien {
  vers: string;
  cle: Cle;
  icone: typeof BookOpen;
  sous?: { vers: string; cle: Cle }[];
  actifSi?: string[];
  /** Libellé des onglets du bas sous 360 px, quand le nom complet ne tient pas. */
  court?: Cle;
}

export const NAVIGATION: Lien[] = [
  { vers: '/bibliotheque', cle: 'navBibliotheque', court: 'navBibliothequeCourt', icone: BookOpen, actifSi: ['/bibliotheque', '/fiche', '/mes-figures', '/figure-partagee'] },
  {
    vers: '/pratiquer',
    cle: 'navPratiquer',
    icone: Play,
    actifSi: ['/pratiquer', '/tirage', '/atelier', '/partage', '/carte', '/partenaires', '/duo', '/jam'],
    sous: [
      { vers: '/atelier', cle: 'nouvelEnchainement' },
      { vers: '/tirage', cle: 'tirageTitre' },
      { vers: '/carte', cle: 'carteTitre' },
      { vers: '/partenaires', cle: 'partenairesTitre' },
      { vers: '/duo', cle: 'duoTitre' },
      { vers: '/jam', cle: 'jamTitre' },
    ],
  },
  { vers: '/progres', cle: 'navProgres', icone: ChartNoAxesColumn, actifSi: ['/progres', '/journal'], sous: [{ vers: '/journal', cle: 'journalTitre' }] },
  {
    vers: '/apprendre',
    cle: 'navApprendre',
    icone: GraduationCap,
    sous: [
      { vers: '/apprendre/roles', cle: 'lesRoles' },
      { vers: '/apprendre/formes', cle: 'lesFormes' },
      { vers: '/apprendre/notions', cle: 'lesNotions' },
      { vers: '/apprendre/solaire', cle: 'acroSolaire' },
      { vers: '/apprendre/lunaire', cle: 'acroLunaire' },
      { vers: '/apprendre/massage', cle: 'massageTitre' },
      { vers: '/apprendre/securite', cle: 'avantDeVoler' },
      { vers: '/apprendre/lexique', cle: 'lexiqueTitre' },
      { vers: '/apprendre/quiz', cle: 'quizTitre' },
      { vers: '/apprendre/cartes', cle: 'cartesTitre' },
      { vers: '/apprendre/minuteur', cle: 'minuteurTitre' },
    ],
  },
  {
    vers: '/plus',
    cle: 'navPlus',
    icone: Ellipsis,
    actifSi: ['/plus', '/reglages', '/donnees', '/medias', '/media', '/confidentialite', '/a-propos', '/aide'],
    sous: [
      { vers: '/reglages', cle: 'reglagesTitre' },
      { vers: '/donnees', cle: 'donneesTitre' },
      { vers: '/medias', cle: 'mesMediasTitre' },
      { vers: '/confidentialite', cle: 'confidentialiteTitre' },
      { vers: '/a-propos', cle: 'aProposTitre' },
      { vers: '/aide', cle: 'aideTitre' },
    ],
  },
];

/** Espace enseignant (specs 017 à 020) : dans la barre latérale quand le mode est activé ; sur téléphone, par la page Plus. */
export const ENSEIGNER: Lien = {
  vers: '/enseigner',
  cle: 'navEnseigner',
  icone: Presentation,
  actifSi: ['/enseigner', '/classe'],
  sous: [
    { vers: '/enseigner/cours', cle: 'navCours' },
    { vers: '/enseigner/eleves', cle: 'eleves' },
    { vers: '/classe', cle: 'modeClasse' },
  ],
};

function estActif(l: Lien, chemin: string) {
  return (l.actifSi ?? [l.vers]).some((p) => chemin === p || chemin.startsWith(p + '/'));
}

export function Coque() {
  const { t } = useI18n();
  const r = useReglages();
  const { pathname } = useLocation();
  const [palette, setPalette] = useState(false);
  const onglets = r.modeEnseignant ? NAVIGATION.map((l) => (l.vers === '/progres' ? ENSEIGNER : l)) : NAVIGATION;
  const laterale = r.modeEnseignant ? [...NAVIGATION.slice(0, 4), ENSEIGNER, ...NAVIGATION.slice(4)] : NAVIGATION;

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((o) => !o);
      }
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, []);

  // Premier passage sur l’accueil : la vitrine d’abord, puis les trois questions (spec 025). Un lien partagé ouvre directement sa page.
  if (r.pret && !r.accueilFait && !r.vitrineVue && pathname === '/') return <Navigate to="/decouvrir" replace />;

  return (
    <div className="min-h-dvh">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2">
        {t('allerAuContenu')}
      </a>
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-14 items-center gap-2 px-3 sm:px-4">
          <Link
            to="/"
            className="flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold pointer-coarse:min-h-11 pointer-coarse:min-w-11"
            aria-label={`${t('appNom')}, ${t('navAccueil')}`}
          >
            <Logo className="size-7" />
            <span className="text-base max-[359px]:sr-only">{t('appNom')}</span>
          </Link>
          <Button
            variant="outline"
            className={cn('ml-2 h-9 min-w-0 flex-1 justify-start gap-2 text-muted-foreground sm:max-w-80', pathname === '/bibliotheque' && 'max-sm:invisible')}
            onClick={() => setPalette(true)}
            aria-keyshortcuts="Control+K"
          >
            <Search aria-hidden="true" />
            <span className="truncate sm:hidden">{t('rechercher')}</span>
            <span className="truncate max-sm:hidden">{t('rechercherRaccourci')}</span>
            <kbd className="ml-auto hidden rounded border px-1.5 text-xs md:inline" aria-hidden="true">
              Ctrl K
            </kbd>
          </Button>
          <div className="ml-auto flex items-center gap-1">
            <BoutonInstaller />
            <Button variant="ghost" size="icon" onClick={() => reglerUn('langue', r.langue === 'fr' ? 'en' : 'fr')} aria-label={t('autreLangueNom')} title={t('autreLangueNom')}>
              <Languages aria-hidden="true" />
            </Button>
            <BoutonTheme />
            <LienPerso />
          </div>
        </div>
      </header>

      <div className="min-[900px]:grid min-[900px]:grid-cols-[240px_1fr]">
        <nav aria-label={t('navPrincipale')} className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] overflow-y-auto border-r bg-sidebar p-3 min-[900px]:block">
          <ul className="flex flex-col gap-0.5">
            {laterale.map((l) => (
              <li key={l.vers}>
                <NavLink
                  to={l.vers === '/bibliotheque' ? lienBibliotheque(pathname) : l.vers}
                  state={l.vers === '/bibliotheque' && pathname !== '/bibliotheque' ? { retour: true } : undefined}
                  className={cn('flex h-9 items-center gap-2 rounded-md px-2 text-sm font-medium hover:bg-sidebar-accent', estActif(l, pathname) && 'bg-sidebar-accent')}
                  aria-current={estActif(l, pathname) ? 'page' : undefined}
                >
                  <l.icone className={cn('size-4', estActif(l, pathname) && 'text-primary')} aria-hidden="true" />
                  {t(l.cle)}
                </NavLink>
                {l.sous && estActif(l, pathname) && (
                  <ul className="mt-0.5 mb-1 ml-6 flex flex-col gap-0.5 border-l pl-2">
                    {l.sous.map((s) => (
                      <li key={s.vers}>
                        <NavLink
                          to={s.vers}
                          end
                          className={({ isActive }) =>
                            cn('flex min-h-8 items-center rounded-md px-2 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground', isActive && 'bg-sidebar-accent text-foreground')
                          }
                        >
                          {t(s.cle)}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          <BandeauPwa />
          <RappelSauvegarde />
          <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 pt-6 pb-28 outline-none sm:px-6 min-[900px]:pb-10">
            <Outlet />
          </main>
          <footer className="mx-auto max-w-5xl px-4 pb-28 text-sm text-muted-foreground sm:px-6 min-[900px]:pb-8">{t('piedDonnees')}</footer>
        </div>
      </div>

      <nav aria-label={t('navPrincipale')} className="zone-sure-bas fixed inset-x-0 bottom-0 z-30 border-t bg-background min-[900px]:hidden">
        <ul className="grid grid-cols-5">
          {/* Mode enseignant : l’onglet Enseigner prend la place de Progrès, qui passe dans Plus. */}
          {onglets.map((l) => {
            const actif = estActif(l, pathname) || (l.vers === '/plus' && estActif(r.modeEnseignant ? NAVIGATION[2] : ENSEIGNER, pathname));
            return (
              <li key={l.vers}>
                <NavLink
                  to={l.vers === '/bibliotheque' ? lienBibliotheque(pathname) : l.vers}
                  state={l.vers === '/bibliotheque' && pathname !== '/bibliotheque' ? { retour: true } : undefined}
                  aria-current={actif ? 'page' : undefined}
                  className={cn('flex h-16 flex-col items-center justify-center gap-1 text-[11px] leading-tight font-medium text-muted-foreground min-[360px]:text-xs', actif && 'text-foreground')}
                >
                  <l.icone className={cn('size-5', actif && 'text-primary')} aria-hidden="true" />
                  {/* Sous 360 px, le libellé court évite « Biblioth… » ; le nom complet reste celui du lien. */}
                  <span className={cn('max-w-full px-0.5 text-center', l.court && 'max-[359px]:sr-only')}>{t(l.cle)}</span>
                  {l.court && (
                    <span className="max-w-full px-0.5 text-center min-[360px]:hidden" aria-hidden="true">
                      {t(l.court)}
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <Palette ouvert={palette} onOuvert={setPalette} />
      {r.pret && !r.accueilFait && <PremierLancement />}
      <ScrollRestoration />
    </div>
  );
}
