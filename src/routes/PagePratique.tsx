// Acroyoga solaire et lunaire (spec 028) : définition sourcée, éléments, figures d’exemple, séance type.
import { Link } from 'react-router';
import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { BandeauIllustration } from '@/components/Bandeau';
import { BlocEntree } from '@/components/BlocEntree';
import { CarteEntree } from '@/components/CarteEntree';
import { useI18n } from '@/i18n';
import { useGroupes } from '@/data';

export default function PagePratique({ cle }: { cle: 'solaire' | 'lunaire' }) {
  const { t } = useI18n();
  const tout = useGroupes(['bases', 'figures']);
  const e = tout?.find((x) => x.id === `pratique-${cle}`);
  const exemples = (tout ?? []).filter((x) => x.type === 'figure' && x.pratique === cle && x.picto).slice(0, 6);

  return (
    <>
      <EnTete
        titre={t(cle === 'solaire' ? 'acroSolaire' : 'acroLunaire')}
        intro={t(cle === 'solaire' ? 'acroSolaireTexte' : 'acroLunaireTexte')}
        actions={
          <Button asChild>
            <Link to={`/lecteur/${cle}`}>
              <Play aria-hidden="true" />
              {t(cle === 'solaire' ? 'seance_solaire' : 'seance_lunaire')}
            </Link>
          </Button>
        }
      />
      <BandeauIllustration cle={`page-${cle}`} />
      {!tout ? (
        <Chargement />
      ) : (
        <>
          {e && (
            <div className="mb-8">
              <BlocEntree e={e} />
            </div>
          )}
          <p className="mb-8 rounded-xl border bg-warning-soft p-4">{cle === 'lunaire' ? t('alerteMassage') : t('rappelParade') + ' ' + t('rappelEchauffement')}</p>
          {exemples.length > 0 && (
            <Section titre={t('exemplesFigures')}>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {exemples.map((x) => (
                  <li key={x.id}>
                    <CarteEntree e={x} vue="liste" />
                  </li>
                ))}
              </ul>
            </Section>
          )}
          <Link to={`/bibliotheque?pra=${cle}`} className="lien">
            {t('voirTout')}
          </Link>
        </>
      )}
    </>
  );
}
