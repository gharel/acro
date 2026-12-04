import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { EnTete } from '@/components/EnTete';
import { useI18n } from '@/i18n';

export default function Introuvable() {
  const { t } = useI18n();
  return (
    <>
      <EnTete titre={t('introuvable')} />
      <Button asChild>
        <Link to="/">{t('revenirAccueil')}</Link>
      </Button>
    </>
  );
}
