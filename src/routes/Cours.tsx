// Plan de cours (spec 018) : blocs, contrôles, appel (spec 017), évaluation rapide, après le cours, exports.
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDown, ArrowLeft, ArrowUp, BookmarkPlus, CalendarArrowDown, CircleAlert, CircleCheck, ChevronDown, FileDown, MonitorPlay, Plus, Printer, ShieldAlert, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { ChoixEntree, cleBloc, prochaineDate, VerrouEnseignant } from '@/components/Enseignant';
import { useI18n } from '@/i18n';
import { entree, useGroupes } from '@/data';
import { db, STATUTS, TYPES_BLOC, type BlocCours, type Cours as TCours, type Role, type Statut, type TypeBloc } from '@/db/db';
import { evaluer, noterPresence } from '@/db/enseignant';
import { reglerUn, useReglages } from '@/db/reglages';
import { nouvelId } from '@/lib/enchainements';
import { controlesCours, coursEnMarkdown, nonFaits } from '@/lib/enseignement';
import { ics } from '@/lib/ics';
import { maintenant, telecharger } from '@/lib/utils';
import { debutJour } from '@/lib/repetition';
import Introuvable from './Introuvable';
import type { Cle } from '@/i18n/fr';

const AUCUN = '-';
const versDateHeure = (t: number) => {
  const d = new Date(t);
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`;
};

export default function Cours() {
  return (
    <VerrouEnseignant>
      <Plan />
    </VerrouEnseignant>
  );
}

function Plan() {
  const { id = '' } = useParams();
  const { t, date, nom } = useI18n();
  const aller = useNavigate();
  const r = useReglages();
  // Les bases comprennent les massages, qu’un bloc de cours peut contenir.
  const tout = useGroupes(['figures', 'mouvements', 'exercices', 'bases']);
  const c = useLiveQuery(() => db.cours.get(id).then((x) => x ?? null), [id]);
  const groupes = useLiveQuery(() => db.groupes.orderBy('nom').toArray(), []);
  const tousCours = useLiveQuery(() => db.cours.toArray(), []);
  const [titre, setTitre] = useState<string | null>(null);
  const [aujourdhui] = useState(() => debutJour(maintenant()));
  const groupe = groupes?.find((g) => g.id === c?.groupe);
  const vusAvant = useMemo(() => {
    if (!c?.cycle || !tousCours) return new Set<string>();
    return new Set(tousCours.filter((x) => x.cycle === c.cycle && x.date < c.date).flatMap((x) => x.blocs.flatMap((b) => b.etapes.map((e) => e.cle))));
  }, [c, tousCours]);
  if (c === undefined || !groupes || !tousCours || !tout) return <Chargement />;
  if (c === null) return <Introuvable />;

  const ctrl = controlesCours(c, entree, groupe?.niveau, vusAvant);
  const maj = (x: Partial<TCours>) => db.cours.update(c.id, x);
  const majBloc = (i: number, x: Partial<BlocCours>) => maj({ blocs: c.blocs.map((b, j) => (j === i ? { ...b, ...x } : b)) });
  const deplacer = (i: number, d: -1 | 1) => {
    const l = [...c.blocs];
    [l[i], l[i + d]] = [l[i + d], l[i]];
    maj({ blocs: l });
  };
  const libelleEtape = (cle: string) => {
    const e = entree(cle);
    return e ? nom(e) : cle;
  };
  const supprimer = async () => {
    await db.cours.delete(c.id);
    toast(t('coursSupprime'), { action: { label: t('annuler'), onClick: () => db.cours.put(c) } });
    aller(c.groupe ? `/enseigner/groupe/${c.groupe}` : '/enseigner');
  };
  const markdown = () =>
    telecharger(
      `${c.titre}.md`,
      coursEnMarkdown(c, {
        etape: libelleEtape,
        bloc: (ty) => t(cleBloc(ty)),
        minutes: (n) => t('minutesN', { n }),
        date: date(c.date),
        objectif: t('objectifDeux'),
        consigne: t('consigneDeux'),
        materiel: t('materielDeux'),
      }),
      'text/markdown;charset=utf-8',
    );
  const calendrier = () =>
    telecharger(
      `${c.titre}.ics`,
      ics([{ uid: c.id, debut: c.date, dureeMin: c.duree ?? 90, titre: c.titre, lieu: groupe?.lieu, description: c.objectif }], maintenant()),
      'text/calendar;charset=utf-8',
    );
  const commeModele = async () => {
    await reglerUn('modelesCours', [...r.modelesCours, { nom: c.titre, blocs: c.blocs.map((b) => ({ ...b, fait: undefined })) }].slice(-20));
    toast(t('modeleEnregistre'));
  };

  return (
    <>
      <EnTete
        titre={c.titre}
        intro={[date(c.date), groupe?.nom, t('minutesN', { n: c.duree ?? ctrl.somme })].filter(Boolean).join(' · ')}
        avant={
          <Button asChild variant="ghost" size="sm" className="max-w-full self-start">
            <Link to={c.cycle ? `/enseigner/cycle/${c.cycle}` : groupe ? `/enseigner/groupe/${groupe.id}` : '/enseigner'}>
              <ArrowLeft aria-hidden="true" />
              <span className="min-w-0 truncate">{groupe?.nom ?? t('enseignerTitre')}</span>
            </Link>
          </Button>
        }
        actions={
          <>
            <Button asChild>
              <Link to={`/classe/${c.id}`}>
                <MonitorPlay aria-hidden="true" />
                {t('derouler')}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to={`/imprimer/cours/${c.id}`}>
                <Printer aria-hidden="true" />
                {t('imprimer')}
              </Link>
            </Button>
          </>
        }
      />

      {/* Le jour du cours, la page s’ouvre sur l’appel. */}
      <Tabs defaultValue={debutJour(c.date) === aujourdhui ? 'appel' : 'plan'}>
        <TabsList className="mb-4 flex h-auto w-full flex-wrap justify-start">
          <TabsTrigger value="plan">{t('ongletPlan')}</TabsTrigger>
          <TabsTrigger value="appel">{t('ongletAppel')}</TabsTrigger>
          <TabsTrigger value="evaluer">{t('ongletEvaluer')}</TabsTrigger>
          <TabsTrigger value="apres">{t('ongletApres')}</TabsTrigger>
        </TabsList>

        <TabsContent value="plan">
          {/* Repliées une fois le cours créé : le plan (contrôles, blocs) vient d’abord. */}
          <details className="group mb-8 rounded-xl border bg-card" open={!c.blocs.length}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 font-medium marker:hidden">
              {t('informations')}
              <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="grid grid-cols-1 gap-4 border-t p-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="cours-titre">{t('titre')}</Label>
                <Input
                  id="cours-titre"
                  value={titre ?? c.titre}
                  maxLength={120}
                  onChange={(e) => setTitre(e.target.value)}
                  onBlur={() => titre !== null && titre.trim() && maj({ titre: titre.trim() })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cours-date">{t('dateHeure')}</Label>
                <Input id="cours-date" type="datetime-local" value={versDateHeure(c.date)} onChange={(e) => e.target.value && maj({ date: new Date(e.target.value).getTime() })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cours-duree">{t('dureeMinutes')}</Label>
                <Input id="cours-duree" type="number" inputMode="numeric" min={10} max={600} value={c.duree ?? ''} onChange={(e) => maj({ duree: Number(e.target.value) || undefined })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cours-groupe">{t('groupeEleves')}</Label>
                <Select value={c.groupe ?? AUCUN} onValueChange={(v) => maj({ groupe: v === AUCUN ? undefined : v })}>
                  <SelectTrigger id="cours-groupe" className="w-full">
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
                <Label htmlFor="cours-objectif">{t('objectif')}</Label>
                <Input id="cours-objectif" defaultValue={c.objectif ?? ''} onBlur={(e) => maj({ objectif: e.target.value.trim() || undefined })} />
              </div>
            </div>
          </details>

          <Section titre={t('controles')}>
            <ul className="flex flex-col gap-2 rounded-xl border bg-card p-4 text-sm">
              <li className="flex gap-2">
                {c.duree && ctrl.ecart !== 0 ? (
                  <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                ) : (
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                )}
                {c.duree
                  ? ctrl.ecart === 0
                    ? t('dureeJuste', { n: ctrl.somme })
                    : ctrl.ecart > 0
                      ? t('dureeTrop', { n: ctrl.somme, prevue: c.duree, ecart: ctrl.ecart })
                      : t('dureeManque', { n: ctrl.somme, prevue: c.duree, ecart: -ctrl.ecart })
                  : t('dureeBlocs', { n: ctrl.somme })}
              </li>
              {ctrl.auDessus.length > 0 && (
                <li className="flex gap-2">
                  <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                  {t('auDessusNiveau', { niveau: groupe?.niveau ?? 0, figures: ctrl.auDessus.map(libelleEtape).join(', ') })}
                </li>
              )}
              {ctrl.prerequis.map((p) => (
                <li key={p.figure} className="flex gap-2">
                  <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                  {t('prerequisNonVus', { figure: libelleEtape(p.figure), manque: p.manque.map(libelleEtape).join(', ') })}
                </li>
              ))}
              {ctrl.securite && (
                <li className="flex gap-2">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                  <span>
                    {t('rappelSecuriteCours')}{' '}
                    <Link to="/apprendre/securite" className="lien">
                      {t('avantDeVoler')}
                    </Link>
                  </span>
                </li>
              )}
            </ul>
          </Section>

          <Section
            titre={t('blocsN', { n: c.blocs.length })}
            actions={
              <Button variant="outline" size="sm" onClick={() => maj({ blocs: [...c.blocs, { type: 'figure', titre: t('bloc_figure'), duree: 10, etapes: [] }] })}>
                <Plus aria-hidden="true" />
                {t('ajouterBloc')}
              </Button>
            }
          >
            <ol className="flex flex-col gap-3">
              {c.blocs.map((b, i) => (
                <li key={i} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="flex min-w-0 flex-1 basis-40 flex-col gap-1.5">
                      <Label htmlFor={`bloc-titre-${i}`}>{t('blocN', { n: i + 1 })}</Label>
                      <Input id={`bloc-titre-${i}`} defaultValue={b.titre} key={`${c.id}-${i}-${b.titre}`} onBlur={(e) => e.target.value !== b.titre && majBloc(i, { titre: e.target.value })} />
                    </div>
                    <div className="flex w-36 flex-col gap-1.5">
                      <Label htmlFor={`bloc-type-${i}`}>{t('typeBloc')}</Label>
                      <Select value={b.type} onValueChange={(v) => majBloc(i, { type: v as TypeBloc, ...(b.titre === t(cleBloc(b.type)) ? { titre: t(cleBloc(v as TypeBloc)) } : {}) })}>
                        <SelectTrigger id={`bloc-type-${i}`} className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TYPES_BLOC.map((ty) => (
                            <SelectItem key={ty} value={ty}>
                              {t(cleBloc(ty))}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex w-24 flex-col gap-1.5">
                      <Label htmlFor={`bloc-duree-${i}`}>{t('minutesCourt')}</Label>
                      <Input
                        id={`bloc-duree-${i}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={300}
                        value={b.duree}
                        onChange={(e) => majBloc(i, { duree: Math.max(0, Math.min(300, Number(e.target.value) || 0)) })}
                      />
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" disabled={i === 0} onClick={() => deplacer(i, -1)} aria-label={t('monterBloc', { n: i + 1 })}>
                        <ArrowUp aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" size="icon" disabled={i === c.blocs.length - 1} onClick={() => deplacer(i, 1)} aria-label={t('descendreBloc', { n: i + 1 })}>
                        <ArrowDown aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => maj({ blocs: c.blocs.filter((_, j) => j !== i) })} aria-label={t('supprimerBloc', { n: i + 1 })}>
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                  {b.etapes.length > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {b.etapes.map((et, k) => (
                        <li key={`${et.cle}-${k}`} className="inline-flex items-center gap-1 rounded-[12px] border bg-background py-0.5 pr-0.5 pl-3 text-sm">
                          <Link to={`/fiche/${et.cle}`} className="cible underline-offset-4 hover:underline">
                            {libelleEtape(et.cle)}
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => majBloc(i, { etapes: b.etapes.filter((_, j) => j !== k) })}
                            aria-label={t('retirerDuBloc', { nom: libelleEtape(et.cle) })}
                          >
                            <X aria-hidden="true" />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <ChoixEntree id={`bloc-ajout-${i}`} libelle={t('ajouterAuBloc')} choisir={(e) => majBloc(i, { etapes: [...b.etapes, { cle: e.id, duree: 0 }] })} />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`bloc-consigne-${i}`}>{t('consignes')}</Label>
                      <Textarea
                        id={`bloc-consigne-${i}`}
                        rows={2}
                        defaultValue={b.consigne ?? ''}
                        key={`c-${c.id}-${i}`}
                        onBlur={(e) => majBloc(i, { consigne: e.target.value.trim() || undefined })}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`bloc-materiel-${i}`}>{t('materiel')}</Label>
                      <Input id={`bloc-materiel-${i}`} defaultValue={b.materiel ?? ''} key={`m-${c.id}-${i}`} onBlur={(e) => majBloc(i, { materiel: e.target.value.trim() || undefined })} />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Section>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={markdown}>
              <FileDown aria-hidden="true" />
              {t('exporterMarkdown')}
            </Button>
            <Button variant="outline" onClick={calendrier}>
              <CalendarArrowDown aria-hidden="true" />
              {t('ajouterAuCalendrier')}
            </Button>
            <Button asChild variant="outline">
              <Link to={`/imprimer/feuille-eleve/${c.id}`}>
                <Printer aria-hidden="true" />
                {t('docFeuilleEleve')}
              </Link>
            </Button>
            <Button variant="outline" onClick={commeModele}>
              <BookmarkPlus aria-hidden="true" />
              {t('enregistrerModele')}
            </Button>
            <Button variant="ghost" onClick={supprimer}>
              <Trash2 aria-hidden="true" />
              {t('supprimerCours')}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="appel">
          <Appel cours={c} />
        </TabsContent>
        <TabsContent value="evaluer">
          <Evaluer cours={c} />
        </TabsContent>
        <TabsContent value="apres">
          <Apres cours={c} />
        </TabsContent>
      </Tabs>
    </>
  );
}

