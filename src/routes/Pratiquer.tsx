// Pratiquer (specs 010, 011, 028) : mes enchaînements, séances types, tirage, atelier.
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Copy, Dices, Moon, Network, Pencil, Play, Plus, QrCode, Repeat, Shuffle, Sun, SunMoon, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { useGroupes } from '@/data';
import { db, type Enchainement } from '@/db/db';
import { creer } from '@/lib/enchainements';
import { TYPES_SEANCE } from '@/lib/seances';
import type { Cle } from '@/i18n/fr';
import { cn } from '@/lib/utils';

const ICONES = { solaire: Sun, lunaire: Moon, mixte: SunMoon } as const;
const TEXTES: Record<string, Cle> = { solaire: 'seanceSolaireTexte', lunaire: 'seanceLunaireTexte', mixte: 'seanceMixteTexte' };

export default function Pratiquer() {
  const { t, nom } = useI18n();
  const aller = useNavigate();
  const liste = useLiveQuery(() => db.enchainements.orderBy('modifie').reverse().toArray(), []);
  const mouvements = useGroupes(['mouvements']);
  const [toutes, setToutes] = useState(false);
  const prets = useMemo(
    () => (mouvements ?? []).filter((e) => e.type === 'machine' && (e.suiteCles?.length ?? 0) > 1).sort((a, b) => (a.niveau?.n ?? 9) - (b.niveau?.n ?? 9) || nom(a).localeCompare(nom(b), 'fr')),
    [mouvements, nom],
  );

  const supprimer = async (id: string) => {
    const avant = await db.enchainements.get(id);
    await db.enchainements.delete(id);
    toast(t('enchainementSupprime'), { action: { label: t('annuler'), onClick: () => avant && db.enchainements.put(avant) } });
  };
  const dupliquer = async (id: string) => {
    const e = await db.enchainements.get(id);
    if (e) aller(`/atelier/${await creer(t('copieDe', { nom: e.nom }), e.etapes)}`);
  };

  const sectionMes = <SectionMes liste={liste ?? []} supprimer={supprimer} dupliquer={dupliquer} />;

  return (
    <>
      <EnTete titre={t('pratiquerTitre')} intro={t('pratiquerIntro')} />

      {/* Trois départs, en tuiles égales : créer, laisser le hasard choisir, explorer la carte. */}
      <ul className="mb-8 grid grid-cols-3 gap-2 sm:gap-3">
        {(
          [
            ['/atelier', Plus, 'nouvelEnchainement', true],
            ['/tirage', Dices, 'tirerAuSort', false],
            ['/carte', Network, 'carteTitre', false],
          ] as const
        ).map(([vers, I, cle, principal]) => (
          <li key={vers}>
            <Link
              to={vers}
              className={cn(
                'flex h-full min-h-20 flex-col items-center justify-center gap-2 rounded-xl border p-2 text-center text-[13px] leading-tight font-medium hyphens-auto shadow-sm min-[360px]:p-3 min-[360px]:text-sm sm:flex-row sm:justify-start sm:text-left',
                principal ? 'border-primary bg-primary text-primary-foreground hover:bg-primary/90' : 'bg-card hover:border-input hover:bg-accent',
              )}
            >
              <I className="size-5 shrink-0" aria-hidden="true" />
              {t(cle)}
            </Link>
          </li>
        ))}
      </ul>

      {liste && liste.length > 0 && sectionMes}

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

      {prets.length > 0 && (
        <Section
          titre={t('pretsAJouer')}
          actions={
            prets.length > 6 && (
              <Button variant="ghost" size="sm" onClick={() => setToutes((x) => !x)} aria-expanded={toutes} aria-controls="prets">
                {toutes ? t('afficherMoins') : t('toutAfficherN', { n: prets.length })}
              </Button>
            )
          }
        >
          <p className="mb-3 text-sm text-muted-foreground">{t('pretsAJouerTexte')}</p>
          <ul id="prets" className="grid gap-2 sm:grid-cols-2">
            {(toutes ? prets : prets.slice(0, 6)).map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm">
                <div className="min-w-0 flex-1">
                  <Link to={`/fiche/${m.id}`} className="font-medium break-words underline-offset-2 hover:underline">
                    {nom(m)}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {t('nPositions', { n: m.suiteCles!.length })}
                    {m.niveau?.n ? ` · ${t('niveauN', { n: m.niveau.n })}` : ''}
                  </p>
                </div>
                <Button asChild size="icon" variant="outline" aria-label={`${t('jouerEnBoucle')} · ${nom(m)}`}>
                  <Link to={`/lecteur/m:${m.id}`}>
                    <Repeat aria-hidden="true" />
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section titre={t('aPlusieurs')}>
        <ul className="grid gap-3 sm:grid-cols-3">
          {(
            [
              ['/partenaires', Users, 'partenairesTitre', 'partenairesCarte'],
              ['/duo', QrCode, 'duoTitre', 'duoCarte'],
              ['/jam', Shuffle, 'jamTitre', 'jamCarte'],
            ] as const
          ).map(([vers, I, titre, texte]) => (
            <li key={vers}>
              <Link to={vers} className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4 shadow-sm hover:border-input">
                <span className="flex items-center gap-2 font-semibold">
                  <I className="size-5 text-primary" aria-hidden="true" />
                  {t(titre)}
                </span>
                <span className="text-sm text-muted-foreground">{t(texte)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {liste && liste.length === 0 && sectionMes}
    </>
  );
}

function SectionMes({ liste, supprimer, dupliquer }: { liste: Enchainement[]; supprimer: (id: string) => void; dupliquer: (id: string) => void }) {
  const { t } = useI18n();
  return (
    <Section titre={t('mesEnchainements')}>
      {liste.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('aucunEnchainement')}</p>}
      <ul className="flex flex-col gap-2">
        {liste.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-sm">
            <div className="min-w-0 flex-1 basis-48">
              <Link to={`/atelier/${e.id}`} className="font-semibold break-words underline-offset-2 hover:underline">
                {e.nom}
              </Link>
              <p className="text-sm text-muted-foreground">
                {t('nEtapes', { n: e.etapes.length })} · {e.joue ? t('joueNFois', { n: e.joue }) : t('jamaisJoue')}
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
  );
}
