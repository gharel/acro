// Éléments partagés de l’espace enseignant (specs 017 à 020) : choix d’une entrée, verrou par code local.
import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useI18n } from '@/i18n';
import { useGroupes, type EntreeIndexee } from '@/data';
import { db, type BlocCours, type Groupe, type TypeBloc } from '@/db/db';
import { useReglages } from '@/db/reglages';
import { empreinte } from '@/lib/chiffrement';
import { nouvelId } from '@/lib/enchainements';
import { blocsDuModele, MODELES_COURS } from '@/lib/enseignement';
import { maintenant } from '@/lib/utils';
import { plat, rang } from '@/lib/texte';
import type { Cle } from '@/i18n/fr';

/** Recherche d’une figure, d’un mouvement ou d’un exercice à ajouter (bloc de cours, mode classe). */
export function ChoixEntree({ id, libelle, choisir, types }: { id: string; libelle: string; choisir: (e: EntreeIndexee) => void; types?: string[] }) {
  const { t, nom } = useI18n();
  const tout = useGroupes(['figures', 'mouvements', 'exercices']);
  const [q, setQ] = useState('');
  const resultats = useMemo(() => {
    const qp = plat(q);
    if (!tout || qp.length < 2) return [];
    return tout
      .filter((e) => !types || types.includes(e.type))
      .map((e) => ({ e, r: rang(e._c, qp) }))
      .filter((x) => x.r !== null)
      .sort((a, b) => a.r! - b.r! || nom(a.e).localeCompare(nom(b.e), 'fr'))
      .slice(0, 8)
      .map((x) => x.e);
  }, [q, tout, types, nom]);
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{libelle}</Label>
      <Input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('chercherPosition')} autoComplete="off" />
      {resultats.length > 0 && (
        <ul className="flex flex-col divide-y rounded-xl border">
          {resultats.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => {
                  choisir(e);
                  setQ('');
                }}
                className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-accent"
              >
                <span className="font-medium">{nom(e)}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {t(`type_${e.type}` as Cle)}
                  {e.niveau ? ` · ${t('niveauN', { n: e.niveau.n })}` : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** L’espace enseignant demande le code local s’il est défini ; déverrouillé pour la durée de l’onglet. */
export function VerrouEnseignant({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const r = useReglages();
  const [ouvert, setOuvert] = useState(() => sessionStorage.getItem('acro:enseignant') === 'ouvert');
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState(false);
  if (!r.pret) return null;
  if (!r.codeEnseignant || ouvert) return <>{children}</>;
  return (
    <form
      className="mx-auto mt-10 flex max-w-sm flex-col gap-4 rounded-xl border bg-card p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        if ((await empreinte(code)) === r.codeEnseignant) {
          sessionStorage.setItem('acro:enseignant', 'ouvert');
          setOuvert(true);
        } else setErreur(true);
      }}
    >
      <LockKeyhole className="size-8 text-primary" aria-hidden="true" />
      <h1 className="text-2xl">{t('espaceVerrouille')}</h1>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="code-enseignant">{t('codeLocal')}</Label>
        <Input
          id="code-enseignant"
          type="password"
          autoComplete="current-password"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setErreur(false);
          }}
          aria-invalid={erreur}
          aria-describedby={erreur ? 'code-erreur' : undefined}
        />
        {erreur && (
          <p id="code-erreur" className="text-sm text-destructive" role="alert">
            {t('codeFaux')}
          </p>
        )}
      </div>
      <Button type="submit">{t('deverrouiller')}</Button>
    </form>
  );
}

/** Clé de traduction du type d’un bloc de cours. */
export const cleBloc = (ty: TypeBloc) => `bloc_${ty.replace('-', '_')}` as Cle;

export const jourSemaine = (j: number, langue: 'fr' | 'en') => new Intl.DateTimeFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long' }).format(new Date(2026, 10, 1 + j));

