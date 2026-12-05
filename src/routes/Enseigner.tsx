// Enseigner (specs 017 à 020) : prochains cours, groupes, cycles, élèves et documents à imprimer.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarDays, CalendarPlus, ChevronDown, ClipboardList, MonitorPlay, Plus, Printer, Repeat, ShieldCheck, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { FormGroupe, jourSemaine, NouveauCours, PastilleGroupe, VerrouEnseignant } from '@/components/Enseignant';
import { useI18n } from '@/i18n';
import { db } from '@/db/db';
import { nouvelId } from '@/lib/enchainements';
import { debutJour } from '@/lib/repetition';
import { maintenant } from '@/lib/utils';
import { supprimerCours } from './ListeCours';

export default function Enseigner() {
  return (
    <VerrouEnseignant>
      <Accueil />
    </VerrouEnseignant>
  );
}

function Accueil() {
  const { t, langue, date } = useI18n();
  const aller = useNavigate();
  const groupes = useLiveQuery(() => db.groupes.orderBy('nom').toArray(), []);
  const eleves = useLiveQuery(() => db.eleves.toArray(), []);
  const cours = useLiveQuery(() => db.cours.orderBy('date').toArray(), []);
  const cycles = useLiveQuery(() => db.cycles.toArray(), []);
  const [nouveauCours, setNouveauCours] = useState(false);
  const [nouveauGroupe, setNouveauGroupe] = useState(false);
  const [nomCycle, setNomCycle] = useState('');
  const [formCycle, setFormCycle] = useState(false);
  const [aujourdhui] = useState(() => debutJour(maintenant()));
  if (!groupes || !eleves || !cours || !cycles) return <Chargement />;

  const nomGroupe = (id?: string) => groupes.find((g) => g.id === id)?.nom;
  const aVenir = cours.filter((c) => c.date >= aujourdhui).slice(0, 6);
  const passes = cours
    .filter((c) => c.date < aujourdhui)
    .slice(-5)
    .reverse();
  const heure = (d: number) =>
    new Intl.DateTimeFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  const ligneCours = (c: (typeof cours)[number]) => (
    <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
      <Link to={`/enseigner/cours/${c.id}`} className="min-w-0 flex-1 basis-48 underline-offset-4 hover:underline">
        <span className="block font-medium break-words">{c.titre}</span>
        <span className="block text-sm text-muted-foreground">{[`${date(c.date)}, ${heure(c.date)}`, nomGroupe(c.groupe), t('nBlocs', { n: c.blocs.length })].filter(Boolean).join(' · ')}</span>
      </Link>
      <div className="flex shrink-0 items-center gap-1">
        <Button asChild variant="outline" size="sm">
          <Link to={`/classe/${c.id}`}>
            <MonitorPlay aria-hidden="true" />
            {t('derouler')}
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground hover:text-destructive"
          onClick={() => supprimerCours(c, t('coursSupprime'), t('annuler'))}
          aria-label={t('supprimerCoursNom', { nom: c.titre })}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
  const creerCycle = async () => {
    const id = nouvelId();
    await db.cycles.put({ id, nom: nomCycle.trim(), cree: maintenant() });
    setNomCycle('');
    aller(`/enseigner/cycle/${id}`);
  };

  const prochain = aVenir[0];
  const prochainDe = (gid: string) => cours.find((c) => c.groupe === gid && c.date >= aujourdhui);
  const tuile = 'flex h-full min-h-16 flex-col justify-center gap-1.5 rounded-xl border bg-card p-3 text-sm font-medium shadow-sm hover:border-input';
  const allerA = (id: string) => (ev: React.MouseEvent) => {
    ev.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <EnTete
        titre={t('enseignerTitre')}
        intro={t('enseignerIntro')}
        actions={
          <Button onClick={() => setNouveauCours(true)}>
            <CalendarPlus aria-hidden="true" />
            {t('nouveauCours')}
          </Button>
        }
      />

      <Section titre={t('prochainCours')}>
        {prochain ? (
          <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <div className="min-w-0">
              <p className="flex min-w-0 items-center gap-2 text-lg font-semibold break-words">
                <PastilleGroupe couleur={groupes.find((g) => g.id === prochain.groupe)?.couleur} />
                {prochain.titre}
              </p>
              <p className="text-sm text-muted-foreground">
                {[`${date(prochain.date)}, ${heure(prochain.date)}`, nomGroupe(prochain.groupe), t('nBlocs', { n: prochain.blocs.length })].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link to={`/classe/${prochain.id}`}>
                  <MonitorPlay aria-hidden="true" />
                  {t('derouler')}
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to={`/enseigner/cours/${prochain.id}`}>
                  <ClipboardList aria-hidden="true" />
                  {t('preparerCours')}
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-6 text-center text-muted-foreground">
            <p>{t('aucunCoursAVenirCourt')}</p>
            <Button variant="outline" onClick={() => setNouveauCours(true)}>
              <CalendarPlus aria-hidden="true" />
              {t('nouveauCours')}
            </Button>
          </div>
        )}
        {aVenir.length > 1 && (
          <>
            <h3 className="mt-4 mb-2 text-sm font-medium text-muted-foreground">{t('coursSuivants')}</h3>
            <ul className="flex flex-col divide-y rounded-xl border bg-card">{aVenir.slice(1).map(ligneCours)}</ul>
          </>
        )}
      </Section>

      <ul className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label={t('raccourcis')}>
        <li>
          <Link to="/enseigner/cours" className={tuile}>
            <CalendarDays className="size-5 text-primary" aria-hidden="true" />
            {t('navCours')} ({cours.length})
          </Link>
        </li>
        <li>
          <Link to="/enseigner/eleves" className={tuile}>
            <Users className="size-5 text-primary" aria-hidden="true" />
            {t('tousLesEleves', { n: eleves.length })}
          </Link>
        </li>
        <li>
          <Link to="/classe" className={tuile}>
            <MonitorPlay className="size-5 text-primary" aria-hidden="true" />
            {t('modeClasse')}
          </Link>
        </li>
        <li>
          <a href="#cycles" onClick={allerA('cycles')} className={tuile}>
            <Repeat className="size-5 text-primary" aria-hidden="true" />
            {t('cyclesN', { n: cycles.length })}
          </a>
        </li>
        <li>
          <a href="#documents" onClick={allerA('documents')} className={tuile}>
            <Printer className="size-5 text-primary" aria-hidden="true" />
            {t('documentsImprimer')}
          </a>
        </li>
      </ul>

      <Section
        titre={t('groupes')}
        actions={
          <Button variant="outline" size="sm" onClick={() => setNouveauGroupe(true)}>
            <Plus aria-hidden="true" />
            {t('nouveauGroupe')}
          </Button>
        }
      >
        {groupes.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('aucunGroupe')}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {groupes.map((g) => {
              const suivant = prochainDe(g.id);
              return (
                <li key={g.id}>
                  <Link to={`/enseigner/groupe/${g.id}`} className="flex h-full flex-col gap-1 rounded-xl border bg-card p-4 shadow-sm hover:border-input">
                    <span className="flex min-w-0 items-center gap-2 font-semibold break-words">
                      <PastilleGroupe couleur={g.couleur} />
                      {g.nom}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {[g.jour !== undefined ? jourSemaine(g.jour, langue) : '', g.heure, g.lieu, g.niveau ? t('niveauN', { n: g.niveau }) : ''].filter(Boolean).join(' · ') || t('nonPrecise')}
                    </span>
                    <span className="text-sm">
                      {[
                        t('nEleves', {
                          n: eleves.filter((e) => e.groupe === g.id).length,
                        }),
                        suivant ? t('prochainLe', { date: date(suivant.date) }) : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <div id="cycles" className="scroll-mt-20">
        <Section
          titre={t('cycles')}
          actions={
            !formCycle && (
              <Button variant="outline" size="sm" onClick={() => setFormCycle(true)}>
                <Plus aria-hidden="true" />
                {t('nouveauCycle')}
              </Button>
            )
          }
        >
          {cycles.length > 0 ? (
            <ul className="mb-3 flex flex-col divide-y rounded-xl border bg-card">
              {cycles.map((c) => {
                const n = cours.filter((x) => x.cycle === c.id);
                return (
                  <li key={c.id}>
                    <Link to={`/enseigner/cycle/${c.id}`} className="flex flex-col px-3 py-2.5 hover:bg-accent">
                      <span className="font-medium break-words">{c.nom}</span>
                      <span className="text-sm text-muted-foreground">{[t('nCours', { n: n.length }), nomGroupe(c.groupe)].filter(Boolean).join(' · ')}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            !formCycle && <p className="text-muted-foreground">{t('cyclesTexte')}</p>
          )}
          {formCycle && (
            <form
              className="flex max-w-xl gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (nomCycle.trim()) creerCycle();
              }}
            >
              <Label htmlFor="nom-cycle" className="sr-only">
                {t('nomCycle')}
              </Label>
              <Input id="nom-cycle" autoFocus value={nomCycle} onChange={(e) => setNomCycle(e.target.value)} placeholder={t('nomCycleExemple')} maxLength={120} className="min-w-0 flex-1" />
              <Button type="submit" disabled={!nomCycle.trim()}>
                {t('creerCycle')}
              </Button>
            </form>
          )}
        </Section>
      </div>

      {passes.length > 0 && (
        <details className="group mb-8 rounded-xl border bg-card">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 font-medium marker:hidden">
            {t('coursPasses')}
            <span className="chiffres text-sm text-muted-foreground">{passes.length}</span>
            <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="flex flex-col divide-y border-t">{passes.map(ligneCours)}</ul>
        </details>
      )}

      <div id="documents" className="scroll-mt-20">
        <Section titre={t('documentsImprimer')}>
          <ul className="flex flex-wrap gap-2">
            {(
              [
                ['/imprimer/lexique', 'docLexique'],
                ['/imprimer/attestation', 'docAttestation'],
                ['/imprimer/planche', 'docPlanche'],
              ] as const
            ).map(([vers, cle]) => (
              <li key={vers}>
                <Button asChild variant="outline" size="sm">
                  <Link to={vers}>
                    <Printer aria-hidden="true" />
                    {t(cle)}
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <p className="mt-2 flex max-w-[68ch] gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {t('enseignerConfidentialite')}
      </p>

      {nouveauCours && <NouveauCours ouvert fermer={() => setNouveauCours(false)} />}
      {nouveauGroupe && (
        <FormGroupe
          ouvert
          fermer={(id) => {
            setNouveauGroupe(false);
            if (id) aller(`/enseigner/groupe/${id}`);
          }}
        />
      )}
    </>
  );
}
