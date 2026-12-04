// Journal (spec 013) : séances détaillées, calendrier, statistiques, douleurs à part, export CSV.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Clapperboard, Download, HeartPulse, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { MediasLies } from '@/components/Medias';
import { useI18n } from '@/i18n';
import { entree as entreeFigure, useGroupes } from '@/data';
import { db, type Douleur, type Seance } from '@/db/db';
import { csvJournal, minutesParMois, plusFrequents, serieSemaines, TYPES_SEANCE_JOURNAL } from '@/lib/journal';
import { nouvelId } from '@/lib/enchainements';
import { cleJour } from '@/lib/repetition';
import { maintenant } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { Cle } from '@/i18n/fr';

const ROLES = ['base', 'voltige', 'parade', 'plusieurs'] as const;
export const ZONES = ['poignets', 'coudes', 'epaules', 'nuque', 'haut-dos', 'bas-dos', 'hanches', 'genoux', 'chevilles', 'autre'] as const;
const AUCUN = '-';

type Brouillon = {
  id?: number;
  date: string;
  minutes: string;
  nom: string;
  type: string;
  lieu: string;
  partenaires: string;
  role: string;
  energie: string;
  plaisir: string;
  ressenti: string;
  correction: string;
};
const versDateLocale = (t: number) => cleJour(t);
const depuisDateLocale = (s: string) => {
  const [a, m, j] = s.split('-').map(Number);
  return new Date(a, m - 1, j, 12).getTime();
};

