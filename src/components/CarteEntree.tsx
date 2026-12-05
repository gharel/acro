import { Link } from 'react-router';
import { Activity, BookOpen, Dumbbell, HandHeart, Repeat, Shapes, Sparkles, Users, Waves } from 'lucide-react';
import { useI18n } from '@/i18n';
import type { Entree, TypeEntree } from '@/data';
import { cn } from '@/lib/utils';
import { Etiquettes } from './Etiquettes';
import { Picto } from './Picto';

const ICONES: Record<TypeEntree, typeof BookOpen> = {
  figure: Users,
  machine: Repeat,
  transition: Activity,
  pop: Sparkles,
  whip: Waves,
  exercice: Dumbbell,
  role: Users,
  forme: Shapes,
  notion: BookOpen,
  pratique: BookOpen,
  massage: HandHeart,
};

export function IconeType({ type, className }: { type: TypeEntree; className?: string }) {
  const I = ICONES[type];
  return <I className={className} aria-hidden="true" />;
}

/** Carte d’une entrée dans une liste (spec 004) : schéma, deux noms, pastilles, début de description.
 *  `compacte` : listes courtes de figures, sans type ni icône de remplacement, pastilles essentielles. */
export function CarteEntree({ e, vue = 'grille', compacte = false, onOuvrir }: { e: Entree; vue?: 'grille' | 'liste'; compacte?: boolean; onOuvrir?: () => void }) {
  const { nom, autreNom, b } = useI18n();
  const n = nom(e);
  const autre = autreNom(e);
  return (
    <Link
      to={`/fiche/${e.id}`}
      onClick={onOuvrir}
      className={cn(
        'group flex min-w-0 gap-3 rounded-xl border bg-card text-card-foreground shadow-sm transition-colors hover:border-input focus-visible:outline-2',
        vue === 'grille' ? 'h-full flex-col p-4' : 'items-center p-3',
      )}
    >
      <div className={cn('flex shrink-0 items-start gap-3', vue === 'grille' ? 'w-full' : '', compacte && !e.picto && 'hidden')}>
        {e.picto ? (
          <Picto id={e.id} nom="" className={vue === 'grille' ? 'size-16' : 'size-11'} />
        ) : (
          <span className={cn('grid shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground', vue === 'grille' ? 'size-16' : 'size-11')}>
            <IconeType type={e.type} className="size-5" />
          </span>
        )}
        {vue === 'grille' && (
          <div className="min-w-0 flex-1">
            <h3 className="text-base leading-snug font-semibold break-words group-hover:underline">{n}</h3>
            {autre && <p className="text-sm break-words text-muted-foreground">{autre}</p>}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {vue === 'liste' && (
          <div className="min-w-0">
            <h3 className="text-base leading-snug font-semibold break-words group-hover:underline">{n}</h3>
            {autre && <p className="text-sm break-words text-muted-foreground">{autre}</p>}
          </div>
        )}
        <Etiquettes e={e} sansType={compacte} essentiel={compacte} />
        {vue === 'grille' && <p className="line-clamp-3 text-sm text-muted-foreground">{b(e.description)}</p>}
      </div>
    </Link>
  );
}
