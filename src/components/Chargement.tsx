import { useI18n } from '@/i18n';

export function Chargement() {
  const { t } = useI18n();
  return (
    <p role="status" className="py-10 text-center text-sm text-muted-foreground">
      {t('chargement')}
    </p>
  );
}
