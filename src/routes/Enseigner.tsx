// Enseigner (specs 017 à 020) : prochains cours, groupes, cycles, élèves et documents à imprimer.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarPlus, MonitorPlay, Plus, Printer, ShieldCheck, Users } from 'lucide-react';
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
  const [aujourdhui] = useState(() => debutJour(maintenant()));
  if (!groupes || !eleves || !cours || !cycles) return <Chargement />;

  const nomGroupe = (id?: string) => groupes.find((g) => g.id === id)?.nom;
  const aVenir = cours.filter((c) => c.date >= aujourdhui).slice(0, 6);
  const passes = cours
    .filter((c) => c.date < aujourdhui)
    .slice(-5)
    .reverse();
  const heure = (d: number) => new Intl.DateTimeFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit' }).format(d);
  const ligneCours = (c: (typeof cours)[number]) => (
    <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
      <Link to={`/enseigner/cours/${c.id}`} className="min-w-0 flex-1 basis-48 underline-offset-4 hover:underline">
        <span className="block font-medium break-words">{c.titre}</span>
        <span className="block text-sm text-muted-foreground">{[`${date(c.date)}, ${heure(c.date)}`, nomGroupe(c.groupe), t('nBlocs', { n: c.blocs.length })].filter(Boolean).join(' · ')}</span>
      </Link>
      <Button asChild variant="outline" size="sm">
        <Link to={`/classe/${c.id}`}>
          <MonitorPlay aria-hidden="true" />
          {t('derouler')}
        </Link>
      </Button>
    </li>
  );
  const creerCycle = async () => {
    const id = nouvelId();
    await db.cycles.put({ id, nom: nomCycle.trim(), cree: maintenant() });
    setNomCycle('');
    aller(`/enseigner/cycle/${id}`);
  };

  return (
    <>
      <EnTete
        titre={t('enseignerTitre')}
        intro={t('enseignerIntro')}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/classe">
                <MonitorPlay aria-hidden="true" />
                {t('modeClasse')}
              </Link>
            </Button>
            <Button onClick={() => setNouveauCours(true)}>
              <CalendarPlus aria-hidden="true" />
              {t('nouveauCours')}
            </Button>
          </>
        }
      />
      <p className="mb-6 flex max-w-[68ch] gap-2 rounded-lg bg-muted p-3 text-sm">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {t('enseignerConfidentialite')}
      </p>

      <Section titre={t('prochainsCours')}>
        {aVenir.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('aucunCoursAVenir')}</p>
        ) : (
          <ul className="flex flex-col divide-y rounded-xl border bg-card">{aVenir.map(ligneCours)}</ul>
        )}
      </Section>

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
            {groupes.map((g) => (
              <li key={g.id}>
                <Link to={`/enseigner/groupe/${g.id}`} className="flex h-full flex-col gap-1 rounded-xl border bg-card p-4 shadow-sm hover:border-input">
                  <span className="flex min-w-0 items-center gap-2 font-semibold break-words">
                    <PastilleGroupe couleur={g.couleur} />
                    {g.nom}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {[g.jour !== undefined ? jourSemaine(g.jour, langue) : '', g.heure, g.lieu, g.niveau ? t('niveauN', { n: g.niveau }) : ''].filter(Boolean).join(' · ') || t('nonPrecise')}
                  </span>
                  <span className="text-sm">{t('nEleves', { n: eleves.filter((e) => e.groupe === g.id).length })}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        titre={t('eleves')}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/enseigner/eleves">
              <Users aria-hidden="true" />
              {t('tousLesEleves', { n: eleves.length })}
            </Link>
          </Button>
        }
      >
        <p className="text-muted-foreground">{t('elevesTexte')}</p>
      </Section>

      <Section titre={t('cycles')}>
        {cycles.length > 0 && (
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
        )}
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
          <Input id="nom-cycle" value={nomCycle} onChange={(e) => setNomCycle(e.target.value)} placeholder={t('nomCycleExemple')} maxLength={120} className="min-w-0 flex-1" />
          <Button type="submit" variant="outline" disabled={!nomCycle.trim()}>
            <Plus aria-hidden="true" />
            {t('nouveauCycle')}
          </Button>
        </form>
      </Section>

      {passes.length > 0 && (
        <Section titre={t('coursPasses')}>
          <ul className="flex flex-col divide-y rounded-xl border bg-card">{passes.map(ligneCours)}</ul>
        </Section>
      )}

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
