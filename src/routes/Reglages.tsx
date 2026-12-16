// Réglages (spec 001, spec 025) : langue, thème, rôle, niveau, voix du lecteur, rappel de sauvegarde.
import { useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EnTete } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { reglerUn, useReglages, type Reglages as R } from '@/db/reglages';
import { empreinte } from '@/lib/chiffrement';
import { abonnerMaj, appliquerMaj, etatMaj, majOccupee, rechercherMaj, type EtatMaj } from '@/lib/maj';
import { changerTheme, useTheme, type Theme } from '@/lib/theme';
import { dire } from '@/lib/voix';
import type { Cle } from '@/i18n/fr';
import { cn, telecharger } from '@/lib/utils';
import { chargerEntree } from '@/data';
import { db } from '@/db/db';
import { effacerRetouches, exporterRetouches, importerRetouches, lireRetouches } from '@/db/schemas';

function Ligne({ id, titre, aide, enLigne, children }: { id: string; titre: string; aide?: string; enLigne?: boolean; children: ReactNode }) {
  return (
    // Ligne d’un interrupteur : un toucher n’importe où sur la ligne le bascule (le clavier passe par l’interrupteur lui-même).
    <div
      className={cn('flex gap-2 px-4 py-4', enLigne ? 'cursor-pointer items-center justify-between gap-4' : 'flex-col sm:flex-row sm:items-center sm:justify-between sm:gap-6')}
      onClick={
        enLigne
          ? (ev) => {
              if ((ev.target as HTMLElement).closest('button, a, input, label')) return;
              document.getElementById(id)?.click();
            }
          : undefined
      }
    >
      <div className="min-w-0">
        <Label htmlFor={id} className="text-base">
          {titre}
        </Label>
        {aide && <p className="mt-0.5 text-sm text-muted-foreground">{aide}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

const AUCUN = 'aucun';

export default function Reglages() {
  const { t, langue } = useI18n();
  const r = useReglages();
  const theme = useTheme();

  return (
    <>
      <EnTete titre={t('reglagesTitre')} intro={t('reglagesIntro')} />
      <div className="flex flex-col divide-y rounded-xl border bg-card shadow-sm">
        <Ligne id="langue" titre={t('langue')}>
          <ToggleGroup id="langue" type="single" variant="outline" value={r.langue} onValueChange={(v) => v && reglerUn('langue', v as R['langue'])} aria-label={t('langue')}>
            <ToggleGroupItem value="fr" lang="fr" className="px-4">
              Français
            </ToggleGroupItem>
            <ToggleGroupItem value="en" lang="en" className="px-4">
              English
            </ToggleGroupItem>
          </ToggleGroup>
        </Ligne>
        <Ligne id="theme" titre={t('theme')}>
          <ToggleGroup id="theme" type="single" variant="outline" value={theme} onValueChange={(v) => v && changerTheme(v as Theme)} aria-label={t('theme')}>
            {(['systeme', 'light', 'dark'] as const).map((v) => (
              <ToggleGroupItem key={v} value={v} className="px-3">
                {t(`theme_${v}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Ligne>
        <Ligne id="role" titre={t('monRole')}>
          <Select value={r.role ?? AUCUN} onValueChange={(v) => reglerUn('role', v === AUCUN ? null : (v as R['role']))}>
            <SelectTrigger id="role" className="w-full sm:w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={AUCUN}>{t('nonPrecise')}</SelectItem>
              {(['base', 'voltige', 'parade', 'plusieurs'] as const).map((v) => (
                <SelectItem key={v} value={v}>
                  {t(`role_${v}` as Cle)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Ligne>
        <Ligne id="niveau" titre={t('monNiveau')}>
          <Select value={r.niveau ?? AUCUN} onValueChange={(v) => reglerUn('niveau', v === AUCUN ? null : (v as R['niveau']))}>
            <SelectTrigger id="niveau" className="w-full sm:w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={AUCUN}>{t('nonPrecise')}</SelectItem>
              {(['decouvre', 'pratique', 'enseigne'] as const).map((v) => (
                <SelectItem key={v} value={v}>
                  {t(`niveau_${v}` as Cle)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Ligne>
        <Ligne id="voix" titre={t('voixLecteur')} enLigne>
          <Switch id="voix" checked={r.voix} onCheckedChange={(v) => reglerUn('voix', v)} />
        </Ligne>
        <Ligne id="vitesse" titre={t('vitesseVoix')}>
          <div className="flex items-center gap-2">
            <Select
              value={String(r.vitesseVoix)}
              onValueChange={(v) => {
                reglerUn('vitesseVoix', Number(v));
                dire(langue === 'fr' ? 'Étoile' : 'Star', langue, Number(v));
              }}
              disabled={!r.voix}
            >
              <SelectTrigger id="vitesse" className="w-full sm:w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[0.8, 0.9, 1, 1.1, 1.25].map((v) => (
                  <SelectItem key={v} value={String(v)}>
                    {`× ${String(v).replace('.', langue === 'fr' ? ',' : '.')}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Ligne>
        <Ligne id="rappel" titre={t('rappelSauvegarde')} enLigne>
          <Switch id="rappel" checked={r.rappelSauvegarde} onCheckedChange={(v) => reglerUn('rappelSauvegarde', v)} />
        </Ligne>
        <Ligne id="contributeur" titre={t('modeContributeur')} enLigne>
          <Switch id="contributeur" checked={r.contributeur} onCheckedChange={(v) => reglerUn('contributeur', v)} />
        </Ligne>
        <Ligne id="enseignant" titre={t('modeEnseignant')} aide={t('modeEnseignantAide')} enLigne>
          <Switch id="enseignant" checked={r.modeEnseignant} onCheckedChange={(v) => reglerUn('modeEnseignant', v)} />
        </Ligne>
        {r.modeEnseignant && <CodeEnseignant defini={!!r.codeEnseignant} attendu={r.codeEnseignant} />}
        <SchemasRetouches />
        <MiseAJour />
        <div className="px-4 py-4">
          <Button variant="outline" onClick={() => reglerUn('accueilFait', false)}>
            {t('revoirAccueil')}
          </Button>
        </div>
      </div>
    </>
  );
}

const TEXTES_MAJ: Record<EtatMaj, Cle | null> = {
  repos: null,
  recherche: 'majRecherche',
  telechargement: 'majTelechargement',
  prete: 'majPrete',
  'a-jour': 'majAJour',
  'hors-ligne': 'majHorsLigne',
  echec: 'majEchec',
};

/** Version et recherche d’une mise à jour à la demande (spec 042). */
function MiseAJour() {
  const { t } = useI18n();
  const etat = useSyncExternalStore(abonnerMaj, etatMaj);
  const prete = etat === 'prete';
  const texte = TEXTES_MAJ[etat];
  return (
    <div className="flex flex-col gap-2 px-4 py-4">
      <h2 className="text-base font-medium">{t('majTitre')}</h2>
      <p className="text-sm text-muted-foreground">Acro {__VERSION__}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant={prete ? 'default' : 'outline'} aria-disabled={majOccupee(etat)} onClick={() => void (prete ? appliquerMaj() : rechercherMaj())}>
          {t(prete ? 'mettreAJour' : 'majRechercher')}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {texte && t(texte)}
        </p>
      </div>
    </div>
  );
}

/** Code local de l’espace enseignant (spec 017) : seule son empreinte est gardée ; le retirer demande le code actuel. */
function CodeEnseignant({ defini, attendu }: { defini: boolean; attendu: string | null }) {
  const { t } = useI18n();
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState(false);
  const valider = async (e: FormEvent) => {
    e.preventDefault();
    if (defini) {
      if ((await empreinte(code)) !== attendu) {
        setErreur(true);
        return;
      }
      await reglerUn('codeEnseignant', null);
      toast(t('codeRetire'));
    } else {
      await reglerUn('codeEnseignant', await empreinte(code));
      sessionStorage.setItem('acro:enseignant', 'ouvert');
      toast(t('codeDefini'));
    }
    setCode('');
    setErreur(false);
  };
  return (
    <form className="flex flex-col gap-2 px-4 py-4" onSubmit={valider}>
      <Label htmlFor="code-enseignant" className="text-base">
        {defini ? t('retirerCode') : t('definirCode')}
      </Label>
      <p className="text-sm text-muted-foreground" id="code-aide">
        {defini ? t('retirerCodeAide') : t('definirCodeAide')}
      </p>
      <div className="flex max-w-md gap-2">
        <Input
          id="code-enseignant"
          type="password"
          autoComplete={defini ? 'current-password' : 'new-password'}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setErreur(false);
          }}
          minLength={4}
          maxLength={64}
          aria-describedby={erreur ? 'code-aide code-erreur' : 'code-aide'}
          aria-invalid={erreur}
          className="min-w-0 flex-1"
        />
        <Button type="submit" variant="outline" disabled={code.length < 4}>
          {defini ? t('retirer') : t('definir')}
        </Button>
      </div>
      {erreur && (
        <p id="code-erreur" className="text-sm text-destructive" role="alert">
          {t('codeFaux')}
        </p>
      )}
    </form>
  );
}

/** Schémas retouchés dans les fiches (spec 035) : export pour la bibliothèque et l’IA locale, import, effacement. */
function SchemasRetouches() {
  const { t } = useI18n();
  const n = useLiveQuery(() => db.schemasRetouches.count(), []) ?? 0;
  const fichier = useRef<HTMLInputElement>(null);
  const exporter = async () => {
    const ids = (await db.schemasRetouches.toCollection().primaryKeys()) as string[];
    const noms = new Map<string, string>();
    for (const id of ids) {
      const e = await chargerEntree(id);
      if (e) noms.set(id, e.fr ? `${e.en} / ${e.fr}` : e.en);
    }
    const f = await exporterRetouches((id) => noms.get(id));
    telecharger(`acro-schemas-${f.date.slice(0, 10)}.json`, JSON.stringify(f, null, 1), 'application/json');
  };
  const importer = async (ev: ChangeEvent<HTMLInputElement>) => {
    const f = ev.target.files?.[0];
    ev.target.value = '';
    if (!f) return;
    try {
      const nb = await importerRetouches(lireRetouches(await f.text()));
      toast(t('schemasImportes', { n: nb }));
    } catch {
      toast.error(t('schemasFichierInvalide'));
    }
  };
  const effacer = async () => {
    if (!confirm(t('effacerSchemasConfirmer', { n }))) return;
    await effacerRetouches();
    toast(t('schemasEffaces'));
  };
  return (
    <div className="flex flex-col gap-2 px-4 py-4">
      <h2 className="text-base font-medium">{t('schemasRetouches')}</h2>
      <p className="text-sm text-muted-foreground">{t('schemasRetouchesAide', { n })}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={exporter} disabled={!n}>
          <Download aria-hidden="true" />
          {t('exporterSchemas')}
        </Button>
        <Button variant="outline" onClick={() => fichier.current?.click()}>
          <Upload aria-hidden="true" />
          {t('importerSchemas')}
        </Button>
        <input ref={fichier} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={importer} />
        {n > 0 && (
          <Button variant="ghost" onClick={effacer}>
            <Trash2 aria-hidden="true" />
            {t('effacerSchemas')}
          </Button>
        )}
      </div>
    </div>
  );
}
