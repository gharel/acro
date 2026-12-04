// Pictogramme (silhouette pleine) et schéma (deux tons) tracés par le code d’Acro (specs 006 et 022).
// Les SVG viennent de scripts/donnees.mjs (docs/pictos/corps.mjs) : contenu du projet, jamais saisi par quelqu’un.
import { cn } from '@/lib/utils';
import { usePictos } from '@/data';

const masquer = (svg: string) => svg.replace('<svg ', '<svg aria-hidden="true" focusable="false" ');

/** Sans nom, le pictogramme est décoratif (le texte voisin dit tout) et masqué aux lecteurs d’écran. */
export function Picto({ id, nom, className, style = 'plein', miroir = false }: { id: string; nom: string; className?: string; style?: 'plein' | 'deux'; miroir?: boolean }) {
  const pictos = usePictos();
  const p = pictos?.[id];
  if (!p) return <div className={cn('aspect-square', className)} aria-hidden="true" />;
  return (
    <div
      {...(nom ? { role: 'img', 'aria-label': nom } : { 'aria-hidden': true })}
      className={cn(style === 'deux' ? 'schema' : 'picto text-primary', miroir && 'miroir', className)}
      dangerouslySetInnerHTML={{ __html: masquer(style === 'deux' ? p.deux : p.plein) }}
    />
  );
}
