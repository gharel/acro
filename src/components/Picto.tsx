// Pictogramme (silhouette pleine) et schéma (deux tons) tracés par le code d’Acro (specs 006 et 022).
// Les SVG viennent de scripts/donnees.mjs (src/lib/corps.ts, poses de docs/inventaire/poses.json) : contenu du projet, jamais saisi par quelqu’un.
import { cn } from '@/lib/utils';
import { entree, usePictos } from '@/data';
import { useSchemasRetouches } from '@/db/schemas';
import { Silhouette } from './Silhouette';

const masquer = (svg: string) => svg.replace('<svg ', '<svg aria-hidden="true" focusable="false" ');

/** Sans nom, le pictogramme est décoratif (le texte voisin dit tout) et masqué aux lecteurs d’écran. */
export function Picto({ id, nom, className, style = 'plein', miroir = false }: { id: string; nom: string; className?: string; style?: 'plein' | 'deux'; miroir?: boolean }) {
  const pictos = usePictos();
  // Schéma retouché dans la fiche (spec 035) : tracé ici, à la place du pictogramme écrit à la construction.
  const retouche = useSchemasRetouches()[id];
  if (retouche) return <Silhouette pose={retouche.pose} style={style} nom={nom || undefined} miroir={miroir} className={className} />;
  const p = pictos?.[id];
  if (!p) {
    // Figure personnelle dessinée dans l’éditeur : tracée ici, avec le même code que les pictogrammes.
    const pose = pictos ? entree(id)?.pose : undefined;
    if (pose) return <Silhouette pose={pose} style={style} nom={nom || undefined} miroir={miroir} className={className} />;
    return <div className={cn('aspect-square', className)} aria-hidden="true" />;
  }
  return (
    <div
      {...(nom ? { role: 'img', 'aria-label': nom } : { 'aria-hidden': true })}
      className={cn(style === 'deux' ? 'schema' : 'picto text-primary', miroir && 'miroir', className)}
      dangerouslySetInnerHTML={{ __html: masquer(style === 'deux' ? p.deux : p.plein) }}
    />
  );
}
