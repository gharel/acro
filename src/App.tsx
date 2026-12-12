import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { createHashRouter, RouterProvider } from 'react-router';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Coque } from '@/components/Coque';
import { Chargement } from '@/components/Chargement';
import { retirerLancement } from '@/lib/lancement';
import { FournisseurLangue } from '@/i18n';
import { useReglages } from '@/db/reglages';

// Écrans chargés à la demande : le paquet initial reste léger (spec 021).
const Accueil = lazy(() => import('@/routes/Accueil'));
const Bibliotheque = lazy(() => import('@/routes/Bibliotheque'));
const Fiche = lazy(() => import('@/routes/Fiche'));
const Pratiquer = lazy(() => import('@/routes/Pratiquer'));
const Tirage = lazy(() => import('@/routes/Tirage'));
const Atelier = lazy(() => import('@/routes/Atelier'));
const Partage = lazy(() => import('@/routes/Partage'));
const Lecteur = lazy(() => import('@/routes/Lecteur'));
const Progres = lazy(() => import('@/routes/Progres'));
const Carte = lazy(() => import('@/routes/Carte'));
const Contribuer = lazy(() => import('@/routes/Contribuer'));
const Apprendre = lazy(() => import('@/routes/Apprendre'));
const PageBases = lazy(() => import('@/routes/PageBases'));
const PagePratique = lazy(() => import('@/routes/PagePratique'));
const Massage = lazy(() => import('@/routes/Massage'));
const Securite = lazy(() => import('@/routes/Securite'));
const Plus = lazy(() => import('@/routes/Plus'));
const Reglages = lazy(() => import('@/routes/Reglages'));
const Donnees = lazy(() => import('@/routes/Donnees'));
const Confidentialite = lazy(() => import('@/routes/Confidentialite'));
const APropos = lazy(() => import('@/routes/APropos'));
const Aide = lazy(() => import('@/routes/Aide'));
const Introuvable = lazy(() => import('@/routes/Introuvable'));
const Vitrine = lazy(() => import('@/routes/Vitrine'));
const Lexique = lazy(() => import('@/routes/Lexique'));
const Quiz = lazy(() => import('@/routes/Quiz'));
const Cartes = lazy(() => import('@/routes/Cartes'));
const Minuteur = lazy(() => import('@/routes/Minuteur'));
const Journal = lazy(() => import('@/routes/Journal'));
const MinuteurLecture = lazy(() => import('@/routes/MinuteurLecture'));
const Partenaires = lazy(() => import('@/routes/Partenaires'));
const Partenaire = lazy(() => import('@/routes/Partenaire'));
const Duo = lazy(() => import('@/routes/Duo'));
const DuoRecu = lazy(() => import('@/routes/DuoRecu'));
const Jam = lazy(() => import('@/routes/Jam'));
const JamDirect = lazy(() => import('@/routes/JamDirect'));
const MediaAnalyse = lazy(() => import('@/routes/MediaAnalyse'));
const MesMedias = lazy(() => import('@/routes/MesMedias'));
const Comparer = lazy(() => import('@/routes/Comparer'));
const Enseigner = lazy(() => import('@/routes/Enseigner'));
const GroupeEns = lazy(() => import('@/routes/GroupeEns'));
const Eleves = lazy(() => import('@/routes/Eleves'));
const Eleve = lazy(() => import('@/routes/Eleve'));
const Cours = lazy(() => import('@/routes/Cours'));
const ListeCours = lazy(() => import('@/routes/ListeCours'));
const Cycle = lazy(() => import('@/routes/Cycle'));
const Classe = lazy(() => import('@/routes/Classe'));
const Projection = lazy(() => import('@/routes/Projection'));
const Imprimer = lazy(() => import('@/routes/Imprimer'));
const FigurePerso = lazy(() => import('@/routes/FigurePerso'));
const FigureRecue = lazy(() => import('@/routes/FigureRecue'));
const Editeur = lazy(() => import('@/routes/Editeur'));
const Planche = lazy(() => import('@/routes/Planche'));

/** Monté avec l’écran une fois son code chargé : retire l’écran de lancement (spec 040). */
function Pret() {
  useEffect(retirerLancement, []);
  return null;
}

const s = (n: ReactNode) => (
  <Suspense fallback={<Chargement />}>
    <Pret />
    {n}
  </Suspense>
);