const AUCUN = '-';
const versDateHeure = (t: number) => {
  const d = new Date(t);
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`;
};

/** Prochaine date d’un groupe (jour et heure habituels), sinon demain à 18 h. */
export function prochaineDate(g: Groupe | undefined, maintenant: number): number {
  const d = new Date(maintenant);
  const [h, m] = (g?.heure ?? '18:00').split(':').map(Number);
  d.setHours(h || 18, m || 0, 0, 0);
  if (g?.jour !== undefined) {
    let n = (g.jour - d.getDay() + 7) % 7;
    if (n === 0 && d.getTime() <= maintenant) n = 7;
    d.setDate(d.getDate() + n);
  } else d.setDate(d.getDate() + 1);
  return d.getTime();
}

/** Création d’un cours : titre, date, groupe, durée, modèle de départ. */
export function NouveauCours({ ouvert, fermer, cycle, groupeInitial }: { ouvert: boolean; fermer: () => void; cycle?: string; groupeInitial?: string }) {
  const { t, date } = useI18n();
  const aller = useNavigate();
  const r = useReglages();
  const groupes = useLiveQuery(() => db.groupes.orderBy('nom').toArray(), []);
  const [titre, setTitre] = useState('');
  const [groupe, setGroupe] = useState(groupeInitial ?? AUCUN);
  const [quand, setQuand] = useState<string | null>(null);
  const [duree, setDuree] = useState<string | null>(null);
  const [modele, setModele] = useState<string>('decouverte');
  const [instant] = useState(maintenant);
  const g = groupes?.find((x) => x.id === groupe);
  const quandAffiche = quand ?? versDateHeure(prochaineDate(g, instant));
  const dureeAffichee = duree ?? String(g?.duree ?? 90);
  const creer = async () => {
    const id = nouvelId();
    const titreBloc = (ty: TypeBloc) => t(cleBloc(ty));
    const perso = modele.startsWith('perso:') ? r.modelesCours[Number(modele.slice(6))] : undefined;
    const blocs: BlocCours[] = modele === 'vide' ? [] : perso ? perso.blocs.map((b) => ({ ...b, fait: undefined })) : blocsDuModele(modele as keyof typeof MODELES_COURS, titreBloc);
    const debut = new Date(quandAffiche).getTime();
    await db.cours.put({
      id,
      titre: titre.trim() || (g ? `${g.nom} · ${date(debut)}` : t('coursDu', { date: date(debut) })),
      date: debut,
      duree: Math.max(10, Math.min(600, Number(dureeAffichee) || 90)),
      ...(groupe !== AUCUN ? { groupe } : {}),
      ...(cycle ? { cycle } : {}),
      blocs,
    });
    fermer();
    aller(`/enseigner/cours/${id}`);
  };
  if (!groupes) return null;
  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && fermer()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('nouveauCours')}</DialogTitle>
          <DialogDescription>{t('nouveauCoursTexte')}</DialogDescription>
        </DialogHeader>
        <form
          id="form-cours"
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            creer();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="titre-cours">{t('titre')}</Label>
            <Input id="titre-cours" value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={120} placeholder={t('titreCoursExemple')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="groupe-cours">{t('groupeEleves')}</Label>
              <Select value={groupe} onValueChange={setGroupe}>
                <SelectTrigger id="groupe-cours" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={AUCUN}>{t('sansGroupe')}</SelectItem>
                  {groupes.map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      {x.nom}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="modele-cours">{t('modele')}</Label>
              <Select value={modele} onValueChange={setModele}>
                <SelectTrigger id="modele-cours" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(['decouverte', 'inversion', 'therapeutique', 'jam-guidee'] as const).map((m) => (
                    <SelectItem key={m} value={m}>
                      {t(`modele_${m.replace('-', '_')}` as Cle)}
                    </SelectItem>
                  ))}
                  {r.modelesCours.map((m, i) => (
                    <SelectItem key={`perso:${i}`} value={`perso:${i}`}>
                      {m.nom}
                    </SelectItem>
                  ))}
                  <SelectItem value="vide">{t('modeleVide')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="date-cours">{t('dateHeure')}</Label>
              <Input id="date-cours" type="datetime-local" value={quandAffiche} onChange={(e) => setQuand(e.target.value)} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="duree-cours">{t('dureeMinutes')}</Label>
              <Input id="duree-cours" type="number" inputMode="numeric" min={10} max={600} value={dureeAffichee} onChange={(e) => setDuree(e.target.value)} />
            </div>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={fermer}>
            {t('annuler')}
          </Button>
          <Button type="submit" form="form-cours">
            {t('creer')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Ajout ou modification d’un groupe. */
export function FormGroupe({ groupe, ouvert, fermer }: { groupe?: Groupe; ouvert: boolean; fermer: (id?: string) => void }) {
  const { t, langue } = useI18n();
  const [g, setG] = useState<Groupe>(groupe ?? { id: '', nom: '' });
  const champ = <K extends keyof Groupe>(k: K, v: Groupe[K]) => setG((x) => ({ ...x, [k]: v }));
  const enregistrer = async () => {
    const id = g.id || nouvelId();
    await db.groupes.put({ ...g, id, nom: g.nom.trim() });
    fermer(id);
  };
  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && fermer()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{groupe ? t('modifierGroupe') : t('nouveauGroupe')}</DialogTitle>
          <DialogDescription>{t('groupeTexte')}</DialogDescription>
        </DialogHeader>
        <form
          id="form-groupe"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (g.nom.trim()) enregistrer();
          }}
        >
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="nom-groupe">{t('nom')}</Label>
            <Input id="nom-groupe" value={g.nom} onChange={(e) => champ('nom', e.target.value)} maxLength={80} required placeholder={t('nomGroupeExemple')} />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="lieu-groupe">{t('lieu')}</Label>
            <Input id="lieu-groupe" value={g.lieu ?? ''} onChange={(e) => champ('lieu', e.target.value || undefined)} maxLength={120} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="jour-groupe">{t('jour')}</Label>
            <Select value={g.jour === undefined ? AUCUN : String(g.jour)} onValueChange={(v) => champ('jour', v === AUCUN ? undefined : Number(v))}>
              <SelectTrigger id="jour-groupe" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={AUCUN}>{t('nonPrecise')}</SelectItem>
                {[1, 2, 3, 4, 5, 6, 0].map((j) => (
                  <SelectItem key={j} value={String(j)}>
                    {jourSemaine(j, langue)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="heure-groupe">{t('heure')}</Label>
            <Input id="heure-groupe" type="time" value={g.heure ?? ''} onChange={(e) => champ('heure', e.target.value || undefined)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="duree-groupe">{t('dureeMinutes')}</Label>
            <Input id="duree-groupe" type="number" inputMode="numeric" min={10} max={600} value={g.duree ?? ''} onChange={(e) => champ('duree', Number(e.target.value) || undefined)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="niveau-groupe">{t('niveauVise')}</Label>
            <Select value={g.niveau === undefined ? AUCUN : String(g.niveau)} onValueChange={(v) => champ('niveau', v === AUCUN ? undefined : Number(v))}>
              <SelectTrigger id="niveau-groupe" className="w-full">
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
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => fermer()}>
            {t('annuler')}
          </Button>
          <Button type="submit" form="form-groupe" disabled={!g.nom.trim()}>
            {t('enregistrer')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
