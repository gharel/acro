// Duo (spec 014) : mon code à montrer (QR et lien) et la réception du code de l’autre, sans serveur.
// Le lien ne porte que le surnom choisi et les couples figure, rôle, statut (lib/duo.ts).
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import QRCode from 'qrcode';
import { Copy, Share2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { db } from '@/db/db';
import { reglerUn, useReglages } from '@/db/reglages';
import { encoderDuo } from '@/lib/duo';

const lienDuo = (code: string) => `${location.origin}${import.meta.env.BASE_URL}#/duo/${code}`;

export default function Duo() {
  const { t } = useI18n();
  const aller = useNavigate();
  const r = useReglages();
  const progression = useLiveQuery(() => db.progression.toArray(), []);
  const [surnom, setSurnom] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [recu, setRecu] = useState('');
  const surnomAffiche = surnom ?? r.surnomDuo;
  const url = progression ? lienDuo(encoderDuo(surnomAffiche, progression, { enCours: r.duoEnCours })) : '';
  const nombre = progression?.filter((p) => p.statut === 'acquise' || p.statut === 'maitrisee' || (r.duoEnCours && p.statut === 'en-cours')).length ?? 0;

  useEffect(() => {
    if (!url) return;
    let actif = true;
    QRCode.toDataURL(url, { margin: 1, width: 360, errorCorrectionLevel: 'L' })
      .then((d) => actif && setQr(d))
      .catch(() => actif && setQr(null)); // trop long pour un QR : le lien reste disponible
    return () => {
      actif = false;
    };
  }, [url]);

  if (!progression) return <Chargement />;

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast(t('lienCopie'));
    } catch {
      /* copie refusée : le lien reste affiché */
    }
  };
  const ouvrir = () => {
    const m = recu.trim().match(/#\/duo\/([^\s?#]+)/);
    if (m) aller(`/duo/${m[1]}`);
    else toast(t('lienDuoInvalide'));
  };

  return (
    <>
      <EnTete titre={t('duoTitre')} intro={t('duoIntro')} />
      <Section titre={t('monCode')}>
        <div className="mb-6 flex max-w-md flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="surnom-duo">{t('monSurnom')}</Label>
            <Input
              id="surnom-duo"
              value={surnomAffiche}
              maxLength={40}
              autoComplete="off"
              onChange={(e) => setSurnom(e.target.value)}
              onBlur={() => surnom !== null && reglerUn('surnomDuo', surnom.trim())}
            />
            <p className="text-sm text-muted-foreground">{t('monSurnomAide')}</p>
          </div>
          <div className="flex items-center gap-3">
            <Switch id="duo-en-cours" checked={r.duoEnCours} onCheckedChange={(v) => reglerUn('duoEnCours', v)} />
            <Label htmlFor="duo-en-cours">{t('partagerEnCours')}</Label>
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
          <div className="flex flex-col items-center gap-2">
            {qr ? (
              <img src={qr} alt={t('qrDuoTexte')} width={240} height={240} className="rounded-md bg-white p-2" />
            ) : (
              <p className="max-w-60 rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">{t('qrTropLong')}</p>
            )}
            <p className="text-sm text-muted-foreground">{t('figuresPartagees', { n: nombre })}</p>
          </div>
          <div className="flex flex-col gap-4">
            <Input readOnly value={url} onFocus={(e) => e.target.select()} aria-label={t('lienDuo')} className="text-muted-foreground" />
            <div className="flex flex-wrap gap-2">
              <Button onClick={copier}>
                <Copy aria-hidden="true" />
                {t('copierLien')}
              </Button>
              {'share' in navigator && (
                <Button variant="outline" onClick={() => navigator.share({ title: t('duoTitre'), url }).catch(() => undefined)}>
                  <Share2 aria-hidden="true" />
                  {t('partager')}
                </Button>
              )}
            </div>
            <p className="flex gap-2 rounded-lg bg-muted p-3 text-sm">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {t('duoConfidentialite')}
            </p>
          </div>
        </div>
      </Section>
      <Section titre={t('recevoirCode')}>
        <p className="mb-3 max-w-[68ch] text-muted-foreground">{t('recevoirCodeTexte')}</p>
        <form
          className="flex max-w-xl flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            ouvrir();
          }}
        >
          <Label htmlFor="lien-recu" className="sr-only">
            {t('lienRecu')}
          </Label>
          <Input id="lien-recu" value={recu} onChange={(e) => setRecu(e.target.value)} placeholder={t('lienRecu')} className="min-w-0 sm:flex-1" />
          <Button type="submit" variant="outline" disabled={!recu.trim()}>
            {t('ouvrir')}
          </Button>
        </form>
      </Section>
    </>
  );
}