const routeur = createHashRouter([
  {
    element: <Coque />,
    children: [
      { path: '/', element: s(<Accueil />) },
      { path: '/bibliotheque', element: s(<Bibliotheque />) },
      { path: '/fiche/:id', element: s(<Fiche />) },
      { path: '/mes-figures/nouvelle', element: s(<FigurePerso />) },
      { path: '/mes-figures/:id', element: s(<FigurePerso />) },
      { path: '/figure-partagee/:code', element: s(<FigureRecue />) },
      { path: '/pratiquer', element: s(<Pratiquer />) },
      { path: '/tirage', element: s(<Tirage />) },
      { path: '/atelier', element: s(<Atelier />) },
      { path: '/atelier/:id', element: s(<Atelier />) },
      { path: '/partage/:code', element: s(<Partage />) },
      { path: '/progres', element: s(<Progres />) },
      { path: '/journal', element: s(<Journal />) },
      { path: '/partenaires', element: s(<Partenaires />) },
      { path: '/partenaires/:id', element: s(<Partenaire />) },
      { path: '/duo', element: s(<Duo />) },
      { path: '/duo/:code', element: s(<DuoRecu />) },
      { path: '/jam', element: s(<Jam />) },
      { path: '/media/:id', element: s(<MediaAnalyse />) },
      { path: '/medias', element: s(<MesMedias />) },
      { path: '/medias/comparer', element: s(<Comparer />) },
      { path: '/enseigner', element: s(<Enseigner />) },
      { path: '/enseigner/groupe/:id', element: s(<GroupeEns />) },
      { path: '/enseigner/eleves', element: s(<Eleves />) },
      { path: '/enseigner/eleve/:id', element: s(<Eleve />) },
      { path: '/enseigner/cours', element: s(<ListeCours />) },
      { path: '/enseigner/cours/:id', element: s(<Cours />) },
      { path: '/enseigner/cycle/:id', element: s(<Cycle />) },
      { path: '/carte', element: s(<Carte />) },
      { path: '/contribuer', element: s(<Contribuer />) },
      { path: '/editeur', element: s(<Editeur />) },
      { path: '/planche', element: s(<Planche />) },
      { path: '/apprendre', element: s(<Apprendre />) },
      { path: '/apprendre/roles', element: s(<PageBases type="role" />) },
      { path: '/apprendre/formes', element: s(<PageBases type="forme" />) },
      { path: '/apprendre/notions', element: s(<PageBases type="notion" />) },
      { path: '/apprendre/solaire', element: s(<PagePratique cle="solaire" />) },
      { path: '/apprendre/lunaire', element: s(<PagePratique cle="lunaire" />) },
      { path: '/apprendre/massage', element: s(<Massage />) },
      { path: '/apprendre/securite', element: s(<Securite />) },
      { path: '/apprendre/lexique', element: s(<Lexique />) },
      { path: '/apprendre/quiz', element: s(<Quiz />) },
      { path: '/apprendre/cartes', element: s(<Cartes />) },
      { path: '/apprendre/minuteur', element: s(<Minuteur />) },
      { path: '/plus', element: s(<Plus />) },
      { path: '/reglages', element: s(<Reglages />) },
      { path: '/donnees', element: s(<Donnees />) },
      { path: '/confidentialite', element: s(<Confidentialite />) },
      { path: '/a-propos', element: s(<APropos />) },
      { path: '/aide', element: s(<Aide />) },
      { path: '*', element: s(<Introuvable />) },
    ],
  },
  { path: '/lecteur/:source', element: s(<Lecteur />) },
  { path: '/decouvrir', element: s(<Vitrine />) },
  { path: '/minuteur', element: s(<MinuteurLecture />) },
  { path: '/jam/direct', element: s(<JamDirect />) },
  { path: '/classe/:id?', element: s(<Classe />) },
  { path: '/projection', element: s(<Projection />) },
  { path: '/imprimer/:doc/:id?', element: s(<Imprimer />) },
]);

export function App() {
  const r = useReglages();
  useEffect(() => {
    document.documentElement.lang = r.langue;
  }, [r.langue]);
  return (
    <FournisseurLangue langue={r.langue}>
      <TooltipProvider delayDuration={300}>
        <RouterProvider router={routeur} />
        <Toaster position="top-center" />
      </TooltipProvider>
    </FournisseurLangue>
  );
}
