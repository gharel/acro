// Cycle de cours (spec 018) : suite de cours pour un groupe, duplication avec décalage de dates, export .ics, impression.
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, CalendarArrowDown, CalendarPlus, Copy, Printer, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { NouveauCours, VerrouEnseignant } from '@/components/Enseignant';
import { useI18n } from '@/i18n';
import { db } from '@/db/db';
import { nouvelId } from '@/lib/enchainements';
import { dupliquerCycle } from '@/lib/enseignement';
import { ics } from '@/lib/ics';
import { maintenant, telecharger } from '@/lib/utils';
import Introuvable from './Introuvable';

const AUCUN = '-';

export default function Cycle() {
  return (
    <VerrouEnseignant>
      <Vue />
    </VerrouEnseignant>
  );
}

function Vue() {
  const { id = '' } = useParams();
  const { t, date } = useI18n();
  const aller = useNavigate();
  const cy = useLiveQuery(() => db.cycles.get(id).then((x) => x ?? null), [id]);
  const cours = useLiveQuery(() => db.cours.where('cycle').equals(id).sortBy('date'), [id]);
  const groupes = useLiveQuery(() => db.groupes.orderBy('nom').toArray(), []);
  const [nouveau, setNouveau] = useState(false);
  const [dupliquer, setDupliquer] = useState(false);
  const [semaines, setSemaines] = useState('12');
  const [nom, setNom] = useState<string | null>(null);
  if (cy === undefined || !cours || !groupes) return <Chargement />;
  if (cy === null) return <Introuvable />;
  const groupe = groupes.find((g) => g.id === cy.groupe);

  const exporter = () =>
    telecharger(
      `${cy.nom}.ics`,
      ics(
        cours.map((c) => ({ uid: c.id, debut: c.date, dureeMin: c.duree ?? 90, titre: c.titre, lieu: groupe?.lieu, description: c.objectif })),
        maintenant(),
      ),
      'text/calendar;charset=utf-8',
    );
  const copier = async () => {
    const n = Math.max(1, Math.min(104, Number(semaines) || 0));
    const nid = nouvelId();
    const copies = dupliquerCycle(cours, n * 7, nid, nouvelId);
    await db.transaction('rw', db.cycles, db.cours, async () => {
      await db.cycles.put({ ...cy, id: nid, nom: t('copieDe', { nom: cy.nom }), cree: maintenant() });
      await db.cours.bulkPut(copies);
    });
    setDupliquer(false);
    aller(`/enseigner/cycle/${nid}`);
  };
  const supprimer = async () => {
    await db.transaction('rw', db.cycles, db.cours, async () => {
      await db.cycles.delete(cy.id);
      for (const c of cours) await db.cours.update(c.id, { cycle: undefined });
    });
    toast(t('cycleSupprime'), {
      action: {
        label: t('annuler'),
        onClick: async () => {
          await db.cycles.put(cy);
          for (const c of cours) await db.cours.update(c.id, { cycle: cy.id });
        },
      },
    });
    aller('/enseigner');
  };

  return (
    <>
      <EnTete
        titre={cy.nom}
        intro={[t('nCours', { n: cours.length }), groupe?.nom, cours.length ? `${date(cours[0].date)} – ${date(cours[cours.length - 1].date)}` : ''].filter(Boolean).join(' · ')}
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
            <Button asChild variant="outline">
              <Link to={`/imprimer/cycle/${cy.id}`}>
                <Printer aria-hidden="true" />
                {t('imprimer')}
              </Link>
            </Button>
          </>
        }
      />

      <Section titre={t('informations')}>
        <div className="grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cycle-nom">{t('nomCycle')}</Label>
            <Input
              id="cycle-nom"
              value={nom ?? cy.nom}
              maxLength={120}
              onChange={(e) => setNom(e.target.value)}
              onBlur={() => nom !== null && nom.trim() && db.cycles.update(cy.id, { nom: nom.trim() })}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cycle-groupe">{t('groupeEleves')}</Label>
            <Select value={cy.groupe ?? AUCUN} onValueChange={(v) => db.cycles.update(cy.id, { groupe: v === AUCUN ? undefined : v })}>
              <SelectTrigger id="cycle-groupe" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={AUCUN}>{t('sansGroupe')}</SelectItem>
                {groupes.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.nom}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Section>

      <Section titre={t('coursN', { n: cours.length })}>
        {cours.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('cycleVide')}</p>
        ) : (
          <ol className="flex flex-col divide-y rounded-xl border bg-card">
            {cours.map((c, i) => (
              <li key={c.id}>
                <Link to={`/enseigner/cours/${c.id}`} className="flex gap-3 px-3 py-2.5 hover:bg-accent">
                  <span className="chiffres w-6 shrink-0 text-muted-foreground">{i + 1}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium break-words">{c.titre}</span>
                    <span className="text-sm text-muted-foreground">{[date(c.date), t('nBlocs', { n: c.blocs.length }), c.objectif].filter(Boolean).join(' · ')}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={exporter} disabled={!cours.length}>
          <CalendarArrowDown aria-hidden="true" />
          {t('ajouterAuCalendrier')}
        </Button>
        <Button variant="outline" onClick={() => setDupliquer(true)} disabled={!cours.length}>
          <Copy aria-hidden="true" />
          {t('dupliquerCycle')}
        </Button>
        <Button variant="ghost" onClick={supprimer}>
          <Trash2 aria-hidden="true" />
          {t('supprimerCycle')}
        </Button>
      </div>

      {nouveau && <NouveauCours ouvert cycle={cy.id} groupeInitial={cy.groupe} fermer={() => setNouveau(false)} />}
      <Dialog open={dupliquer} onOpenChange={setDupliquer}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('dupliquerCycle')}</DialogTitle>
            <DialogDescription>{t('dupliquerCycleTexte')}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="decalage">{t('decalageSemaines')}</Label>
            <Input id="decalage" type="number" inputMode="numeric" min={1} max={104} value={semaines} onChange={(e) => setSemaines(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDupliquer(false)}>
              {t('annuler')}
            </Button>
            <Button onClick={copier}>{t('dupliquer')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
