// Jam (spec 014) : présents et rôles possibles, rythme des rotations, aperçu du premier tour, lancement plein écran.
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Play, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Chargement } from '@/components/Chargement';
import { GroupeLigne } from '@/components/Duo';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { db } from '@/db/db';
import { reglerUn, useReglages, type ConfigJam } from '@/db/reglages';
import { nouvelleGraine } from '@/lib/hasard';
import { planJam, ROLES_JAM, type RoleJam } from '@/lib/jam';
import type { Cle } from '@/i18n/fr';

const DEFAUT: Omit<ConfigJam, 'graine'> = { presents: [], minutes: 5, changement: 30, tours: 6, niveau: 2 };

export default function Jam() {
  const { t } = useI18n();
  const aller = useNavigate();
  const r = useReglages();
  const partenaires = useLiveQuery(() => db.partenaires.orderBy('surnom').toArray(), []);
  const [nouveau, setNouveau] = useState('');
  const c = r.jam ?? { ...DEFAUT, graine: 0 };
  // Chaque changement est gardé : la liste des présents est prête pour la prochaine jam.
  const regler = (x: Partial<ConfigJam>) => reglerUn('jam', { ...c, ...x });
  const apercu = useMemo(() => (c.presents.length >= 2 ? planJam(c.presents, 1, 1)[0] : []), [c.presents]);
  if (!partenaires) return <Chargement />;

  const present = (s: string) => c.presents.some((p) => p.surnom.toLowerCase() === s.trim().toLowerCase());
  const ajouter = (surnom: string, roles: RoleJam[] = ['base', 'voltige']) => {
    const s = surnom.trim().slice(0, 40);
    if (!s || present(s)) return;
    regler({ presents: [...c.presents, { surnom: s, roles: roles.length ? roles : ['base', 'voltige'] }] });
  };
  const lancer = async () => {
    await reglerUn('jam', { ...c, graine: nouvelleGraine() });
    aller('/jam/direct');
  };
  const nombre = (cle: 'minutes' | 'changement' | 'tours', v: string, max: number) => regler({ [cle]: Math.max(cle === 'changement' ? 0 : 1, Math.min(max, Math.round(Number(v)) || 0)) });

  return (
    <>
      <EnTete titre={t('jamTitre')} intro={t('jamIntro')} />
      <Section titre={t('presents', { n: c.presents.length })}>
        <form
          className="mb-3 flex max-w-xl gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            ajouter(nouveau);
            setNouveau('');
          }}
        >
          <Label htmlFor="nouveau-present" className="sr-only">
            {t('surnom')}
          </Label>
          <Input id="nouveau-present" value={nouveau} onChange={(e) => setNouveau(e.target.value)} placeholder={t('surnom')} maxLength={40} autoComplete="off" className="min-w-0 flex-1" />
          <Button type="submit" variant="outline" disabled={!nouveau.trim()}>
            <Plus aria-hidden="true" />
            {t('ajouter')}
          </Button>
        </form>
        {partenaires.some((p) => !present(p.surnom)) && (
          <div className="mb-4">
            <p className="mb-2 text-sm text-muted-foreground">{t('depuisPartenaires')}</p>
            <ul className="flex flex-wrap gap-2">
              {partenaires
                .filter((p) => !present(p.surnom))
                .map((p) => (
                  <li key={p.id}>
                    <Button variant="outline" size="sm" onClick={() => ajouter(p.surnom, p.roles)} className="h-auto min-h-8 max-w-full py-1 text-left whitespace-normal">
                      <Plus aria-hidden="true" />
                      {p.surnom}
                    </Button>
                  </li>
                ))}
            </ul>
          </div>
        )}
        {c.presents.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('aucunPresent')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {c.presents.map((p, i) => (
              <li key={p.surnom} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 rounded-xl border bg-card p-3 sm:grid-cols-[1fr_auto_auto]">
                <span className="min-w-0 font-medium break-words">{p.surnom}</span>
                <ToggleGroup
                  type="multiple"
                  variant="outline"
                  size="sm"
                  value={p.roles}
                  aria-label={t('rolesPossibles', { nom: p.surnom })}
                  onValueChange={(v) => v.length && regler({ presents: c.presents.map((x, j) => (j === i ? { ...x, roles: v as RoleJam[] } : x)) })}
                  className="col-span-2 flex-wrap justify-self-start sm:col-span-1"
                >
                  {ROLES_JAM.map((role) => (
                    <ToggleGroupItem key={role} value={role}>
                      {t(`roleJournal_${role}` as Cle)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                <Button
                  variant="ghost"
                  size="icon"
                  className="col-start-2 row-start-1 sm:col-start-3"
                  onClick={() => regler({ presents: c.presents.filter((_, j) => j !== i) })}
                  aria-label={t('retirerPresent', { nom: p.surnom })}
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section titre={t('rotations')}>
        <div className="grid max-w-xl grid-cols-3 items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="jam-minutes">{t('minutesParTour')}</Label>
            <Input id="jam-minutes" type="number" inputMode="numeric" min={1} max={30} value={c.minutes} onChange={(e) => nombre('minutes', e.target.value, 30)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="jam-changement">{t('changementS')}</Label>
            <Input id="jam-changement" type="number" inputMode="numeric" min={0} max={300} value={c.changement} onChange={(e) => nombre('changement', e.target.value, 300)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="jam-tours">{t('toursN')}</Label>
            <Input id="jam-tours" type="number" inputMode="numeric" min={1} max={30} value={c.tours} onChange={(e) => nombre('tours', e.target.value, 30)} />
          </div>
        </div>
        <div className="mt-3 flex max-w-xs flex-col gap-1.5">
          <Label htmlFor="jam-niveau">{t('niveauDefi')}</Label>
          <Select value={String(c.niveau)} onValueChange={(v) => regler({ niveau: Number(v) })}>
            <SelectTrigger id="jam-niveau" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {t('jusquAuNiveau', { n })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Section>

      {apercu.length > 0 && (
        <Section titre={t('premierTour')}>
          <ul className="mb-4 grid gap-2 sm:grid-cols-2">
            {apercu.map((g) => (
              <li key={g.base} className="rounded-xl border bg-card p-3 text-sm">
                <GroupeLigne g={g} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Button size="lg" onClick={lancer} disabled={c.presents.length < 2}>
        <Play aria-hidden="true" />
        {t('lancerJam')}
      </Button>
      {c.presents.length < 2 && <p className="mt-2 text-sm text-muted-foreground">{t('jamDeuxMinimum')}</p>}
    </>
  );
}
