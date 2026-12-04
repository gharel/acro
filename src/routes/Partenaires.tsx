// Partenaires (spec 014) : surnoms, rôles habituels, séances ensemble ; accès au Duo et à la jam.
import { useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, QrCode, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Chargement } from '@/components/Chargement';
import { FormPartenaire } from '@/components/Duo';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { db } from '@/db/db';
import { seancesAvec } from '@/lib/duo';
import type { Cle } from '@/i18n/fr';

export default function Partenaires() {
  const { t, date } = useI18n();
  const partenaires = useLiveQuery(() => db.partenaires.orderBy('surnom').toArray(), []);
  const seances = useLiveQuery(() => db.seances.orderBy('date').reverse().toArray(), []);
  const [ajout, setAjout] = useState(false);
  if (!partenaires || !seances) return <Chargement />;

  return (
    <>
      <EnTete
        titre={t('partenairesTitre')}
        intro={t('partenairesIntro')}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/duo">
                <QrCode aria-hidden="true" />
                {t('duoTitre')}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/jam">
                <Users aria-hidden="true" />
                {t('jamTitre')}
              </Link>
            </Button>
            <Button onClick={() => setAjout(true)}>
              <Plus aria-hidden="true" />
              {t('ajouterPartenaire')}
            </Button>
          </>
        }
      />
      <Section titre={t('mesPartenaires')}>
        {partenaires.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('aucunPartenaire')}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {partenaires.map((p) => {
              const ensemble = seancesAvec(seances, p.surnom);
              return (
                <li key={p.id}>
                  <Link to={`/partenaires/${p.id}`} className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4 shadow-sm hover:border-input">
                    <span className="font-semibold break-words">{p.surnom}</span>
                    {p.roles.length > 0 && (
                      <span className="flex flex-wrap gap-1">
                        {p.roles.map((r) => (
                          <Badge key={r} variant="secondary">
                            {t(`roleJournal_${r}` as Cle)}
                          </Badge>
                        ))}
                      </span>
                    )}
                    <span className="text-sm text-muted-foreground">{ensemble.length ? t('seancesEnsemble', { n: ensemble.length, date: date(ensemble[0].date) }) : t('aucuneSeanceEnsemble')}</span>
                    {p.objectif && <span className="text-sm">{t('objectifCourt', { objectif: p.objectif })}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
      {ajout && <FormPartenaire ouvert fermer={() => setAjout(false)} />}
    </>
  );
}
