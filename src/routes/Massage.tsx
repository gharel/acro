// Massage et vol thérapeutique (spec 029) : techniques sourcées, précautions en tête de page.
import { HandHeart } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Chargement } from '@/components/Chargement';
import { EnTete } from '@/components/EnTete';
import { BandeauIllustration } from '@/components/Bandeau';
import { BlocEntree } from '@/components/BlocEntree';
import { useI18n } from '@/i18n';
import { useGroupes } from '@/data';

export default function Massage() {
  const { t } = useI18n();
  const tout = useGroupes(['bases', 'figures']);
  const liste = (tout ?? []).filter((e) => e.type === 'massage').sort((a, b) => Number(b.id === 'massage-securite') - Number(a.id === 'massage-securite'));
  return (
    <>
      <EnTete titre={t('massageTitre')} intro={t('massageIntro')} />
      <BandeauIllustration cle="page-massage" />
      <Alert className="mb-6 bg-warning-soft">
        <HandHeart aria-hidden="true" />
        <AlertDescription className="text-foreground">{t('alerteMassage')}</AlertDescription>
      </Alert>
      {!tout ? (
        <Chargement />
      ) : (
        <div className="flex flex-col gap-4">
          {liste.map((e) => (
            <BlocEntree key={e.id} e={e} />
          ))}
        </div>
      )}
    </>
  );
}
