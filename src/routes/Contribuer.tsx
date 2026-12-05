// Contribuer (spec 023) : file des entrées « nom seul » à compléter, formulaire de saisie, export d’un fichier
// de modification à joindre à une demande de fusion. Rien n’est envoyé : tout reste sur l’appareil jusqu’à l’export.
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, ExternalLink, LayoutGrid, PenLine, Shapes, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { EditeurPose, GABARITS, type Gabarit } from '@/components/EditeurPose';
import { useI18n } from '@/i18n';
import { useGroupes, usePoses, type EntreeIndexee } from '@/data';
import { poseValide, type Pose } from '@/lib/pose';
import type { Groupe } from '@/data/types';
import { db, type Contribution } from '@/db/db';
import { DEPOT } from '@/lib/liens';
import type { Cle } from '@/i18n/fr';

/** Champs du formulaire, dans l’ordre d’affichage ; « long » donne une zone de texte. */
export const CHAMPS: { cle: string; libelle: Cle; long?: boolean; aide?: Cle }[] = [
  { cle: 'fr', libelle: 'champNomFr', aide: 'champNomFrAide' },
  { cle: 'alias', libelle: 'champAlias', aide: 'uneValeurParLigne', long: true },
  { cle: 'description.fr', libelle: 'champDescriptionFr', long: true },
  { cle: 'description.en', libelle: 'champDescriptionEn', long: true },
  { cle: 'consignes.base', libelle: 'champConsignesBase', long: true },
  { cle: 'consignes.voltige', libelle: 'champConsignesVoltige', long: true },
  { cle: 'parade', libelle: 'champParade', long: true },
  { cle: 'prerequis', libelle: 'champPrerequis', aide: 'uneValeurParLigne', long: true },
  { cle: 'sources', libelle: 'champSources', aide: 'champSourcesAide', long: true },
];

const GROUPES: Groupe[] = ['figures', 'mouvements', 'exercices'];
const PAS = 30;

/** Valeurs de départ du formulaire, reprises de l’entrée telle qu’elle est publiée. */
function depart(e: EntreeIndexee): Record<string, string> {
  return {
    fr: e.fr ?? '',
    alias: e.alias.join('\n'),
    'description.fr': e.description.fr,
    'description.en': e.description.en,
    prerequis: (e.prerequis ?? []).join('\n'),
    sources: e.sources.join('\n'),
  };
}

/** Fichier de modification : seuls les champs changés par rapport à l’entrée publiée, sans aucune donnée personnelle. */
export function fichierModification(contributions: Contribution[], version: string) {
  return {
    format: 'acro-modifications',
    version: 1,
    application: version,
    date: new Date().toISOString().slice(0, 10),
    modifications: contributions.map((c) => ({ id: c.id, champs: c.champs })),
  };
}

