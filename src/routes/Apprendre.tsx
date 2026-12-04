// Apprendre (specs 016, 027, 028, 029) : les bases, les deux pratiques, le massage, la sécurité.
import { Link } from 'react-router';
import { BookA, Timer, BookOpen, Dumbbell, GalleryVerticalEnd, HandHeart, ListChecks, Moon, ShieldCheck, Shapes, Sun, Users } from 'lucide-react';
import { EnTete } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { useIllustrations } from '@/data';
import type { Cle } from '@/i18n/fr';

const CARTES: { vers: string; titre: Cle; texte: Cle; icone: typeof Sun; illustration?: string }[] = [
  { vers: '/apprendre/securite', titre: 'avantDeVoler', texte: 'avantDeVolerTexte', icone: ShieldCheck },
  { vers: '/apprendre/roles', titre: 'lesRoles', texte: 'lesRolesTexte', icone: Users, illustration: 'page-bases' },
  { vers: '/apprendre/formes', titre: 'lesFormes', texte: 'lesFormesTexte', icone: Shapes },
  { vers: '/apprendre/notions', titre: 'lesNotions', texte: 'lesNotionsTexte', icone: BookOpen },
  { vers: '/apprendre/solaire', titre: 'acroSolaire', texte: 'acroSolaireTexte', icone: Sun, illustration: 'page-solaire' },
  { vers: '/apprendre/lunaire', titre: 'acroLunaire', texte: 'acroLunaireTexte', icone: Moon, illustration: 'page-lunaire' },
  { vers: '/apprendre/massage', titre: 'massageTitre', texte: 'massageTexte', icone: HandHeart, illustration: 'page-massage' },
  { vers: '/bibliotheque?t=exercice', titre: 'exercicesPrep', texte: 'exercicesPrepTexte', icone: Dumbbell },
  { vers: '/apprendre/minuteur', titre: 'minuteurTitre', texte: 'minuteurTexte', icone: Timer },
  { vers: '/apprendre/lexique', titre: 'lexiqueTitre', texte: 'lexiqueTexte', icone: BookA },
  { vers: '/apprendre/quiz', titre: 'quizTitre', texte: 'quizTexte', icone: ListChecks },
  { vers: '/apprendre/cartes', titre: 'cartesTitre', texte: 'cartesTexte', icone: GalleryVerticalEnd },
];

export default function Apprendre() {
  const { t } = useI18n();
  const illus = useIllustrations();
  return (
    <>
      <EnTete titre={t('apprendreTitre')} intro={t('apprendreIntro')} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {CARTES.map((c) => {
          const img = c.illustration ? illus?.[c.illustration] : undefined;
          return (
            <li key={c.vers}>
              <Link to={c.vers} className="flex h-full gap-4 overflow-hidden rounded-xl border bg-card p-4 shadow-sm hover:border-input">
                {img ? (
                  <img src={`${import.meta.env.BASE_URL}illustrations/${img.fichier}`} alt="" className="size-20 shrink-0 rounded-lg object-cover" loading="lazy" width={80} height={80} />
                ) : (
                  <span className="grid size-20 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                    <c.icone className="size-7" aria-hidden="true" />
                  </span>
                )}
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-semibold">{t(c.titre)}</span>
                  <span className="text-sm text-muted-foreground">{t(c.texte, { n: 254 })}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
