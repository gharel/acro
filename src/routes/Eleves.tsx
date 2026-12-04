// Élèves (spec 017) : liste, ajout, import et export CSV (modèle fourni). Les données restent sur l’appareil.
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Download, FileUp, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { VerrouEnseignant } from '@/components/Enseignant';
import { useI18n } from '@/i18n';
import { db, type Eleve } from '@/db/db';
import { nouvelId } from '@/lib/enchainements';
import { csvEleves, elevesDepuisCsv, ENTETES_CSV_ELEVES } from '@/lib/enseignement';
import { plat } from '@/lib/texte';
import { maintenant, telecharger } from '@/lib/utils';
import type { Cle } from '@/i18n/fr';

export default function Eleves() {
  return (
    <VerrouEnseignant>
      <Liste />
    </VerrouEnseignant>
  );
}

function Liste() {
  const { t } = useI18n();
  const eleves = useLiveQuery(() => db.eleves.orderBy('nom').toArray(), []);
  const groupes = useLiveQuery(() => db.groupes.toArray(), []);
  const [q, setQ] = useState('');
  const [nouveau, setNouveau] = useState('');
  const fichier = useRef<HTMLInputElement>(null);
  if (!eleves || !groupes) return <Chargement />;

  const nomGroupe = (id?: string) => groupes.find((g) => g.id === id)?.nom;
  const qp = plat(q);
  const vus = qp ? eleves.filter((e) => plat(`${e.nom} ${e.nomComplet ?? ''} ${nomGroupe(e.groupe) ?? ''}`).includes(qp)) : eleves;
  const importer = async (f: File) => {
    const lus = elevesDepuisCsv(await f.text());
    if (!lus.length) {
      toast(t('csvVide'));
      return;
    }
    const parNom = new Map(groupes.map((g) => [plat(g.nom), g.id]));
    const nouveauxGroupes: { id: string; nom: string }[] = [];
    const lignes: Eleve[] = lus.map(({ groupe, ...e }) => {
      let gid: string | undefined;
      if (groupe) {
        gid = parNom.get(plat(groupe));
        if (!gid) {
          gid = nouvelId();
          parNom.set(plat(groupe), gid);
          nouveauxGroupes.push({ id: gid, nom: groupe });
        }
      }
      return { id: nouvelId(), ...e, ...(gid ? { groupe: gid } : {}), cree: maintenant() };
    });
    await db.transaction('rw', db.eleves, db.groupes, async () => {
      await db.groupes.bulkPut(nouveauxGroupes);
      await db.eleves.bulkPut(lignes);
    });
    toast(t('elevesImportes', { n: lignes.length }), {
      action: {
        label: t('annuler'),
        onClick: () => db.transaction('rw', db.eleves, db.groupes, () => Promise.all([db.eleves.bulkDelete(lignes.map((l) => l.id)), db.groupes.bulkDelete(nouveauxGroupes.map((g) => g.id))])),
      },
    });
  };

  return (
    <>
      <EnTete
        titre={t('eleves')}
        intro={t('elevesIntro')}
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
            <Button variant="outline" onClick={() => fichier.current?.click()}>
              <FileUp aria-hidden="true" />
              {t('importerCsv')}
            </Button>
            <Button variant="outline" onClick={() => telecharger('acro-eleves.csv', csvEleves(eleves, groupes), 'text/csv;charset=utf-8')} disabled={!eleves.length}>
              <Download aria-hidden="true" />
              {t('exporterCsv')}
            </Button>
          </>
        }
      />
      <input
        ref={fichier}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        tabIndex={-1}
        aria-label={t('importerCsv')}
        data-testid="import-eleves"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) importer(f);
        }}
      />
      <p className="mb-6 max-w-[68ch] text-sm text-muted-foreground">
        {t('csvModeleTexte', { colonnes: ENTETES_CSV_ELEVES.join(' ; ') })}{' '}
        <button type="button" className="lien" onClick={() => telecharger('acro-modele-eleves.csv', csvEleves([], []), 'text/csv;charset=utf-8')}>
          {t('telechargerModele')}
        </button>
      </p>

      <form
        className="mb-4 flex max-w-xl gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!nouveau.trim()) return;
          await db.eleves.put({ id: nouvelId(), nom: nouveau.trim().slice(0, 60), cree: maintenant() });
          setNouveau('');
        }}
      >
        <Label htmlFor="nouvel-eleve" className="sr-only">
          {t('prenomOuSurnom')}
        </Label>
        <Input id="nouvel-eleve" value={nouveau} onChange={(e) => setNouveau(e.target.value)} placeholder={t('prenomOuSurnom')} maxLength={60} autoComplete="off" className="min-w-0 flex-1" />
        <Button type="submit" variant="outline" disabled={!nouveau.trim()}>
          <Plus aria-hidden="true" />
          {t('ajouter')}
        </Button>
      </form>

      <Section titre={t('elevesN', { n: eleves.length })}>
        {eleves.length > 5 && (
          <div className="mb-3 flex max-w-xl flex-col gap-1.5">
            <Label htmlFor="chercher-eleve" className="sr-only">
              {t('chercherEleve')}
            </Label>
            <Input id="chercher-eleve" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('chercherEleve')} />
          </div>
        )}
        {vus.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('aucunEleve')}</p>
        ) : (
          <ul className="flex flex-col divide-y rounded-xl border bg-card">
            {vus.map((e) => (
              <li key={e.id}>
                <Link to={`/enseigner/eleve/${e.id}`} className="flex flex-col px-3 py-2.5 hover:bg-accent">
                  <span className="font-medium break-words">{e.nom}</span>
                  <span className="text-sm text-muted-foreground">
                    {[nomGroupe(e.groupe) ?? t('sansGroupe'), ...(e.roles ?? []).map((r) => t(`roleJournal_${r}` as Cle)), e.niveau ? t('niveauN', { n: e.niveau }) : ''].filter(Boolean).join(' · ')}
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
