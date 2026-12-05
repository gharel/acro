// Silhouettes tracées dans l’appli à partir d’une pose (spec 006) : figure personnelle, éditeur, animation.
// Les pictogrammes de la bibliothèque, eux, sont écrits à la construction (Picto.tsx) ; même dessin, même code.
import { useEffect, useId, useMemo, useState } from 'react';
import { contenuSvg, dessiner, type Cadre, type Style } from '@/lib/corps';
import type { Pose } from '@/lib/pose';
import { cn } from '@/lib/utils';

/** Vrai quand la personne a demandé moins d’animations à son système. */
export function useMouvementReduit() {
  const requete = '(prefers-reduced-motion: reduce)';
  const [reduit, setReduit] = useState(() => typeof matchMedia === 'function' && matchMedia(requete).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const m = matchMedia(requete);
    const suivre = () => setReduit(m.matches);
    m.addEventListener('change', suivre);
    return () => m.removeEventListener('change', suivre);
  }, []);
  return reduit;
}

/** Sans nom, la silhouette est décorative (le texte voisin dit tout) et masquée aux lecteurs d’écran. */
export function Silhouette({ pose, style = 'deux', cadre, nom, className, miroir = false }: { pose: Pose; style?: Style; cadre?: Cadre; nom?: string; className?: string; miroir?: boolean }) {
  const uid = 's' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const d = useMemo(() => dessiner(pose, cadre ? { cadre } : {}), [pose, cadre]);
  const [x, y, c] = d.cadre;
  return (
    <div className={cn(style === 'plein' ? 'picto text-primary' : 'schema', miroir && 'miroir', className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`${x} ${y} ${c} ${c}`}
        {...(nom ? { role: 'img', 'aria-label': nom } : { 'aria-hidden': true, focusable: 'false' })}
        dangerouslySetInnerHTML={{ __html: contenuSvg(d, style, uid) }}
      />
    </div>
  );
}
