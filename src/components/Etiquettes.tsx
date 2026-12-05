import { Badge } from '@/components/ui/badge';
import { useI18n } from '@/i18n';
import type { Entree } from '@/data';
import type { Cle } from '@/i18n/fr';
import { cn } from '@/lib/utils';

/** Pastilles d’une entrée : type, figure personnelle, famille, niveau, inversion, pratique, statut de saisie.
 *  `essentiel` : figure personnelle, niveau et inversion seulement (listes courtes). */
export function Etiquettes({ e, sansType = false, essentiel = false, className }: { e: Entree; sansType?: boolean; essentiel?: boolean; className?: string }) {
  const { t, famille, prise } = useI18n();
  return (
    <ul className={cn('flex flex-wrap gap-1.5', className)}>
      {!sansType && (
        <li>
          <Badge variant="secondary">{t(`type_${e.type}` as Cle)}</Badge>
        </li>
      )}
      {e.perso && (
        <li>
          <Badge className="bg-primary-soft text-foreground">{t('figurePersonnelle')}</Badge>
        </li>
      )}
      {!essentiel && e.famille && e.type !== 'role' && e.type !== 'forme' && e.type !== 'notion' && (
        <li>
          <Badge variant="outline">{famille(e.famille)}</Badge>
        </li>
      )}
      {!essentiel && e.prise && (
        <li>
          <Badge variant="outline">{prise(e.prise)}</Badge>
        </li>
      )}
      {e.niveau && (
        <li>
          <Badge variant="outline" title={e.niveau.estime ? t('niveauEstimeNote') : t('niveauIndicatif')}>
            {t(e.niveau.estime ? 'niveauEstime' : 'niveauN', { n: e.niveau.n })}
          </Badge>
        </li>
      )}
      {e.inversion && (
        <li>
          <Badge className="bg-warning-soft text-[color-mix(in_oklch,var(--warning)_55%,var(--foreground))]">{t('inversion')}</Badge>
        </li>
      )}
      {!essentiel && e.pratique && e.type !== 'pratique' && (
        <li>
          <Badge variant="outline" className="gap-1.5">
            <span aria-hidden="true" className={cn('size-2 rounded-[2px]', e.pratique === 'solaire' ? 'bg-solaire' : 'bg-lunaire')} />
            {t(e.pratique)}
          </Badge>
        </li>
      )}
      {!essentiel && e.statut === 'nom' && (
        <li>
          <Badge variant="outline" className="text-muted-foreground">
            {t('nomSeul')}
          </Badge>
        </li>
      )}
    </ul>
  );
}
