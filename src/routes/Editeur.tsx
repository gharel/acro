// Éditeur de pose (spec 006, mode contributeur) : part de la pose d’une figure ou d’un gabarit, et rend la ligne
// à coller dans docs/inventaire/poses.json (ou à joindre à une demande de fusion). Rien n’est envoyé.
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Copy, LayoutGrid } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Chargement } from '@/components/Chargement';
import { EditeurPose, GABARITS, type Gabarit } from '@/components/EditeurPose';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { entree, useGroupes, usePoses } from '@/data';
import { arrondirPose, type Pose } from '@/lib/pose';

export default function Editeur() {
  const { t, nom } = useI18n();
  const [params] = useSearchParams();
  const depuis = params.get('depuis') ?? '';
  const poses = usePoses();
  const figures = useGroupes(['figures']);
  const gabarits = useMemo(() => Object.fromEntries((Object.keys(GABARITS) as Gabarit[]).filter((g) => poses?.[GABARITS[g]]).map((g) => [g, poses![GABARITS[g]]])) as Partial<Record<Gabarit, Pose>>, [poses]);
  const depart = useMemo(() => (poses ? (poses[depuis] ?? gabarits.allongee ?? null) : null), [poses, depuis, gabarits]);
  const [pose, setPose] = useState<Pose | null>(null);
  if (!poses || !figures || !depart) return <Chargement />;
  const e = depuis ? entree(depuis) : undefined;
  const actuelle = arrondirPose(pose ?? depart);
  const ligne = depuis ? `"${depuis}": ${JSON.stringify(actuelle)}` : JSON.stringify(actuelle);
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(ligne);
      toast(t('poseCopiee'));
    } catch {
      /* presse-papiers refusé : le texte reste sélectionnable */
    }
  };

  return (
    <>
      <EnTete
        titre={e ? t('poseDe', { nom: nom(e) }) : t('editeurTitre')}
        intro={t('editeurIntro')}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/planche">
              <LayoutGrid aria-hidden="true" />
              {t('plancheTitre')}
            </Link>
          </Button>
        }
      />
      <EditeurPose depart={depart} gabarits={gabarits} onChange={setPose} className="mb-8" />
      <Section titre={t('poseAColler')}>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pose-texte">{t('poseAColler')}</Label>
          <Textarea id="pose-texte" readOnly value={ligne} rows={4} className="font-mono text-xs" onFocus={(ev) => ev.currentTarget.select()} />
          <p className="text-sm text-muted-foreground">{t('poseACollerAide')}</p>
        </div>
        <Button className="mt-3" onClick={copier}>
          <Copy aria-hidden="true" />
          {t('copierPose')}
        </Button>
      </Section>
    </>
  );
}