export default function Journal() {
  const { t, langue, date } = useI18n();
  const [params, setParams] = useSearchParams();
  const seances = useLiveQuery(() => db.seances.orderBy('date').reverse().toArray(), []);
  const douleurs = useLiveQuery(() => db.douleurs.orderBy('date').reverse().toArray(), []);
  const enchainements = useLiveQuery(() => db.enchainements.toArray(), []);
  const figuresChargees = useGroupes(['figures']); // noms des figures les plus travaillées
  const [brouillon, setBrouillon] = useState<Brouillon | null>(null);
  const [douleur, setDouleur] = useState<{ zone: string; intensite: string; note: string } | null>(null);
  const [mediasDe, setMediasDe] = useState<Seance | null>(null);
  const [effacerDouleurs, setEffacerDouleurs] = useState(false);
  const instant = maintenant();
  const [mois, setMois] = useState(() => {
    const d = new Date(instant);
    return { a: d.getFullYear(), m: d.getMonth() };
  });
  const [vus, setVus] = useState(20);

  const stats = useMemo(() => {
    if (!seances || !enchainements) return null;
    const parId = new Map(enchainements.map((e) => [e.id, e]));
    const figures = seances.flatMap((s) => [
      ...(s.figures ?? []),
      ...(s.enchainement
        ? (parId
            .get(s.enchainement)
            ?.etapes.map((x) => x.cle)
            .filter((k) => k.startsWith('fig-')) ?? [])
        : []),
    ]);
    return {
      parMois: minutesParMois(seances, instant),
      semaines: serieSemaines(seances, instant),
      figures: plusFrequents(figures, 5),
      partenaires: plusFrequents(
        seances.flatMap((s) => s.partenaires ?? []),
        5,
      ),
      roles: plusFrequents(
        seances.map((s) => s.role ?? ''),
        4,
      ),
    };
  }, [seances, enchainements, instant]);

  // Saisie rapide depuis l’accueil : #/journal?ajouter=1 ouvre le formulaire.
  const ajouter = params.get('ajouter');
  useEffect(() => {
    if (!ajouter) return;
    setParams({}, { replace: true });
    setBrouillon(nouveauBrouillon(t('seanceDuJour')));
  }, [ajouter, setParams, t]);

  if (!seances || !douleurs || !stats || !figuresChargees) return <Chargement />;

  const ouvrir = (s?: Seance) =>
    setBrouillon(
      s
        ? {
            id: s.id,
            date: versDateLocale(s.date),
            minutes: String(Math.round(s.duree / 60)),
            nom: s.nom,
            type: s.type ?? AUCUN,
            lieu: s.lieu ?? '',
            partenaires: (s.partenaires ?? []).join(', '),
            role: s.role ?? AUCUN,
            energie: s.energie ? String(s.energie) : '',
            plaisir: s.plaisir ? String(s.plaisir) : '',
            ressenti: s.ressenti ?? '',
            correction: s.correction ?? '',
          }
        : nouveauBrouillon(t('seanceDuJour')),
    );

  const enregistrer = async () => {
    if (!brouillon) return;
    const b = brouillon;
    const avant = b.id ? await db.seances.get(b.id) : undefined;
    const s: Seance = {
      ...(avant ?? { etapes: 0 }),
      ...(b.id ? { id: b.id } : {}),
      date: depuisDateLocale(b.date),
      duree: Math.max(0, Math.min(1440, Number(b.minutes) || 0)) * 60,
      nom: b.nom.trim() || t('seanceDuJour'),
      type: b.type === AUCUN ? undefined : (b.type as Seance['type']),
      lieu: b.lieu.trim() || undefined,
      partenaires: b.partenaires
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      role: b.role === AUCUN ? undefined : (b.role as Seance['role']),
      energie: Number(b.energie) || undefined,
      plaisir: Number(b.plaisir) || undefined,
      ressenti: b.ressenti.trim() || undefined,
      correction: b.correction.trim() || undefined,
    } as Seance;
    await db.seances.put(s);
    setBrouillon(null);
    toast.success(t('seanceEnregistree'));
  };
  const supprimer = async (s: Seance) => {
    await db.seances.delete(s.id!);
    toast(t('seanceSupprimee'), { action: { label: t('annuler'), onClick: () => db.seances.put(s) } });
  };
  const exporter = () => {
    const csv = csvJournal(
      seances,
      [t('csvDate'), t('csvNom'), t('csvMinutes'), t('csvType'), t('csvLieu'), t('csvPartenaires'), t('csvRole'), t('csvEnergie'), t('csvPlaisir'), t('csvRessenti'), t('csvCorrection')],
      (s) => [
        cleJour(s.date),
        s.nom,
        Math.round(s.duree / 60),
        s.type ? t(`typeSeance_${s.type}` as Cle) : '',
        s.lieu,
        (s.partenaires ?? []).join(', '),
        s.role ? t(`roleJournal_${s.role}` as Cle) : '',
        s.energie,
        s.plaisir,
        s.ressenti,
        s.correction,
      ],
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `acro-journal-${cleJour(instant)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  // Calendrier du mois : semaines du lundi au dimanche.
  const premier = new Date(mois.a, mois.m, 1);
  const decalage = (premier.getDay() + 6) % 7;
  const jours = new Date(mois.a, mois.m + 1, 0).getDate();
  const parJour = new Map<string, number>();
  for (const s of seances) parJour.set(cleJour(s.date), (parJour.get(cleJour(s.date)) ?? 0) + 1);
  const nomMois = new Intl.DateTimeFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', { month: 'long', year: 'numeric' }).format(premier);
  const nomJours = [...Array(7)].map((_, i) => new Intl.DateTimeFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'narrow' }).format(new Date(2026, 10, 30 + i)));
  const nomJoursLongs = [...Array(7)].map((_, i) => new Intl.DateTimeFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long' }).format(new Date(2026, 10, 30 + i)));
  const cases = [...Array(decalage).fill(null), ...[...Array(jours)].map((_, i) => i + 1)];
  while (cases.length % 7) cases.push(null);
  const semainesCal = [...Array(cases.length / 7)].map((_, i) => cases.slice(i * 7, i * 7 + 7));

  const duMois = seances.filter((s) => {
    const d = new Date(s.date);
    return d.getFullYear() === mois.a && d.getMonth() === mois.m;
  });
  const heures = (min: number) => (min >= 60 ? t('heuresMinutes', { h: Math.floor(min / 60), m: String(min % 60).padStart(2, '0') }) : t('minutesN', { n: min }));
  const maxMois = Math.max(1, ...stats.parMois.map((x) => x.minutes));
  const libelleMois = (m: string) => {
    const [a, mm] = m.split('-').map(Number);
    return new Intl.DateTimeFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', { month: 'short' }).format(new Date(a, mm - 1, 1));
  };

  return (
    <>
      <EnTete
        titre={t('journalTitre')}
        intro={t('journalIntro')}
        actions={
          <>
            <Button onClick={() => ouvrir()}>
              <Plus aria-hidden="true" />
              {t('noterSeance')}
            </Button>
            {seances.length > 0 && (
              <Button variant="outline" onClick={exporter}>
                <Download aria-hidden="true" />
                {t('exporterCsv')}
              </Button>
            )}
          </>
        }
      />

      <dl className="mb-8 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            ['seancesTotal', String(seances.length)],
            ['ceMois', String(duMois.length)],
            ['heuresCeMois', heures(Math.round(duMois.reduce((s, x) => s + x.duree, 0) / 60))],
            ['semainesAffilee', String(stats.semaines)],
          ] as const
        ).map(([cle, v]) => (
          <div key={cle} className="rounded-xl border bg-card p-3">
            <dt className="text-sm text-muted-foreground">{t(cle)}</dt>
            <dd className="chiffres text-2xl font-semibold">{v}</dd>
          </div>
        ))}
      </dl>

      <Section titre={t('calendrier')}>
        <div className="rounded-xl border bg-card p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <Button variant="ghost" size="icon" onClick={() => setMois(({ a, m }) => (m === 0 ? { a: a - 1, m: 11 } : { a, m: m - 1 }))} aria-label={t('moisPrecedent')}>
              <ChevronLeft aria-hidden="true" />
            </Button>
            <h3 className="text-base font-semibold first-letter:uppercase" aria-live="polite">
              {nomMois}
            </h3>
            <Button variant="ghost" size="icon" onClick={() => setMois(({ a, m }) => (m === 11 ? { a: a + 1, m: 0 } : { a, m: m + 1 }))} aria-label={t('moisSuivant')}>
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
          <table className="w-full table-fixed text-center text-sm">
            <caption className="sr-only">{t('calendrierLegende', { mois: nomMois })}</caption>
            <thead>
              <tr>
                {nomJours.map((j, i) => (
                  <th key={i} scope="col" className="pb-1 font-normal text-muted-foreground">
                    <abbr title={nomJoursLongs[i]} className="no-underline">
                      {j}
                    </abbr>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {semainesCal.map((sem, i) => (
                <tr key={i}>
                  {sem.map((j, k) => {
                    if (!j) return <td key={k} />;
                    const n = parJour.get(cleJour(new Date(mois.a, mois.m, j).getTime())) ?? 0;
                    const auj = cleJour(new Date(mois.a, mois.m, j).getTime()) === cleJour(instant);
                    return (
                      <td key={k} className="p-0.5">
                        <span
                          className={cn(
                            'chiffres mx-auto grid size-9 place-items-center rounded-md',
                            n > 0 && 'bg-primary font-semibold text-primary-foreground',
                            auj && n === 0 && 'ring-2 ring-primary ring-inset',
                          )}
                          aria-label={n ? t('jourNSeances', { j, n }) : undefined}
                        >
                          {j}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {seances.length > 0 && (
        <Section titre={t('statistiques')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <figure className="rounded-xl border bg-card p-4 sm:col-span-2">
              <figcaption className="mb-3 font-medium">{t('tempsParMois')}</figcaption>
              <div className="flex h-40 items-end gap-2" aria-hidden="true">
                {stats.parMois.map((x) => (
                  <div key={x.mois} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="pointer-events-none absolute -top-1 rounded-md bg-foreground px-2 py-0.5 text-xs whitespace-nowrap text-background opacity-0 group-hover:opacity-100">
                      {heures(x.minutes)}
                    </span>
                    <div className="w-full max-w-10 rounded-t-[4px] bg-primary" style={{ height: `${(x.minutes / maxMois) * 100}%`, minHeight: x.minutes ? 2 : 0 }} />
                  </div>
                ))}
              </div>
              <div className="mt-1 flex gap-2 border-t pt-1 text-xs text-muted-foreground" aria-hidden="true">
                {stats.parMois.map((x) => (
                  <span key={x.mois} className="flex-1 text-center">
                    {libelleMois(x.mois)}
                  </span>
                ))}
              </div>
              <details className="mt-2 text-sm">
                <summary className="flex min-h-9 cursor-pointer items-center text-muted-foreground">{t('voirTableau')}</summary>
                <table className="mt-1 w-full text-left">
                  <thead>
                    <tr>
                      <th scope="col" className="font-medium">
                        {t('mois')}
                      </th>
                      <th scope="col" className="text-right font-medium">
                        {t('tempsPratique')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.parMois.map((x) => (
                      <tr key={x.mois} className="border-t">
                        <td className="py-1">{libelleMois(x.mois)}</td>
                        <td className="chiffres py-1 text-right">{heures(x.minutes)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </figure>
            {(
              [
                ['figuresPlusTravaillees', stats.figures.map((x) => ({ ...x, libelle: x.valeur }))],
                ['partenairesFrequents', stats.partenaires.map((x) => ({ ...x, libelle: x.valeur }))],
                ['repartitionRoles', stats.roles.map((x) => ({ ...x, libelle: t(`roleJournal_${x.valeur}` as Cle) }))],
              ] as const
            ).map(([cle, l]) => (
              <div key={cle} className="rounded-xl border bg-card p-4">
                <h3 className="mb-2 text-base font-medium">{t(cle)}</h3>
                {l.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t('pasEncoreDonnees')}</p>
                ) : (
                  <ol className="flex flex-col gap-1 text-sm">
                    {l.map((x) => (
                      <li key={x.valeur} className="flex justify-between gap-2">
                        <NomFigureOuTexte valeur={x.libelle} />
                        <span className="chiffres text-muted-foreground">{t('foisN', { n: x.nombre })}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section titre={t('seancesTitre')}>
        {seances.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('aucuneSeance')}</p>
        ) : (
          <>
            <ul className="flex flex-col divide-y rounded-xl border bg-card">
              {seances.slice(0, vus).map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-medium break-words">{s.nom}</p>
                    <p className="text-sm text-muted-foreground">
                      {[date(s.date), s.duree ? heures(Math.round(s.duree / 60)) : '', s.type ? t(`typeSeance_${s.type}` as Cle) : '', s.lieu, (s.partenaires ?? []).join(', ')]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {(s.ressenti || s.correction) && <p className="mt-1 text-sm break-words">{[s.ressenti, s.correction && `${t('correctionCourt')} ${s.correction}`].filter(Boolean).join(' · ')}</p>}
                  </div>
                  <Button variant="ghost" size="icon-sm" onClick={() => setMediasDe(s)} aria-label={`${t('mesVideos')} · ${s.nom}, ${date(s.date)}`}>
                    <Clapperboard aria-hidden="true" />
                  </Button>
                  <Button variant="ghost" size="icon-sm" onClick={() => ouvrir(s)} aria-label={`${t('modifier')} · ${s.nom}, ${date(s.date)}`}>
                    <Pencil aria-hidden="true" />
                  </Button>
                  <Button variant="ghost" size="icon-sm" onClick={() => supprimer(s)} aria-label={`${t('supprimer')} · ${s.nom}, ${date(s.date)}`}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
            {seances.length > vus && (
              <Button variant="outline" className="mt-3" onClick={() => setVus((v) => v + 20)}>
                {t('afficherPlus', { n: Math.min(20, seances.length - vus) })}
              </Button>
            )}
          </>
        )}
      </Section>

      <Section
        titre={t('douleursTitre')}
        actions={
          <Button variant="outline" size="sm" onClick={() => setDouleur({ zone: 'poignets', intensite: '3', note: '' })}>
            <HeartPulse aria-hidden="true" />
            {t('noterDouleur')}
          </Button>
        }
      >
        <p className="mb-3 text-sm text-muted-foreground">{t('douleursTexte')}</p>
        {douleurs.length > 0 && (
          <>
            <ul className="mb-3 flex flex-col divide-y rounded-xl border bg-card">
              {douleurs.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 basis-40">
                    <span className="font-medium">{t(`zone_${d.zone}` as Cle)}</span> · {t('intensiteN', { n: d.intensite })}
                    <span className="block text-muted-foreground">
                      {date(d.date)}
                      {d.note ? ` · ${d.note}` : ''}
                    </span>
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${t('supprimer')} · ${t(`zone_${d.zone}` as Cle)}, ${date(d.date)}`}
                    onClick={async () => {
                      await db.douleurs.delete(d.id);
                      toast(t('douleurSupprimee'), { action: { label: t('annuler'), onClick: () => db.douleurs.put(d) } });
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
            <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setEffacerDouleurs(true)}>
              {t('effacerDouleurs')}
            </Button>
          </>
        )}
      </Section>

      <Dialog open={!!brouillon} onOpenChange={(o) => !o && setBrouillon(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{brouillon?.id ? t('modifierSeance') : t('noterSeance')}</DialogTitle>
            <DialogDescription>{t('noterSeanceTexte')}</DialogDescription>
          </DialogHeader>
          {brouillon && (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                enregistrer();
              }}
            >
              <div className="grid grid-cols-2 gap-3">
                <Champ id="j-date" libelle={t('csvDate')}>
                  <Input id="j-date" type="date" required value={brouillon.date} onChange={(e) => setBrouillon({ ...brouillon, date: e.target.value })} />
                </Champ>
                <Champ id="j-minutes" libelle={t('dureeMinutes')}>
                  <Input id="j-minutes" type="number" inputMode="numeric" min={0} max={1440} value={brouillon.minutes} onChange={(e) => setBrouillon({ ...brouillon, minutes: e.target.value })} />
                </Champ>
              </div>
              <Champ id="j-nom" libelle={t('csvNom')}>
                <Input id="j-nom" value={brouillon.nom} maxLength={120} onChange={(e) => setBrouillon({ ...brouillon, nom: e.target.value })} />
              </Champ>
              <div className="grid grid-cols-2 gap-3">
                <Champ id="j-type" libelle={t('csvType')}>
                  <Select value={brouillon.type} onValueChange={(v) => setBrouillon({ ...brouillon, type: v })}>
                    <SelectTrigger id="j-type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={AUCUN}>{t('nonPrecise')}</SelectItem>
                      {TYPES_SEANCE_JOURNAL.map((x) => (
                        <SelectItem key={x} value={x}>
                          {t(`typeSeance_${x}` as Cle)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Champ>
                <Champ id="j-role" libelle={t('csvRole')}>
                  <Select value={brouillon.role} onValueChange={(v) => setBrouillon({ ...brouillon, role: v })}>
                    <SelectTrigger id="j-role" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={AUCUN}>{t('nonPrecise')}</SelectItem>
                      {ROLES.map((x) => (
                        <SelectItem key={x} value={x}>
                          {t(`roleJournal_${x}` as Cle)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Champ>
              </div>
              <Champ id="j-lieu" libelle={t('csvLieu')}>
                <Input id="j-lieu" value={brouillon.lieu} maxLength={120} onChange={(e) => setBrouillon({ ...brouillon, lieu: e.target.value })} />
              </Champ>
              <Champ id="j-partenaires" libelle={t('csvPartenaires')} aide={t('separerVirgules')}>
                <Input
                  id="j-partenaires"
                  value={brouillon.partenaires}
                  maxLength={300}
                  onChange={(e) => setBrouillon({ ...brouillon, partenaires: e.target.value })}
                  aria-describedby="j-partenaires-aide"
                />
              </Champ>
              {(['energie', 'plaisir'] as const).map((k) => (
                <div key={k} className="flex flex-col gap-1.5">
                  <span id={`j-${k}`} className="text-sm font-medium">
                    {t(k === 'energie' ? 'csvEnergie' : 'csvPlaisir')}
                  </span>
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    size="sm"
                    value={brouillon[k]}
                    onValueChange={(v) => setBrouillon({ ...brouillon, [k]: v })}
                    aria-labelledby={`j-${k}`}
                    className="justify-start"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <ToggleGroupItem key={n} value={String(n)} className="w-11" aria-label={t('noteSur5', { n })}>
                        {n}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </div>
              ))}
              <Champ id="j-ressenti" libelle={t('csvRessenti')}>
                <Textarea id="j-ressenti" rows={2} maxLength={500} value={brouillon.ressenti} onChange={(e) => setBrouillon({ ...brouillon, ressenti: e.target.value })} />
              </Champ>
              <Champ id="j-correction" libelle={t('csvCorrection')}>
                <Textarea id="j-correction" rows={2} maxLength={500} value={brouillon.correction} onChange={(e) => setBrouillon({ ...brouillon, correction: e.target.value })} />
              </Champ>
              <DialogFooter>
                <Button type="submit">{t('enregistrer')}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!douleur} onOpenChange={(o) => !o && setDouleur(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('noterDouleur')}</DialogTitle>
            <DialogDescription>{t('douleursTexte')}</DialogDescription>
          </DialogHeader>
          {douleur && (
            <form
              className="flex flex-col gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const d: Douleur = {
                  id: nouvelId(),
                  date: maintenant(),
                  zone: douleur.zone,
                  intensite: Math.min(10, Math.max(1, Number(douleur.intensite) || 1)),
                  ...(douleur.note.trim() ? { note: douleur.note.trim() } : {}),
                };
                await db.douleurs.put(d);
                setDouleur(null);
                toast(t('douleurNotee'));
              }}
            >
              <Champ id="d-zone" libelle={t('zone')}>
                <Select value={douleur.zone} onValueChange={(v) => setDouleur({ ...douleur, zone: v })}>
                  <SelectTrigger id="d-zone" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ZONES.map((z) => (
                      <SelectItem key={z} value={z}>
                        {t(`zone_${z}` as Cle)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Champ>
              <Champ id="d-intensite" libelle={t('intensite')} aide={t('intensiteAide')}>
                <Input
                  id="d-intensite"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={10}
                  value={douleur.intensite}
                  onChange={(e) => setDouleur({ ...douleur, intensite: e.target.value })}
                  aria-describedby="d-intensite-aide"
                />
              </Champ>
              <Champ id="d-note" libelle={t('noteLibre')}>
                <Textarea id="d-note" rows={2} maxLength={300} value={douleur.note} onChange={(e) => setDouleur({ ...douleur, note: e.target.value })} />
              </Champ>
              <DialogFooter>
                <Button type="submit">{t('enregistrer')}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={effacerDouleurs} onOpenChange={setEffacerDouleurs}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('effacerDouleurs')}</DialogTitle>
            <DialogDescription>{t('effacerDouleursTexte', { n: douleurs.length })}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEffacerDouleurs(false)}>
              {t('annuler')}
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                await db.douleurs.clear();
                setEffacerDouleurs(false);
                toast(t('douleursEffacees'));
              }}
            >
              {t('effacer')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={mediasDe !== null} onOpenChange={(o) => !o && setMediasDe(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('mesVideos')}</DialogTitle>
            <DialogDescription>{mediasDe ? `${mediasDe.nom} · ${date(mediasDe.date)}` : ''}</DialogDescription>
          </DialogHeader>
          {mediasDe && <MediasLies cible={`s:${mediasDe.id}`} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function nouveauBrouillon(nom: string): Brouillon {
  return { date: cleJour(maintenant()), minutes: '60', nom, type: AUCUN, lieu: '', partenaires: '', role: AUCUN, energie: '', plaisir: '', ressenti: '', correction: '' };
}

function Champ({ id, libelle, aide, children }: { id: string; libelle: string; aide?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{libelle}</Label>
      {children}
      {aide && (
        <p id={`${id}-aide`} className="text-sm text-muted-foreground">
          {aide}
        </p>
      )}
    </div>
  );
}

/** Une figure s’affiche par son nom ; un partenaire ou un rôle tel quel. */
function NomFigureOuTexte({ valeur }: { valeur: string }) {
  const { nom } = useI18n();
  return <span className="min-w-0 break-words">{valeur.startsWith('fig-') ? <FigureNom id={valeur} nom={nom} /> : valeur}</span>;
}
function FigureNom({ id, nom }: { id: string; nom: (e: { en: string; fr: string | null }) => string }) {
  const e = entreeFigure(id);
  return <>{e ? nom(e) : id}</>;
}
