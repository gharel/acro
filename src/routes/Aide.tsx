// Aide : questions fréquentes.
import { Link } from 'react-router';
import { ChevronDown } from 'lucide-react';
import { EnTete } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import type { Cle } from '@/i18n/fr';

const QUESTIONS: [Cle, Cle | null][] = [
  ['aideInstallerQ', null],
  ['aideSauvegardeQ', 'aideSauvegardeR'],
  ['aidePartageQ', 'aidePartageR'],
  ['aideNiveauQ', 'aideNiveauR'],
  ['aideRelectureQ', 'aideRelectureR'],
  ['aideElevesQ', 'aideElevesR'],
];

export default function Aide() {
  const { t } = useI18n();
  return (
    <>
      <EnTete titre={t('aideTitre')} />
      <div className="flex max-w-[70ch] flex-col gap-3">
        {QUESTIONS.map(([q, r]) => (
          <details key={q} className="group rounded-xl border bg-card px-4 shadow-sm open:pb-4">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 py-2 font-medium marker:hidden">
              {t(q)}
              <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            {r ? (
              <p>{t(r)}</p>
            ) : (
              <ul className="flex list-disc flex-col gap-1 pl-5">
                <li>{t('installerAndroid')}</li>
                <li>{t('installerIos')}</li>
                <li>{t('installerOrdi')}</li>
              </ul>
            )}
          </details>
        ))}
      </div>
      <p className="mt-6 flex flex-wrap gap-x-4 gap-y-2">
        <Link to="/apprendre/securite" className="lien cible">
          {t('avantDeVoler')}
        </Link>
        <Link to="/confidentialite" className="lien cible">
          {t('confidentialiteTitre')}
        </Link>
      </p>
    </>
  );
}
