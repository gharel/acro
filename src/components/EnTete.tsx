import { useEffect, type ReactNode } from 'react';
import { useI18n } from '@/i18n';

/** En-tête d’écran : une seule h1, une phrase d’introduction, le titre de l’onglet. */
export function EnTete({ titre, intro, actions, avant }: { titre: string; intro?: ReactNode; actions?: ReactNode; avant?: ReactNode }) {
  const { t } = useI18n();
  useEffect(() => {
    document.title = titre === t('appNom') ? t('appNom') : `${titre} · ${t('appNom')}`;
  }, [titre, t]);
  return (
    <header className="mb-6 flex flex-col gap-3">
      {avant}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="min-w-0 break-words">{titre}</h1>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {intro && <p className="max-w-[68ch] text-muted-foreground">{intro}</p>}
    </header>
  );
}

export function Section({ titre, children, id, actions }: { titre: string; children: ReactNode; id?: string; actions?: ReactNode }) {
  return (
    <section className="mb-8" aria-labelledby={id}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id={id}>{titre}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}
