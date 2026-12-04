// Données (spec 002) : export, import vérifié avec aperçu, effacement confirmé, stockage persistant.
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Download, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { demanderStockagePersistant, effacer, exporter, importer, lire, type Apercu } from '@/db/sauvegarde';
import { reglerUn, useReglages } from '@/db/reglages';
import { TABLES } from '@/db/db';
import type { Cle } from '@/i18n/fr';

function octets(n: number, langue: string) {
  const u = ['o', 'ko', 'Mo', 'Go'];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) {
    n /= 1024;
    i++;
  }
  const f = new Intl.NumberFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 1 });
  return `${f.format(n)} ${langue === 'fr' ? u[i] : u[i].replace('o', 'B')}`;
}

export default function Donnees() {
  const { t, date, langue } = useI18n();
  const r = useReglages();
  const fichier = useRef<HTMLInputElement>(null);
  const [apercu, setApercu] = useState<Apercu | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  const [mot, setMot] = useState('');
  const [place, setPlace] = useState<string | null>(null);
  const [persistant, setPersistant] = useState<boolean | null>(null);

  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => setPlace(octets(e.usage ?? 0, langue)));
    navigator.storage?.persisted?.().then(setPersistant);
  }, [langue]);

  async function telecharger() {
    const donnees = await exporter();
    const blob = new Blob([JSON.stringify(donnees, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `acro-${new Date().toISOString().slice(0, 10)}.acro.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    await reglerUn('derniereSauvegarde', Date.now());
    toast.success(t('exporte'));
  }

  async function choisir(f: File | undefined) {
    if (!f) return;
    try {
      setApercu(await lire(await f.text()));
    } catch {
      toast.error(t('importInvalide'));
    }
    if (fichier.current) fichier.current.value = '';
  }

  async function appliquer(mode: 'fusion' | 'remplacement') {
    if (!apercu) return;
    await importer(apercu.donnees, mode);
    setApercu(null);
    toast.success(t('importe'));
  }

  const motAttendu = t('motEffacer');

  return (
    <>
      <EnTete titre={t('donneesTitre')} intro={t('donneesIntro')} />

      <dl className="mb-8 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <dt className="text-sm text-muted-foreground">{t('derniereSauvegarde')}</dt>
          <dd className="font-medium">{r.derniereSauvegarde ? date(r.derniereSauvegarde) : t('jamais')}</dd>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <dt className="text-sm text-muted-foreground">{t('placeOccupee')}</dt>
          <dd className="chiffres font-medium">{place ?? '—'}</dd>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <dt className="text-sm text-muted-foreground">{t('stockagePersistant')}</dt>
          <dd className="text-sm">
            {persistant === null ? t('stockageInconnu') : persistant ? t('stockageAccorde') : t('stockageRefuse')}
            {persistant === false && (
              <Button variant="link" className="h-auto p-0 pl-1" onClick={async () => setPersistant(await demanderStockagePersistant())}>
                {t('stockagePersistant')}
              </Button>
            )}
          </dd>
        </div>
      </dl>

      <Section titre={t('exporter')}>
        <Button onClick={telecharger}>
          <Download aria-hidden="true" />
          {t('exporter')}
        </Button>
      </Section>

      <Section titre={t('importer')}>
        <p className="mb-3 text-sm text-muted-foreground" id="aide-import">
          {t('importerAide')}
        </p>
        <input ref={fichier} type="file" accept=".json,application/json" className="hidden" id="fichier" tabIndex={-1} onChange={(e) => choisir(e.target.files?.[0])} />
        <Button variant="outline" onClick={() => fichier.current?.click()}>
          <Upload aria-hidden="true" />
          {t('importer')}
        </Button>
      </Section>

      <Section titre={t('effacerTout')}>
        <Button variant="destructive" onClick={() => setConfirmer(true)}>
          <Trash2 aria-hidden="true" />
          {t('effacerTout')}
        </Button>
      </Section>

      <Dialog open={!!apercu} onOpenChange={(o) => !o && setApercu(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('apercuImport')}</DialogTitle>
            <DialogDescription>{apercu?.donnees.date ? date(Date.parse(apercu.donnees.date)) : ''}</DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col gap-1 text-sm">
            {apercu &&
              TABLES.map((tb) => (
                <li key={tb}>
                  {t('apercuLigne', { table: t(`table_${tb}` as Cle), n: apercu.compte[tb].fichier, nouveaux: apercu.compte[tb].nouveaux, remplaces: apercu.compte[tb].remplaces })}
                </li>
              ))}
          </ul>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => appliquer('remplacement')}>
              {t('remplacer')}
            </Button>
            <Button onClick={() => appliquer('fusion')}>{t('fusionner')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmer}
        onOpenChange={(o) => {
          setConfirmer(o);
          setMot('');
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('effacerTout')}</DialogTitle>
            <DialogDescription>{t('effacerConfirmer')}</DialogDescription>
          </DialogHeader>
          <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (mot.trim().toLowerCase() !== motAttendu) return;
              await effacer();
              setConfirmer(false);
              setMot('');
              toast.success(t('efface'));
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mot">{t('effacerConfirmer')}</Label>
              <Input id="mot" value={mot} onChange={(e) => setMot(e.target.value)} autoComplete="off" autoCapitalize="none" />
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setConfirmer(false)}>
                {t('annuler')}
              </Button>
              <Button type="submit" variant="destructive" disabled={mot.trim().toLowerCase() !== motAttendu}>
                {t('supprimer')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
