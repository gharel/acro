// Documents imprimables (spec 020) : CSS d’impression, A4 ou Letter, lisibles en noir et blanc.
// Rien n’est inventé : chaque document reprend les données de l’appli et laisse des lignes vierges pour le reste.
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Printer, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { avertissementsDe } from '@/components/Avertissements';
import { Chargement } from '@/components/Chargement';
import { ChoixEntree, cleBloc, VerrouEnseignant } from '@/components/Enseignant';
import { Picto } from '@/components/Picto';
import { useI18n } from '@/i18n';
import { entree, useGraphe, useGroupes, useLexique, type Entree } from '@/data';
import { db, STATUTS, type Eleve } from '@/db/db';
import { dureeTexte, libelleEtape } from '@/lib/enchainements';
import { prochainesFigures, tauxPresence } from '@/lib/enseignement';
import Introuvable from './Introuvable';
import type { Cle } from '@/i18n/fr';

const DOCS = {
  figure: 'docFigure',
  planche: 'docPlanche',
  enchainement: 'docEnchainement',
  cours: 'docCours',
  cycle: 'docCycle',
  lexique: 'docLexique',
  'feuille-eleve': 'docFeuilleEleve',
  bilan: 'docBilan',
  attestation: 'docAttestation',
  presence: 'docPresence',
} as const satisfies Record<string, Cle>;
type Doc = keyof typeof DOCS;
/** Documents de l’espace enseignant : derrière le code local s’il y en a un. */
const PRIVES: Doc[] = ['cours', 'cycle', 'feuille-eleve', 'bilan', 'attestation', 'presence'];

export default function Imprimer() {
  const { doc = '' } = useParams();
  if (!(doc in DOCS)) return <Introuvable />;
  const d = doc as Doc;
  const contenu = <Feuille doc={d} />;
  return PRIVES.includes(d) ? (
    <main className="mx-auto max-w-3xl p-4">
      <VerrouEnseignant>{contenu}</VerrouEnseignant>
    </main>
  ) : (
    contenu
  );
}

function Feuille({ doc }: { doc: Doc }) {
  const { t } = useI18n();
  const aller = useNavigate();
  const [format, setFormat] = useState<'A4' | 'letter'>('A4');
  const pret = useGroupes(['figures', 'mouvements', 'exercices', 'bases']);
  const paysage = doc === 'presence';
  useEffect(() => {
    document.title = `${t(DOCS[doc])} · ${t('appNom')}`;
  }, [t, doc]);
  if (!pret) return <Chargement />;
  return (
    <div className="min-h-dvh bg-muted/40 print:bg-transparent">
      <style>{`@page { size: ${format}${paysage ? ' landscape' : ''}; margin: 14mm; }`}</style>
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b bg-background p-3 print:hidden">
        <Button variant="ghost" size="icon" onClick={() => (history.length > 1 ? aller(-1) : aller('/'))} aria-label={t('retour')}>
          <ArrowLeft aria-hidden="true" />
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{t(DOCS[doc])}</h1>
        <Label htmlFor="format-papier" className="sr-only">
          {t('formatPapier')}
        </Label>
        <Select value={format} onValueChange={(v) => setFormat(v as 'A4' | 'letter')}>
          <SelectTrigger id="format-papier" className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="A4">A4</SelectItem>
            <SelectItem value="letter">Letter</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={() => print()}>
          <Printer aria-hidden="true" />
          {t('imprimer')}
        </Button>
      </div>
      <p className="mx-auto max-w-[210mm] px-4 pt-3 text-sm text-muted-foreground print:hidden">{t('imprimerAide')}</p>
      <article className={`mx-auto my-4 bg-background p-6 shadow-sm sm:p-10 print:m-0 print:max-w-none print:p-0 print:shadow-none ${paysage ? 'max-w-[297mm]' : 'max-w-[210mm]'}`}>
        {doc === 'figure' && <DocFigure />}
        {doc === 'planche' && <DocPlanche />}
        {doc === 'enchainement' && <DocEnchainement />}
        {doc === 'cours' && <DocCours />}
        {doc === 'cycle' && <DocCycle />}
        {doc === 'lexique' && <DocLexique />}
        {doc === 'feuille-eleve' && <DocFeuilleEleve />}
        {doc === 'bilan' && <DocBilan />}
        {doc === 'attestation' && <DocAttestation />}
        {doc === 'presence' && <DocPresence />}
      </article>
    </div>
  );
}

