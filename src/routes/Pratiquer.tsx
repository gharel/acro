// Pratiquer (specs 010, 011, 028) : mes enchaînements, séances types, tirage, atelier.
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Copy, Dices, Moon, Pencil, Play, Plus, Sun, SunMoon, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { db } from '@/db/db';
import { creer } from '@/lib/enchainements';
import { TYPES_SEANCE } from '@/lib/seances';
import type { Cle } from '@/i18n/fr';

const ICONES = { solaire: Sun, lunaire: Moon, mixte: SunMoon } as const;
const TEXTES: Record<string, Cle> = { solaire: 'seanceSolaireTexte', lunaire: 'seanceLunaireTexte', mixte: 'seanceMixteTexte' };

export default function Pratiquer() {
  const { t } = useI18n();
  const aller = useNavigate();
  const liste = useLiveQuery(() => db.enchainements.orderBy('modifie').reverse().toArray(), []);

  const supprimer = async (id: string) => {
    const avant = await db.enchainements.get(id);
    await db.enchainements.delete(id);
    toast(t('enchainementSupprime'), { action: { label: t('annuler'), onClick: () => avant && db.enchainements.put(avant) } });
  };
  const dupliquer = async (id: string) => {
    const e = await db.enchainements.get(id);
    if (e) aller(`/atelier/${await creer(t('copieDe', { nom: e.nom }), e.etapes)}`);
  };

  return (
    <>
      <EnTete
        titre={t('pratiquerTitre')}
        intro={t('pratiquerIntro')}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/tirage">
                <Dices aria-hidden="true" />
                {t('tirerAuSort')}
              </Link>
            </Button>
            <Button asChild>
              <Link to="/atelier">
                <Plus aria-hidden="true" />
                {t('nouvelEnchainement')}
              </Link>
            </Button>
          </>
        }
      />

      <Section titre={t('seancesTypes')}>
        <ul className="grid gap-3 sm:grid-cols-3">
          {TYPES_SEANCE.map((s) => {
            const I = ICONES[s as keyof typeof ICONES];
            return (
              <li key={s}>
                <Link to={`/lecteur/${s}`} className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4 shadow-sm hover:border-input">
                  <span className="flex items-center gap-2 font-semibold">
                    <I className={s === 'lunaire' ? 'size-5 text-lunaire' : s === 'solaire' ? 'size-5 text-solaire' : 'size-5 text-primary'} aria-hidden="true" />
                    {t(`seance_${s}` as Cle)}
                  </span>
                  <span className="text-sm text-muted-foreground">{t(TEXTES[s])}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section titre={t('mesEnchainements')}>
        {liste && liste.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('aucunEnchainement')}</p>}
        <ul className="flex flex-col gap-2">
          {(liste ?? []).map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-sm">
              <div className="min-w-0 flex-1">
                <Link to={`/atelier/${e.id}`} className="font-semibold break-words underline-offset-2 hover:underline">
                  {e.nom}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {e.etapes.length === 1 ? t('uneEtape') : t('nEtapes', { n: e.etapes.length })} · {e.joue ? t('joueNFois', { n: e.joue }) : t('jamaisJoue')}
                </p>
              </div>
              <div className="flex gap-1">
                <Button asChild size="sm">
                  <Link to={`/lecteur/${e.id}`}>
                    <Play aria-hidden="true" />
                    {t('lancer')}
                  </Link>
                </Button>
                <Button asChild size="icon-sm" variant="ghost" aria-label={`${t('modifier')} ${e.nom}`}>
                  <Link to={`/atelier/${e.id}`}>
                    <Pencil aria-hidden="true" />
                  </Link>
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label={`${t('dupliquer')} ${e.nom}`} onClick={() => dupliquer(e.id)}>
                  <Copy aria-hidden="true" />
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label={`${t('supprimer')} ${e.nom}`} onClick={() => supprimer(e.id)}>
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
