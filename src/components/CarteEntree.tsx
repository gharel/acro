import { Link } from 'react-router';
import { Activity, BookOpen, Dumbbell, HandHeart, Heart, Repeat, Shapes, Sparkles, Users, Waves } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useIllustrations, type Entree, type TypeEntree } from '@/data';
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

/** Vignette d’une entrée : l’illustration relue quand elle existe, sinon le pictogramme, sinon l’icône du type. */
function Vignette({ e, grande, compacte }: { e: Entree; grande: boolean; compacte: boolean }) {
  const illus = useIllustrations();
  const img = illus?.[e.id];
  const taille = grande ? 'size-20' : 'size-12';
  if (img)
    return (
      <img
        src={`${import.meta.env.BASE_URL}illustrations/${img.fichier}`}
        alt=""
        loading="lazy"
        width={80}
        height={80}
        className={cn('shrink-0 rounded-lg border bg-[#f6efe3] object-cover', taille)}
      />
    );
  if (e.picto) return <Picto id={e.id} nom="" className={cn('shrink-0 rounded-lg bg-primary-soft/60 p-1', taille)} />;
  if (compacte) return null;
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground', taille)}>
      <IconeType type={e.type} className="size-5" />
    </span>
  );
}

/** Carte d’une entrée dans une liste (spec 004) : vignette, deux noms, pastilles, début de description.
 *  `compacte` : listes courtes de figures, sans type ni icône de remplacement, pastilles essentielles.
 *  `onFavori` : bouton cœur à côté du lien (jamais dedans : un bouton ne se met pas dans un lien). */
export function CarteEntree({
  e,
  vue = 'grille',
  compacte = false,
  onOuvrir,
  favori,
  onFavori,
}: {
  e: Entree;
  vue?: 'grille' | 'liste';
  compacte?: boolean;
  onOuvrir?: () => void;
  favori?: boolean;
  onFavori?: () => void;
}) {
  const { t, nom, autreNom, b } = useI18n();
  const n = nom(e);
  const autre = autreNom(e);
  const titres = (
    <div className={cn('min-w-0', onFavori && 'pr-9')}>
      <h3 className="text-base leading-snug font-semibold break-words group-hover:underline">
        {e.numero && <span className="mr-1.5 font-normal text-muted-foreground tabular-nums">{t('numeroN', { n: e.numero })}</span>}
        {n}
      </h3>
      {autre && <p className="text-sm break-words text-muted-foreground">{autre}</p>}
    </div>
  );
  const carte = (
    <Link
      to={`/fiche/${e.id}`}
      onClick={onOuvrir}
      className={cn(
        'group flex min-w-0 gap-3 rounded-xl border bg-card text-card-foreground shadow-sm transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-md focus-visible:outline-2',
        vue === 'grille' ? 'h-full flex-col p-4' : 'items-center p-3',
      )}
    >
      <div className={cn('flex shrink-0 items-start gap-3', vue === 'grille' ? 'w-full' : '')}>
        <Vignette e={e} grande={vue === 'grille'} compacte={compacte} />
        {vue === 'grille' && <div className="min-w-0 flex-1">{titres}</div>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {vue === 'liste' && titres}
        <Etiquettes e={e} sansType={compacte} essentiel={compacte} />
        {vue === 'grille' && <p className="line-clamp-3 text-sm text-muted-foreground">{b(e.description)}</p>}
      </div>
    </Link>
  );
  if (!onFavori) return carte;
  return (
    <div className="relative flex h-full min-w-0 flex-col">
      {carte}
      <button
        type="button"
        onClick={onFavori}
        aria-pressed={!!favori}
        aria-label={t(favori ? 'retirerFavoriNom' : 'ajouterFavoriNom', {
          nom: n,
        })}
        className={cn(
          'absolute top-2 right-2 grid size-9 place-items-center rounded-md transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none pointer-coarse:size-11',
          favori ? 'text-primary' : 'text-muted-foreground',
        )}
      >
        <Heart className={cn('size-5', favori && 'fill-current')} aria-hidden="true" />
      </button>
    </div>
  );
}