/** Lignes vierges à remplir à la main. */
function Lignes({ n }: { n: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="h-8 border-b border-dashed" />
      ))}
    </div>
  );
}

function Rubrique({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="sans-coupure mt-5">
      <h3 className="mb-1.5 text-sm font-semibold tracking-wide uppercase">{titre}</h3>
      {children}
    </section>
  );
}

function Entete({ titre, sous }: { titre: string; sous?: string }) {
  const { t } = useI18n();
  return (
    <header className="mb-4 border-b pb-3">
      <p className="text-xs tracking-wide text-muted-foreground uppercase">{t('appNom')}</p>
      <h2 className="text-2xl leading-tight font-semibold">{titre}</h2>
      {sous && <p className="mt-1 text-muted-foreground">{sous}</p>}
    </header>
  );
}

function Introuvable2() {
  const { t } = useI18n();
  return <p className="text-muted-foreground">{t('documentIntrouvable')}</p>;
}

/** Fiche pédagogique d’une figure : données de la bibliothèque, puis lignes pour ce que l’enseignant prépare. */
function DocFigure() {
  const { id = '' } = useParams();
  const { t, b, bl, nom, autreNom } = useI18n();
  const e = entree(id);
  if (!e) return <Introuvable2 />;
  const prerequis = (e.prerequisIds ?? []).map((p) => entree(p)).filter((x): x is NonNullable<typeof x> => !!x);
  return (
    <>
      <Entete titre={nom(e)} sous={[autreNom(e), e.niveau ? t('niveauN', { n: e.niveau.n }) : '', e.famille].filter(Boolean).join(' · ')} />
      <div className="sans-coupure grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-6">
        {e.picto ? <Picto id={e.id} nom={t('schemaTexte', { nom: nom(e) })} style="deux" className="w-full" /> : <div />}
        <div>
          <p>{b(e.description)}</p>
          {avertissementsDe(e).length > 0 && (
            <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm">
              {avertissementsDe(e).map((c) => (
                <li key={c}>{t(c)}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <Rubrique titre={t('objectif')}>
        <Lignes n={2} />
      </Rubrique>
      {e.roles && (
        <Rubrique titre={t('consignesParRole')}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {(['base', 'voltige', 'deux', 'parade'] as const)
              .filter((r) => e.roles![r])
              .map((r) => (
                <div key={r} className="contents">
                  <dt className="font-medium">{r === 'base' ? t('enBase') : r === 'voltige' ? t('enVoltige') : r === 'deux' ? t('aDeuxRole') : t('aLaParade')}</dt>
                  <dd>{bl(e.roles![r]).join(' · ')}</dd>
                </div>
              ))}
          </dl>
          <p className="mt-1 text-xs text-muted-foreground">{t('consignesARelire')}</p>
        </Rubrique>
      )}
      <Rubrique titre={t('pointsCles')}>
        {bl(e.listes?.consignes).length ? (
          <ol className="flex list-decimal flex-col gap-1 pl-5">
            {bl(e.listes?.consignes)
              .slice(0, 3)
              .map((x, i) => (
                <li key={i}>{x}</li>
              ))}
          </ol>
        ) : (
          <Lignes n={3} />
        )}
      </Rubrique>
      <Rubrique titre={t('demonstration')}>
        <Lignes n={2} />
      </Rubrique>
      <Rubrique titre={t('educatifs')}>
        {prerequis.length > 0 && <p className="mb-1">{prerequis.map(nom).join(' · ')}</p>}
        <Lignes n={2} />
      </Rubrique>
      <Rubrique titre={t('erreursFrequentes')}>
        {bl(e.erreurs).length > 0 && (
          <ul className="mb-2 flex list-disc flex-col gap-0.5 pl-5 text-sm">
            {bl(e.erreurs).map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        )}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm font-medium">{t('enBase')}</p>
            <Lignes n={3} />
          </div>
          <div>
            <p className="text-sm font-medium">{t('enVoltige')}</p>
            <Lignes n={3} />
          </div>
        </div>
      </Rubrique>
      <Rubrique titre={t('variantesAdapter')}>
        <Lignes n={2} />
      </Rubrique>
      <Rubrique titre={t('questionsEleves')}>
        <Lignes n={2} />
      </Rubrique>
      {e.sources.length > 0 && (
        <p className="mt-5 text-xs break-all text-muted-foreground">
          {t('sources')} : {e.sources.join(' · ')}
        </p>
      )}
    </>
  );
}

function CarteFigure({ e }: { e: Entree }) {
  const { t, nom, autreNom } = useI18n();
  return (
    <div className="sans-coupure flex flex-col items-center gap-1 rounded-lg border p-3 text-center">
      {e.picto ? <Picto id={e.id} nom="" style="deux" className="w-full max-w-40" /> : <div className="h-24" />}
      <p className="font-semibold">{nom(e)}</p>
      {autreNom(e) && <p className="text-sm text-muted-foreground">{autreNom(e)}</p>}
      {e.niveau && <p className="text-xs">{t('niveauN', { n: e.niveau.n })}</p>}
    </div>
  );
}

function DocPlanche() {
  const { t, nom } = useI18n();
  const [params, setParams] = useSearchParams();
  const ids = (params.get('ids') ?? '').split(',').filter((x) => entree(x));
  const choisies = ids.map((x) => entree(x)!);
  const regler = (l: string[]) => setParams(l.length ? { ids: l.join(',') } : {}, { replace: true });
  return (
    <>
      <div className="mb-4 flex flex-col gap-2 print:hidden">
        <ChoixEntree id="planche-ajout" libelle={t('ajouterALaPlanche')} choisir={(e) => !ids.includes(e.id) && regler([...ids, e.id])} />
        {choisies.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {choisies.map((e) => (
              <li key={e.id}>
                <Button variant="outline" size="sm" onClick={() => regler(ids.filter((x) => x !== e.id))} aria-label={t('retirerDeLaPlanche', { nom: nom(e) })}>
                  {nom(e)}
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Entete titre={t('docPlanche')} sous={t('figuresN', { n: choisies.length })} />
      {choisies.length === 0 ? (
        <p className="text-muted-foreground print:hidden">{t('plancheVide')}</p>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {choisies.map((e) => (
            <CarteFigure key={e.id} e={e} />
          ))}
        </div>
      )}
    </>
  );
}

function DocEnchainement() {
  const { id = '' } = useParams();
  const { t, nom, langue } = useI18n();
  const graphe = useGraphe();
  const e = useLiveQuery(() => db.enchainements.get(id).then((x) => x ?? null), [id]);
  if (e === undefined || !graphe) return <Chargement />;
  if (!e) return <Introuvable2 />;
  const total = e.etapes.reduce((s, x) => s + x.duree, 0);
  return (
    <>
      <Entete titre={e.nom} sous={[t('etapesN', { n: e.etapes.length }), total ? dureeTexte(total, langue) : ''].filter(Boolean).join(' · ')} />
      <ol className="grid grid-cols-4 gap-3">
        {e.etapes.map((x, i) => {
          const en = entree(x.cle) ?? (graphe.noeuds.get(x.cle)?.fig ? entree(graphe.noeuds.get(x.cle)!.fig!) : undefined);
          return (
            <li key={i} className="sans-coupure flex flex-col items-center gap-1 rounded-lg border p-2 text-center text-sm">
              <span className="chiffres self-start text-xs text-muted-foreground">{i + 1}</span>
              {en?.picto ? <Picto id={en.id} nom="" style="deux" className="w-full max-w-28" /> : <div className="h-16" />}
              <span className="font-medium">{libelleEtape(x.cle, nom, graphe)}</span>
              <span className="text-muted-foreground">{x.duree ? dureeTexte(x.duree, langue) : t('aLaDemande')}</span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function DocCours() {
  const { id = '' } = useParams();
  const { t, date, nom } = useI18n();
  const c = useLiveQuery(() => db.cours.get(id).then((x) => x ?? null), [id]);
  const groupe = useLiveQuery(() => (c?.groupe ? db.groupes.get(c.groupe) : undefined), [c?.groupe]);
  if (c === undefined) return <Chargement />;
  if (!c) return <Introuvable2 />;
  const somme = c.blocs.reduce((s, b) => s + b.duree, 0);
  const libelle = (k: string) => {
    const e = entree(k);
    return e ? nom(e) : k;
  };
  return (
    <>
      <Entete titre={c.titre} sous={[date(c.date), groupe?.nom, groupe?.lieu, t('minutesN', { n: c.duree ?? somme })].filter(Boolean).join(' · ')} />
      {c.objectif && (
        <p className="mb-4">
          <span className="font-semibold">{t('objectif')} :</span> {c.objectif}
        </p>
      )}
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="w-14 py-1.5 pr-2 font-semibold">{t('minutesCourt')}</th>
            <th className="py-1.5 pr-2 font-semibold">{t('typeBloc')}</th>
            <th className="py-1.5 pr-2 font-semibold">{t('contenu')}</th>
            <th className="w-10 py-1.5 font-semibold">{t('fait')}</th>
          </tr>
        </thead>
        <tbody>
          {c.blocs.map((b, i) => (
            <tr key={i} className="sans-coupure border-b align-top">
              <td className="chiffres py-2 pr-2">{b.duree}</td>
              <td className="py-2 pr-2">
                <span className="font-medium">{b.titre}</span>
                {b.titre !== t(cleBloc(b.type)) && <span className="block text-xs text-muted-foreground">{t(cleBloc(b.type))}</span>}
              </td>
              <td className="py-2 pr-2">
                {b.etapes.length > 0 && <p>{b.etapes.map((e) => libelle(e.cle)).join(' · ')}</p>}
                {b.consigne && <p className="mt-1 whitespace-pre-line">{b.consigne}</p>}
                {b.materiel && (
                  <p className="mt-1 text-xs">
                    {t('materiel')} : {b.materiel}
                  </p>
                )}
              </td>
              <td className="py-2">
                <span className="case" aria-hidden="true" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Rubrique titre={t('notesProchaineFois')}>
        {c.apres && <p className="mb-1 whitespace-pre-line">{c.apres}</p>}
        <Lignes n={4} />
      </Rubrique>
    </>
  );
}

function DocCycle() {
  const { id = '' } = useParams();
  const { t, date } = useI18n();
  const cy = useLiveQuery(() => db.cycles.get(id).then((x) => x ?? null), [id]);
  const cours = useLiveQuery(() => db.cours.where('cycle').equals(id).sortBy('date'), [id]);
  const groupe = useLiveQuery(() => (cy?.groupe ? db.groupes.get(cy.groupe) : undefined), [cy?.groupe]);
  if (cy === undefined || !cours) return <Chargement />;
  if (!cy) return <Introuvable2 />;
  return (
    <>
      <Entete titre={cy.nom} sous={[t('nCours', { n: cours.length }), groupe?.nom, cours.length ? `${date(cours[0].date)} – ${date(cours[cours.length - 1].date)}` : ''].filter(Boolean).join(' · ')} />
      <ol className="flex flex-col">
        {cours.map((c, i) => (
          <li key={c.id} className="sans-coupure flex gap-3 border-b py-2">
            <span className="chiffres w-6 shrink-0 font-semibold">{i + 1}</span>
            <div className="min-w-0">
              <p className="font-semibold">
                {c.titre} <span className="font-normal text-muted-foreground">· {date(c.date)}</span>
              </p>
              {c.objectif && <p>{c.objectif}</p>}
              <p className="text-sm text-muted-foreground">{c.blocs.map((b) => `${b.titre} (${b.duree})`).join(' · ')}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

function DocLexique() {
  const { t, b } = useI18n();
  const lexique = useLexique();
  if (!lexique) return <Chargement />;
  const termes = [...lexique].sort((x, y) => x.fr.localeCompare(y.fr, 'fr'));
  return (
    <>
      <Entete titre={t('docLexique')} sous={t('termesN', { n: termes.length })} />
      <dl className="columns-2 gap-6 text-sm">
        {termes.map((x) => (
          <div key={x.id} className="sans-coupure mb-2">
            <dt className="font-semibold">
              {x.fr}
              {x.en !== x.fr && (
                <span className="font-normal text-muted-foreground" lang="en">
                  {' '}
                  · {x.en}
                </span>
              )}
            </dt>
            <dd>{b(x.definition)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function DocFeuilleEleve() {
  const { id = '' } = useParams();
  const { t, date, nom, autreNom } = useI18n();
  const c = useLiveQuery(() => db.cours.get(id).then((x) => x ?? null), [id]);
  if (c === undefined) return <Chargement />;
  if (!c) return <Introuvable2 />;
  const figures = [...new Set(c.blocs.flatMap((b) => b.etapes.map((e) => e.cle)))].map((k) => entree(k)).filter((e): e is NonNullable<typeof e> => !!e && e.type !== 'exercice');
  return (
    <>
      <Entete titre={c.titre} sous={date(c.date)} />
      <p className="mb-4">
        {t('nomEleve')} : <span className="inline-block w-64 border-b border-dashed" />
      </p>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="py-1.5 pr-2 font-semibold">{t('figure')}</th>
            <th className="w-16 py-1.5 text-center font-semibold">{t('vu')}</th>
            <th className="w-16 py-1.5 text-center font-semibold">{t('enBase')}</th>
            <th className="w-16 py-1.5 text-center font-semibold">{t('enVoltige')}</th>
            <th className="w-1/3 py-1.5 font-semibold">{t('notes')}</th>
          </tr>
        </thead>
        <tbody>
          {figures.map((e) => (
            <tr key={e.id} className="sans-coupure border-b align-middle">
              <td className="py-2 pr-2">
                <div className="flex items-center gap-2">
                  {e.picto && <Picto id={e.id} nom="" style="deux" className="w-12 shrink-0" />}
                  <span>
                    <span className="font-medium">{nom(e)}</span>
                    {autreNom(e) && <span className="block text-xs text-muted-foreground">{autreNom(e)}</span>}
                  </span>
                </div>
              </td>
              {[0, 1, 2].map((j) => (
                <td key={j} className="py-2 text-center">
                  <span className="case" aria-hidden="true" />
                </td>
              ))}
              <td className="py-2" />
            </tr>
          ))}
        </tbody>
      </table>
      <Rubrique titre={t('notes')}>
        <Lignes n={4} />
      </Rubrique>
    </>
  );
}

function DocBilan() {
  const { id = '' } = useParams();
  const { t, date, nom } = useI18n();
  const figures = useGroupes(['figures']);
  const e = useLiveQuery(() => db.eleves.get(id).then((x) => x ?? null), [id]);
  const groupe = useLiveQuery(() => (e?.groupe ? db.groupes.get(e.groupe) : undefined), [e?.groupe]);
  const presences = useLiveQuery(() => db.presences.where('eleve').equals(id).toArray(), [id]);
  const evaluations = useLiveQuery(() => db.evaluations.where('eleve').equals(id).toArray(), [id]);
  if (e === undefined || !presences || !evaluations || !figures) return <Chargement />;
  if (!e) return <Introuvable2 />;
  const taux = tauxPresence(presences);
  const triees = [...evaluations].sort((a, b) => STATUTS.indexOf(b.statut) - STATUTS.indexOf(a.statut) || (b.date ?? 0) - (a.date ?? 0));
  const prochaines = prochainesFigures(figures, evaluations, 6);
  return (
    <>
      <Entete titre={t('bilanDe', { nom: e.nom })} sous={[groupe?.nom, e.niveau ? t('niveauN', { n: e.niveau }) : ''].filter(Boolean).join(' · ') || undefined} />
      <p className="mb-4">{taux.taux === null ? t('presenceInconnue') : t('presenceBilan', { presents: taux.presents, total: taux.total, taux: Math.round(taux.taux * 100) })}</p>
      <Rubrique titre={t('progressionEvaluee')}>
        {triees.length === 0 ? (
          <p className="text-muted-foreground">{t('pasEncoreEvalue')}</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-1.5 pr-2 font-semibold">{t('figure')}</th>
                <th className="py-1.5 pr-2 font-semibold">{t('role')}</th>
                <th className="py-1.5 pr-2 font-semibold">{t('statut')}</th>
                <th className="py-1.5 font-semibold">{t('date')}</th>
              </tr>
            </thead>
            <tbody>
              {triees.map((x) => {
                const f = entree(x.figure);
                return (
                  <tr key={x.id} className="border-b">
                    <td className="py-1.5 pr-2">{f ? nom(f) : x.figure}</td>
                    <td className="py-1.5 pr-2">{x.role === 'base' ? t('enBase') : t('enVoltige')}</td>
                    <td className="py-1.5 pr-2">{t(`statut_${x.statut}` as Cle)}</td>
                    <td className="py-1.5">{x.date ? date(x.date) : ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Rubrique>
      {prochaines.length > 0 && (
        <Rubrique titre={t('prochainesFigures')}>
          <p>{prochaines.map(nom).join(' · ')}</p>
        </Rubrique>
      )}
      <Rubrique titre={t('motEnseignant')}>
        <Lignes n={4} />
      </Rubrique>
    </>
  );
}

/** Attestation sobre : rien n’est enregistré, le nom est saisi au moment d’imprimer, aucun logo d’organisme. */
function DocAttestation() {
  const { t, langue } = useI18n();
  const [v, setV] = useState({ participant: '', intitule: '', du: '', au: '', heures: '', lieu: '', enseignant: '' });
  const champ = (k: keyof typeof v, libelle: Cle, type = 'text') => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`att-${k}`}>{t(libelle)}</Label>
      <Input id={`att-${k}`} type={type} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} autoComplete="off" />
    </div>
  );
  const jour = (s: string) => (s ? new Intl.DateTimeFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'long' }).format(new Date(`${s}T12:00`)) : '…');
  const ou = (s: string) => s.trim() || '…';
  return (
    <>
      <div className="mb-6 grid gap-3 rounded-xl border p-4 sm:grid-cols-2 print:hidden">
        <p className="text-sm text-muted-foreground sm:col-span-2">{t('attestationAide')}</p>
        {champ('participant', 'attParticipant')}
        {champ('intitule', 'attIntitule')}
        {champ('du', 'attDu', 'date')}
        {champ('au', 'attAu', 'date')}
        {champ('heures', 'attHeures', 'number')}
        {champ('lieu', 'attLieu')}
        {champ('enseignant', 'attEnseignant')}
      </div>
      <div className="flex min-h-[200mm] flex-col py-8 print:min-h-[230mm]">
        <h2 className="mb-12 text-center text-3xl font-semibold">{t('attestationTitre')}</h2>
        <p className="text-lg leading-relaxed">
          {t('attestationTexte', {
            enseignant: ou(v.enseignant),
            participant: ou(v.participant),
            intitule: ou(v.intitule),
            du: jour(v.du),
            au: jour(v.au || v.du),
            heures: ou(v.heures),
            lieu: ou(v.lieu),
          })}
        </p>
        <div className="mt-auto grid grid-cols-2 gap-8 pt-16">
          <p>
            {t('faitLe')} <span className="inline-block w-40 border-b border-dashed" />
          </p>
          <p>
            {t('signature')}
            <span className="mt-12 block border-b border-dashed" />
          </p>
        </div>
      </div>
    </>
  );
}

function DocPresence() {
  const { id } = useParams();
  const { t } = useI18n();
  const groupe = useLiveQuery(async () => (id ? ((await db.groupes.get(id)) ?? null) : null), [id]);
  const eleves = useLiveQuery(async (): Promise<Eleve[]> => (id ? db.eleves.where('groupe').equals(id).sortBy('nom') : []), [id]);
  if (groupe === undefined || !eleves) return <Chargement />;
  const colonnes = 10;
  const lignes = [...eleves.map((e) => e.nom), ...Array.from({ length: Math.max(6, 18 - eleves.length) }, () => '')];
  return (
    <>
      <Entete titre={t('docPresence')} sous={groupe?.nom} />
      <table className="w-full table-fixed border-collapse text-sm">
        <thead>
          <tr>
            <th className="w-48 border p-1.5 text-left font-semibold">{t('prenomOuSurnom')}</th>
            {Array.from({ length: colonnes }, (_, i) => (
              <th key={i} className="border p-1.5">
                <span className="sr-only">{t('dateN', { n: i + 1 })}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((n, i) => (
            <tr key={i} className="h-8">
              <td className="border px-1.5">{n}</td>
              {Array.from({ length: colonnes }, (_, j) => (
                <td key={j} className="border" />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
