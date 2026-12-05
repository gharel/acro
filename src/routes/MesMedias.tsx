// Mes médias (spec 015) : place prise par fichier et au total, suppression groupée, alerte de stockage.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { TriangleAlert, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { Vignette } from '@/components/Medias';
import { useI18n } from '@/i18n';
import { entree, useGroupes } from '@/data';
import { db } from '@/db/db';
import { presqueSature, tailleLisible, trierMedias } from '@/lib/medias';

export default function MesMedias() {
  const { t, langue, date, nom } = useI18n();
  const medias = useLiveQuery(() => db.medias.orderBy('date').reverse().toArray(), []);
  const enchainements = useLiveQuery(() => db.enchainements.toArray(), []);
  useGroupes(['figures', 'mouvements', 'exercices']);
  const [choix, setChoix] = useState<Set<string>>(new Set());
  const [stockage, setStockage] = useState<{ usage: number; quota: number } | null>(null);
  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then((e) => setStockage({ usage: e.usage ?? 0, quota: e.quota ?? 0 }))
      .catch(() => undefined);
  }, [medias?.length]);
  if (!medias || !enchainements) return <Chargement />;

  const total = medias.reduce((s, m) => s + m.taille, 0);
  const rattachement = (cible: string) => {
    if (cible.startsWith('e:')) return enchainements.find((e) => e.id === cible.slice(2))?.nom ?? t('enchainementSupprimeCourt');
    if (cible.startsWith('s:')) return t('seanceDuJournal');
    const e = entree(cible);
    return e ? nom(e) : cible;
  };
  const supprimer = async () => {
    const avant = medias.filter((m) => choix.has(m.id));
    await db.medias.bulkDelete([...choix]);
    setChoix(new Set());
    toast(t('mediasSupprimes', { n: avant.length }), { action: { label: t('annuler'), onClick: () => db.medias.bulkPut(avant) } });
  };
  const basculer = (id: string, v: boolean) =>
    setChoix((c) => {
      const n = new Set(c);
      if (v) n.add(id);
      else n.delete(id);
      return n;
    });

  return (
    <>
      <EnTete titre={t('mesMediasTitre')} intro={t('mesMediasIntro')} />
      {medias.length > 0 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{t('mediasTotal', { n: medias.length })}</p>
            <p className="chiffres text-2xl font-semibold">{tailleLisible(total, langue)}</p>
          </div>
          {stockage && stockage.quota > 0 && (
            <div className="rounded-xl border bg-card p-4">
              <p className="text-sm text-muted-foreground">{t('stockageNavigateur')}</p>
              <p className="chiffres text-2xl font-semibold">
                {tailleLisible(stockage.usage, langue)} / {tailleLisible(stockage.quota, langue)}
              </p>
            </div>
          )}
        </div>
      )}
      {stockage && presqueSature(stockage.usage, stockage.quota) && (
        <p role="status" className="mb-6 flex gap-2 rounded-lg border border-warning bg-warning-soft p-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t('stockagePresquePlein')}
        </p>
      )}
      <Section
        titre={t('fichiers')}
        actions={
          choix.size > 0 && (
            <Button variant="destructive" onClick={supprimer}>
              <Trash2 aria-hidden="true" />
              {t('supprimerN', { n: choix.size })}
            </Button>
          )
        }
      >
        {medias.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('aucunMedia')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {trierMedias(medias).map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-xl border bg-card p-2">
                <Checkbox checked={choix.has(m.id)} onCheckedChange={(v) => basculer(m.id, v === true)} aria-label={t('choisirMedia', { nom: m.nom })} className="ml-1" />
                <Vignette media={m} className="aspect-video w-20 shrink-0 rounded-md bg-muted object-cover" />
                <Link to={`/media/${m.id}`} className="min-w-0 flex-1 underline-offset-4 hover:underline">
                  <span className="block truncate font-medium">{m.nom}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {rattachement(m.cible)} · {date(m.date)} · {tailleLisible(m.taille, langue)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
