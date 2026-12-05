// Signaux de sécurité sur les fiches (spec 016) : inversion, niveau 3 ou plus, pops et whips, massage.
import { HandHeart, ShieldAlert, TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useI18n } from '@/i18n';
import type { Entree } from '@/data';
import type { Cle } from '@/i18n/fr';

export function avertissementsDe(e: Pick<Entree, 'type' | 'inversion' | 'niveau'>): Cle[] {
  const l: Cle[] = [];
  if (e.type === 'pop' || e.type === 'whip') l.push('alertePopWhip');
  if (e.inversion) l.push('alerteInversion');
  if ((e.niveau?.n ?? 0) >= 3 && e.type !== 'pop' && e.type !== 'whip') l.push('alerteNiveau3');
  if (e.type === 'massage') l.push('alerteMassage');
  return l;
}

export function Avertissements({ e }: { e: Entree }) {
  const { t } = useI18n();
  const l = avertissementsDe(e);
  if (!l.length) return null;
  const classe = 'border-[color-mix(in_oklab,var(--warning)_40%,transparent)] bg-warning-soft';
  if (l.length === 1) {
    const I = l[0] === 'alerteMassage' ? HandHeart : l[0] === 'alerteNiveau3' ? ShieldAlert : TriangleAlert;
    return (
      <Alert className={classe}>
        <I aria-hidden="true" />
        <AlertDescription className="text-foreground">{t(l[0])}</AlertDescription>
      </Alert>
    );
  }
  // Plusieurs signaux : un seul encadré, une ligne par signal.
  return (
    <Alert className={classe}>
      <TriangleAlert aria-hidden="true" />
      <AlertDescription className="text-foreground">
        <ul className="flex list-disc flex-col gap-1 pl-4">
          {l.map((c) => (
            <li key={c}>{t(c)}</li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
