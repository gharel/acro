// Figure personnelle (spec 003) : création et modification. Même modèle que la bibliothèque, gardée dans les données de la personne.
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, PenLine, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Chargement } from '@/components/Chargement';
import { ChoixEntree } from '@/components/ChoixEntree';
import { EditeurPose, GABARITS, type Gabarit } from '@/components/EditeurPose';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { entree, useGroupes, usePoses, type EntreeIndexee } from '@/data';
import type { Pose } from '@/lib/pose';
import type { Cle } from '@/i18n/fr';
import { db } from '@/db/db';
import { nouvelId } from '@/lib/enchainements';
import { PREFIXE_PERSO, prochainNumero, SchemaFigurePerso, type ContenuFigure, type FigurePerso } from '@/lib/figuresPerso';
import { maintenant } from '@/lib/utils';
import Introuvable from './Introuvable';

const AUCUN = '-';
const VIDE: ContenuFigure = { alias: [], inversion: false, description: '', consignes: {}, prerequis: [], vientDe: [], vaVers: [], sources: [] };

export default function FigurePersoRoute() {
  const { id } = useParams();
  const existante = useLiveQuery(async () => (id ? ((await db.figuresPerso.get(id)) ?? null) : null), [id]);
  // Chargées pour nommer les figures, mouvements et exercices déjà reliés.
  const tout = useGroupes(['figures', 'mouvements', 'exercices']);
  if (!tout || existante === undefined) return <Chargement />;
  if (id && !existante) return <Introuvable />;
  return <Formulaire key={id ?? 'nouvelle'} existante={existante} tout={tout} />;
}

