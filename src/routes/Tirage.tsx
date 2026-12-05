// Tirage au sort (spec 010) : reproductible par sa graine, toujours valide (chaque passage est une transition connue).
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronDown, Dices, Play, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Chargement } from '@/components/Chargement';
import { EnTete } from '@/components/EnTete';
import { NomPosition } from './Fiche';
import { useI18n } from '@/i18n';
import { entree, useGraphe, useGroupes } from '@/data';
import { db } from '@/db/db';
import { creer } from '@/lib/enchainements';
import { nouvelleGraine } from '@/lib/hasard';

export default function Tirage() {
  const { t } = useI18n();
  const aller = useNavigate();
  const graphe = useGraphe();
  const figures = useGroupes(['figures', 'mouvements']);
  const acquises = useLiveQuery(() => db.progression.where('statut').anyOf('acquise', 'maitrisee').toArray(), []);
  const [graine, setGraine] = useState(nouvelleGraine);
  const [niveauMax, setNiveauMax] = useState('3');
  const [longueur, setLongueur] = useState('6');
  const [sansInversion, setSansInversion] = useState(true);
  const [acquisesSeules, setAcquisesSeules] = useState(false);
  const [sansFiche, setSansFiche] = useState(false);

  const etapes = useMemo(() => {
    if (!graphe || !figures) return [];
    const ok = new Set((acquises ?? []).map((p) => p.figure));
    const permis = (k: string) => {
      const fig = graphe.noeuds.get(k)?.fig;
      const e = fig ? entree(fig) : undefined;
      if (acquisesSeules) return !!fig && ok.has(fig);
      if (!e || e.statut === 'nom') return sansFiche;
      if (sansInversion && e.inversion) return false;
      return (e.niveau?.n ?? 0) <= Number(niveauMax);
    };
    return graphe.tirer(graine, Number(longueur), permis);
  }, [graphe, figures, graine, niveauMax, longueur, sansInversion, acquisesSeules, sansFiche, acquises]);

  const enregistrer = async (puisLancer: boolean) => {
    const id = await creer(
      t('tirageNom', { n: graine }),
      etapes.map((cle) => ({ cle, duree: 20 })),
      graine,
    );
    toast(t('enregistre'));
    aller(puisLancer ? `/lecteur/${id}` : `/atelier/${id}`);
  };

  return (
    <>
      <EnTete titre={t('tirageTitre')} intro={t('tirageIntro')} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button onClick={() => setGraine(nouvelleGraine())}>
          <Dices aria-hidden="true" />
          {t('encore')}
        </Button>
        <span className="chiffres text-sm text-muted-foreground">{t('graine', { n: String(graine) })}</span>
      </div>

      {!graphe || !figures ? (
        <Chargement />
      ) : etapes.length < 2 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('tirageVide')}</p>
      ) : (
        <>
          <ol className="mb-6 flex flex-col divide-y rounded-xl border" aria-live="polite">
            {etapes.map((k, i) => (
              <li key={i} className="flex items-center gap-3 px-3 py-2.5 pointer-coarse:py-0">
                <span className="chiffres w-6 text-right text-sm text-muted-foreground">{i + 1}</span>
                <NomPosition k={k} graphe={graphe} className="cible font-medium" />
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => enregistrer(true)}>
              <Play aria-hidden="true" />
              {t('lancer')}
            </Button>
            <Button variant="outline" onClick={() => enregistrer(false)}>
              <Save aria-hidden="true" />
              {t('enregistrerEnchainement')}
            </Button>
          </div>
        </>
      )}

      <details className="group mt-8 rounded-xl border bg-card px-4">
        <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-x-2 font-medium marker:hidden">
          {t('reglagesTirage')}
          <span className="text-sm font-normal text-muted-foreground">
            · {t('niveauN', { n: Number(niveauMax) })} · {t('nEtapes', { n: Number(longueur) })}
          </span>
          <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="grid gap-4 pb-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="niveau-max">{t('niveauMax')}</Label>
            <Select value={niveauMax} onValueChange={setNiveauMax}>
              <SelectTrigger id="niveau-max" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {t('niveauN', { n })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="longueur">{t('longueur')}</Label>
            <Select value={longueur} onValueChange={setLongueur}>
              <SelectTrigger id="longueur" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[3, 4, 5, 6, 8, 10, 12].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {t('nEtapes', { n })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Label className="flex min-h-11 items-center justify-between gap-3 rounded-md border px-3">
            {t('sansInversion')}
            <Switch checked={sansInversion} onCheckedChange={setSansInversion} />
          </Label>
          <Label className="flex min-h-11 items-center justify-between gap-3 rounded-md border px-3">
            {t('figuresAcquisesSeulement')}
            <Switch checked={acquisesSeules} onCheckedChange={setAcquisesSeules} />
          </Label>
          <Label className="flex min-h-11 items-center justify-between gap-3 rounded-md border px-3 sm:col-span-2">
            <span className="flex flex-col py-2">
              {t('inclureSansFiche')}
              <span className="text-sm font-normal text-muted-foreground">{t('inclureSansFicheTexte')}</span>
            </span>
            <Switch checked={sansFiche} onCheckedChange={setSansFiche} disabled={acquisesSeules} />
          </Label>
        </div>
      </details>
    </>
  );
}
