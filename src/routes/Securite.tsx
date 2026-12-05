// « Avant de voler » (spec 016) : le parcours de sécurité pour qui débute.
import { useEffect } from 'react';
import { Link } from 'react-router';
import { EnTete } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { reglerUn } from '@/db/reglages';
import type { Cle } from '@/i18n/fr';

const ETAPES: [Cle, Cle][] = [
  ['secuRoles', 'secuRolesTexte'],
  ['secuMots', 'secuMotsTexte'],
  ['secuEchauffement', 'secuEchauffementTexte'],
  ['secuSurface', 'secuSurfaceTexte'],
  ['secuParade', 'secuParadeTexte'],
  ['secuDescendre', 'secuDescendreTexte'],
  ['secuConsentement', 'secuConsentementTexte'],
  ['secuContre', 'secuContreTexte'],
];

export default function Securite() {
  const { t } = useI18n();
  // Lu une fois : l’accueil ne propose plus la carte « Vous débutez ? ».
  useEffect(() => {
    reglerUn('securiteVue', true);
  }, []);
  return (
    <>
      <EnTete titre={t('avantDeVoler')} intro={t('secuIntro')} />
      <ol className="flex flex-col gap-3">
        {ETAPES.map(([titre, texte], i) => (
          <li key={titre} className="flex gap-4 rounded-xl border bg-card p-4 shadow-sm">
            <span className="chiffres grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft font-semibold text-primary" aria-hidden="true">
              {i + 1}
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold">{t(titre)}</h2>
              <p className="mt-1 max-w-[70ch]">{t(texte)}</p>
              {titre === 'secuEchauffement' && (
                <Link to="/lecteur/echauffement" className="lien cible mt-2 inline-block text-sm">
                  {t('lancerEchauffement')}
                </Link>
              )}
              {titre === 'secuDescendre' && (
                <Link to={`/bibliotheque?t=exercice&fam=${encodeURIComponent('Chutes et sorties de secours')}`} className="lien cible mt-2 inline-block text-sm">
                  {t('voirExercicesChute')}
                </Link>
              )}
              {titre === 'secuRoles' && (
                <Link to="/apprendre/roles" className="lien cible mt-2 inline-block text-sm">
                  {t('lesRoles')}
                </Link>
              )}
              {titre === 'secuMots' && (
                <Link to="/apprendre/notions#notion-communication-verbal-cues" className="lien cible mt-2 inline-block text-sm">
                  {t('lesNotions')}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-6 font-medium">{t('secuCours')}</p>
    </>
  );
}
