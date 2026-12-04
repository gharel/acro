import { Contrast, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { changerTheme, useTheme, type Theme } from '@/lib/theme';

const SUIVANT: Record<Theme, Theme> = { systeme: 'light', light: 'dark', dark: 'systeme' };

/** Bouton de thème à trois états, commun aux outils de gharel.github.io (#bouton-theme). */
export function BoutonTheme() {
  const { t } = useI18n();
  const theme = useTheme();
  const nom = theme === 'light' ? t('themeClair') : theme === 'dark' ? t('themeSombre') : t('themeSysteme');
  const Icone = theme === 'light' ? Sun : theme === 'dark' ? Moon : Contrast;
  return (
    <Button id="bouton-theme" variant="ghost" size="icon" aria-label={nom} title={nom} onClick={() => changerTheme(SUIVANT[theme])}>
      <Icone aria-hidden="true" />
    </Button>
  );
}
