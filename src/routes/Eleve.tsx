// Vue d’un élève (spec 017) : fiche, progression évaluée, présences, prochaines figures, bilan imprimable, effacement.
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Pencil, Printer, ShieldAlert, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { VerrouEnseignant } from '@/components/Enseignant';
import { useI18n } from '@/i18n';
import { entree, useGroupes } from '@/data';
import { db, type Eleve as TEleve } from '@/db/db';
import { effacerEleve, restaurerEleve } from '@/db/enseignant';
import { prochainesFigures, tauxPresence } from '@/lib/enseignement';
import Introuvable from './Introuvable';
import type { Cle } from '@/i18n/fr';

const AUCUN = '-';

export default function Eleve() {
  return (
    <VerrouEnseignant>
      <Vue />
    </VerrouEnseignant>
  );
}

function Vue() {
  const { id = '' } = useParams();
  const { t, date, nom } = useI18n();
  const aller = useNavigate();
  const figures = useGroupes(['figures']);
  const e = useLiveQuery(() => db.eleves.get(id).then((x) => x ?? null), [id]);
  const groupes = useLiveQuery(() => db.groupes.orderBy('nom').toArray(), []);
  const presences = useLiveQuery(() => db.presences.where('eleve').equals(id).toArray(), [id]);
  const evaluations = useLiveQuery(() => db.evaluations.where('eleve').equals(id).toArray(), [id]);
  const cours = useLiveQuery(() => db.cours.toArray(), []);
  const [edition, setEdition] = useState(false);
  // Prochaines figures conseillées : prérequis tous acquis, figure pas encore acquise (même règle que la spec 012).
  const prochaines = useMemo(() => (figures && evaluations ? prochainesFigures(figures, evaluations) : []), [figures, evaluations]);
  if (e === undefined || !groupes || !presences || !evaluations || !cours) return <Chargement />;
  if (e === null) return <Introuvable />;

  const taux = tauxPresence(presences);
  const effacer = async () => {
    const r = await effacerEleve(e.id);
    toast(t('eleveEfface', { nom: e.nom }), { action: { label: t('annuler'), onClick: () => restaurerEleve(r) } });
    aller(e.groupe ? `/enseigner/groupe/${e.groupe}` : '/enseigner/eleves');
  };
  const coursDe = (cid: string) => cours.find((c) => c.id === cid);

  return (
    <>
      <EnTete
        titre={e.nom}
        intro={[e.nomComplet, groupes.find((g) => g.id === e.groupe)?.nom ?? t('sansGroupe'), e.niveau ? t('niveauN', { n: e.niveau }) : ''].filter(Boolean).join(' · ')}
        avant={
          <Button asChild variant="ghost" size="sm" className="max-w-full self-start">
            <Link to={e.groupe ? `/enseigner/groupe/${e.groupe}` : '/enseigner/eleves'}>
              <ArrowLeft aria-hidden="true" />
              <span className="min-w-0 truncate">{groupes.find((g) => g.id === e.groupe)?.nom ?? t('eleves')}</span>
            </Link>
          </Button>
        }
        actions={
          <>
            <Button asChild variant="outline">
              <Link to={`/imprimer/bilan/${e.id}`}>
                <Printer aria-hidden="true" />
                {t('docBilan')}
              </Link>
            </Button>
            <Button variant="outline" onClick={() => setEdition(true)}>
              <Pencil aria-hidden="true" />
              {t('modifier')}
            </Button>
          </>
        }
      />
      {(e.roles?.length ?? 0) > 0 && (
        <p className="-mt-3 mb-6 flex flex-wrap gap-1">
          {e.roles!.map((r) => (
            <Badge key={r} variant="secondary">
              {t(`roleJournal_${r}` as Cle)}
            </Badge>
          ))}
        </p>
      )}
      {e.vigilance && (
        <p className="mb-6 flex max-w-[68ch] gap-2 rounded-lg border border-warning bg-warning-soft p-3 text-sm">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>{t('vigilanceDeclaree')}</strong> {e.vigilance}
          </span>
        </p>
      )}

      <Section titre={t('progressionEvaluee')}>
        {evaluations.length === 0 ? (
          <p className="text-muted-foreground">{t('aucuneEvaluation')}</p>
        ) : (
          <ul className="flex flex-col divide-y rounded-xl border bg-card">
            {[...evaluations]
              .sort((a, b) => b.date - a.date)
              .map((x) => {
                const f = entree(x.figure);
                return (
                  <li key={x.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-3 py-2.5">
                    <span className="font-medium">
                      {f ? nom(f) : x.figure} <span className="font-normal text-muted-foreground">· {x.role === 'base' ? t('enBase') : t('enVoltige')}</span>
                    </span>
                    <span className="text-sm">
                      {t(`statut_${x.statut}` as Cle)} <span className="text-muted-foreground">· {date(x.date)}</span>
                    </span>
                  </li>
                );
              })}
          </ul>
        )}
      </Section>

      <Section titre={t('prochainesConseillees')}>
        {prochaines.length === 0 ? (
          <p className="text-muted-foreground">{t('prochainesConseilleesVide')}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {prochaines.map((f) => (
              <li key={f.id}>
                <Link to={`/fiche/${f.id}`} className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center rounded-[12px] border px-3 text-sm hover:border-input hover:bg-accent">
                  {nom(f)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section titre={t('presences')}>
        <p className="mb-2">{taux.taux === null ? t('aucunAppel') : t('presentA', { n: taux.presents, total: taux.total, taux: Math.round(taux.taux * 100) })}</p>
        {presences.length > 0 && (
          <ul className="flex flex-col gap-1 text-sm">
            {presences
              .map((p) => ({ p, c: coursDe(p.cours) }))
              .sort((a, b) => (b.c?.date ?? 0) - (a.c?.date ?? 0))
              .slice(0, 12)
              .map(({ p, c }) => (
                <li key={p.id} className="flex justify-between gap-2">
                  <span className="min-w-0 break-words">{c ? `${date(c.date)} · ${c.titre}` : p.cours}</span>
                  <span className={p.present ? '' : 'text-muted-foreground'}>{p.present ? t('present') : t('absent')}</span>
                </li>
              ))}
          </ul>
        )}
      </Section>

      {(e.notes || e.contact) && (
        <Section titre={t('notesSuivi')}>
          {e.notes && <p className="whitespace-pre-line">{e.notes}</p>}
          {e.contact && <p className="mt-2 text-sm text-muted-foreground">{t('contactCourt', { contact: e.contact })}</p>}
        </Section>
      )}
      <div className="mt-8 border-t pt-6">
        <Button variant="outline" onClick={effacer} className="h-auto min-h-9 py-1.5 whitespace-normal pointer-coarse:min-h-11">
          <Trash2 aria-hidden="true" />
          {t('effacerEleve', { nom: e.nom })}
        </Button>
      </div>

      {edition && <FormEleve eleve={e} groupes={groupes} fermer={() => setEdition(false)} />}
    </>
  );
}

function FormEleve({ eleve, groupes, fermer }: { eleve: TEleve; groupes: { id: string; nom: string }[]; fermer: () => void }) {
  const { t } = useI18n();
  const [x, setX] = useState<TEleve>(eleve);
  const champ = <K extends keyof TEleve>(k: K, v: TEleve[K]) => setX((e) => ({ ...e, [k]: v }));
  const texte = (k: 'nomComplet' | 'notes' | 'vigilance' | 'contact', v: string) => champ(k, v.trim() ? v : undefined);
  return (
    <Dialog open onOpenChange={(o) => !o && fermer()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('modifierEleve')}</DialogTitle>
          <DialogDescription>{t('eleveConsentement')}</DialogDescription>
        </DialogHeader>
        <form
          id="form-eleve"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          onSubmit={async (ev) => {
            ev.preventDefault();
            if (!x.nom.trim()) return;
            await db.eleves.put({ ...x, nom: x.nom.trim() });
            fermer();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="eleve-nom">{t('prenomOuSurnom')}</Label>
            <Input id="eleve-nom" value={x.nom} onChange={(e) => champ('nom', e.target.value)} maxLength={60} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="eleve-nom-complet">{t('nomCompletFacultatif')}</Label>
            <Input id="eleve-nom-complet" value={x.nomComplet ?? ''} onChange={(e) => texte('nomComplet', e.target.value)} maxLength={120} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="eleve-groupe">{t('groupeEleves')}</Label>
            <Select value={x.groupe ?? AUCUN} onValueChange={(v) => champ('groupe', v === AUCUN ? undefined : v)}>
              <SelectTrigger id="eleve-groupe" className="w-full">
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
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="eleve-niveau">{t('niveau')}</Label>
            <Select value={x.niveau ? String(x.niveau) : AUCUN} onValueChange={(v) => champ('niveau', v === AUCUN ? undefined : Number(v))}>
              <SelectTrigger id="eleve-niveau" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={AUCUN}>{t('nonPrecise')}</SelectItem>
                {[1, 2, 3, 4, 5].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {t('niveauN', { n })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm font-medium">{t('rolesPratiques')}</legend>
            <ToggleGroup type="multiple" variant="outline" value={x.roles ?? []} onValueChange={(v) => champ('roles', v.length ? (v as TEleve['roles']) : undefined)} className="flex-wrap">
              {(['base', 'voltige', 'parade'] as const).map((r) => (
                <ToggleGroupItem key={r} value={r}>
                  {t(`roleJournal_${r}` as Cle)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="eleve-vigilance">{t('vigilancePhysique')}</Label>
            <Textarea id="eleve-vigilance" value={x.vigilance ?? ''} onChange={(e) => texte('vigilance', e.target.value)} rows={2} aria-describedby="vigilance-aide" />
            <p id="vigilance-aide" className="text-sm text-muted-foreground">
              {t('vigilanceAide')}
            </p>
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="eleve-notes">{t('notesSuivi')}</Label>
            <Textarea id="eleve-notes" value={x.notes ?? ''} onChange={(e) => texte('notes', e.target.value)} rows={3} />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="eleve-contact">{t('contactFacultatif')}</Label>
            <Input id="eleve-contact" value={x.contact ?? ''} onChange={(e) => texte('contact', e.target.value)} maxLength={120} />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={fermer}>
            {t('annuler')}
          </Button>
          <Button type="submit" form="form-eleve">
            {t('enregistrer')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
