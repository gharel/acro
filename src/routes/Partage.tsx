// Ouverture d’un lien de partage (spec 010) : aperçu, puis « Ajouter à mes enchaînements ».
import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Chargement } from '@/components/Chargement';
import { EnTete } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { useGraphe, useGroupes } from '@/data';
import { creer, libelleEtape } from '@/lib/enchainements';
import { decoder } from '@/lib/partage';

export default function Partage() {
  const { code = '' } = useParams();
  const { t, nom } = useI18n();
  const aller = useNavigate();
  const graphe = useGraphe();
  const tout = useGroupes(['figures', 'mouvements', 'exercices', 'bases']);
  const d = useMemo(() => decoder(code), [code]);

  if (!d) {
    return (
      <>
        <EnTete titre={t('partageTitre')} intro={t('lienInvalide')} />
        <Link to="/pratiquer" className="lien">
          {t('navPratiquer')}
        </Link>
      </>
    );
  }
  if (!graphe || !tout) return <Chargement />;
  return (
    <>
      <EnTete titre={d.nom} intro={t('partageIntro')} />
      <ol className="mb-6 flex flex-col divide-y rounded-xl border">
        {d.etapes.map((x, i) => (
          <li key={i} className="flex items-center gap-3 px-3 py-2.5">
            <span className="chiffres w-6 text-right text-sm text-muted-foreground">{i + 1}</span>
            <span className="flex-1 font-medium">{libelleEtape(x.cle, nom, graphe)}</span>
            <span className="chiffres text-sm text-muted-foreground">{x.duree ? `${x.duree} s` : t('aLaDemande')}</span>
          </li>
        ))}
      </ol>
      <Button
        onClick={async () => {
          const id = await creer(d.nom, d.etapes.map((x) => ({ cle: x.cle, duree: x.duree })));
          toast(t('ajoute'));
          aller(`/atelier/${id}`);
        }}
      >
        <Plus aria-hidden="true" />
        {t('ajouterAMesEnchainements')}
      </Button>
    </>
  );
}
