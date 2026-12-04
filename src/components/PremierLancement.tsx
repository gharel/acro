// Premier lancement (spec 025) : trois questions facultatives et le rappel de sécurité.
import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useI18n } from '@/i18n';
import { reglerUn, useReglages, type Reglages } from '@/db/reglages';
import type { Cle } from '@/i18n/fr';

function Choix<T extends string>({ nom, titre, options, valeur, onChange }: { nom: string; titre: string; options: { v: T; libelle: string }[]; valeur: T | null; onChange: (v: T) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">{titre}</legend>
      <RadioGroup value={valeur ?? ''} onValueChange={(v) => onChange(v as T)} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Label key={o.v} htmlFor={`${nom}-${o.v}`} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary-soft">
            <RadioGroupItem id={`${nom}-${o.v}`} value={o.v} />
            {o.libelle}
          </Label>
        ))}
      </RadioGroup>
    </fieldset>
  );
}

export function PremierLancement() {
  const { t } = useI18n();
  const r = useReglages();
  const [ouvert, setOuvert] = useState(true);
  const [role, setRole] = useState<Reglages['role']>(r.role);
  const [niveau, setNiveau] = useState<Reglages['niveau']>(r.niveau);

  const finir = async (garder: boolean) => {
    if (garder) {
      await reglerUn('role', role);
      await reglerUn('niveau', niveau);
    }
    await reglerUn('accueilFait', true);
    // Une nouvelle personne n’a pas besoin de la note « Quoi de neuf » de la version qu’elle découvre.
    await reglerUn('quoiDeNeufVu', __VERSION__);
    setOuvert(false);
  };

  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && finir(false)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('bienvenueTitre')}</DialogTitle>
          <DialogDescription>{t('bienvenueIntro')}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-5">
          <Choix
            nom="langue"
            titre={t('questionLangue')}
            options={[
              { v: 'fr', libelle: 'Français' },
              { v: 'en', libelle: 'English' },
            ]}
            valeur={r.langue}
            onChange={(v) => reglerUn('langue', v)}
          />
          <Choix
            nom="role"
            titre={t('questionRole')}
            options={(['base', 'voltige', 'parade', 'plusieurs'] as const).map((v) => ({ v, libelle: t(`role_${v}` as Cle) }))}
            valeur={role}
            onChange={setRole}
          />
          <Choix
            nom="niveau"
            titre={t('questionNiveau')}
            options={(['decouvre', 'pratique', 'enseigne'] as const).map((v) => ({ v, libelle: t(`niveau_${v}` as Cle) }))}
            valeur={niveau}
            onChange={setNiveau}
          />
          <section className="rounded-xl border bg-muted/50 p-4" aria-labelledby="rappel-securite">
            <h3 id="rappel-securite" className="mb-2 flex items-center gap-2 text-base font-semibold">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              {t('rappelSecuriteTitre')}
            </h3>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
              <li>{t('rappelMots')}</li>
              <li>{t('rappelParade')}</li>
              <li>{t('rappelEchauffement')}</li>
              <li>{t('rappelCours')}</li>
            </ul>
          </section>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => finir(false)}>
            {t('passer')}
          </Button>
          <Button onClick={() => finir(true)}>{t('commencer')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
