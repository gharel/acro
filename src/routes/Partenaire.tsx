// Carnet de duo (spec 014) : objectif commun, figures à deux d’après le dernier échange Duo, historique commun.
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Pencil, QrCode, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Chargement } from '@/components/Chargement';
import { ComparaisonDuo, FormPartenaire } from '@/components/Duo';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { db } from '@/db/db';
import { seancesAvec } from '@/lib/duo';
import Introuvable from './Introuvable';
import type { Cle } from '@/i18n/fr';

export default function Partenaire() {
  const { id = '' } = useParams();
  const { t, date } = useI18n();
  const aller = useNavigate();
  const p = useLiveQuery(() => db.partenaires.get(id).then((x) => x ?? null), [id]);
  const seances = useLiveQuery(() => db.seances.toArray(), []);
  const progression = useLiveQuery(() => db.progression.toArray(), []);
  const [edition, setEdition] = useState(false);
  if (p === undefined || !seances || !progression) return <Chargement />;
  if (p === null) return <Introuvable />;

  const ensemble = seancesAvec(seances, p.surnom);
  const supprimer = async () => {
    await db.partenaires.delete(p.id);
    toast(t('partenaireSupprime'), { action: { label: t('annuler'), onClick: () => db.partenaires.put(p) } });
    aller('/partenaires');
  };

  return (
    <>
      <EnTete
        titre={p.surnom}
        intro={p.objectif ? t('objectifCourt', { objectif: p.objectif }) : t('carnetDuoIntro')}
        avant={
          <Button asChild variant="ghost" size="sm" className="self-start">
            <Link to="/partenaires">
              <ArrowLeft aria-hidden="true" />
              {t('partenairesTitre')}
            </Link>
          </Button>
        }
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/duo">
                <QrCode aria-hidden="true" />
                {t('comparerParQr')}
              </Link>
            </Button>
            <Button variant="outline" onClick={() => setEdition(true)}>
              <Pencil aria-hidden="true" />
              {t('modifier')}
            </Button>
            <Button variant="ghost" onClick={supprimer} aria-label={t('supprimerPartenaire', { nom: p.surnom })}>
              <Trash2 aria-hidden="true" />
            </Button>
          </>
        }
      />
      {p.roles.length > 0 && (
        <p className="-mt-3 mb-6 flex flex-wrap items-center gap-1 text-sm">
          <span className="text-muted-foreground">{t('rolesHabituels')} :</span>
          {p.roles.map((r) => (
            <Badge key={r} variant="secondary">
              {t(`roleJournal_${r}` as Cle)}
            </Badge>
          ))}
        </p>
      )}

      <Section titre={t('aDeux')}>
        {p.duo ? (
          <>
            <p className="mb-3 text-sm text-muted-foreground">{t('dernierEchange', { date: date(p.duo.date) })}</p>
            <ComparaisonDuo moi={progression} autre={p.duo.progression} surnom={p.surnom} />
          </>
        ) : (
          <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-4">
            <p className="text-muted-foreground">{t('pasEncoreEchange', { nom: p.surnom })}</p>
            <Button asChild>
              <Link to="/duo">
                <QrCode aria-hidden="true" />
                {t('comparerParQr')}
              </Link>
            </Button>
          </div>
        )}
      </Section>

      <Section titre={t('historiqueCommun')}>
        {ensemble.length === 0 ? (
          <p className="text-muted-foreground">{t('historiqueCommunVide', { nom: p.surnom })}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {ensemble.slice(0, 20).map((s) => (
              <li key={s.id} className="rounded-xl border bg-card p-3">
                <p className="font-medium break-words">{s.nom}</p>
                <p className="text-sm text-muted-foreground">
                  {date(s.date)} · {t('minutesN', { n: Math.round(s.duree / 60) })}
                  {s.type && ` · ${t(`typeSeance_${s.type}` as Cle)}`}
                </p>
                {s.correction && (
                  <p className="mt-1 text-sm">
                    {t('correctionCourt')} {s.correction}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {p.notes && (
        <Section titre={t('noteLibre')}>
          <p className="whitespace-pre-line">{p.notes}</p>
        </Section>
      )}
      {edition && <FormPartenaire partenaire={p} ouvert fermer={() => setEdition(false)} />}
    </>
  );
}