/** Élèves du groupe du cours, ou tous les élèves si le cours n’a pas de groupe. */
function useElevesDuCours(c: TCours) {
  return useLiveQuery(() => (c.groupe ? db.eleves.where('groupe').equals(c.groupe).sortBy('nom') : db.eleves.orderBy('nom').toArray()), [c.groupe]);
}

function Appel({ cours: c }: { cours: TCours }) {
  const { t } = useI18n();
  const eleves = useElevesDuCours(c);
  const presences = useLiveQuery(() => db.presences.where('cours').equals(c.id).toArray(), [c.id]);
  if (!eleves || !presences) return <Chargement />;
  const present = (e: string) => presences.find((p) => p.eleve === e)?.present ?? false;
  const n = eleves.filter((e) => present(e.id)).length;
  if (!eleves.length) return <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('appelSansEleve')}</p>;
  return (
    <Section
      titre={t('presentsSur', { n, total: eleves.length })}
      actions={
        <Button variant="outline" size="sm" onClick={() => Promise.all(eleves.map((e) => noterPresence(c.id, e.id, true)))}>
          {t('tousPresents')}
        </Button>
      }
    >
      <ul className="flex flex-col divide-y rounded-xl border bg-card">
        {eleves.map((e) => (
          <li key={e.id}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2">
              <Checkbox checked={present(e.id)} onCheckedChange={(v) => noterPresence(c.id, e.id, v === true)} />
              <span className="min-w-0 flex-1 font-medium break-words">{e.nom}</span>
              {e.vigilance && <ShieldAlert className="size-4 shrink-0 text-warning" aria-label={t('vigilanceDeclaree')} />}
            </label>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Evaluer({ cours: c }: { cours: TCours }) {
  const { t, nom } = useI18n();
  const eleves = useElevesDuCours(c);
  const evaluations = useLiveQuery(() => db.evaluations.toArray(), []);
  const figuresDuCours = [...new Set(c.blocs.flatMap((b) => b.etapes.map((e) => e.cle)))].filter((k) => entree(k)?.type === 'figure');
  const [figure, setFigure] = useState<string | null>(null);
  const [role, setRole] = useState<Role>('base');
  const choisie = figure ?? figuresDuCours[0] ?? null;
  if (!eleves || !evaluations) return <Chargement />;
  if (!eleves.length) return <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('appelSansEleve')}</p>;
  const statut = (e: string) => evaluations.find((x) => x.id === `${e}|${choisie}|${role}`)?.statut;
  const f = choisie ? entree(choisie) : undefined;
  return (
    <>
      <Section titre={t('figureEvaluee')}>
        <div className="flex flex-col gap-3">
          {figuresDuCours.length > 0 && (
            <ToggleGroup type="single" variant="outline" value={choisie ?? ''} onValueChange={(v) => v && setFigure(v)} className="flex-wrap justify-start" aria-label={t('figuresDuCours')}>
              {figuresDuCours.map((k) => (
                <ToggleGroupItem key={k} value={k} className="h-auto min-h-9 pointer-coarse:min-h-11 py-1 whitespace-normal">
                  {nom(entree(k)!)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          <ChoixEntree id="eval-figure" libelle={t('autreFigure')} types={['figure']} choisir={(e) => setFigure(e.id)} />
          <ToggleGroup type="single" variant="outline" value={role} onValueChange={(v) => v && setRole(v as Role)} className="justify-start" aria-label={t('role')}>
            <ToggleGroupItem value="base">{t('enBase')}</ToggleGroupItem>
            <ToggleGroupItem value="voltige">{t('enVoltige')}</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </Section>
      {f && (
        <Section titre={`${nom(f)} · ${role === 'base' ? t('enBase') : t('enVoltige')}`}>
          <ul className="flex flex-col divide-y rounded-xl border bg-card">
            {eleves.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                <span className="min-w-0 font-medium break-words">{e.nom}</span>
                <Select value={statut(e.id) ?? AUCUN} onValueChange={(v) => v !== AUCUN && evaluer(e.id, f.id, role, v as Statut, maintenant())}>
                  <SelectTrigger className="w-40" aria-label={t('statutDe', { nom: e.nom })}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={AUCUN} disabled>
                      {t('nonEvalue')}
                    </SelectItem>
                    {STATUTS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {t(`statut_${s}` as Cle)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

function Apres({ cours: c }: { cours: TCours }) {
  const { t } = useI18n();
  const aller = useNavigate();
  const groupe = useLiveQuery(() => (c.groupe ? db.groupes.get(c.groupe) : undefined), [c.groupe]);
  const restants = nonFaits(c);
  const reporter = async () => {
    const id = nouvelId();
    await db.cours.put({
      id,
      titre: t('suiteDe', { titre: c.titre }),
      date: prochaineDate(groupe, Math.max(maintenant(), c.date)),
      duree: c.duree,
      groupe: c.groupe,
      cycle: c.cycle,
      blocs: restants,
      ...(c.apres ? { notes: c.apres } : {}),
    });
    aller(`/enseigner/cours/${id}`);
  };
  return (
    <>
      <Section titre={t('faitReellement')}>
        {c.blocs.length === 0 ? (
          <p className="text-muted-foreground">{t('aucunBloc')}</p>
        ) : (
          <ul className="flex flex-col divide-y rounded-xl border bg-card">
            {c.blocs.map((b, i) => (
              <li key={i}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2">
                  <Checkbox checked={!!b.fait} onCheckedChange={(v) => db.cours.update(c.id, { blocs: c.blocs.map((x, j) => (j === i ? { ...x, fait: v === true } : x)) })} />
                  <span className="min-w-0 flex-1 break-words">
                    {b.titre} <span className="text-muted-foreground">· {t('minutesN', { n: b.duree })}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section titre={t('notesProchaineFois')}>
        <Textarea defaultValue={c.apres ?? ''} key={c.id} rows={4} aria-label={t('notesProchaineFois')} onBlur={(e) => db.cours.update(c.id, { apres: e.target.value.trim() || undefined })} />
      </Section>
      {restants.length > 0 && c.blocs.length > 0 && (
        <Button onClick={reporter}>
          <ArrowLeft className="rotate-180" aria-hidden="true" />
          {t('reporterNonFaits', { n: restants.length })}
        </Button>
      )}
    </>
  );
}
