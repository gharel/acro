// Confidentialité (spec 002) : ce qui est stocké, ce qui part ailleurs (rien), les liens de partage.
import { EnTete } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import type { Cle } from '@/i18n/fr';

const BLOCS: [Cle, Cle][] = [
  ['confStocke', 'confStockeTexte'],
  ['confNulle', 'confNulleTexte'],
  ['confPartage', 'confPartageTexte'],
  ['confEffacer', 'confEffacerTexte'],
];

export default function Confidentialite() {
  const { t } = useI18n();
  return (
    <>
      <EnTete titre={t('confidentialiteTitre')} intro={t('piedDonnees')} />
      <div className="flex max-w-[70ch] flex-col gap-6">
        {BLOCS.map(([titre, texte]) => (
          <section key={titre}>
            <h2 className="mb-1 text-lg font-semibold">{t(titre)}</h2>
            <p>{t(texte)}</p>
          </section>
        ))}
      </div>
    </>
  );
}
