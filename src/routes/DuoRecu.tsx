// Code Duo reçu (spec 014) : comparaison immédiate, puis enregistrement dans le carnet d’un partenaire.
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookUser, QrCode } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Chargement } from '@/components/Chargement';
import { ComparaisonDuo, FormPartenaire } from '@/components/Duo';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { db } from '@/db/db';
import { decoderDuo } from '@/lib/duo';
import { maintenant } from '@/lib/utils';

const NOUVEAU = '+';

export default function DuoRecu() {
  const { code = '' } = useParams();
  const { t } = useI18n();
  const aller = useNavigate();
  const recu = useMemo(() => decoderDuo(code), [code]);
  const progression = useLiveQuery(() => db.progression.toArray(), []);
  const partenaires = useLiveQuery(() => db.partenaires.orderBy('surnom').toArray(), []);
  const [choix, setChoix] = useState<string | null>(null);
  const [creation, setCreation] = useState(false);
  if (!progression || !partenaires) return <Chargement />;

  if (!recu)
    return (
      <>
        <EnTete titre={t('duoTitre')} intro={t('lienDuoInvalide')} />
        <Button asChild>
          <Link to="/duo">{t('duoTitre')}</Link>
        </Button>
      </>
    );

  const surnom = recu.surnom ?? t('partenaireSansNom');
  const plat = (s: string) => s.trim().toLowerCase();
  const connu = partenaires.find((p) => recu.surnom && plat(p.surnom) === plat(recu.surnom));
  const cible = choix ?? connu?.id ?? NOUVEAU;

  const garder = async (id: string) => {
    await db.partenaires.update(id, { duo: { date: maintenant(), progression: recu.progression } });
    toast(t('echangeEnregistre'));
    aller(`/partenaires/${id}`);
  };

  return (
    <>
      <EnTete titre={t('duoAvec', { nom: surnom })} intro={t('duoRecuIntro', { n: recu.progression.length })} />
      <Section titre={t('aDeux')}>
        <ComparaisonDuo moi={progression} autre={recu.progression} surnom={surnom} />
      </Section>
      <Section titre={t('garderCarnet')}>
        <div className="flex max-w-xl flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="partenaire-cible">{t('dansLeCarnetDe')}</Label>
            <Select value={cible} onValueChange={setChoix}>
              <SelectTrigger id="partenaire-cible" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOUVEAU}>{t('nouveauPartenaire', { nom: surnom })}</SelectItem>
                {partenaires.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.surnom}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => (cible === NOUVEAU ? setCreation(true) : garder(cible))}>
              <BookUser aria-hidden="true" />
              {t('enregistrer')}
            </Button>
            <Button asChild variant="outline">
              <Link to="/duo">
                <QrCode aria-hidden="true" />
                {t('montrerMonCode')}
              </Link>
            </Button>
          </div>
        </div>
      </Section>
      {creation && (
        <FormPartenaire
          ouvert
          surnomPropose={recu.surnom ?? ''}
          fermer={(id) => {
            setCreation(false);
            if (id) garder(id);
          }}
        />
      )}
    </>
  );
}