export default function Contribuer() {
  const { t, nom } = useI18n();
  const [groupe, setGroupe] = useState<Groupe>('figures');
  const tout = useGroupes(GROUPES);
  const faites = useLiveQuery(() => db.contributions.orderBy('date').reverse().toArray(), []);
  const [choix, setChoix] = useState<EntreeIndexee | null>(null);
  const [valeurs, setValeurs] = useState<Record<string, string>>({});
  const [vus, setVus] = useState(PAS);
  // Pose du schéma (spec 006) : dessinée dans l’éditeur, gardée en texte dans le champ « pose » de la contribution.
  const poses = usePoses();
  const gabarits = useMemo(() => Object.fromEntries((Object.keys(GABARITS) as Gabarit[]).filter((g) => poses?.[GABARITS[g]]).map((g) => [g, poses![GABARITS[g]]])) as Partial<Record<Gabarit, Pose>>, [poses]);
  const [departPose, setDepartPose] = useState<Pose | null>(null);

  const file = useMemo(() => (tout ?? []).filter((e) => e.statut === 'nom' && GROUPES.indexOf(groupe) === GROUPES.indexOf(groupeDe(e))).sort((a, b) => nom(a).localeCompare(nom(b), 'fr')), [tout, groupe, nom]);
  const dejaFaites = useMemo(() => new Set((faites ?? []).map((c) => c.id)), [faites]);

  if (!tout || !faites) return <Chargement />;

  const ouvrir = (e: EntreeIndexee) => {
    const c = faites.find((x) => x.id === e.id);
    setChoix(e);
    setValeurs({ ...depart(e), ...(c?.champs ?? {}) });
    const lire = (s?: string): unknown => {
      try {
        return s ? JSON.parse(s) : null;
      } catch {
        return null;
      }
    };
    const p = lire(c?.champs.pose);
    setDepartPose(poseValide(p) ? p : null);
    requestAnimationFrame(() => document.getElementById('formulaire')?.scrollIntoView({ block: 'start' }));
  };
  const enregistrer = async () => {
    if (!choix) return;
    const initial = depart(choix);
    // On ne garde que ce qui change : le fichier de modification reste court et facile à relire.
    const champs = Object.fromEntries(
      Object.entries(valeurs)
        .map(([k, v]) => [k, v.trim()] as const)
        .filter(([k, v]) => v !== (initial[k] ?? '').trim()),
    );
    if (Object.keys(champs).length === 0) {
      await db.contributions.delete(choix.id);
      toast(t('rienAEnregistrer'));
    } else {
      await db.contributions.put({ id: choix.id, champs, date: Date.now() });
      toast.success(t('contributionEnregistree'));
    }
    setChoix(null);
  };
  const exporter = () => {
    const blob = new Blob([JSON.stringify(fichierModification(faites, __VERSION__), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `acro-modifications-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <EnTete
        titre={t('contribuerTitre')}
        intro={t('contribuerIntro')}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to="/editeur">
                <Shapes aria-hidden="true" />
                {t('editeurTitre')}
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/planche">
                <LayoutGrid aria-hidden="true" />
                {t('plancheTitre')}
              </Link>
            </Button>
          </>
        }
      />

      {faites.length > 0 && (
        <Section
          titre={t('mesContributions', { n: faites.length })}
          actions={
            <Button size="sm" onClick={exporter}>
              <Download aria-hidden="true" />
              {t('exporterModifications')}
            </Button>
          }
        >
          <p className="mb-3 text-sm text-muted-foreground">
            {t('exporterModificationsTexte')}{' '}
            <a href={`${DEPOT}/pulls`} target="_blank" rel="noreferrer" className="lien inline-flex items-center gap-1">
              {t('ouvrirDepot')}
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </p>
          <ul className="flex flex-col gap-2">
            {faites.map((c) => {
              const e = tout.find((x) => x.id === c.id);
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3">
                  <span className="min-w-0 flex-1 basis-40">
                    <span className="block font-medium break-words">{e ? nom(e) : c.id}</span>
                    <span className="text-sm text-muted-foreground">{t('nChampsModifies', { n: Object.keys(c.champs).length })}</span>
                  </span>
                  {e && (
                    <Button variant="outline" size="sm" onClick={() => ouvrir(e)}>
                      <PenLine aria-hidden="true" />
                      {t('modifier')}
                    </Button>
                  )}
                  <Button variant="ghost" size="icon-sm" aria-label={`${t('supprimer')} · ${e ? nom(e) : c.id}`} onClick={() => db.contributions.delete(c.id)}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {choix && (
        <section id="formulaire" className="mb-8 scroll-mt-20 rounded-xl border bg-card p-4" aria-labelledby="titre-formulaire">
          <h2 id="titre-formulaire" className="mb-1 break-words">
            {choix.en}
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            <Link to={`/fiche/${choix.id}`} className="lien">
              {t('voirFiche')}
            </Link>
            {choix.sources[0] && (
              <>
                {' · '}
                <a href={choix.sources[0]} target="_blank" rel="noreferrer" className="lien">
                  {t('sourcePrincipale')}
                </a>
              </>
            )}
          </p>
          <form
            className="flex flex-col gap-4"
            onSubmit={(ev) => {
              ev.preventDefault();
              enregistrer();
            }}
          >
            {CHAMPS.map((c) => {
              const id = `champ-${c.cle.replace('.', '-')}`;
              const commun = {
                id,
                value: valeurs[c.cle] ?? '',
                onChange: (ev: { target: { value: string } }) => setValeurs((v) => ({ ...v, [c.cle]: ev.target.value })),
                'aria-describedby': c.aide ? `${id}-aide` : undefined,
                maxLength: 2000,
              };
              return (
                <div key={c.cle} className="flex flex-col gap-1.5">
                  <Label htmlFor={id}>{t(c.libelle)}</Label>
                  {c.long ? <Textarea {...commun} rows={3} /> : <Input {...commun} />}
                  {c.aide && (
                    <p id={`${id}-aide`} className="text-sm text-muted-foreground">
                      {t(c.aide)}
                    </p>
                  )}
                </div>
              );
            })}
            {choix.type === 'figure' && (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 text-sm leading-none font-medium">{t('poseSchema')}</legend>
                {departPose ? (
                  <EditeurPose depart={departPose} gabarits={gabarits} onChange={(p) => setValeurs((v) => ({ ...v, pose: JSON.stringify(p) }))} />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(GABARITS) as Gabarit[])
                      .filter((g) => gabarits[g])
                      .map((g) => (
                        <Button
                          key={g}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setDepartPose(gabarits[g]!);
                            setValeurs((v) => ({ ...v, pose: JSON.stringify(gabarits[g]) }));
                          }}
                        >
                          <PenLine aria-hidden="true" />
                          {t(`gabarit_${g}` as Cle)}
                        </Button>
                      ))}
                  </div>
                )}
              </fieldset>
            )}
            <p className="text-sm text-muted-foreground">{t('contributionPrudence')}</p>
            <div className="flex flex-wrap gap-2">
              <Button type="submit">{t('enregistrer')}</Button>
              <Button type="button" variant="ghost" onClick={() => setChoix(null)}>
                {t('annuler')}
              </Button>
            </div>
          </form>
        </section>
      )}

      <Section titre={t('aCompleter')}>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="famille-contrib">{t('groupe')}</Label>
            <Select
              value={groupe}
              onValueChange={(v) => {
                setGroupe(v as Groupe);
                setVus(PAS);
              }}
            >
              <SelectTrigger id="famille-contrib" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GROUPES.map((g) => (
                  <SelectItem key={g} value={g}>
                    {t(`groupe_${g}` as Cle)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p className="pb-2 text-sm text-muted-foreground" role="status">
            {t('nEntreesACompleter', { n: file.length })}
          </p>
        </div>
        <ul className="flex flex-col divide-y rounded-xl border bg-card">
          {file.slice(0, vus).map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
              <span className="min-w-0 flex-1 basis-40 break-words">{nom(e)}</span>
              {dejaFaites.has(e.id) && <Badge variant="secondary">{t('commencee')}</Badge>}
              <Button variant="outline" size="sm" onClick={() => ouvrir(e)} aria-label={`${t('completer')} · ${nom(e)}`}>
                {t('completer')}
              </Button>
            </li>
          ))}
        </ul>
        {file.length > vus && (
          <Button variant="outline" className="mt-3" onClick={() => setVus((v) => v + PAS)}>
            {t('afficherPlus', { n: Math.min(PAS, file.length - vus) })}
          </Button>
        )}
      </Section>
    </>
  );
}

function groupeDe(e: EntreeIndexee): Groupe {
  return e.type === 'figure' ? 'figures' : e.type === 'exercice' ? 'exercices' : 'mouvements';
}
