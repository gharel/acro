// Éléments partagés des écrans Partenaires et Duo (spec 014) : formulaire de partenaire, comparaison à deux.
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Dices } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useI18n } from '@/i18n';
import { entree, useGraphe, useGroupes } from '@/data';
import { db, type Partenaire } from '@/db/db';
import { comparer, type FigureADeux, type ProgresDuo } from '@/lib/duo';
import { creer, nouvelId } from '@/lib/enchainements';
import { nouvelleGraine } from '@/lib/hasard';
import { maintenant } from '@/lib/utils';
import type { Cle } from '@/i18n/fr';

export const ROLES_PARTENAIRE = ['base', 'voltige', 'parade'] as const;

/** Formulaire d’ajout ou de modification d’un partenaire. Un surnom suffit. */
export function FormPartenaire({ partenaire, ouvert, fermer, surnomPropose = '' }: { partenaire?: Partenaire; ouvert: boolean; fermer: (id?: string) => void; surnomPropose?: string }) {
  const { t } = useI18n();
  const [surnom, setSurnom] = useState(partenaire?.surnom ?? surnomPropose);
  const [roles, setRoles] = useState<string[]>(partenaire?.roles ?? []);
  const [objectif, setObjectif] = useState(partenaire?.objectif ?? '');
  const [notes, setNotes] = useState(partenaire?.notes ?? '');
  const enregistrer = async () => {
    const id = partenaire?.id ?? nouvelId();
    const p: Partenaire = {
      ...(partenaire ?? { cree: maintenant() }),
      id,
      surnom: surnom.trim().slice(0, 40),
      roles: roles.filter((r): r is Partenaire['roles'][number] => (ROLES_PARTENAIRE as readonly string[]).includes(r)),
      ...(objectif.trim() ? { objectif: objectif.trim() } : { objectif: undefined }),
      ...(notes.trim() ? { notes: notes.trim() } : { notes: undefined }),
    };
    await db.partenaires.put(p);
    toast(t('partenaireEnregistre'));
    fermer(id);
  };
  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && fermer()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{partenaire ? t('modifierPartenaire') : t('ajouterPartenaire')}</DialogTitle>
          <DialogDescription>{t('partenaireConfidentialite')}</DialogDescription>
        </DialogHeader>
        <form
          id="form-partenaire"
          className="flex flex-col gap-4"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (surnom.trim()) enregistrer();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="surnom">{t('surnom')}</Label>
            <Input id="surnom" value={surnom} onChange={(e) => setSurnom(e.target.value)} maxLength={40} required autoComplete="off" />
          </div>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">{t('rolesHabituels')}</legend>
            <ToggleGroup type="multiple" variant="outline" value={roles} onValueChange={setRoles} className="flex-wrap">
              {ROLES_PARTENAIRE.map((r) => (
                <ToggleGroupItem key={r} value={r}>
                  {t(`roleJournal_${r}` as Cle)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="objectif">{t('objectifCommun')}</Label>
            <Input id="objectif" value={objectif} onChange={(e) => setObjectif(e.target.value)} placeholder={t('objectifExemple')} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="notes-partenaire">{t('noteLibre')}</Label>
            <Textarea id="notes-partenaire" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => fermer()}>
            {t('annuler')}
          </Button>
          <Button type="submit" form="form-partenaire" disabled={!surnom.trim()}>
            {t('enregistrer')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Comparaison de deux progressions : figures à deux, en cours, prochaines, et tirage d’un enchaînement commun. */
export function ComparaisonDuo({ moi, autre, surnom }: { moi: ProgresDuo[]; autre: ProgresDuo[]; surnom: string }) {
  const { t, nom } = useI18n();
  const aller = useNavigate();
  const graphe = useGraphe();
  const figures = useGroupes(['figures']);
  const c = useMemo(
    () =>
      figures && graphe
        ? comparer(
            moi,
            autre,
            (k) => graphe.depuis(k).map((p) => p.vers),
            (k) => entree(k)?.niveau?.n,
          )
        : null,
    [moi, autre, graphe, figures],
  );
  if (!c) return null;

  const tirer = async () => {
    if (!graphe) return;
    const permis = new Set(c.aDeux.map((x) => x.figure));
    const graine = nouvelleGraine();
    const suite = graphe.tirer(graine, 6, (k) => permis.has(k));
    if (suite.length < 2) {
      toast(t('duoPasAssez'));
      return;
    }
    // Les passages entre deux figures faites à deux sont des transitions connues du graphe.
    const id = await creer(
      t('enchainementAvec', { nom: surnom }),
      suite.map((cle) => ({ cle, duree: 20 })),
      graine,
    );
    aller(`/atelier/${id}`);
  };

  const ligne = (x: FigureADeux) => {
    const e = entree(x.figure);
    return (
      <li key={`${x.figure}-${x.base}`} className="flex flex-col gap-0.5 border-t py-2 first:border-t-0">
        {e ? (
          <Link to={`/fiche/${x.figure}`} className="font-medium underline-offset-4 hover:underline">
            {nom(e)}
          </Link>
        ) : (
          <span className="font-medium">{x.figure}</span>
        )}
        <span className="text-sm text-muted-foreground">{x.base === 'moi' ? t('vousEnBase', { nom: surnom }) : t('autreEnBase', { nom: surnom })}</span>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold">{t('figuresADeux', { n: c.aDeux.length })}</h3>
          {c.aDeux.length >= 2 && (
            <Button variant="outline" size="sm" onClick={tirer}>
              <Dices aria-hidden="true" />
              {t('tirerADeux')}
            </Button>
          )}
        </div>
        {c.aDeux.length ? <ul>{c.aDeux.map(ligne)}</ul> : <p className="text-sm text-muted-foreground">{t('aucuneFigureADeux')}</p>}
      </div>
      <div className="rounded-xl border bg-card p-4">
        <h3 className="mb-2 text-base font-semibold">{t('enCoursADeux', { n: c.enCours.length })}</h3>
        {c.enCours.length ? <ul>{c.enCours.map(ligne)}</ul> : <p className="text-sm text-muted-foreground">{t('pasEncoreDonnees')}</p>}
      </div>
      <div className="rounded-xl border bg-card p-4">
        <h3 className="mb-1 text-base font-semibold">{t('prochainesADeux')}</h3>
        <p className="mb-2 text-sm text-muted-foreground">{t('prochainesADeuxTexte')}</p>
        {c.prochaines.length ? (
          <ul className="flex flex-wrap gap-2">
            {c.prochaines.slice(0, 12).map((k) => {
              const e = entree(k);
              return (
                <li key={k}>
                  <Link to={`/fiche/${k}`} className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center rounded-[12px] border px-3 text-sm hover:border-input hover:bg-accent">
                    {e ? nom(e) : k}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t('pasEncoreDonnees')}</p>
        )}
      </div>
    </div>
  );
}

/** Un groupe de jam : base, voltige et, à trois, parade. */
export function GroupeLigne({ g }: { g: { base: string; voltige: string; parade?: string } }) {
  const { t } = useI18n();
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
      <dt className="text-muted-foreground">{t('roleJournal_base')}</dt>
      <dd className="font-medium break-words">{g.base}</dd>
      <dt className="text-muted-foreground">{t('roleJournal_voltige')}</dt>
      <dd className="font-medium break-words">{g.voltige}</dd>
      {g.parade && (
        <>
          <dt className="text-muted-foreground">{t('roleJournal_parade')}</dt>
          <dd className="font-medium break-words">{g.parade}</dd>
        </>
      )}
    </dl>
  );
}
