// Figure personnelle reçue par lien (spec 003) : aperçu, puis ajout aux figures de la personne sous un nouvel identifiant.
import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { useGroupes } from '@/data';
import { db } from '@/db/db';
import { nouvelId } from '@/lib/enchainements';
import { decoderFigure, estPerso, nomFigure, PREFIXE_PERSO, prochainNumero, SchemaFigurePerso } from '@/lib/figuresPerso';
import { maintenant } from '@/lib/utils';

export default function FigureRecue() {
  const { code = '' } = useParams();
  const { t, nom, famille } = useI18n();
  const aller = useNavigate();
  const recue = useMemo(() => decoderFigure(code), [code]);
  const tout = useGroupes(['figures', 'mouvements', 'exercices']);
  if (!tout) return <Chargement />;

  if (!recue)
    return (
      <>
        <EnTete titre={t('figureRecue')} intro={t('lienFigureInvalide')} />
        <Button asChild>
          <Link to="/bibliotheque">{t('ouvrirBibliotheque')}</Link>
        </Button>
      </>
    );

  // Seuls les liens vers la bibliothèque commune se retrouvent ici ; ceux vers les figures personnelles de l’expéditeur restent chez lui.
  const connues = new Map(tout.filter((e) => !estPerso(e.id)).map((e) => [e.id, e]));
  const garder = (l: string[]) => l.filter((k) => connues.has(k));
  const liens = { prerequis: garder(recue.prerequis), vientDe: garder(recue.vientDe), vaVers: garder(recue.vaVers) };
  const ignores = recue.prerequis.length + recue.vientDe.length + recue.vaVers.length - liens.prerequis.length - liens.vientDe.length - liens.vaVers.length;
  const roles = (['base', 'voltige', 'parade'] as const).filter((r) => recue.consignes[r]);

  const ajouter = async () => {
    const id = `${PREFIXE_PERSO}${nouvelId()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
      .slice(0, 36)}`;
    const f = SchemaFigurePerso.parse({ ...recue, ...liens, id, numero: prochainNumero(await db.figuresPerso.toArray()), cree: maintenant(), modifie: maintenant() });
    await db.figuresPerso.put(f);
    toast(t('figureAjoutee'));
    aller(`/fiche/${id}`, { replace: true });
  };

  const nomsDe = (l: string[]) => l.map((k) => nom(connues.get(k)!)).join(', ');

  return (
    <>
      <EnTete
        titre={nomFigure(recue)}
        intro={t('figureRecueIntro')}
        avant={
          <Badge variant="secondary" className="self-start">
            {t('figurePersonnelle')}
          </Badge>
        }
      />
      <Section titre={t('description')}>
        {recue.fr && recue.en && recue.en !== recue.fr && (
          <p className="mb-2 text-foreground/80" lang="en">
            {recue.en}
          </p>
        )}
        {recue.description ? <p className="max-w-[70ch] whitespace-pre-line">{recue.description}</p> : <p className="text-muted-foreground">{t('sansDescription')}</p>}
        {(recue.famille || recue.niveau) && (
          <p className="mt-2 text-sm text-muted-foreground">{[recue.famille && famille(recue.famille), recue.niveau && t('niveauN', { n: recue.niveau })].filter(Boolean).join(' · ')}</p>
        )}
      </Section>
      {roles.length > 0 && (
        <Section titre={t('consignesParRole')}>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_1fr] sm:gap-x-4">
            {roles.map((r) => (
              <div key={r} className="contents">
                <dt className="font-medium">{r === 'base' ? t('enBase') : r === 'voltige' ? t('enVoltige') : t('aLaParade')}</dt>
                <dd className="whitespace-pre-line">{recue.consignes[r]}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
      {(liens.prerequis.length > 0 || liens.vientDe.length > 0 || liens.vaVers.length > 0 || ignores > 0) && (
        <Section titre={t('reliee')}>
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-[auto_1fr] sm:gap-x-4">
            {(
              [
                ['prerequis', liens.prerequis],
                ['dOuVenir', liens.vientDe],
                ['ouAllerEnsuite', liens.vaVers],
              ] as const
            ).map(
              ([cle, l]) =>
                l.length > 0 && (
                  <div key={cle} className="contents">
                    <dt className="font-medium">{t(cle)}</dt>
                    <dd>{nomsDe(l)}</dd>
                  </div>
                ),
            )}
          </dl>
          {ignores > 0 && <p className="mt-2 text-sm text-muted-foreground">{t('liensIgnores', { n: ignores })}</p>}
        </Section>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={ajouter}>
          <Plus aria-hidden="true" />
          {t('ajouterMesFigures')}
        </Button>
        <Button asChild variant="outline">
          <Link to="/bibliotheque">{t('annuler')}</Link>
        </Button>
      </div>
      <p className="mt-4 max-w-[70ch] text-sm text-muted-foreground">{t('figureRecueNote')}</p>
    </>
  );
}