/** Liste d’identifiants choisis dans la bibliothèque, avec retrait au clavier. */
function ChoixMultiple({ id, libelle, valeur, changer, types, exclure }: { id: string; libelle: string; valeur: string[]; changer: (l: string[]) => void; types?: string[]; exclure?: string }) {
  const { t, nom } = useI18n();
  const libelleDe = (k: string) => {
    const e = entree(k);
    return e ? nom(e) : k;
  };
  return (
    <div className="flex flex-col gap-2">
      <ChoixEntree id={id} libelle={libelle} types={types} exclure={[...valeur, ...(exclure ? [exclure] : [])]} choisir={(e) => valeur.length < 20 && changer([...valeur, e.id])} />
      {valeur.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {valeur.map((k) => (
            <li key={k} className="inline-flex items-center gap-1 rounded-[12px] border bg-background py-0.5 pr-0.5 pl-3 text-sm">
              {libelleDe(k)}
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => changer(valeur.filter((x) => x !== k))} aria-label={t('retirerNom', { nom: libelleDe(k) })}>
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Formulaire({ existante, tout }: { existante: FigurePerso | null; tout: EntreeIndexee[] }) {
  const { t, famille, prise } = useI18n();
  const aller = useNavigate();
  const [f, setF] = useState<ContenuFigure>(() => (existante ? { ...VIDE, ...existante } : VIDE));
  const [alias, setAlias] = useState(() => (existante?.alias ?? []).join(', '));
  const [sources, setSources] = useState(() => (existante?.sources ?? []).join('\n'));
  const [erreur, setErreur] = useState<string | null>(null);
  const maj = (x: Partial<ContenuFigure>) => setF((v) => ({ ...v, ...x }));
  // Schéma (spec 006) : l’éditeur part d’un gabarit, ou de la pose déjà dessinée ; la pose suit dans f.pose.
  const poses = usePoses();
  const gabarits = useMemo(() => Object.fromEntries((Object.keys(GABARITS) as Gabarit[]).filter((g) => poses?.[GABARITS[g]]).map((g) => [g, poses![GABARITS[g]]])) as Partial<Record<Gabarit, Pose>>, [poses]);
  const [departPose, setDepartPose] = useState<Pose | null>(() => existante?.pose ?? null);
  const familles = useMemo(() => [...new Set(tout.filter((e) => e.type === 'figure' && !e.perso && e.famille).map((e) => e.famille!))].sort((a, b) => a.localeCompare(b, 'fr')), [tout]);
  const prises = useMemo(() => [...new Set(tout.filter((e) => e.type === 'figure' && !e.perso && e.prise).map((e) => e.prise!))].sort((a, b) => a.localeCompare(b, 'fr')), [tout]);

  const enregistrer = async (ev: FormEvent) => {
    ev.preventDefault();
    const id =
      existante?.id ??
      `${PREFIXE_PERSO}${nouvelId()
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '')
        .slice(0, 36)}`;
    const r = SchemaFigurePerso.safeParse({
      ...f,
      fr: f.fr?.trim() || undefined,
      en: f.en?.trim() || undefined,
      alias: alias
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 12),
      sources: sources
        .split(/\s+/)
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 5),
      id,
      numero: existante?.numero ?? prochainNumero(await db.figuresPerso.toArray()),
      cree: existante?.cree ?? maintenant(),
      modifie: maintenant(),
    });
    if (!r.success) {
      const champ = r.error.issues[0]?.path[0];
      setErreur(champ === 'fr' || champ === 'en' ? t('figureNomRequis') : champ === 'sources' ? t('figureSourcesInvalides') : t('figureInvalide'));
      document.getElementById('erreur-figure')?.focus();
      return;
    }
    await db.figuresPerso.put(r.data);
    aller(`/fiche/${id}`, { replace: !!existante });
  };

  return (
    <form onSubmit={enregistrer} noValidate>
      <EnTete
        titre={existante ? t('modifierFigure') : t('nouvelleFigure')}
        intro={t('figurePersoIntro')}
        avant={
          <Button asChild variant="ghost" size="sm" className="self-start">
            <Link to={existante ? `/fiche/${existante.id}` : '/bibliotheque?mes=1'}>
              <ArrowLeft aria-hidden="true" />
              {existante ? t('retour') : t('bibliothequeTitre')}
            </Link>
          </Button>
        }
      />
      {erreur && (
        <p id="erreur-figure" tabIndex={-1} role="alert" className="mb-4 rounded-lg border border-destructive bg-destructive-soft p-3 text-sm">
          {erreur}
        </p>
      )}

      <Section titre={t('noms')}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fig-fr">{t('nomFrancais')}</Label>
            <Input id="fig-fr" value={f.fr ?? ''} onChange={(e) => maj({ fr: e.target.value })} maxLength={80} autoComplete="off" aria-describedby="noms-aide" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fig-en">{t('nomAnglais')}</Label>
            <Input id="fig-en" value={f.en ?? ''} onChange={(e) => maj({ en: e.target.value })} maxLength={80} autoComplete="off" lang="en" aria-describedby="noms-aide" />
          </div>
          <p id="noms-aide" className="text-sm text-muted-foreground sm:col-span-2">
            {t('nomsAide')}
          </p>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="fig-alias">{t('autresNoms')}</Label>
            <Input id="fig-alias" value={alias} onChange={(e) => setAlias(e.target.value)} maxLength={400} autoComplete="off" placeholder={t('autresNomsAide')} />
          </div>
        </div>
      </Section>

      <Section titre={t('classement')}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fig-famille">{t('groupe')}</Label>
            <Select value={f.famille ?? AUCUN} onValueChange={(v) => maj({ famille: v === AUCUN ? undefined : v })}>
              <SelectTrigger id="fig-famille" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={AUCUN}>{t('nonPrecise')}</SelectItem>
                {familles.map((x) => (
                  <SelectItem key={x} value={x}>
                    {famille(x)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fig-prise">{t('prise')}</Label>
            <Select value={f.prise ?? AUCUN} onValueChange={(v) => maj({ prise: v === AUCUN ? undefined : v })}>
              <SelectTrigger id="fig-prise" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={AUCUN}>{t('nonPrecise')}</SelectItem>
                {prises.map((x) => (
                  <SelectItem key={x} value={x}>
                    {prise(x)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fig-niveau">{t('niveau')}</Label>
            <Select value={f.niveau ? String(f.niveau) : AUCUN} onValueChange={(v) => maj({ niveau: v === AUCUN ? undefined : Number(v) })}>
              <SelectTrigger id="fig-niveau" className="w-full">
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
          <div className="flex items-center gap-3 sm:col-span-3">
            <Switch id="fig-inversion" checked={f.inversion} onCheckedChange={(v) => maj({ inversion: v })} />
            <Label htmlFor="fig-inversion">{t('figureInversion')}</Label>
          </div>
        </div>
      </Section>

      <Section titre={t('description')}>
        <Label htmlFor="fig-description" className="sr-only">
          {t('description')}
        </Label>
        <Textarea id="fig-description" rows={4} value={f.description} onChange={(e) => maj({ description: e.target.value })} maxLength={2000} />
      </Section>

      <Section titre={t('consignesParRole')}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {(['base', 'voltige', 'parade'] as const).map((r) => (
            <div key={r} className="flex flex-col gap-1.5">
              <Label htmlFor={`fig-consigne-${r}`}>{r === 'base' ? t('enBase') : r === 'voltige' ? t('enVoltige') : t('aLaParade')}</Label>
              <Textarea
                id={`fig-consigne-${r}`}
                rows={4}
                value={f.consignes[r] ?? ''}
                onChange={(e) => maj({ consignes: { ...f.consignes, [r]: e.target.value } })}
                maxLength={1000}
                aria-describedby="consignes-aide"
              />
            </div>
          ))}
          <p id="consignes-aide" className="text-sm text-muted-foreground sm:col-span-3">
            {t('consignesAide')}
          </p>
        </div>
      </Section>

      <Section titre={t('schema')}>
        {departPose ? (
          <div className="flex flex-col gap-3">
            <EditeurPose depart={departPose} gabarits={gabarits} onChange={(p) => maj({ pose: p })} />
            <Button
              type="button"
              variant="outline"
              className="self-start"
              onClick={() => {
                setDepartPose(null);
                maj({ pose: undefined });
              }}
            >
              <Trash2 aria-hidden="true" />
              {t('retirerSchema')}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{t('schemaPersoAide')}</p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(GABARITS) as Gabarit[])
                .filter((g) => gabarits[g])
                .map((g) => (
                  <Button
                    key={g}
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDepartPose(gabarits[g]!);
                      maj({ pose: gabarits[g] });
                    }}
                  >
                    <PenLine aria-hidden="true" />
                    {t(`gabarit_${g}` as Cle)}
                  </Button>
                ))}
            </div>
          </div>
        )}
      </Section>

      <Section titre={t('reliee')}>
        <div className="flex flex-col gap-5">
          <ChoixMultiple id="fig-prerequis" libelle={t('prerequis')} valeur={f.prerequis} changer={(l) => maj({ prerequis: l })} types={['figure', 'exercice']} exclure={existante?.id} />
          <ChoixMultiple id="fig-vient-de" libelle={t('dOuVenir')} valeur={f.vientDe} changer={(l) => maj({ vientDe: l })} types={['figure']} exclure={existante?.id} />
          <ChoixMultiple id="fig-va-vers" libelle={t('ouAllerEnsuite')} valeur={f.vaVers} changer={(l) => maj({ vaVers: l })} types={['figure']} exclure={existante?.id} />
          <p className="text-sm text-muted-foreground">{t('relieeAide')}</p>
        </div>
      </Section>

      <Section titre={t('sources')}>
        <Label htmlFor="fig-sources">{t('sourcesFacultatives')}</Label>
        <Textarea id="fig-sources" className="mt-1.5" rows={2} value={sources} onChange={(e) => setSources(e.target.value)} placeholder="https://…" inputMode="url" />
      </Section>

      <div className="flex flex-wrap gap-2">
        <Button type="submit">{t('enregistrer')}</Button>
        <Button asChild variant="outline">
          <Link to={existante ? `/fiche/${existante.id}` : '/bibliotheque'}>{t('annuler')}</Link>
        </Button>
      </div>
    </form>
  );
}
