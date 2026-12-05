// Progression par rôle (spec 012) : statuts, prochaines étapes, objectif, séances jouées.
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useLiveQuery } from 'dexie-react-hooks';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { CarteEntree } from '@/components/CarteEntree';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { entree, useGroupes, type Entree } from '@/data';
import { db, STATUTS, type Progres as LigneProgres } from '@/db/db';
import type { Cle } from '@/i18n/fr';

const ACQUIS = new Set(['acquise', 'maitrisee']);

/** Figures « accessibles » : tous les prérequis connus acquis (dans au moins un rôle), la figure pas encore acquise. */
export function prochaines(figures: Entree[], progres: LigneProgres[]): Entree[] {
  const acquises = new Set(progres.filter((p) => ACQUIS.has(p.statut)).map((p) => p.figure));
  return figures.filter((f) => f.prerequisIds?.length && !acquises.has(f.id) && f.prerequisIds.every((p) => acquises.has(p)));
}

export default function Progres() {
  const { t, nom, famille, date } = useI18n();
  const figures = useGroupes(['figures']);
  const progres = useLiveQuery(() => db.progression.toArray(), []);
  const seances = useLiveQuery(() => db.seances.orderBy('date').reverse().toArray(), []);
  const [objectif, setObjectif] = useState<string>('');

  const suivis = useMemo(() => (progres ?? []).filter((p) => p.statut !== 'decouvrir'), [progres]);
  const tableau = useMemo(
    () =>
      STATUTS.filter((s) => s !== 'decouvrir').map((s) => ({
        s,
        base: suivis.filter((p) => p.statut === s && p.role === 'base').length,
        voltige: suivis.filter((p) => p.statut === s && p.role === 'voltige').length,
      })),
    [suivis],
  );
  const parFamille = useMemo(() => {
    const m = new Map<string, number>();
    for (const id of new Set(suivis.filter((p) => ACQUIS.has(p.statut)).map((p) => p.figure))) {
      const f = entree(id)?.famille ?? '';
      m.set(f, (m.get(f) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [suivis, figures]); // eslint-disable-line react-hooks/exhaustive-deps
  const ouvertes = useMemo(() => (figures && progres ? prochaines(figures, progres).slice(0, 9) : []), [figures, progres]);
  const avecPrerequis = useMemo(() => (figures ?? []).filter((f) => f.prerequisIds?.length).sort((a, b) => nom(a).localeCompare(nom(b), 'fr')), [figures, nom]);
  const cible = objectif ? entree(objectif) : undefined;
  const acquises = new Set(suivis.filter((p) => ACQUIS.has(p.statut)).map((p) => p.figure));
  const manquants = cible?.prerequisIds?.filter((p) => !acquises.has(p)) ?? [];

  return (
    <>
      <EnTete titre={t('progresTitre')} intro={t('progresIntro')} />

      <Section titre={t('figuresParStatut')}>
        {suivis.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('aucunProgres')}</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border" tabIndex={0} role="region" aria-label={t('figuresParStatut')}>
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">
                    {t('statut')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    {t('enBase')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    {t('enVoltige')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {tableau.map((l) => (
                  <tr key={l.s} className="border-t">
                    <th scope="row" className="px-3 py-2 text-left font-normal">
                      {t(`statut_${l.s}` as Cle)}
                    </th>
                    <td className="chiffres px-3 py-2 text-right">{l.base}</td>
                    <td className="chiffres px-3 py-2 text-right">{l.voltige}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {parFamille.length > 0 && (
        <Section titre={t('parFamille')}>
          <ul className="flex flex-col gap-2">
            {parFamille.map(([f, n]) => (
              <li key={f} className="flex items-center gap-3">
                <span className="w-48 shrink-0 truncate text-sm">{famille(f)}</span>
                <span className="h-3 rounded-[3px] bg-primary" style={{ width: `${Math.max(4, (n / parFamille[0][1]) * 60)}%` }} aria-hidden="true" />
                <span className="chiffres text-sm">{n}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section titre={t('prochainesEtapes')}>
        <p className="mb-3 text-sm text-muted-foreground">{t('prochainesEtapesIntro')}</p>
        {ouvertes.length === 0 ? (
          <p className="text-muted-foreground">{t('aucuneProchaine')}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ouvertes.map((f) => (
              <li key={f.id}>
                <CarteEntree e={f} vue="liste" compacte />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section titre={t('objectif')}>
        <p className="mb-3 text-sm text-muted-foreground">{t('objectifIntro')}</p>
        <div className="mb-3 flex max-w-md flex-col gap-1.5">
          <Label htmlFor="objectif">{t('choisirFigure')}</Label>
          <Select value={objectif} onValueChange={setObjectif}>
            <SelectTrigger id="objectif" className="w-full">
              <SelectValue placeholder={t('choisirFigure')} />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              {avecPrerequis.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {nom(f)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {cible && (
          <div className="rounded-xl border p-4">
            {manquants.length === 0 ? (
              <p>{t('objectifPret')}</p>
            ) : (
              <>
                <h3 className="mb-2 text-base font-semibold">{t('prerequisManquants')}</h3>
                <ul className="flex flex-wrap gap-2">
                  {manquants.map((p) => {
                    const x = entree(p);
                    return (
                      <li key={p}>
                        <Link to={`/fiche/${p}`} className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center rounded-md border px-3 text-sm hover:bg-accent">
                          {x ? nom(x) : p}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        )}
      </Section>

      <Section
        titre={t('seancesJouees')}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/journal">{t('ouvrirJournal')}</Link>
          </Button>
        }
      >
        {!seances?.length ? (
          <p className="text-muted-foreground">{t('aucuneSeance')}</p>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted-foreground">
              <span className="chiffres">{seances.length}</span> · {t('derniereSeance', { date: date(seances[0].date) })}
            </p>
            <ul className="flex flex-col divide-y rounded-xl border">
              {seances.slice(0, 10).map((s) => (
                <li key={s.id} className="flex flex-wrap justify-between gap-2 px-3 py-2.5 text-sm">
                  <span className="font-medium">{s.nom}</span>
                  <span className="text-muted-foreground">
                    {date(s.date)}
                    {s.ressenti ? ` · ${s.ressenti}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
    </>
  );
}
