// Rappel discret après 30 jours sans export (spec 002), fermable.
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { reglerUn, useReglages } from '@/db/reglages';
import { db } from '@/db/db';
import { maintenant } from '@/lib/utils';

const JOUR = 86_400_000;

export function RappelSauvegarde() {
  const { t } = useI18n();
  const r = useReglages();
  const aDesDonnees = useLiveQuery(async () => (await db.progression.count()) + (await db.enchainements.count()) + (await db.notes.count()) > 0, []);
  const depuis = r.derniereSauvegarde ?? null;
  const ferme = r.rappelFerme && maintenant() - r.rappelFerme < 30 * JOUR;
  const premiere = useLiveQuery(async () => (await db.progression.orderBy('id').first())?.historique?.[0]?.date ?? null, []);
  const reference = depuis ?? premiere ?? null;
  if (!r.pret || !r.rappelSauvegarde || !aDesDonnees || ferme || !reference || maintenant() - reference < 30 * JOUR) return null;
  return (
    <div role="status" className="border-b bg-warning-soft">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-2 text-sm sm:px-6">
        <span>{t('rappelSauvegardeBandeau')}</span>
        <Link to="/donnees" className="lien font-medium">
          {t('exporter')}
        </Link>
        <Button size="icon-sm" variant="ghost" className="ml-auto" aria-label={t('fermer')} onClick={() => reglerUn('rappelFerme', Date.now())}>
          <X aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
