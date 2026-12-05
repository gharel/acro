// Un groupe (spec 017) : élèves et présence, cours, figures travaillées et acquises, feuille de présence.
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, CalendarPlus, Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { FormGroupe, jourSemaine, NouveauCours, PastilleGroupe, VerrouEnseignant } from '@/components/Enseignant';
import { varCouleurGroupe } from '@/lib/couleursGroupe';
import type { Cle } from '@/i18n/fr';
import { useI18n } from '@/i18n';
import { entree, useGroupes } from '@/data';
import { db } from '@/db/db';
import { nouvelId } from '@/lib/enchainements';
import { tauxPresence } from '@/lib/enseignement';
import { plusFrequents } from '@/lib/journal';
import { maintenant } from '@/lib/utils';
import Introuvable from './Introuvable';

export default function GroupeEns() {
  return (
    <VerrouEnseignant>
      <Groupe />
    </VerrouEnseignant>
  );
}

const pourcent = (x: number | null) => (x === null ? '–' : `${Math.round(x * 100)} %`);

function Groupe() {
  const { id = '' } = useParams();
  const { t, langue, date, nom } = useI18n();
  const aller = useNavigate();
  useGroupes(['figures']);
  const g = useLiveQuery(() => db.groupes.get(id).then((x) => x ?? null), [id]);
  const eleves = useLiveQuery(() => db.eleves.where('groupe').equals(id).sortBy('nom'), [id]);
  const cours = useLiveQuery(() => db.cours.where('groupe').equals(id).sortBy('date'), [id]);
  const presences = useLiveQuery(() => db.presences.toArray(), []);
  const evaluations = useLiveQuery(() => db.evaluations.toArray(), []);
  const [edition, setEdition] = useState(false);
  const [nouveau, setNouveau] = useState(false);
  const [nomEleve, setNomEleve] = useState('');
  if (g === undefined || !eleves || !cours || !presences || !evaluations) return <Chargement />;
  if (g === null) return <Introuvable />;

  const idsCours = new Set(cours.map((c) => c.id));
  const duGroupe = presences.filter((p) => idsCours.has(p.cours));
  const idsEleves = new Set(eleves.map((e) => e.id));
  const evals = evaluations.filter((e) => idsEleves.has(e.eleve));
  const acquises = plusFrequents(
    evals.filter((e) => e.statut === 'acquise' || e.statut === 'maitrisee').map((e) => e.figure),
    10,
  );
  const travaillees = plusFrequents(
    evals.filter((e) => e.statut === 'en-cours').map((e) => e.figure),
    10,
  );

  const ajouterEleve = async () => {
    await db.eleves.put({ id: nouvelId(), nom: nomEleve.trim().slice(0, 60), groupe: g.id, cree: maintenant() });
    setNomEleve('');
  };
  const supprimer = async () => {
    const membres = eleves.map((e) => e.id);
    await db.transaction('rw', db.groupes, db.eleves, async () => {
      await db.groupes.delete(g.id);
      for (const e of membres) await db.eleves.update(e, { groupe: undefined });
    });
    toast(t('groupeSupprime'), {
      action: {
        label: t('annuler'),
        onClick: async () => {
          await db.groupes.put(g);
          for (const e of membres) await db.eleves.update(e, { groupe: g.id });
        },
      },
    });
    aller('/enseigner');
  };
  const liste = (l: { valeur: string; nombre: number }[]) =>
    l.length === 0 ? (
      <p className="text-sm text-muted-foreground">{t('pasEncoreDonnees')}</p>
    ) : (
      <ol className="flex flex-col gap-1 text-sm">
        {l.map((x) => {
          const e = entree(x.valeur);
          return (
            <li key={x.valeur} className="flex justify-between gap-2">
              <span className="min-w-0 break-words">{e ? nom(e) : x.valeur}</span>
              <span className="chiffres text-muted-foreground">{t('nEleves', { n: x.nombre })}</span>
            </li>
          );
        })}
      </ol>
    );

  const infos = [varCouleurGroupe(g.couleur) ? t(`couleur_${g.couleur}` as Cle) : '', g.jour !== undefined ? jourSemaine(g.jour, langue) : '', g.heure, g.lieu, g.niveau ? t('niveauN', { n: g.niveau }) : '']
    .filter(Boolean)
    .join(' · ');
  return (
    <>
      <EnTete
        titre={g.nom}
        intro={
          infos ? (
            <span>
              <PastilleGroupe couleur={g.couleur} className="mr-2 align-[-0.05em]" />
              {infos}
            </span>
          ) : undefined
        }
        avant={
          <Button asChild variant="ghost" size="sm" className="self-start">
            <Link to="/enseigner">
              <ArrowLeft aria-hidden="true" />
              {t('enseignerTitre')}
            </Link>
          </Button>
        }
        actions={
          <>
            <Button onClick={() => setNouveau(true)}>
              <CalendarPlus aria-hidden="true" />
              {t('nouveauCours')}
            </Button>
            <Button variant="outline" onClick={() => setEdition(true)}>
              <Pencil aria-hidden="true" />
              {t('modifier')}
            </Button>
          </>
        }
      />

      <Section
        titre={t('elevesN', { n: eleves.length })}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to={`/imprimer/presence/${g.id}`}>
              <Printer aria-hidden="true" />
              {t('docPresence')}
            </Link>
          </Button>
        }
      >
        <p className="mb-3 text-sm text-muted-foreground">{t('presenceGroupe', { taux: pourcent(tauxPresence(duGroupe).taux), n: new Set(duGroupe.map((p) => p.cours)).size })}</p>
        {eleves.length > 0 && (
          <ul className="mb-3 flex flex-col divide-y rounded-xl border bg-card">
            {eleves.map((e) => (
              <li key={e.id}>
                <Link to={`/enseigner/eleve/${e.id}`} className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-accent">
                  <span className="min-w-0 font-medium break-words">{e.nom}</span>
                  <span className="chiffres shrink-0 text-sm text-muted-foreground">{pourcent(tauxPresence(duGroupe, e.id).taux)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <form
          className="flex max-w-xl gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (nomEleve.trim()) ajouterEleve();
          }}
        >
          <Label htmlFor="nom-eleve" className="sr-only">
            {t('prenomOuSurnom')}
          </Label>
          <Input id="nom-eleve" value={nomEleve} onChange={(e) => setNomEleve(e.target.value)} placeholder={t('prenomOuSurnom')} maxLength={60} autoComplete="off" className="min-w-0 flex-1" />
          <Button type="submit" variant="outline" disabled={!nomEleve.trim()}>
            <Plus aria-hidden="true" />
            {t('ajouter')}
          </Button>
        </form>
      </Section>

      <Section titre={t('coursN', { n: cours.length })}>
        {cours.length === 0 ? (
          <p className="text-muted-foreground">{t('aucunCoursGroupe')}</p>
        ) : (
          <ul className="flex flex-col divide-y rounded-xl border bg-card">
            {[...cours].reverse().map((c) => {
              const appel = presences.filter((p) => p.cours === c.id);
              return (
                <li key={c.id}>
                  <Link to={`/enseigner/cours/${c.id}`} className="flex flex-col px-3 py-2.5 hover:bg-accent">
                    <span className="font-medium break-words">{c.titre}</span>
                    <span className="text-sm text-muted-foreground">
                      {[date(c.date), appel.length ? t('presentsSur', { n: appel.filter((p) => p.present).length, total: appel.length }) : t('appelAFaire')].join(' · ')}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section titre={t('figuresDuGroupe')}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-2 text-base font-medium">{t('figuresAcquisesGroupe')}</h3>
            {liste(acquises)}
          </div>
          <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-2 text-base font-medium">{t('figuresTravailleesGroupe')}</h3>
            {liste(travaillees)}
          </div>
        </div>
      </Section>

      <div className="mt-8 border-t pt-6">
        <Button variant="outline" onClick={supprimer} className="h-auto min-h-9 py-1.5 whitespace-normal pointer-coarse:min-h-11">
          <Trash2 aria-hidden="true" />
          {t('supprimerGroupe', { nom: g.nom })}
        </Button>
      </div>

      {edition && <FormGroupe groupe={g} ouvert fermer={() => setEdition(false)} />}
      {nouveau && <NouveauCours ouvert groupeInitial={g.id} fermer={() => setNouveau(false)} />}
    </>
  );
}
